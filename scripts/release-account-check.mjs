#!/usr/bin/env node
// @verification-scope release
// Read-only verification. No browser, sign-in, deployment or metadata writer.
// Local checks report live delivery. Only the hosted job can decide to finish
// without collecting an attended receipt, after a fresh signed request.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { execFileSync } from './lib/safe-spawn.mjs';
import { BUILD_SHA_SCHEMA_VERSION, buildShaPayload } from './generate-build-sha.mjs';
import { observe } from './release-status.mjs';
import {
  activePagesRun, assertHeldDelivery, PUBLIC_TITLE, requireRoutineScope, verifyRoutineContent
} from './lib/release-account-scope.mjs';
import {
  REPOSITORY, STAGING_ORIGIN, sha256, isHash, positiveInteger, publicFailureCode,
  requireFact as need, validatePublisherPolicy
} from './lib/isolated-staging-contract.mjs';
import {
  admitProductionPhaseRequest, assertProductionPostflightContext, githubApi,
  productionPostflightAuthorization, readBoundedResponse, readOwned, validateWorkerUploadRecord, verifyFrozenSource
} from './lib/isolated-staging-evidence.mjs';
import {
  PRODUCTION_ORIGIN, productionSourceInventory, readProductionInventory,
  readProductionPages, readProductionWorker, servedInventory
} from './lib/production-postflight.mjs';
import { validateDeskVariantReceipt } from './lib/desk-baseline-variant.mjs';
import { verifyPublishedReports, verifyServedDeskReports } from './lib/desk-compiled-reports.mjs';
import {
  CONTENT_HISTORY_MAX_BYTES, CONTENT_HISTORY_PATH, retainedRows,
  validateReceiptRetention, verifyPriorHistory
} from './retain-content-overlay.mjs';

export { assertAttendance } from './lib/release-account-scope.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = file => JSON.parse(readOwned(root, file));
const pinFile = 'config/desk-compiled-reports.json';
const markerFile = 'api/build-sha.json';
const proofFile = 'api/release-proof.json';
const immutable = value => typeof value === 'string' && /^https:\/\/[a-f0-9]{8,32}\.vaultsparkstudios-website\.pages\.dev$/.test(value);
const options = () => ({ redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000) });

async function bytes(origin, file, maximum, request) {
  need(immutable(origin) || [STAGING_ORIGIN, PRODUCTION_ORIGIN].includes(origin), 'untrusted-public-origin');
  const response = await request(origin + '/' + file, options());
  if (response.status !== 200 || response.redirected || response.headers.has('cf-mitigated') ||
      (file.endsWith('.json') && !/^application\/json\b/i.test(response.headers.get('content-type') || ''))) {
    await response.body?.cancel();
    throw Error('isolated-staging:public-read-unavailable');
  }
  return readBoundedResponse(response, maximum);
}

export async function checkAnonymousAccess(request = fetch) {
  for (const origin of [STAGING_ORIGIN, PRODUCTION_ORIGIN]) {
    const response = await request(origin + '/api/auth/me', options());
    const me = response.status === 200 && !response.redirected && !response.headers.has('cf-mitigated') &&
      /^application\/json\b/i.test(response.headers.get('content-type') || '');
    if (!me) await response.body?.cancel();
    need(me, 'anonymous-identity-unavailable');
    const identity = JSON.parse(await readBoundedResponse(response, 32768));
    need(isDeepStrictEqual(identity, { ok: true, identity: null }), 'anonymous-identity-expected');
    const session = await request(origin + '/api/auth/session', options());
    const denied = session.status === 401 && !session.redirected && !session.headers.has('cf-mitigated') &&
      /^application\/json\b/i.test(session.headers.get('content-type') || '');
    if (!denied) await session.body?.cancel();
    need(denied && isDeepStrictEqual(JSON.parse(await readBoundedResponse(session, 32768)),
      { ok: false, code: 'not_authenticated' }), 'anonymous-session-must-be-denied');
  }
  return { staging: 'anonymous', production: 'anonymous', sessionStatus: 401 };
}

