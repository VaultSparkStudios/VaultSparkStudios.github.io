#!/usr/bin/env node
// @verification-scope release — optional, read-only observations of the public release.
// Offline tests live in scripts/test/release-status.mjs. Never dispatch a workflow here.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { spawnSync } from './lib/safe-spawn.mjs';
import { BUILD_SHA_SCHEMA_VERSION } from './generate-build-sha.mjs';
import { AUTOMATED_STEP, PUBLIC_TITLE } from './lib/release-account-scope.mjs';

const hosts = {
  production: 'https://vaultsparkstudios.com',
  staging: 'https://website.staging.vaultsparkstudios.com'
};
const steps = {
  publish: 'Deploy to Cloudflare Pages',
  request: 'Request actual production native postflight',
  receive: 'Receive actual production native postflight',
  apply: 'Apply exact production observation metadata',
  record: 'Publish exact production observation metadata',
  finalize: 'Verify actual production metadata finalization'
};
const validSha = x => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x);
const positive = n => Number.isSafeInteger(n) && n > 0;
const validTarget = t => validSha(t?.candidate) && positive(t.pagesRun) && positive(t.session);
const outcomes = ['success', 'failure', 'cancelled', 'skipped', 'timed_out', 'neutral', 'action_required', 'stale'];

function workflow(target, run) {
  const job = run?.jobs?.[0];
  const tag = 'release-s' + target.session + '-website-' + target.candidate.slice(0, 7);
  if (run?.databaseId !== target.pagesRun || run.headSha !== target.candidate ||
      run.headBranch !== tag || run.workflowName !== 'Cloudflare Pages Deploy' ||
      run.event !== 'workflow_dispatch' || !positive(run.attempt) || run.jobs?.length !== 1 ||
      job?.name !== 'deploy' || !Array.isArray(job.steps)) return null;
  const result = item => item.status === 'completed' && outcomes.includes(item.conclusion)
    ? item.conclusion : null;
  if (!result(run) || result(run) !== result(job)) return null;
  const sequence = Object.entries(steps).map(([key, name]) => {
    const matches = job.steps.filter(s => s?.name === name);
    return [key, matches.length === 1 ? matches[0] : null];
  });
  let previous = 0;
  const observations = {};
  for (const [key, step] of sequence) {
    if (!positive(step?.number) || step.number <= previous || !result(step)) return null;
    previous = step.number;
    observations[key] = result(step);
  }
  const { publish, request, receive, apply, record, finalize } = observations;
  const byStep = Object.fromEntries(sequence);
  const published = publish === 'success';
  const received = published && request === 'success' && receive === 'success';
  // A skipped receiver alone says nothing about automation. Require a distinct
  // successful check in this job between the published request and the receiver.
  const checks = job.steps.filter(s => s.name === AUTOMATED_STEP);
  const check = checks[0];
  if (checks.length && (checks.length !== 1 || !positive(check.number) || !result(check) ||
      check.number <= byStep.request.number || check.number >= byStep.receive.number)) return null;
  const deferred = check && result(check) === 'success';
  if (deferred && (!published || request !== 'success' || result(run) !== 'success' || run.displayTitle !== PUBLIC_TITLE ||
      ![receive, apply, record, finalize].every(x => x === 'skipped') ||
      !job.steps.every(s => ['success', 'skipped'].includes(result(s))))) return null;
  const onlyAccountStepFailed = receive === 'failure' && job.steps.every(s =>
    s === byStep.receive || ['success', 'skipped'].includes(result(s)));
  return {
    attempt: run.attempt, conclusion: run.conclusion, steps: observations,
    published, onlyAccountStepFailed,
    accountResult: received ? 'received' : deferred ? 'deferred'
      : request === 'skipped' && receive === 'skipped' ? 'skipped' : 'incomplete',
    metadataFinalized: received && [apply, record, finalize].every(x => x === 'success')
  };
}

// Parse only this generator's narrow URL-set format. Changing the format requires review.
// Count complete entries and consume the entire document, including the final closing tag.
export function addresses(xml) {
  if (typeof xml !== 'string') return null;
  const doc = /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">([\s\S]*)<\/urlset>$/.exec(xml.trim());
  if (!doc) return null;
  const entries = doc[1].trim();
  const row = /<url><loc>(https:\/\/vaultsparkstudios\.com\/(?:[\w.-]+\/)*)<\/loc>(?:<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>)?<changefreq>(?:always|hourly|daily|weekly|monthly|yearly|never)<\/changefreq><priority>(?:0(?:\.\d+)?|1(?:\.0+)?)<\/priority><\/url>\s*/y;
  const urls = new Set();
  while (row.lastIndex < entries.length) {
    const match = row.exec(entries);
    if (!match || urls.has(match[1]) || new URL(match[1]).href !== match[1]) return null;
    urls.add(match[1]);
  }
  return urls.size ? urls : null;
}

