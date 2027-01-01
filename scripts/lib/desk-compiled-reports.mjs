// A News overlay starts with Git, but the application was compiled after commit.
// These are public data files only. An inventory pin cannot authorize an account
// outcome, change identity receipts, or replace the overlay's own build stamp.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { servedInventory, postflightHash as hash } from './production-postflight.mjs';

const reviewed = JSON.parse(fs.readFileSync(new URL('../../config/desk-compiled-reports.json', import.meta.url)));
const stamp = 'api/build-sha.json';
const reports = [
  'api/candidate-artifact-manifest.json', 'api/release-dependencies.json',
  'api/status-proof.json', 'data/stats-surface.json', 'stats.json', 'api/release-proof.json'
];
const protectedFiles = ['api/identity-migration-receipt.json', 'api/promotion-receipt.json'];
const checked = [...reports, ...protectedFiles];
// Files that describe the deployed application. No content release may carry them:
// the candidate's copies describe a build that is not live, and the next Desk
// edition refuses to publish over them (S439).
export const APPLICATION_REPORTS = Object.freeze([stamp, ...checked]);
const requireMatch = (value, message) => {
  if (!value) throw Error('Desk application reports: ' + message);
};
const matches = (bytes, row) => Buffer.isBuffer(bytes) && bytes.length === row.bytes && hash(bytes) === row.sha256;

function validatePin(pin, baseline) {
  requireMatch(pin.source === baseline && /^[a-f0-9]{40}$/.test(baseline), 'review the new application baseline');
  requireMatch(/^https:\/\/[a-f0-9]{8,32}\.vaultsparkstudios-website\.pages\.dev$/.test(pin.origin), 'immutable origin');
  requireMatch(Number.isSafeInteger(pin.pagesRun) && pin.pagesRun > 0 && Number.isSafeInteger(pin.requestId)
    && pin.requestId > 0 && /^[a-f0-9]{64}$/.test(pin.requestSha256) && /^[a-f0-9]{64}$/.test(pin.inventorySha256),
    'missing release evidence');
  requireMatch(isDeepStrictEqual(Object.keys(pin.files).sort(), [stamp, ...checked].sort()), 'fixed file set');
  for (const row of Object.values(pin.files)) {
    requireMatch(Number.isSafeInteger(row.bytes) && row.bytes > 0 && row.bytes <= 262144 &&
      /^[a-f0-9]{64}$/.test(row.sha256), 'invalid file pin');
  }
}

function evidence(pin) {
  return {
    pagesRun: pin.pagesRun, requestId: pin.requestId, requestSha256: pin.requestSha256,
    inventorySha256: pin.inventorySha256, files: structuredClone(pin.files)
  };
}

function readCandidate(root, file) {
  let target = root;
  for (const part of ['', ...file.split('/')]) {
    target = path.join(target, part);
    const stat = fs.lstatSync(target);
    requireMatch(!stat.isSymbolicLink() && (target === path.join(root, file)
      ? stat.isFile() && stat.nlink === 1 && stat.size <= 262144 : stat.isDirectory()), 'unsafe path ' + file);
  }
  return fs.readFileSync(target);
}

// Only fetch from the immutable published deployment. Never follow an alias,
// accept a redirect, or turn a field from a live receipt into a request target.
async function original(pin, file, request) {
  const row = pin.files[file];
  const response = await request(pin.origin + '/' + file, {
    redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000)
  });
  if (response.status !== 200 || response.redirected || !/^application\/json\b/i.test(response.headers.get('content-type') || '')) {
    await response.body?.cancel();
    throw Error('Desk application reports: original unavailable ' + file);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    requireMatch(size <= row.bytes, 'response too large ' + file);
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  requireMatch(matches(bytes, row), 'original digest ' + file);
  return bytes;
}

