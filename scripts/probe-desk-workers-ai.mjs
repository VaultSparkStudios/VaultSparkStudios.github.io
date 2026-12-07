#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { confirmedWorkersAiAccount, workersAiJson, WORKERS_AI_MODEL, WORKERS_AI_ACCOUNT_SHA256 } from './lib/desk-workers-ai.mjs';

export const EXISTING_ALIASES = Object.freeze(['CF_API_TOKEN', 'CF_WORKER_API_TOKEN', 'CLOUDFLARE_API_TOKEN']);
const schema = { type: 'object', properties: { ready: { type: 'boolean' }, route: { type: 'string', enum: ['workers-ai'] } }, required: ['ready', 'route'], additionalProperties: false };
export async function probeExistingWorkersAi({ env = process.env, fetchImpl = fetch } = {}) {
  const account = env.CLOUDFLARE_ACCOUNT_ID;
  if (!confirmedWorkersAiAccount(account, env.DESK_WORKERS_AI_FREE_CONFIRMED === 'Workers Free')) return { ok: false, state: 'account-or-free-plan-unconfirmed', calls: 0, rows: [] };
  const rows = [], seenTokens = new Map(); let calls = 0;
  // A provisioned Desk credential is qualified alone; legacy deployment tokens
  // are not authoring fallbacks and need no repeat probes.
  const aliases = ['DESK_WORKERS_AI_TOKEN'];
  for (const alias of aliases) {
    const token = env[alias];
    if (!token) { rows.push({ alias, state: 'credential-missing', completionCalls: 0 }); continue; }
    if (seenTokens.has(token)) { rows.push({ alias, state: 'duplicate-credential-alias', duplicateOf: seenTokens.get(token), completionCalls: 0 }); continue; }
    seenTokens.set(token, alias);
    let catalog, selectedCatalog;
    try {
      calls++;
      const url = new URL(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/models/search`); url.searchParams.set('search', WORKERS_AI_MODEL);
      const response = await fetchImpl(url.href, { headers: { Authorization: `Bearer ${token}` }, redirect: 'error', signal: AbortSignal.timeout(20000) });
      if (!response.ok) { rows.push({ alias, state: 'catalog-refused', http: response.status, completionCalls: 0 }); continue; }
      const text = await response.text(); if (Buffer.byteLength(text) > 131072) throw Error('catalog-bound');
      catalog = JSON.parse(text);
      if (catalog?.success !== true || !Array.isArray(catalog.result)) throw Error('catalog-mismatch');
      selectedCatalog=catalog.result.find(row=>row.name===WORKERS_AI_MODEL);
      if(!selectedCatalog)throw Error('catalog-mismatch');
    } catch { rows.push({ alias, state: 'catalog-unverified', completionCalls: 0 }); continue; }
    calls++;
    const result = await workersAiJson({ account, token, freeConfirmed: true, fetchImpl, maxTokens: 64, schema,
      messages: [{ role: 'system', content: 'Return a JSON object matching the schema. No explanation.' }, { role: 'user', content: 'Return ready=true and route="workers-ai".' }] });
    let matched = false;
    try { const value = JSON.parse(result.content); matched = value.ready === true && value.route === 'workers-ai' && Object.keys(value).length === 2; } catch { /* never a pass */ }
    const hashed=value=>typeof value==='string'?createHash('sha256').update(value).digest('hex'):null;
    const catalogIdentity={selectedExactName:true,nameSha256:hashed(selectedCatalog.name),idSha256:hashed(selectedCatalog.id),
      observedMatchesName:hashed(selectedCatalog.name)===result.protocolDiagnostic?.modelSha256,
      observedMatchesId:typeof selectedCatalog.id==='string'&&hashed(selectedCatalog.id)===result.protocolDiagnostic?.modelSha256};
    rows.push({ alias, catalogIdentity, state: result.state, http: result.http ?? null, completionCalls: 1,
      jsonSchemaMatched: result.ok && matched, requestedModel: WORKERS_AI_MODEL,
      observedProviderModelSha256: result.protocolDiagnostic?.modelSha256 ?? null, identityBasis: result.identityBasis ?? null, protocolDiagnostic: result.protocolDiagnostic ?? null, usage: result.usage ?? null, providerCodes: result.providerCodes ?? [] });
  }
  return { ok: rows.some(row => row.jsonSchemaMatched === true), model: WORKERS_AI_MODEL,
    accountSha256: WORKERS_AI_ACCOUNT_SHA256, planBasis: 'founder-confirmed Workers Free; no paid fallback', maxTokensPerCompletion: 64, calls, rows };
}
if (import.meta.url.startsWith('file:') && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) { console.error('Usage: node scripts/probe-desk-workers-ai.mjs (no arguments)'); process.exitCode = 2; }
  else { const receipt = await probeExistingWorkersAi(); console.log(JSON.stringify(receipt, null, 2)); process.exitCode = receipt.ok ? 0 : 1; }
}
