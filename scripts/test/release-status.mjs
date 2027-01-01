// Deterministic release-status checks. No network, browser, credentials or subprocess.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addresses, observe, summarize } from '../release-status.mjs';
import { buildShaPayload } from '../generate-build-sha.mjs';
import { assertHeldDelivery, ATTENDED_TITLE, AUTOMATED_STEP, PUBLIC_TITLE } from '../lib/release-account-scope.mjs';

const candidate = 'a'.repeat(40);
const other = 'b'.repeat(40);
const target = { session: 4, pagesRun: 3, candidate };
const xml = rows => '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows.map(path =>
    '<url><loc>https://vaultsparkstudios.com/' + path + '</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>'
  ).join('\n') + '\n</urlset>';
function fixture() {
  const steps = [
    'Deploy to Cloudflare Pages',
    'Request actual production native postflight',
    'Receive actual production native postflight',
    'Apply exact production observation metadata',
    'Publish exact production observation metadata',
    'Verify actual production metadata finalization'
  ].map((name, n) => ({ name, number: 10 + n, status: 'completed', conclusion: 'success' }));
  const job = { name: 'deploy', status: 'completed', conclusion: 'success', steps };
  const run = {
    databaseId: 3, headSha: candidate, headBranch: 'release-s4-website-aaaaaaa', attempt: 1,
    workflowName: 'Cloudflare Pages Deploy', event: 'workflow_dispatch', status: 'completed',
    conclusion: 'success', jobs: [job]
  };
  const host = () => ({
    build: { ...buildShaPayload(candidate), baselineSha: candidate, contentLaneHead: other },
    proof: { build: { sha: candidate }, releaseState: 'ready' },
    map: xml(['', 'news/'])
  });
  const prod = host(), stage = host();
  return { run, job, steps, prod, stage, report: () => summarize(target, run, { production: prod, staging: stage }) };
}

test('matching independent observations are advisory only, even with later News', () => {
  const f = fixture();
  f.prod.map = xml(['news/', '']);
  assert.equal(f.report().observation, 'consistent');
  assert.equal(f.report().advisoryOnly, true);
  assert.equal(f.report().pages.accountResult, 'received');
  assert.equal(f.report().pages.metadataFinalized, true);
});

test('a real full build declares no overlay, but missing News fields supply no evidence', () => {
  const f = fixture();
  f.prod.build = buildShaPayload(candidate);
  f.stage.build = buildShaPayload(candidate);
  assert.equal(f.report().observation, 'consistent');
  assert.equal(f.report().production.news, 'no-overlay');
  f.prod.build = { ...buildShaPayload(candidate), deployedBy: 'pages-deploy-content-hotfix', baselineSha: candidate };
  assert.equal(f.report().production.news, null);
  assert.equal(f.report().observation, 'unknown');
  for (const key of ['baselineSha', 'contentLaneHead', 'schemaVersion']) {
    f.prod.build = buildShaPayload(candidate);
    delete f.prod.build[key];
    assert.equal(f.report().observation, 'unknown');
    assert.equal(f.report().production.news, null);
  }
});

test('published with incomplete receipt, skipped finalization and stale hold', () => {
  const f = fixture();
  f.run.conclusion = f.job.conclusion = f.steps[2].conclusion = 'failure';
  for (const step of f.steps.slice(3)) step.conclusion = 'skipped';
  f.prod.proof = { build: { sha: other }, releaseState: 'hold' };
  const r = f.report();
  assert.equal(r.observation, 'attention');
  assert.equal(r.pages.published, true);
  assert.equal(r.pages.accountResult, 'incomplete');
  assert.equal(r.pages.metadataFinalized, false);
  assert.equal(r.production.matchesCandidate, true);
  assert.ok(r.issues.includes('production-report-version-mismatch'));
  assert.ok(r.issues.includes('production-report-hold'));
});

test('a public stamp alone cannot prove publishing or a received account result', () => {
  const f = fixture();
  f.steps[0].conclusion = 'failure';
  assert.equal(f.report().pages.published, false);
  assert.equal(f.report().pages.accountResult, 'incomplete');
  f.steps[0].conclusion = 'success';
  for (const step of f.steps.slice(1)) step.conclusion = 'skipped';
  assert.equal(f.report().pages.accountResult, 'skipped');
  assert.equal(f.report().observation, 'attention');
});