// The Worker rollback may refer to a News edition. Its upload commit identifies
// the edition. Only the pinned, receipt-checked baseline identifies the app.
export async function checkPublishedSite(pages, pin, request = fetch) {
  const origin = pages.pagesDeploymentUrl;
  need(immutable(origin) && isHash(pages.observedSourceCommit, 40) && isHash(pin.source, 40), 'pages-association');
  const read = (file, size) => bytes(origin, file, size, request);
  const raw = await read(markerFile, 16384);
  const marker = JSON.parse(raw);
  need(marker.schemaVersion === BUILD_SHA_SCHEMA_VERSION && marker.sha === pin.source, 'published-application');
  const proof = await read(proofFile, 262144);
  const value = JSON.parse(proof);
  need(value.publicSafe === true && value.releaseState === 'hold' && value.build?.sha === pin.source &&
    !Object.hasOwn(value, 'productionPostflight') && sha256(proof) === pin.files[proofFile].sha256,
    'published-hold');
  if (marker.deployedBy === 'full-build') {
    need(isDeepStrictEqual(marker, buildShaPayload(pin.source, new Date(marker.builtAt))) &&
      pages.observedSourceCommit === pin.source && origin === pin.origin &&
      sha256(raw) === pin.files[markerFile].sha256, 'full-build-mismatch');
    await verifyPublishedReports(marker.sha, read, pin);
    return { edition: 'no-overlay', leaves: [] };
  }
  const edition = pages.observedSourceCommit;
  need(marker.deployedBy === 'pages-deploy-content-lane' && marker.baselineSha === pin.source &&
    marker.contentLaneHead === edition && marker.contentLaneVariant?.sourceCommit === edition &&
    marker.contentLaneVariant.kind === 'desk-baseline-shell-variant-v1' && marker.contentLaneVariant.role === 'production',
    'unsupported-prior-overlay');
  const receipt = JSON.parse(await read('api/content-deploy-receipt.json', 16 * 1024 * 1024));
  need(receipt.contentVerdict === 'prepared-exact' && receipt.preparedArtifact?.sourceCommit === edition &&
    receipt.preparedArtifact.role === 'production' && receipt.verification?.summary?.allExact === true &&
    receipt.preparedArtifact.associationSha256 === marker.contentLaneVariant.associationSha256 &&
    receipt.preparedArtifact.planId === marker.contentLaneVariant.planId && validateDeskVariantReceipt(receipt),
    'desk-delivery-unverified');
  verifyPriorHistory(receipt, (await read(CONTENT_HISTORY_PATH, CONTENT_HISTORY_MAX_BYTES)).toString('utf8'));
  retainedRows(receipt, marker, pin.source);
  const ledger = validateReceiptRetention(receipt, { required: true });
  need(ledger.baselineSha === pin.source, 'desk-baseline-association');
  await verifyServedDeskReports(ledger, read, pin);
  return { edition, leaves: receipt.leaves };
}

export async function verifyLive(target) {
  const pin = json(pinFile);
  need(target.candidate === pin.source && target.pagesRun === pin.pagesRun, 'recorded-application-changed');
  const report = await observe(target);
  assertHeldDelivery(report);
  const before = await readProductionPages(null);
  const { edition } = await checkPublishedSite(before, pin);
  need(edition === report.production.news, 'live-edition-moved');
  const inputs = await productionSourceInventory(root, pin.source);
  const verified = await readProductionInventory(inputs, { immutableOrigin: before.pagesDeploymentUrl });
  const access = await checkAnonymousAccess();
  await verifyPublishedReports(target.candidate,
    (file, limit) => bytes(PRODUCTION_ORIGIN, file, limit, fetch), pin);
  const after = await readProductionPages(null);
  need(isDeepStrictEqual(before, after), 'live-pages-moved');
  return {
    observedAt: new Date().toISOString(), application: pin.source, edition, pagesRun: pin.pagesRun,
    publicChecks: 'passed', urls: report.sitemap.production, anonymousAccess: access,
    accountInputCount: inputs.length, accountInputSha256: verified.authInputClosureSha256,
    workflowConclusion: report.pages.conclusion, accountResult: report.pages.accountResult,
    metadataFinalized: false, releaseState: 'hold', fullReleaseAccepted: false
  };
}

function git(...args) {
  return execFileSync('git', args, {
    cwd: root, windowsHide: true, timeout: 30000, maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8'
  });
}

export function changedFiles(previous, candidate) {
  need(isHash(previous, 40) && isHash(candidate, 40), 'routine-source');
  git('merge-base', '--is-ancestor', previous, candidate);
  const raw = git('diff', '--raw', '--no-ext-diff', '--no-renames', '-z', previous, candidate, '--');
  const fields = raw.split('\0');
  need(fields.pop() === '' && fields.length % 2 === 0, 'routine-file-list');
  const files = [];
  for (let i = 0; i < fields.length; i += 2) {
    // Refuse symbolic links, submodules, mode changes and ambiguous records.
    need(/^:(?:100644 100644|000000 100644|100644 000000) [a-f0-9]+ [a-f0-9]+ [AMD]$/.test(fields[i]),
      'routine-file-mode');
    files.push(fields[i + 1]);
  }
  return files;
}

