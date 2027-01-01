// Synthetic checks only. No provider, browser or authenticated actions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildShaPayload } from '../generate-build-sha.mjs';
import { REPOSITORY, sha256 } from '../lib/isolated-staging-contract.mjs';
import {
  ATTENDED_TITLE, AUTOMATED_STEP, PUBLIC_TITLE, requireRoutineScope, routinePath, verifyRoutineContent
} from '../lib/release-account-scope.mjs';
import { assertAttendance, checkAnonymousAccess, checkPublishedSite } from '../release-account-check.mjs';

const previous = '1'.repeat(40), candidate = '2'.repeat(40);
const priorWorker = { workerBundleSha256: 'a'.repeat(64), workerMetadataSha256: 'b'.repeat(64) };
const priorInputs = [{ file: 'login.html', bytes: 100, sha256: 'c'.repeat(64) }];
const scope = {
  action: 'promote', previous, candidate, files: ['api/news-desk-feed.json', 'assets/og/banner.png'],
  priorWorker, currentWorker: { ...priorWorker }, priorInputs, currentInputs: structuredClone(priorInputs)
};

test('unchanged protected inputs allow a routine comparison, never authorization', () => {
  assert.equal(requireRoutineScope(scope), undefined);
  for (const file of [
    'sitemap.xml', 'api/news-desk-search-2026-12.json', 'data/stats-surface.json',
    'api/news-desk-feed.json', 'tests/something.unit.spec.mjs', 'docs/RELEASE_STATUS.md',
    'data/news-desk/days/2026-12-31.json', 'context/LATEST_HANDOFF.md'
  ]) assert.equal(routinePath(file), true, file);
});

test('a change on either side of an access boundary requires separate verification', () => {
  for (const path of [
    'auth/callback.html', 'login.html', 'membership/index.html', 'vault-member/index.html',
    'investor-portal/admin/index.html', 'investor-portal/updates/index.html', 'invite/index.html',
    'supabase/migrations/001.sql', '_headers', '_redirects', 'sw.js', 'cloudflare/wrangler.toml',
    'api/identity-migration-receipt.json', 'api/auth/me.json', 'api/promotion-receipt.json',
    'config/isolated-staging-admission.json', '.well-known/openid-configuration',
    'assets/identity.shell-1122334455.js', 'assets/anything.js', 'scripts/verify-provider-journey.mjs',
    '.github/workflows/pages-deploy.yml', 'context/PRODUCTION_PROMOTION.json', 'package-lock.json',
    'functions/auth.js', 'unknown/file.bin', 'new/private/index.html', 'news/../login.html',
    'news/2026-12-31/new-article/index.html', 'news/index.html', 'index.html', 'api/index.html',
    'news/index.HTML', 'api/client-config.json', 'api/news-desk-client.json', 'api/NEWS-DESK.JSON',
    'api/unknown.json', 'Auth/new.html', 'api/News-Desk-SignIn.json', 'docs/visual-proof/new.html',
    'assets/og/widget.svg', 'tests/staging-release.spec.js', 'docs/surprise.js',
    'news//index.html', '/news/index.html', 'news\\index.html', '', 'news/\u0000file'
  ]) {
    for (const files of [[path, ...scope.files], [...scope.files, path]]) {
      assert.throws(() => requireRoutineScope({ ...scope, files }), /protected-or-unknown/, path);
    }
  }
});

test('prior News delivery is mandatory and locks the whole page including scripts and form targets', () => {
  const file = 'news/index.html';
  const original = Buffer.from('<h1>The Desk</h1><form action="/search"></form>');
  const row = { path: file, sha256: sha256(original), bytes: original.length,
    sourceSha256: sha256(original), sourceBytes: original.length };
  const check = (leaves, page) => {
    const files = [file, ...scope.files];
    const verifiedContent = verifyRoutineContent(files, leaves, assert.fail, () => page);
    requireRoutineScope({ ...scope, files, verifiedContent });
  };
  check([row], original);
  for (const leaves of [[], [{ ...row, path: 'index.html' }], [{ ...row, sourceSha256: sha256('other') }],
    [{ ...row, bytes: 1 }]]) assert.throws(() => check(leaves, original));
  for (const edit of [original + '<script>alert(1)</script>', String(original).replace('search', 'signin')]) {
    assert.throws(() => check([row], Buffer.from(edit)), /markup-changed/);
  }
});

test('only the two live publication dates may change on the API index', () => {
  const tag = '<p class="api-publication-date">Latest item: <time datetime="2026-12-30T00:00:00.000Z">2026-12-30 UTC</time></p>';
  const original = '<main>' + tag.repeat(4) + '</main>';
  const updated = original.replace(tag, tag.replaceAll('12-30', '12-31'));
  const file = 'api/index.html';
  const check = html => verifyRoutineContent([file], [], () => Buffer.from(original), () => Buffer.from(html));
  assert(check(updated).has(file));
  for (const value of [updated + '<script></script>', updated.replace('<main>', '<form action="/login">'),
    updated.replace('12-31 UTC', '01-01 UTC'), updated.replaceAll('12-30', '01-01'),
    updated.replace(tag, ''), updated.replaceAll('12-31', '13-31')]) assert.throws(() => check(value));
});

