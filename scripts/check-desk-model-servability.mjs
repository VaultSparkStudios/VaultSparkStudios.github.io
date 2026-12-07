#!/usr/bin/env node
// @verification-scope doctor — networked advisory probe of the Desk's declared authoring models.
/**
 * check-desk-model-servability.mjs  (S355)
 *
 * Asks each declared Desk authoring model for one tiny completion, with NO
 * failover, and reports which models the provider can actually serve.
 *
 * WHY THIS EXISTS. In S333 the provider retired `Qwen/Qwen3.6-35B-A3B-FP8` while
 * `GET /models` still listed it as available, so no listing check could tell
 * "model exists" from "model is servable", and the newsroom stopped. `chat()`
 * now fails over to a declared standby, which keeps editions shipping but also
 * HIDES a dead primary: every edition quietly costs one failed round trip and is
 * authored by the standby's voice. This probe calls `chatOnce()` per model so a
 * dead primary is visible even while the standby covers for it.
 *
 * Verdicts, per model:
 *   servable    — a completion came back.
 *   unservable  — the endpoint cannot serve this model: exactly the failures
 *                 `isEndpointUnavailable()` treats as failover-worthy (HTTP
 *                 502/503/504, "failed to find endpoint candidates"), or an HTTP
 *                 404 naming the model. This is a statement about the model.
 *   unmeasured  — anything else (missing credential, timeout, transport error,
 *                 429 quota, truncated or empty answer). That is about the
 *                 environment or the account, never evidence about the model.
 *
 * Aggregate availability is separate from model diagnosis: a route-level 404
 * proves authoring unavailable without proving that any model was retired.
 * Exit: 0 only when all declared models answered; 1 for a known unservable
 * model; 2 for incomplete measurement. The doctor keeps this probe advisory.
 * Modes: (default) human output · --json · --self-test (offline, no credentials)
 */

import process from 'node:process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUTHORING_MODELS, chatOnce, isEndpointUnavailable } from './lib/desk-inference.mjs';

const PROMPT = [{ role: 'user', content: 'Reply with the single word: ready' }];

export function classify(result) {
  if (result && result.ok) return 'servable';
  if (isEndpointUnavailable(result)) return 'unservable';
  const reason = String(result?.reason || '');
  if (result?.state === 'http-error' && reason.startsWith('HTTP 404') && /model/i.test(reason)) return 'unservable';
  return 'unmeasured';
}

export function authoringAvailability(rows) {
  const answered = rows.filter((row) => row.verdict === 'servable').length;
  if (answered) return answered === rows.length ? 'available' : 'degraded';
  // HTTP and quota refusals are observed service failures. Transport errors,
  // missing credentials and empty responses leave availability unmeasured.
  return rows.some((row) => row.verdict === 'unservable'
    || row.state === 'http-error' || row.state === 'rate-limited') ? 'unavailable' : 'unmeasured';
}

export function probeExitCode(summary) {
  if (summary.unservable.length) return 1;
  return summary.servable.length > 0 && summary.unmeasured.length === 0 ? 0 : 2;
}

export async function probeModels(models, probe) {
  const rows = [];
  for (const model of models) {
    let result;
    try { result = await probe(model); } catch (error) { result = { ok: false, state: 'probe-threw', reason: String(error?.message || error) }; }
    rows.push({ model, verdict: classify(result), state: result?.state || 'unknown', reason: result?.ok ? null : String(result?.reason || '').slice(0, 160) });
  }
  const unservable = rows.filter((r) => r.verdict === 'unservable');
  return {
    ok: rows.length > 0 && rows.every((r) => r.verdict === 'servable'),
    availability: authoringAvailability(rows),
    declared: models.length,
    servable: rows.filter((r) => r.verdict === 'servable').map((r) => r.model),
    unservable: unservable.map((r) => r.model),
    unmeasured: rows.filter((r) => r.verdict === 'unmeasured').map((r) => r.model),
    primaryServable: rows[0]?.verdict === 'servable',
    rows,
  };
}

// 12s per model keeps two models inside run-doctor's 30s per-probe spawn timeout;
// a model that cannot answer a one-word prompt in 12s reads as unmeasured, not dead.
function liveProbe(model) {
  return chatOnce({ messages: PROMPT, model, maxTokens: 256, temperature: 0, timeoutMs: 12_000, thinking: false });
}