test('final metadata requires every step after the account result', () => {
  for (const i of [3, 4, 5]) {
    const f = fixture();
    f.steps[i].conclusion = 'skipped';
    assert.equal(f.report().pages.accountResult, 'received');
    assert.equal(f.report().pages.metadataFinalized, false);
    assert.equal(f.report().observation, 'attention');
  }
});

test('missing, duplicated, out-of-order, unfinished and wrong-run evidence stays unknown', () => {
  for (const edit of [
    f => f.steps.splice(2, 1), f => f.steps.push(f.steps[4]), f => { f.steps[2].number = 3; },
    f => { f.steps[1].status = 'in_progress'; }, f => { f.job.conclusion = 'failure'; },
    f => { f.run.headSha = other; }, f => { f.run.databaseId++; }, f => { f.run.event = 'push'; },
    f => { f.run.headBranch = 'main'; }, f => { f.run.workflowName = 'Another workflow'; },
    f => { f.run.status = 'queued'; }, f => { f.run.jobs.push(f.job); }
  ]) {
    const f = fixture();
    edit(f);
    assert.equal(f.report().observation, 'unknown');
    assert.equal(f.report().pages, null);
  }
});

test('application, report and editorial revision mismatches are distinct', () => {
  const f = fixture();
  f.stage.build = { ...buildShaPayload(other), baselineSha: other, contentLaneHead: candidate };
  f.prod.proof.releaseState = 'hold';
  assert.deepEqual(f.report().issues, [
    'production-report-hold', 'staging-different-application', 'staging-report-version-mismatch', 'news-versions-differ'
  ]);
  f.prod.build.baselineSha = other;
  f.stage.build.contentLaneHead = 'partial';
  f.stage.proof.releaseState = 'unrecognized';
  assert.equal(f.report().observation, 'unknown');
  assert.equal(f.report().production.application, candidate);
  assert.equal(f.report().production.news, null);
  assert.equal(f.report().staging.news, null);
  assert.equal(f.report().staging.reportState, null);
});

test('equal counts with a substitution still flag both differences without listing paths', () => {
  const f = fixture();
  f.stage.map = xml(['', 'unannounced/']);
  const r = f.report();
  assert.deepEqual(r.sitemap, { production: 2, staging: 2, onlyProduction: 1, onlyStaging: 1 });
  assert.deepEqual(r.issues, ['page-lists-differ']);
  assert.ok(!JSON.stringify(r).includes('unannounced'));
});

test('invalid or empty sitemaps never count as equal', () => {
  for (const bad of [
    '', xml([]), xml(['', '']), xml(['../']), xml(['']).slice(0, -2), '<html></html>',
    xml(['']).replace('vaultsparkstudios.com', 'elsewhere.test'), xml(['']).replace('</url>', ''),
    xml(['']).replace('</url>', '<loc>https://vaultsparkstudios.com/</loc></url>')
  ]) {
    assert.equal(addresses(bad), null);
    const f = fixture();
    f.prod.map = f.stage.map = bad;
    assert.equal(f.report().observation, 'unknown');
    assert.equal(f.report().sitemap.onlyStaging, null);
  }
});

function publicDelivery() {
  const f = fixture();
  f.run.displayTitle = PUBLIC_TITLE;
  const check = { name: AUTOMATED_STEP, number: 12, status: 'completed', conclusion: 'success' };
  for (const step of f.steps.slice(2)) { step.number++; step.conclusion = 'skipped'; }
  f.steps.splice(2, 0, check);
  for (const site of [f.prod, f.stage]) site.proof.releaseState = 'hold';
  return f;
}

test('positive automated verification leaves the private account result pending', () => {
  const r = publicDelivery().report();
  assert.equal(r.observation, 'attention');
  assert.equal(r.pages.accountResult, 'deferred');
  assert.equal(r.pages.metadataFinalized, false);
  assert.equal(r.pages.onlyAccountStepFailed, false);
  assert(r.issues.includes('account-result-deferred'));
  assert.doesNotThrow(() => assertHeldDelivery(r));
});

test('an attended check still requires the real receiver and all three metadata steps', () => {
  const f = publicDelivery();
  f.run.displayTitle = ATTENDED_TITLE;
  f.steps[2].conclusion = 'skipped';
  for (const step of f.steps.slice(3)) step.conclusion = 'success';
  for (const site of [f.prod, f.stage]) site.proof.releaseState = 'ready';
  const r = f.report();
  assert.equal(r.observation, 'consistent');
  assert.equal(r.pages.accountResult, 'received');
  assert.equal(r.pages.metadataFinalized, true);
  assert.throws(() => assertHeldDelivery(r));
});

