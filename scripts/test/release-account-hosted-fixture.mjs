// Offline exercise of the hosted before/after steps using the broker's own
// deployment fixture. No production dependency injection or credential access.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { compileFunction } from 'node:vm';
import { buildShaPayload } from '../generate-build-sha.mjs';
import { checkAnonymousAccess, checkPublishedSite } from '../release-account-check.mjs';
import {
  REPOSITORY, isHash, positiveInteger, requireFact as need, sha256
} from '../lib/isolated-staging-contract.mjs';
import {
  admitProductionPhaseRequest, assertProductionPostflightContext, productionPostflightAuthorization,
  validateWorkerUploadRecord
} from '../lib/isolated-staging-evidence.mjs';
import {
  activePagesRun, ATTENDED_TITLE, PUBLIC_TITLE, requireRoutineScope, verifyRoutineContent
} from '../lib/release-account-scope.mjs';

export const offlineInputs = [{ file: 'login.html', bytes: 4, sha256: sha256('test') }];
const text = readFileSync(new URL('../release-account-check.mjs', import.meta.url), 'utf8');
const segment = (first, last) => {
  const start = text.indexOf(first), end = text.indexOf(last, start);
  assert(start >= 0 && end > start);
  return text.slice(start, end);
};
// Run the actual decision functions with offline transport, distribution and
// filesystem adapters. Leave request admission and its sealed context intact.
const steps = segment('const association =', 'async function admission()') +
  segment('async function compareScope(', 'if (process.argv[1]') +
  '\nreturn { hosted, beforePublication, verifyUnchanged };';

const markerFile = 'api/build-sha.json', proofFile = 'api/release-proof.json';
const prior = 'd'.repeat(40), pinFile = 'config/desk-compiled-reports.json';
const origins = ['12345678', 'abcdef12'].map(id => 'https://' + id + '.vaultsparkstudios-website.pages.dev');
const response = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' }
});