function site(source, data) {
  const { build, proof } = data ?? {};
  const stamp = build?.schemaVersion === BUILD_SHA_SCHEMA_VERSION && validSha(build.sha);
  // The full-build producer explicitly declares nulls. An absent field is missing evidence.
  let news = null;
  if (stamp && build.baselineSha === null && build.contentLaneHead === null) news = 'no-overlay';
  if (stamp && build.baselineSha === build.sha && validSha(build.contentLaneHead)) news = build.contentLaneHead;
  const report = validSha(proof?.build?.sha) && ['ready', 'hold'].includes(proof.releaseState);
  return {
    application: stamp ? build.sha : null,
    matchesCandidate: stamp ? build.sha === source : null,
    news,
    reportApplication: report ? proof.build.sha : null,
    reportState: report ? proof.releaseState : null,
    reportMatchesApplication: report && stamp ? proof.build.sha === build.sha : null
  };
}

export function summarize(target, run, live) {
  if (!validTarget(target)) throw new Error('Invalid public deployment record');
  const { candidate, pagesRun } = target;
  const pages = workflow(target, run);
  const production = site(candidate, live?.production);
  const staging = site(candidate, live?.staging);
  const a = addresses(live?.production?.map);
  const b = addresses(live?.staging?.map);
  const difference = (left, right) => [...left].filter(url => !right.has(url)).length;
  const sitemap = {
    production: a?.size ?? null, staging: b?.size ?? null,
    onlyProduction: a && b ? difference(a, b) : null, onlyStaging: a && b ? difference(b, a) : null
  };
  const unknown = !pages || !a || !b || [production, staging].some(s => Object.values(s).includes(null));
  const issues = [];
  if (!pages) issues.push('pages-evidence-unavailable-or-unmatched');
  else {
    if (!pages.published) issues.push('publication-unconfirmed');
    if (pages.accountResult !== 'received') issues.push('account-result-' + pages.accountResult);
    if (!pages.metadataFinalized) issues.push('final-records-unconfirmed');
    if (pages.conclusion !== 'success') issues.push('workflow-' + pages.conclusion);
  }
  for (const [host, s] of Object.entries({ production, staging })) {
    if (!s.application) issues.push(host + '-build-unknown');
    else if (!s.matchesCandidate) issues.push(host + '-different-application');
    if (!s.news) issues.push(host + '-news-unknown');
    if (!s.reportApplication) issues.push(host + '-report-unknown');
    else if (s.reportMatchesApplication === false) issues.push(host + '-report-version-mismatch');
    if (s.reportState === 'hold') issues.push(host + '-report-hold');
  }
  if (production.news && staging.news && production.news !== staging.news) issues.push('news-versions-differ');
  if (!a || !b) issues.push('sitemap-unknown');
  else if (sitemap.onlyProduction || sitemap.onlyStaging) issues.push('page-lists-differ');
  return {
    advisoryOnly: true, candidate, pagesRun, pages, production, staging, sitemap, issues,
    observation: unknown ? 'unknown' : issues.length ? 'attention' : 'consistent'
  };
}

async function readPublic(url, xml, request) {
  try {
    const response = await request(url, { redirect: 'error', signal: AbortSignal.timeout(12000), cache: 'no-store' });
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    const expected = xml ? ['application/xml', 'text/xml'] : ['application/json'];
    const limit = xml ? 2_000_000 : 128_000;
    if (response.status !== 200 || response.redirected || !expected.includes(type) ||
        Number(response.headers.get('content-length')) > limit) {
      await response.body?.cancel();
      return null;
    }
    let size = 0;
    const chunks = [];
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > limit) return null;
      chunks.push(chunk);
    }
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
    return xml ? raw : JSON.parse(raw);
  } catch {
    return null; // Responses and client errors may contain private diagnostics.
  }
}

export async function observe(target, request = fetch, execute = spawnSync) {
  if (!validTarget(target)) throw new Error('Invalid public deployment record');
  let run;
  try {
    const proc = execute('gh', [
      'run', 'view', String(target.pagesRun), '--repo', 'VaultSparkStudios/VaultSparkStudios.github.io',
      '--json', 'databaseId,headSha,headBranch,event,workflowName,displayTitle,status,conclusion,attempt,jobs'
    ], { encoding: 'utf8', timeout: 20000, maxBuffer: 2_000_000, stdio: ['ignore', 'pipe', 'pipe'] });
    if (proc.status === 0) run = JSON.parse(proc.stdout);
  } catch { /* Keep reporting independent public observations. */ }
  const snapshots = await Promise.all(Object.entries(hosts).map(async ([key, origin]) => {
    const [build, proof, map] = await Promise.all([
      readPublic(origin + '/api/build-sha.json', false, request),
      readPublic(origin + '/api/release-proof.json', false, request),
      readPublic(origin + '/sitemap.xml', true, request)
    ]);
    return [key, { build, proof, map }];
  }));
  return summarize(target, run, Object.fromEntries(snapshots));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length === 3 && process.argv[2] === '--live') {
    try {
      const status = JSON.parse(readFileSync(new URL('../context/PROJECT_STATUS.json', import.meta.url), 'utf8'));
      const report = await observe(status.lastPublicDeployment);
      console.log(JSON.stringify({ observedAt: new Date().toISOString(), ...report }, null, 2));
      process.exitCode = { consistent: 0, attention: 1, unknown: 2 }[report.observation];
    } catch {
      console.error('Unable to inspect the recorded public deployment.');
      process.exitCode = 2;
    }
  } else {
    console.log('Usage: node scripts/release-status.mjs --live (read-only, no sign-in or release actions)');
    if (process.argv.length !== 3 || process.argv[2] !== '--help') process.exitCode = 2;
  }
}