// A general content release starts from the same Git baseline as a Desk edition, so
// its package needs the same compiled originals. All are verified before any write.
export async function restoreApplicationReports({ root, baseline, request = fetch }, pin = reviewed) {
  validatePin(pin, baseline);
  const verified = new Map(await Promise.all(reports.map(async file => [file, await original(pin, file, request)])));
  for (const file of protectedFiles) requireMatch(matches(readCandidate(root, file), pin.files[file]), 'protected receipt changed ' + file);
  for (const [file, bytes] of verified) {
    readCandidate(root, file);
    fs.unlinkSync(path.join(root, file));
    fs.writeFileSync(path.join(root, file), bytes, { flag: 'wx' });
  }
  return [...verified.keys()];
}

// Validate the complete reconstructed release before writing even one report.
// Later editions reuse the already verified live bytes. Only the original Git
// regression is repairable. A different deployment or postflight requires review.
export async function restoreDeskReports({ root, ledger, paths, readLive, confirmRelease, request = fetch }, pin = reviewed) {
  validatePin(pin, ledger.baselineSha);
  const overlay = new Set([...paths, ...ledger.rows.map(row => row.path)]);
  requireMatch(![stamp, ...checked].some(file => overlay.has(file)), 'overlapping content');
  const archived = new Map([stamp, ...checked].map(file => [file, readCandidate(root, file)]));
  const verified = new Map();
  await Promise.all(checked.map(async file => {
    const live = await readLive(file, 262144);
    const current = matches(live, pin.files[file]);
    if (protectedFiles.includes(file)) {
      requireMatch(current && live.equals(archived.get(file)), 'protected receipt changed ' + file);
      return;
    }
    requireMatch(current || live.equals(archived.get(file)), 'unrecognized live bytes ' + file);
    verified.set(file, current ? live : await original(pin, file, request));
  }));
  const proof = JSON.parse(verified.get('api/release-proof.json'));
  requireMatch(proof.publicSafe === true && proof.build?.sha === pin.source && proof.releaseState === 'hold'
    && JSON.parse(verified.get('api/candidate-artifact-manifest.json')).candidateSha === pin.source,
    'application or hold mismatch');
  requireMatch(verified.get('stats.json').equals(verified.get('data/stats-surface.json')), 'stats mismatch');

  // Project the full-build marker for the inventory comparison only. Pages
  // stamps the new content head later, without changing the application SHA.
  const inventory = servedInventory(root).map(row => row.file === stamp || verified.has(row.file)
    ? { file: row.file, bytes: pin.files[row.file].bytes, sha256: pin.files[row.file].sha256 } : row);
  requireMatch(hash(JSON.stringify(inventory)) === pin.inventorySha256, 'application inventory mismatch');
  await confirmRelease();
  for (const file of reports) {
    requireMatch(readCandidate(root, file).equals(archived.get(file)), 'candidate changed ' + file);
    const target = path.join(root, file);
    fs.unlinkSync(target);
    fs.writeFileSync(target, verified.get(file), { flag: 'wx' });
  }
  ledger.applicationReports = evidence(pin);
}

export function verifyDeskReports(ledger, root, pin = reviewed) {
  if (ledger.baselineSha !== pin.source && !Object.hasOwn(ledger, 'applicationReports')) return;
  validatePin(pin, ledger.baselineSha);
  requireMatch(isDeepStrictEqual(ledger.applicationReports, evidence(pin)), 'missing or altered report evidence');
  for (const file of checked) {
    requireMatch(matches(readCandidate(root, file), pin.files[file]), 'candidate mismatch ' + file);
  }
}

export async function verifyServedDeskReports(ledger, readLive, pin = reviewed) {
  if (ledger.baselineSha !== pin.source && !Object.hasOwn(ledger, 'applicationReports')) return;
  validatePin(pin, ledger.baselineSha);
  requireMatch(isDeepStrictEqual(ledger.applicationReports, evidence(pin)), 'report association');
  return verifyPublishedReports(ledger.baselineSha, readLive, pin);
}

// Full builds have no News ledger. The application and all eight file pins
// are still mandatory when checking a deployed version directly.
export async function verifyPublishedReports(baseline, readLive, pin = reviewed) {
  validatePin(pin, baseline);
  await Promise.all(checked.map(async file => {
    requireMatch(matches(await readLive(file, pin.files[file].bytes), pin.files[file]), 'served mismatch ' + file);
  }));
}