function simulation(fixture, frozen, installationHash, fault) {
  const f = fixture({ sameWorker: fault !== 'worker-changed' });
  const candidate = frozen.sourceCommit;
  const priorPages = {
    pagesDeploymentId: '22222222-2222-4222-8222-222222222222',
    pagesDeploymentUrl: origins[0], pagesMetadataSha256: 'c'.repeat(64), observedSourceCommit: prior
  };
  const { pagesDeploymentId, pagesDeploymentUrl, pagesMetadataSha256 } = f.prodRequest.productionDeployment;
  const state = { outputs: [], summaries: [], reads: [], checks: [], logged: [], current: 0, worker: 0 };
  const env = {
    GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: REPOSITORY, GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_SHA: candidate, GITHUB_RUN_ID: '12', GITHUB_RUN_ATTEMPT: '2', ATTEND_ACCOUNTS: 'false',
    WORKER_UPLOAD_DEPLOYMENT_ID: '4', WORKER_UPLOAD_PAYLOAD_SHA256: f.workerHash,
    REQUEST_DEPLOYMENT_ID: '7', REQUEST_PAYLOAD_SHA256: f.prodRequestHash,
    GITHUB_OUTPUT: 'output', GITHUB_STEP_SUMMARY: 'summary'
  };
  const api = async (method, path) => {
    assert.equal(method, 'GET');
    const record = await f.api(method, path);
    if (path === '/actions/runs/11') return { ...record, status: 'completed', conclusion: fault === 'worker-run' ? 'failure' : 'success' };
    if (path === '/actions/runs/12') return {
      ...record, name: PUBLIC_TITLE, display_title: fault === 'attended' ? ATTENDED_TITLE : PUBLIC_TITLE,
      repository: { full_name: REPOSITORY }, head_repository: { full_name: REPOSITORY },
      head_branch: 'release-s438-website-' + candidate.slice(0, 7), status: 'in_progress'
    };
    return record;
  };
  const documents = sha => ({
    [markerFile]: buildShaPayload(sha),
    [proofFile]: { publicSafe: true, releaseState: 'hold', build: { sha } },
    'api/identity-migration-receipt.json': {}, 'api/promotion-receipt.json': {},
    'api/candidate-artifact-manifest.json': {}, 'api/release-dependencies.json': {},
    'api/status-proof.json': {}, 'data/stats-surface.json': {}, 'stats.json': {}
  });
  const before = documents(prior), after = documents(candidate);
  const files = Object.fromEntries(Object.entries(before).map(([file, value]) => {
    const body = Buffer.from(JSON.stringify(value));
    return [file, { bytes: body.length, sha256: sha256(body) }];
  }));
  const pin = { source: prior, origin: origins[0], files, pagesRun: 1, requestId: 2,
    inventorySha256: 'b'.repeat(64), requestSha256: 'c'.repeat(64) };
  if (fault === 'previous-build') before[markerFile] = after[markerFile];
  if (fault === 'current-build') after[markerFile] = before[markerFile];
  if (fault === 'receipt') after['api/promotion-receipt.json'] = { ready: true };
  if (fault === 'accepted') after[proofFile].productionPostflight = {};
  const json = file => file === pinFile ? pin : {};
  const bytes = async (origin, file) => {
    assert(origins.includes(origin));
    return Buffer.from(JSON.stringify((origin === origins[0] ? before : after)[file]));
  };
  const anonymous = (url, init) => {
    assert.equal(init.credentials, 'omit');
    state.checks.push(url);
    if (fault === 'challenge' && state.checks.length === 3) return response({}, 403);
    if (url.endsWith('/session')) return response({ ok: false, code: 'not_authenticated' }, fault === 'session' ? 200 : 401);
    return response({ ok: true, identity: null });
  };
  const adapters = {
    fs: { appendFileSync(path, value) {
      assert(['output', 'summary'].includes(path));
      (path === 'output' ? state.outputs : state.summaries).push(value);
    } },
    process: { env }, console: { log: value => state.logged.push(JSON.parse(value)) },
    REPOSITORY, positiveInteger, isHash, sha256, need, isDeepStrictEqual, buildShaPayload, root: '.',
    activePagesRun, PUBLIC_TITLE, requireRoutineScope, verifyRoutineContent,
    validateWorkerUploadRecord, admitProductionPhaseRequest, productionPostflightAuthorization,
    assertProductionPostflightContext: context => assertProductionPostflightContext(context,
      fault === 'expired' ? context.request.deadlineEpochMs : Date.now()),
    verifyFrozenSource: () => frozen, pinFile, markerFile, proofFile, json, bytes, fetch: assert.fail,
    admission: async () => ({ ...functions.hosted(), api, policy: f.policy, installationId: 1,
      installationHash, baseHistoryText: '' }),
    git: (mode, spec) => {
      assert.equal(mode, 'show');
      assert(spec.startsWith(candidate + ':'));
      return JSON.stringify(json(spec.slice(41)));
    },
    changedFiles: () => [fault === 'config' ? '.github/workflows/pages-deploy.yml' : 'api/uptime.json'],
    checkPublishedSite: (pages, source) => checkPublishedSite(pages, source, url =>
      response(before[new URL(url).pathname.slice(1)])),
    productionSourceInventory: (_, sha) => fault === 'inputs' && sha === candidate ? [] : structuredClone(offlineInputs),
    servedInventory: () => fault === 'inventory' ? [] : offlineInputs,
    readProductionPages: sha => {
      if (sha === null) return fault === 'prior-pointer' ? { ...priorPages, observedSourceCommit: candidate } : priorPages;
      assert.equal(sha, candidate);
      state.current++;
      return { pagesDeploymentId, pagesDeploymentUrl, pagesMetadataSha256:
        fault === 'pages-drift' && state.current === 2 ? '0'.repeat(64) : pagesMetadataSha256 };
    },
    readProductionWorker: current => {
      assert.equal(current.sourceCommit, candidate);
      if (++state.worker === 2 && fault === 'worker-drift') throw Error('worker-drift');
    },
    readProductionInventory: (inputs, { immutableOrigin }) => {
      state.reads.push(immutableOrigin);
      return { authInputClosureSha256: fault === 'digest' ? '0'.repeat(64) : sha256(JSON.stringify(inputs)) };
    },
    checkAnonymousAccess: () => checkAnonymousAccess(anonymous)
  };
  const functions = compileFunction(steps,
    Object.keys(adapters))(...Object.values(adapters));
  const run = async () => {
    if (fault === 'selected') env.ATTEND_ACCOUNTS = 'true';
    await functions.beforePublication();
    assert.equal(state.outputs.length, 1);
    assert.match(state.outputs[0], /^prior=[a-f0-9]{64}\n$/);
    env.PRIOR_PAGES = fault === 'prior-digest' ? '0'.repeat(64) : state.outputs[0].slice(6).trim();
    if (fault === 'request') env.REQUEST_PAYLOAD_SHA256 = '0'.repeat(64);
    await functions.verifyUnchanged();
  };
  return { run, state };
}

export async function exerciseAccountContinuity(fixture, frozen, installationHash) {
  const simulationFor = fault => simulation(fixture, frozen, installationHash, fault);
  const { run, state } = simulationFor(null);
  await run();
  assert.deepEqual(state.reads, origins);
  assert.equal(state.worker, 2);
  assert.equal(state.current, 2);
  assert.equal(state.checks.length, 4);
  assert.equal(state.logged.length, 1);
  assert.equal(state.summaries.length, 1);
  assert.equal(state.logged[0].automatedChecks, 'passed');
  assert.equal(state.logged[0].productionNativePending, true);
  assert.equal(state.logged[0].fullReleaseAccepted, false);
  const blockedBeforePublication = ['config', 'selected', 'worker-changed', 'inputs', 'prior-pointer', 'previous-build',
    'worker-run', 'attended'];
  for (const fault of [...blockedBeforePublication, 'prior-digest', 'request', 'inventory',
    'challenge', 'session', 'current-build', 'receipt', 'accepted', 'digest', 'pages-drift', 'worker-drift', 'expired']) {
    const failed = simulationFor(fault);
    await assert.rejects(failed.run, undefined, fault);
    if (blockedBeforePublication.includes(fault)) assert.deepEqual(failed.state.outputs, [], fault);
    assert.deepEqual(failed.state.summaries, [], fault);
    assert.deepEqual(failed.state.logged, [], fault);
  }
}