test('launch, unmeasured scope, application retries, Worker drift and even one byte of input drift fail', () => {
  for (const delta of [
    { action: 'launch' }, { action: undefined }, { candidate: previous }, { previous: 'HEAD' },
    { files: [] }, { files: null }, { currentInputs: [] }, { priorInputs: [], currentInputs: [] },
    { currentInputs: [{ ...priorInputs[0], bytes: 99 }] },
    { currentInputs: [{ ...priorInputs[0], sha256: 'd'.repeat(64) }] },
    { currentWorker: { ...priorWorker, workerMetadataSha256: 'd'.repeat(64) } },
    { priorWorker: { ...priorWorker, workerBundleSha256: 'd'.repeat(64) } },
    { priorWorker: {}, currentWorker: {} }
  ]) assert.throws(() => requireRoutineScope({ ...scope, ...delta }));
});

test('a production request alone can never open a personal sign-in window', () => {
  const request = { workflowRunId: 123, workflowRunAttempt: 2, sourceCommit: candidate };
  const run = { id: 123, run_attempt: 2, head_sha: candidate, path: '.github/workflows/pages-deploy.yml',
    name: PUBLIC_TITLE, repository: { full_name: REPOSITORY }, head_repository: { full_name: REPOSITORY },
    head_branch: 'release-s438-website-' + candidate.slice(0, 7),
    event: 'workflow_dispatch', status: 'in_progress', display_title: ATTENDED_TITLE };
  const manual = 'existing-authorized-manual-totp';
  for (const mode of [manual, 'existing-authorized-manual-passkey']) assert.doesNotThrow(() => assertAttendance(run, request, mode));
  for (const mode of [undefined, '', 'existing-authorized-actor', 'manual', true]) {
    assert.throws(() => assertAttendance(run, request, mode), /attendance/);
  }
  for (const delta of [
    { display_title: PUBLIC_TITLE }, { display_title: undefined }, { display_title: 'Desk content ' + ATTENDED_TITLE },
    { path: 'other' }, { head_sha: previous }, { run_attempt: 1 }, { status: 'completed' },
    { event: 'push' }, { id: 124 }, { head_branch: 'main' }, { head_branch: 'release-s438-website-aaaaaaa' },
    { name: 'other' }, { repository: {} }, { head_repository: { full_name: 'another/repo' } }
  ]) assert.throws(() => assertAttendance({ ...run, ...delta }, request, manual), /attendance/);
});

function response(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', ...headers } });
}

test('automated access checks never accept a challenge or an active session', async () => {
  const calls = [];
  const endpoints = (url, init) => {
    calls.push(url);
    assert.equal(init.credentials, 'omit');
    assert.equal(init.redirect, 'error');
    assert.equal(init.cache, 'no-store');
    assert.equal(init.headers, undefined);
    assert.equal(init.body, undefined);
    return url.endsWith('/me') ? response({ ok: true, identity: null }) : response({ ok: false, code: 'not_authenticated' }, 401);
  };
  await checkAnonymousAccess(endpoints);
  assert.deepEqual(calls, ['website.staging.vaultsparkstudios.com', 'vaultsparkstudios.com']
    .flatMap(host => ['me', 'session'].map(name => 'https://' + host + '/api/auth/' + name)));
  for (const bad of [
    () => response({ ok: true, identity: {} }), () => response({ ok: true }), () => response({}, 403),
    () => response({ ok: true, identity: null }, 200, { 'cf-mitigated': 'challenge' }),
    () => response('x'.repeat(33000)), () => response({}, 302)
  ]) await assert.rejects(() => checkAnonymousAccess(bad));
  for (const status of [200, 302, 401, 403, 500]) {
    await assert.rejects(() => checkAnonymousAccess((url, init) => url.endsWith('/session')
      ? response({}, status) : endpoints(url, init)), /must-be-denied/);
  }
  for (const headers of [{ 'cf-mitigated': 'challenge' }, { 'content-type': 'text/html' }]) {
    await assert.rejects(() => checkAnonymousAccess((url, init) => url.endsWith('/session')
      ? response({ ok: false, code: 'not_authenticated' }, 401, headers) : endpoints(url, init)), /must-be-denied/);
  }
});