async function selfTest() {
  const cases = [];
  const results = {
    primary: { ok: true, state: 'ok', content: 'ready' },
    retired503: { ok: false, state: 'http-error', reason: 'HTTP 503: inference error: ServiceUnavailable' },
    noEndpoints: { ok: false, state: 'http-error', reason: 'HTTP 400: failed to find endpoint candidates for model' },
    missing404: { ok: false, state: 'http-error', reason: 'HTTP 404: model "old-model" does not exist' },
    route404: { ok: false, state: 'http-error', reason: 'HTTP 404: not found' },
    quota: { ok: false, state: 'rate-limited', reason: 'quota exceeded (HTTP 429)' },
    timeout: { ok: false, state: 'timeout', reason: 'This operation was aborted' },
    noCreds: { ok: false, state: 'credential-missing', reason: 'hetzner.inference credentials are not resolvable' },
    empty: { ok: false, state: 'empty-response', reason: 'model returned no content' },
  };
  cases.push(['a completion is servable', classify(results.primary) === 'servable']);
  cases.push(['HTTP 503 (the S333 retirement shape) is unservable', classify(results.retired503) === 'unservable']);
  cases.push(['"failed to find endpoint candidates" is unservable', classify(results.noEndpoints) === 'unservable']);
  cases.push(['a 404 naming the model is unservable', classify(results.missing404) === 'unservable']);
  cases.push(['a 404 that does not name a model is unmeasured (route, not model)', classify(results.route404) === 'unmeasured']);
  cases.push(['a 429 is about the account, never the model', classify(results.quota) === 'unmeasured']);
  cases.push(['a timeout is about the network, never the model', classify(results.timeout) === 'unmeasured']);
  cases.push(['a missing credential is unmeasured', classify(results.noCreds) === 'unmeasured']);
  cases.push(['an empty answer is unmeasured', classify(results.empty) === 'unmeasured']);

  const dead = await probeModels(['primary', 'standby'], async (m) => (m === 'primary' ? results.retired503 : results.primary));
  cases.push(['a dead primary behind a live standby still fails the probe', !dead.ok && dead.unservable.join() === 'primary' && !dead.primaryServable]);
  const offline = await probeModels(['primary', 'standby'], async () => results.noCreds);
  cases.push(['missing credentials stay unmeasured and cannot pass', !offline.ok && offline.availability === 'unmeasured' && offline.unmeasured.length === 2 && probeExitCode(offline) === 2]);
  const threw = await probeModels(['primary'], async () => { throw new Error('boom'); });
  cases.push(['a probe that throws is unmeasured, not a crash or pass', !threw.ok && threw.availability === 'unmeasured' && threw.rows[0].state === 'probe-threw' && probeExitCode(threw) === 2]);
  cases.push(['a dead primary with a live standby is degraded with its original failure', dead.availability === 'degraded' && probeExitCode(dead) === 1]);
  let calls = 0;
  const missingRoute = await probeModels(['primary', 'standby'], async () => { calls += 1; return results.route404; });
  cases.push(['route 404 means unavailable authoring, never a model retirement or pass', !missingRoute.ok && missingRoute.availability === 'unavailable' && missingRoute.unservable.length === 0 && missingRoute.unmeasured.length === 2 && probeExitCode(missingRoute) === 2]);
  cases.push(['a shared route failure adds no retry beyond one probe per declared model', calls === 2]);
  for (const [name, result, availability] of [
    ['quota', results.quota, 'unavailable'],
    ['timeout', results.timeout, 'unmeasured'],
    ['transport', { ok: false, state: 'transport-error', reason: 'connection refused' }, 'unmeasured'],
    ['empty response', results.empty, 'unmeasured'],
  ]) {
    const summary = await probeModels(['primary'], async () => result);
    cases.push([`${name} preserves its state and never passes without a completion`, !summary.ok && summary.availability === availability && summary.rows[0].state === result.state && summary.unservable.length === 0 && probeExitCode(summary) === 2]);
  }
  const successful = await probeModels(['primary', 'standby'], async () => results.primary);
  cases.push(['successful completions prove available authoring and exit zero', successful.ok && successful.availability === 'available' && successful.servable.length === 2 && probeExitCode(successful) === 0]);
  const partial = await probeModels(['primary', 'standby'], async (model) => model === 'primary' ? results.primary : results.timeout);
  cases.push(['a measured primary with an unknown standby remains degraded, not a complete pass', !partial.ok && partial.availability === 'degraded' && probeExitCode(partial) === 2]);
  const none = await probeModels([], async () => { throw Error('must not run'); });
  cases.push(['an empty model list is unmeasured, never vacuously available', !none.ok && none.availability === 'unmeasured' && probeExitCode(none) === 2]);
  cases.push(['the declared list is the one chat() fails over through', Array.isArray(AUTHORING_MODELS) && AUTHORING_MODELS.length >= 2]);

  const failed = cases.filter(([, ok]) => !ok);
  for (const [label, ok] of cases) console.log(`  ${ok ? 'ok' : 'FAIL'} ${label}`);
  console.log(`check-desk-model-servability --self-test: ${cases.length - failed.length}/${cases.length} passed`);
  return failed.length ? 1 : 0;
}

async function main() {
  const summary = await probeModels([...AUTHORING_MODELS], liveProbe);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ generatedAt: new Date().toISOString(), ...summary }));
    return probeExitCode(summary);
  }
  for (const row of summary.rows) {
    console.log(`  ${row.verdict.padEnd(10)} ${row.model}${row.reason ? ` — ${row.state}: ${row.reason}` : ''}`);
  }
  if (!summary.ok) {
    console.error(`check-desk-model-servability ⚠ authoring ${summary.availability} · ${summary.servable.length}/${summary.declared} declared model(s) servable`);
    if (summary.unservable.length) console.error(`  unservable: ${summary.unservable.join(', ')}`);
    if (summary.unmeasured.length) console.error(`  model status unmeasured: ${summary.unmeasured.join(', ')}`);
    return probeExitCode(summary);
  }
  const scope = summary.unmeasured.length ? ` · ${summary.unmeasured.length} unmeasured` : '';
  console.log(`check-desk-model-servability ✓ ${summary.servable.length}/${summary.declared} declared model(s) servable${scope}`);
  return 0;
}

const isDirect = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isDirect) {
  // Set the exit code and let Node exit on its own. process.exit() while fetch's
  // keep-alive sockets are still closing aborts on Windows with libuv's
  // "!(handle->flags & UV_HANDLE_CLOSING)" assertion and exits 127, which the doctor
  // would read as a failure even after a correct 2/2 servable verdict (S355).
  process.exitCode = process.argv.includes('--self-test') ? await selfTest() : await main();
}