test('an ambiguous, missing or contradicted decision never counts as automated verification', () => {
  for (const change of [
    f => f.steps.splice(2, 1), f => f.steps.push(f.steps[2]),
    f => { f.steps[2].number = 10; }, f => { f.steps[2].status = 'in_progress'; },
    f => { f.steps[2].conclusion = 'failure'; }, f => { f.steps[2].conclusion = 'skipped'; },
    f => { f.steps[3].conclusion = 'success'; }, f => { f.steps[4].conclusion = 'success'; },
    f => { f.run.displayTitle = ATTENDED_TITLE; }, f => { f.steps[1].conclusion = 'skipped'; },
    f => { f.run.conclusion = f.job.conclusion = 'failure'; },
    f => { f.stage.map = xml(['', 'different/']); }, f => { f.prod.proof.build.sha = other; },
    f => { f.stage.build.contentLaneHead = candidate; }, f => { f.prod.proof.releaseState = 'ready'; }
  ]) {
    const f = publicDelivery();
    change(f);
    assert.throws(() => assertHeldDelivery(f.report()));
  }
});

test('a prior failed receipt can be inspected separately only when no other step failed', () => {
  const f = publicDelivery();
  f.steps.splice(2, 1);
  f.run.conclusion = f.job.conclusion = f.steps[2].conclusion = 'failure';
  const failed = f.report();
  assert.equal(failed.pages.onlyAccountStepFailed, true);
  assert.equal(failed.pages.accountResult, 'incomplete');
  assert.equal(failed.pages.conclusion, 'failure');
  assert.doesNotThrow(() => assertHeldDelivery(failed));
  f.steps.push({ name: 'Another check', number: 19, status: 'completed', conclusion: 'failure' });
  assert.throws(() => assertHeldDelivery(f.report()));
});

test('invalid targets stop before any access', async () => {
  let called = false;
  const unexpected = () => { called = true; };
  for (const override of [{ pagesRun: '--help' }, { session: 0 }, { candidate: 'a'.repeat(7) }]) {
    await assert.rejects(observe({ ...target, ...override }, unexpected, unexpected), /Invalid/);
  }
  assert.equal(called, false);
});

test('only a pinned run view and six fixed public reads, without redirects', async () => {
  const f = fixture(), requests = [];
  const r = await observe(target, async (url, options) => {
    requests.push({ url, options });
    const key = url.endsWith('.xml') ? 'map' : url.endsWith('build-sha.json') ? 'build' : 'proof';
    return new Response(key === 'map' ? f.prod.map : JSON.stringify(f.prod[key]), {
      headers: { 'Content-Type': key === 'map' ? 'text/xml; charset=utf-8' : 'application/json' }
    });
  }, (cmd, args) => {
    assert.equal(cmd, 'gh');
    assert.deepEqual(args.slice(0, 6), ['run', 'view', '3', '--repo', 'VaultSparkStudios/VaultSparkStudios.github.io', '--json']);
    return { status: 0, stdout: JSON.stringify(f.run) };
  });
  assert.equal(r.observation, 'consistent');
  assert.equal(requests.length, 6);
  assert.equal(new Set(requests.map(x => x.url)).size, 6);
  for (const { url, options } of requests) {
    assert.match(url, /^https:\/\/(?:website\.staging\.)?vaultsparkstudios\.com\/(?:sitemap\.xml|api\/(?:release-proof|build-sha)\.json)$/);
    assert.equal(options.redirect, 'error');
    assert.equal(options.method ?? 'GET', 'GET');
    assert.ok(options.signal);
  }
});

test('unavailable clients, redirects, oversized responses and HTML errors remain private', async () => {
  for (const reply of [
    () => { throw new Error('private-error'); }, () => new Response('private-error', { status: 302 }),
    () => new Response('<h1>private-error</h1>'),
    () => new Response(' '.repeat(128001) + '{}', { headers: { 'content-type': 'application/json' } })
  ]) {
    const r = await observe(target, reply, () => ({ status: 1, stderr: 'private-error' }));
    assert.equal(r.observation, 'unknown');
    assert.equal(r.production.application, null);
    assert.ok(!JSON.stringify(r).includes('private-error'));
  }
});