const association = pages => sha256(JSON.stringify([
  pages.pagesDeploymentId, pages.pagesDeploymentUrl, pages.pagesMetadataSha256, pages.observedSourceCommit
]));

function number(value) {
  need(/^[1-9][0-9]*$/.test(value) && positiveInteger(Number(value)), 'routine-identifier');
  return Number(value);
}

function hosted() {
  const env = process.env;
  need(env.GITHUB_ACTIONS === 'true' && env.GITHUB_REPOSITORY === REPOSITORY &&
    env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.ATTEND_ACCOUNTS === 'false' &&
    isHash(env.GITHUB_SHA, 40), 'routine-hosted-context');
  const runId = number(env.GITHUB_RUN_ID), runAttempt = number(env.GITHUB_RUN_ATTEMPT);
  const frozen = verifyFrozenSource(root, env.GITHUB_SHA, { candidateArtifact: 'compiled-build' });
  return { frozen, runId, runAttempt };
}

async function admission() {
  const env = process.env;
  const { getSecret } = await import('./lib/secrets.mjs');
  return {
    ...hosted(), api: githubApi(getSecret('GITHUB_TOKEN', 'github.api')),
    policy: validatePublisherPolicy(json('config/isolated-staging-admission.json')),
    installationId: number(env.INSTALLATION_DEPLOYMENT_ID), installationHash: env.INSTALLATION_PAYLOAD_SHA256,
    baseHistoryText: String(readOwned(root, 'data/staging-deploy-history.ndjson'))
  };
}

// Check the actual distribution in addition to the committed diff. Any changed
// News markup must already match the verified, immutable prior edition.
async function compareScope(productionRollback, current, candidate) {
  const pin = json(pinFile), previous = pin.source;
  const before = productionRollback.pages;
  need(isHash(previous, 40) && before.observedSourceCommit !== candidate, 'routine-missing-prior-application');
  for (const file of [pinFile, 'config/desk-content-paths.json']) {
    need(isDeepStrictEqual(json(file), JSON.parse(git('show', candidate + ':' + file))), 'routine-policy-drift');
  }
  const { edition, leaves } = await checkPublishedSite(before, pin);
  const files = changedFiles(previous, candidate);
  if (edition !== 'no-overlay') {
    git('merge-base', '--is-ancestor', previous, edition);
    // A revert to the old application can still differ from the live edition.
    const liveDelta = changedFiles(edition, candidate);
    const seen = new Set(files);
    for (const file of liveDelta) if (!seen.has(file)) files.push(file);
  }
  const distribution = '/tmp/pages-dist';
  const verifiedContent = verifyRoutineContent(files, leaves, file => Buffer.from(git('show', previous + ':' + file)),
    file => readOwned(distribution, file));
  const priorInputs = await productionSourceInventory(root, previous);
  const currentInputs = await productionSourceInventory(root, candidate);
  requireRoutineScope({
    action: 'promote', previous, candidate, files, verifiedContent, priorInputs, currentInputs,
    priorWorker: productionRollback.worker, currentWorker: current
  });
  return { pin, previous, currentInputs };
}

async function checkRuns({ api, runId, runAttempt, frozen }, workerUpload) {
  const run = await api('GET', '/actions/runs/' + runId);
  const request = { workflowRunId: runId, workflowRunAttempt: runAttempt, sourceCommit: frozen.sourceCommit };
  need(activePagesRun(run, request) && run.display_title === PUBLIC_TITLE, 'routine-pages-run');
  const workerRun = await api('GET', '/actions/runs/' + workerUpload.runId);
  need(workerRun.id === workerUpload.runId && workerRun.head_sha === frozen.sourceCommit &&
    workerRun.path === '.github/workflows/cloudflare-worker-deploy.yml' && workerRun.event === 'workflow_dispatch' &&
    workerRun.run_attempt === workerUpload.runAttempt && workerRun.status === 'completed' &&
    workerRun.conclusion === 'success', 'routine-worker-run');
}