function publication() {
  const origin = 'https://cafefeed.vaultsparkstudios-website.pages.dev';
  const marker = buildShaPayload(previous);
  const proof = { publicSafe: true, releaseState: 'hold', build: { sha: previous } };
  const bodies = {
    'api/build-sha.json': marker, 'api/release-proof.json': proof,
    'api/identity-migration-receipt.json': {}, 'api/promotion-receipt.json': {},
    'api/candidate-artifact-manifest.json': {}, 'api/release-dependencies.json': {},
    'api/status-proof.json': {}, 'data/stats-surface.json': {}, 'stats.json': {}
  };
  const files = Object.fromEntries(Object.entries(bodies).map(([file, value]) => {
    const data = Buffer.from(JSON.stringify(value));
    return [file, { bytes: data.length, sha256: sha256(data) }];
  }));
  const pin = { origin, source: previous, requestId: 1, requestSha256: 'd'.repeat(64),
    pagesRun: 11, inventorySha256: 'e'.repeat(64), files };
  const pages = { pagesDeploymentUrl: origin, observedSourceCommit: previous };
  const read = url => response(bodies[new URL(url).pathname.slice(1)]);
  return { marker, proof, bodies, pin, pages, read, check: () => checkPublishedSite(pages, pin, read) };
}

test('a full prior deployment needs its exact origin, complete stamp, hold and both protected records', async () => {
  assert.deepEqual(await publication().check(), { edition: 'no-overlay', leaves: [] });
  for (const edit of [
    f => { f.pages.observedSourceCommit = candidate; },
    f => { f.pages.pagesDeploymentUrl = 'https://vaultsparkstudios-website.pages.dev'; },
    f => { f.pages.pagesDeploymentUrl = 'https://abcdef12.vaultsparkstudios-website.pages.dev'; },
    f => { f.marker.sha = candidate; }, f => { delete f.marker.baselineSha; },
    f => { f.proof.releaseState = 'ready'; }, f => { f.proof.productionPostflight = {}; },
    f => { f.bodies['api/identity-migration-receipt.json'].state = 'verified'; },
    f => { f.bodies['api/promotion-receipt.json'].state = 'ready'; },
    f => { delete f.pin.files['stats.json']; }
  ]) {
    const f = publication();
    edit(f);
    await assert.rejects(f.check);
  }
});

test('no redirect, foreign origin, challenge or ambiguous overlay can establish the prior application', async () => {
  const f = publication();
  for (const url of ['https://example.com', f.pin.origin + '/other', f.pin.origin + '.example.com']) {
    let called = false;
    await assert.rejects(() => checkPublishedSite({ ...f.pages, pagesDeploymentUrl: url }, f.pin,
      () => { called = true; }), /pages-association/);
    assert.equal(called, false);
  }
  for (const status of [301, 403, 503]) await assert.rejects(() => checkPublishedSite(f.pages, f.pin,
    () => response({}, status)), /unavailable/);
  f.marker.deployedBy = 'pages-deploy-content-hotfix';
  await assert.rejects(f.check, /unsupported-prior-overlay/);
  Object.assign(f.marker, { deployedBy: 'pages-deploy-content-lane', baselineSha: previous,
    contentLaneHead: candidate, contentLaneVariant: { kind: 'desk-baseline-shell-variant-v1',
      role: 'production', sourceCommit: candidate } });
  await assert.rejects(f.check, /unsupported-prior-overlay/);
  f.pages.observedSourceCommit = candidate;
  f.bodies['api/content-deploy-receipt.json'] = { contentVerdict: 'prepared-exact' };
  await assert.rejects(f.check, /desk-delivery-unverified/);
});

test('the personal observer and the three finalization steps stay behind separate gates', () => {
  const text = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const workflow = text('.github/workflows/pages-deploy.yml');
  const steps = workflow.split('\n      - name: ');
  const at = name => steps.findIndex(s => s.startsWith(name + '\n'));
  const indices = [
    'Revalidate isolated staging immediately before promotion', 'Deploy to Cloudflare Pages',
    'Request actual production native postflight', AUTOMATED_STEP,
    'Receive actual production native postflight', 'Apply exact production observation metadata',
    'Publish exact production observation metadata', 'Verify actual production metadata finalization'
  ].map(at);
  assert(indices.every((n, i) => n > 0 && (!i || n > indices[i - 1])));
  assert.match(workflow, /attend_production_accounts:\n[^\n]*\n\s*required: false\n\s*default: false\n\s*type: boolean/);
  assert(workflow.includes("inputs.confirm_production && inputs.attend_production_accounts && '" + ATTENDED_TITLE + "'"));
  assert(steps[indices[0]].includes('--before-publication'));
  const check = steps[indices[3]];
  for (const term of ['--verify-unchanged', "production-postflight-request.outcome == 'success'",
    'inputs.attend_production_accounts == false', 'steps.revalidate-stage.outputs.prior']) assert(check.includes(term));
  assert(!check.includes('continue-on-error'));
  assert(steps[indices[4]].includes("steps.account-continuity.outcome == 'skipped'"));
  assert(steps[indices[4]].includes('inputs.attend_production_accounts == true'));
  for (const i of indices.slice(5)) assert(steps[i].includes("steps.production-postflight.outcome == 'success'"));
  const broker = text('scripts/isolated-staging-evidence.mjs');
  const guard = broker.indexOf("assertAttendance(await api('GET','/actions/runs/'+request.workflowRunId),request,flags['actor-ready'])");
  assert(guard > 0 && guard < broker.indexOf('await invokeProductionPostflight('));
});