// Reject ineligible requests before Pages publication. Repeat the check after
// publication against the request's original, authenticated Worker rollback.
async function beforePublication() {
  const env = process.env, args = await admission();
  const { productionRollback, workerUpload } = await validateWorkerUploadRecord({
    ...args, workerUploadReference: {
      deploymentId: number(env.WORKER_UPLOAD_DEPLOYMENT_ID), payloadSha256: env.WORKER_UPLOAD_PAYLOAD_SHA256
    }
  });
  await checkRuns(args, workerUpload);
  await compareScope(productionRollback, workerUpload, args.frozen.sourceCommit);
  const prior = await readProductionPages(null);
  need(isDeepStrictEqual(prior, productionRollback.pages), 'routine-prior-deployment-moved');
  fs.appendFileSync(env.GITHUB_OUTPUT, 'prior=' + association(prior) + '\n');
}

async function verifyUnchanged() {
  const env = process.env, args = await admission();
  const candidate = args.frozen.sourceCommit;
  const context = await admitProductionPhaseRequest({
    ...args, requestId: number(env.REQUEST_DEPLOYMENT_ID), requestHash: env.REQUEST_PAYLOAD_SHA256
  });
  const { productionRollback, workerUpload, request } = context;
  await checkRuns(args, workerUpload);
  const basis = productionPostflightAuthorization(context);
  need(basis.mode === 'affected-auth-stage-verified' && basis.productionNativePending === true &&
    basis.fullReleaseAccepted === false && basis.sourceCommit === candidate, 'routine-staging-evidence');

  const before = productionRollback.pages, current = request.productionDeployment;
  need(association(before) === env.PRIOR_PAGES && before.pagesDeploymentId !== current.pagesDeploymentId &&
    before.pagesDeploymentUrl !== current.pagesDeploymentUrl, 'routine-prior-deployment-moved');
  const confirmCurrent = async () => {
    const pages = await readProductionPages(candidate);
    need(Object.entries(pages).every(([k, v]) => current[k] === v), 'routine-pages-moved');
    await readProductionWorker(current);
  };
  await confirmCurrent();
  const { pin, previous, currentInputs } = await compareScope(productionRollback, current, candidate);
  need(sha256(JSON.stringify(servedInventory('/tmp/pages-dist'))) === current.applicationInventorySha256,
    'routine-application-inventory');
  const read = (file, size) => bytes(current.pagesDeploymentUrl, file, size, fetch);
  const marker = JSON.parse(await read(markerFile, 16384));
  need(isDeepStrictEqual(marker, buildShaPayload(candidate, new Date(marker.builtAt))), 'routine-current-build');
  const proof = JSON.parse(await read(proofFile, 262144));
  need(proof.publicSafe === true && proof.releaseState === 'hold' && proof.build?.sha === candidate &&
    !Object.hasOwn(proof, 'productionPostflight'), 'routine-hold-required');
  for (const file of ['api/identity-migration-receipt.json', 'api/promotion-receipt.json']) {
    const original = await bytes(before.pagesDeploymentUrl, file, 262144, fetch);
    need(sha256(original) === pin.files[file].sha256 && original.equals(await read(file, 262144)), 'routine-protected-receipt');
  }
  // Each immutable origin has its own existing read limit.
  for (const origin of [before.pagesDeploymentUrl, current.pagesDeploymentUrl]) {
    const result = await readProductionInventory(currentInputs, { immutableOrigin: origin });
    need(result.authInputClosureSha256 === current.authInputClosureSha256, 'routine-account-digest');
  }
  const access = await checkAnonymousAccess();
  await confirmCurrent();
  assertProductionPostflightContext(context);
  const summary = 'Public delivery verified for ' + candidate + '. The ' + currentInputs.length +
    ' account inputs and the Worker code and configuration matched the prior deployment. ' +
    'Both sites denied anonymous session requests. Production sign-in remains unverified. ' +
    'The release hold and the recovery site remain in place.';
  fs.appendFileSync(env.GITHUB_STEP_SUMMARY, summary + '\n');
  console.log(JSON.stringify({ previous, candidate, accountInputs: currentInputs.length,
    automatedChecks: 'passed', anonymousAccess: access, productionNativePending: true, fullReleaseAccepted: false }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    need(process.argv.length === 3, 'account-check-arguments');
    switch (process.argv[2]) {
      case '--before-publication': await beforePublication(); break;
      case '--verify-unchanged': await verifyUnchanged(); break;
      case '--live': console.log(JSON.stringify(await verifyLive(json('context/PROJECT_STATUS.json').lastPublicDeployment), null, 2)); break;
      default: throw Error('isolated-staging:unknown-account-check');
    }
  } catch (error) {
    console.error('Release access verification incomplete.', publicFailureCode(error));
    process.exitCode = 1;
  }
}
