#!/usr/bin/env node
/**
 * Deploy the exact public working tree to the Hetzner staging origin.
 *
 * The file manifest comes from `git ls-files -co --exclude-standard`, so
 * ignored credentials and build caches cannot enter the archive. The remote
 * Caddy root is discovered from the dedicated origin vhost, constrained to a
 * bounded web root, and updated through rsync with replaced/deleted files
 * retained in a timestamped rollback directory.
 *
 * Usage:
 *   node scripts/deploy-staging.mjs --self-test
 *   node scripts/deploy-staging.mjs --probe
 *   node scripts/deploy-staging.mjs --immutable
 *   node scripts/deploy-staging.mjs --immutable --isolated-data
 *   node scripts/deploy-staging.mjs
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from './lib/safe-spawn.mjs';
import { verificationSurfaceFingerprint } from './lib/build-check-evidence.mjs';
import { writeJsonAtomic, writeTextAtomic } from './lib/evidence-io.mjs';
import { appendStagingDeployHistory, parseStagingDeployHistory, renderStagingDeployHistory } from './lib/staging-deploy-history.mjs';
import { buildContinuitySummary, CONTINUITY_ARTIFACT_PATH } from './lib/staging-deploy-continuity.mjs';
import { createStagingDeployReceipt, runStagingDeployReceiptSelfTest, validateStagingDeployReceipt } from './lib/staging-deploy-receipt.mjs';
import { ROLLBACK_PREFLIGHT, ROLLBACK_ARCHIVE } from './archive-staging-rollbacks.mjs';
import { assertArchiveSources, verifyStagingArchive } from './lib/staging-archive.mjs';
import { isServed } from './lib/served-surface.mjs';
import { prepareIsolatedData } from './lib/staging-isolated-data.mjs';
import {finishLocalStagingArchive,removePreparedCopy} from './lib/staging-archive-retention.mjs';

import { admitDeployment } from './lib/deploy-argv.mjs';
const admitted = admitDeployment({"name":"deploy-staging","boolFlags":["--self-test","--probe","--immutable","--isolated-data","--retain-archive"],"valueFlags":["--session-lock-sha256","--expected-predecessor"],"modes":["--self-test","--probe","--immutable"],"usage":"node scripts/deploy-staging.mjs [--probe | --self-test | --immutable [--isolated-data [--retain-archive]] [--session-lock-sha256=<SHA256> --expected-predecessor=<root>:<SHA256>]]"});
const { getSecret, redact } = await import('./lib/secrets.mjs');

const ROOT = path.resolve(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));
const SELF_TEST = args.has('--self-test');
const PROBE = args.has('--probe');
const IMMUTABLE = args.has('--immutable');
const ISOLATED_DATA = args.has('--isolated-data');
const RETAIN_ARCHIVE = args.has('--retain-archive');
const SESSION_LOCK_SHA256 = admitted.values['--session-lock-sha256'];
const EXPECTED_PREDECESSOR = admitted.values['--expected-predecessor'];
if (ISOLATED_DATA && !IMMUTABLE) throw new Error('--isolated-data requires --immutable');
if (RETAIN_ARCHIVE && (!IMMUTABLE || !ISOLATED_DATA)) throw new Error('--retain-archive requires --immutable --isolated-data');
if (SESSION_LOCK_SHA256 !== undefined && (!IMMUTABLE || !/^[a-f0-9]{64}$/.test(SESSION_LOCK_SHA256))) throw new Error('--session-lock-sha256 requires --immutable and an explicit SHA-256');
if (EXPECTED_PREDECESSOR !== undefined && (!SESSION_LOCK_SHA256 || !/^\/opt\/studio\/staging\/website-variant-S[1-9]\d*-[a-f0-9]{24}:[a-f0-9]{64}$/.test(EXPECTED_PREDECESSOR))) throw new Error('--expected-predecessor requires an immutable root, vhost SHA-256 and session lock SHA-256');
if (SESSION_LOCK_SHA256 && !EXPECTED_PREDECESSOR) throw new Error('--session-lock-sha256 requires the reviewed predecessor');
const ZOMBIE = 'scripts/fetch-studio-feed.mjs';
const RECEIPT_REL = 'api/staging-deploy-receipt.json';
const HISTORY_REL = 'data/staging-deploy-history.ndjson';
const STAGING_ORIGIN = 'website-origin.staging.vaultsparkstudios.com';
const SENSITIVE = /(^|\/)(?:\.env(?:\..*)?|secrets?)(?:\/|$)|\.(?:pem|key|p12|pfx)$/i;
const SERVED_MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'served-surface.json'), 'utf8'));

export async function fileSha256(file) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

export function safeManifest(files) {
  return [...new Set(files.map((file) => file.replaceAll('\\', '/')))]
    .filter((file) => file && !file.includes('\n') && file !== ZOMBIE && file !== RECEIPT_REL)
    .filter((file) => !SENSITIVE.test(file))
    .filter((file) => !/^(?:\.git|\.playwright-cli|node_modules|output|test-results|playwright-report|ignis\/output)(?:\/|$)/.test(file))
    .filter((file) => !/^\.tmp(?:-|\.|$)/.test(file))
    .filter((file) => !/^\.cache\/staging-tmp(?:\/|$)/.test(file))
    .filter((file) => isServed(file, SERVED_MANIFEST))
    .sort();
}

export function safeRemoteRoot(root) {
  const normalized = String(root || '').trim().replace(/\/+$/, '');
  return String(root || '') === normalized
    && path.posix.normalize(normalized) === normalized
    && /^(?:\/(?:srv|var\/www)\/[A-Za-z0-9._/-]+|\/opt\/studio\/staging\/[A-Za-z0-9._/-]+)$/.test(normalized)
    && !normalized.includes('..')
    && normalized.split('/').filter(Boolean).length >= 3;
}

export function immutableRoot(lock, inventorySha256) {
  const matches = [...String(lock).matchAll(/^session_id:\s*([1-9]\d*)\s*$/gm)];
  if (matches.length !== 1 || !Number.isSafeInteger(Number(matches[0][1])) || !/^[a-f0-9]{64}$/.test(inventorySha256)) throw new Error('immutable staging requires a numeric session lock and exact inventory SHA-256');
  return `/opt/studio/staging/website-variant-S${matches[0][1]}-${inventorySha256.slice(0, 24)}`;
}

function readDeploymentLock() {
  const raw = fs.readFileSync(path.join(ROOT, 'context/.session-lock'));
  if (SESSION_LOCK_SHA256 && crypto.createHash('sha256').update(raw).digest('hex') !== SESSION_LOCK_SHA256) {
    throw new Error('immutable staging refused a changed session lock');
  }
  return raw.toString('utf8');
}

// S421 — the archive inventory hashes the path list only, so a second release
// in one session with the same paths but changed bytes resolved to the root
// already active and the host refused to activate it onto itself. The root's
// identity is therefore bound to every staged file's path AND bytes.
export function contentBoundRootSha256(inventorySha256, baseDir, files, readFile = fs.readFileSync) {
  if (!/^[a-f0-9]{64}$/.test(inventorySha256)) throw new Error('content-bound root requires an exact inventory SHA-256');
  const digest = crypto.createHash('sha256').update(`inventory\0${inventorySha256}\n`);
  for (const file of [...files].sort()) {
    const bytes = crypto.createHash('sha256').update(readFile(path.join(baseDir, file))).digest('hex');
    digest.update(`${file}\0${bytes}\n`);
  }
  return digest.digest('hex');
}

export function parseDeployAcknowledgement(output) {
  const matches = [...String(output || '').matchAll(/(?:^|\r?\n)STAGING_DEPLOYED\s+(\d{14})\s+(\d+)(?=\r?$|\r?\n)/g)];
  if (matches.length !== 1) throw new Error(`expected one staging acknowledgement, received ${matches.length}`);
  const [, deployId, countText] = matches[0];
  const remoteFileCount = Number(countText);
  if (!Number.isSafeInteger(remoteFileCount) || remoteFileCount <= 0) throw new Error('staging acknowledgement file count is invalid');
  return { deployId, remoteFileCount };
}

function run(command, commandArgs, options = {}) {
  return spawnSync(command, commandArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: options.timeout || 120_000,
    ...options,
  });
}

function checked(result, label) {
  if (result.status === 0) return result;
  const output = redact(`${result.stdout || ''}${result.stderr || ''}`.trim());
  throw new Error(`${label} failed${output ? ` — ${output.slice(0, 800)}` : ''}`);
}

if (SELF_TEST) {
  const fixtureDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vaultspark-staging-hash-'));
  let streamedHashMatches = false;
  let missingFileRejected = false;
  try {
    const bytes = Buffer.alloc(200_003, 0xa7);
    const fixture = path.join(fixtureDir, 'archive.tgz');
    fs.writeFileSync(fixture, bytes);
    streamedHashMatches = await fileSha256(fixture) === crypto.createHash('sha256').update(bytes).digest('hex');
    try { await fileSha256(path.join(fixtureDir, 'missing.tgz')); } catch (error) { missingFileRejected = error.code === 'ENOENT'; }
  } finally {
    fs.rmSync(path.join(fixtureDir, 'archive.tgz'), { force: true });
    fs.rmdirSync(fixtureDir);
  }
  const manifest = safeManifest([
    'index.html', '.well-known/llms.txt', 'assets/icon.png', '.env',
    'secrets/token.txt', 'keys/deploy.pem', ZOMBIE, 'node_modules/x.js', '.cache/staging-tmp/previous.tgz',
    '.playwright-cli/console.log', 'output/lighthouse/report.json', '.tmp-wrangler-gateway.mjs', RECEIPT_REL,
    '.cache/ark-inbox.json', 'context/PROJECT_STATUS.json', 'scripts/deploy-staging.mjs',
    'portfolio/compiled/FORECAST_LEDGER.json', 'portfolio/ops/review-loop-receipts.ndjson',
    'docs/SESSION_PROTOCOL.md', 'data/news-desk/art/source.png',
  ]);
  const cases = [
    ['streamed archive hash matches exact multi-chunk bytes', streamedHashMatches],
    ['streamed archive hash rejects unreadable input', missingFileRejected],
    ['keeps public files', manifest.includes('index.html') && manifest.includes('.well-known/llms.txt')],
    ['rejects secrets, local evidence, temporary helpers, and ignored trees', manifest.length === 3],
    ['keeps advertised public visual proof', safeManifest(['docs/visual-proof/index.html']).length === 1],
    ['rejects zombie helper', !manifest.includes(ZOMBIE)],
    ['accepts bounded web roots', safeRemoteRoot('/var/www/website/staging') && safeRemoteRoot('/srv/www/vaultspark') && safeRemoteRoot('/opt/studio/staging/website')],
    ['rejects dangerous roots', !safeRemoteRoot('/') && !safeRemoteRoot('/var/www') && !safeRemoteRoot('/srv/site/../other')],
    ['immutable root binds current session and inventory', immutableRoot('session_id: 420\n', 'a'.repeat(64)) === '/opt/studio/staging/website-variant-S420-' + 'a'.repeat(24)],
    ['immutable root identity changes when bytes change under the same paths', (() => {
      const inv = 'c'.repeat(64), files = ['b.txt', 'a.txt'];
      const read = (bytes) => (full) => Buffer.from(`${path.basename(full)}:${bytes[path.basename(full)]}`);
      const one = contentBoundRootSha256(inv, '/x', files, read({ 'a.txt': '1', 'b.txt': '2' }));
      const same = contentBoundRootSha256(inv, '/x', [...files].reverse(), read({ 'a.txt': '1', 'b.txt': '2' }));
      const changed = contentBoundRootSha256(inv, '/x', files, read({ 'a.txt': '1', 'b.txt': '3' }));
      const otherPaths = contentBoundRootSha256('d'.repeat(64), '/x', files, read({ 'a.txt': '1', 'b.txt': '2' }));
      return /^[a-f0-9]{64}$/.test(one) && one === same && one !== changed && one !== otherPaths;
    })()],
    ['immutable root refuses missing/ambiguous session', ['', 'session_id: 420\nsession_id: 421', 'session_id: ../../420'].every(lock => { try { immutableRoot(lock, 'a'.repeat(64)); return false; } catch { return true; } })],
    ['rejects aliases that bypass exact rollback guards', ['/opt/studio/staging/website/', '/opt/studio/staging/./website', '/opt/studio/staging//website', ' /opt/studio/staging/website'].every(root => !safeRemoteRoot(root))],
    ['ack parser accepts bounded noise and CRLF', (() => { const parsed = parseDeployAcknowledgement('notice\r\nSTAGING_DEPLOYED 20260728000000 42\r\n'); return parsed.deployId === '20260728000000' && parsed.remoteFileCount === 42; })()],
    ['ack parser rejects duplicate acknowledgements', (() => { try { parseDeployAcknowledgement('STAGING_DEPLOYED 20260728000000 42\nSTAGING_DEPLOYED 20260728000001 43\n'); return false; } catch { return true; } })()],
    ['ack parser rejects zero count', (() => { try { parseDeployAcknowledgement('STAGING_DEPLOYED 20260728000000 0\n'); return false; } catch { return true; } })()],
    ...runStagingDeployReceiptSelfTest().map(([name, ok]) => [`receipt contract · ${name}`, ok]),
  ];
  const failed = cases.filter(([, ok]) => !ok);
  for (const [name, ok] of cases) console.log(`  ${ok ? 'ok' : 'fail'} ${name}`);
  console.log(`deploy-staging --self-test: ${cases.length - failed.length}/${cases.length}`);
  process.exit(failed.length ? 1 : 0);
}

if (!PROBE && !ISOLATED_DATA) {
  checked(
    run(process.execPath, [path.join(ROOT, 'scripts', 'check-obelisk-redirect-readiness.mjs'), '--require-ready'], { timeout: 60_000 }),
    'Obelisk staging redirect readiness',
  );
  checked(
    run(process.execPath, [path.join(ROOT, 'scripts', 'prune-served-surface.mjs'), '--check']),
    'public served-surface reachability',
  );
}

let key;
let host;
if (SESSION_LOCK_SHA256) readDeploymentLock();
let immutableTransaction = null;
let immutableRequest = null;
function immutableHost(request) {
  const helper = fs.readFileSync(path.join(ROOT, 'scripts/lib/staging-immutable.py'), 'utf8');
  const encoded = Buffer.from(JSON.stringify(request)).toString('base64');
  const result = checked(run('ssh', [...sshBase, `python3 - '${encoded}'`], { input: helper, timeout: 600_000 }), `immutable staging ${request.mode}`);
  return JSON.parse(result.stdout.trim());
}
try {
  key = getSecret('HETZNER_SSH_KEY_PATH', 'hetzner.ssh');
  host = getSecret('HETZNER_HOST', 'hetzner.ssh');
} catch (error) {
  console.error(`deploy-staging: credential resolution failed — ${redact(String(error?.message || error))}`);
  process.exit(1);
}

const sshTarget = String(host).includes('@') ? String(host) : `root@${host}`;
const sshBase = ['-i', key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', sshTarget];
const discover = [
  'set -eu',
  `TARGET=$(grep -rFl "${STAGING_ORIGIN} {" /etc/caddy/conf.d /etc/caddy/Caddyfile 2>/dev/null | grep -vE '[.]vss-|[.]bak$|[.]tmp$' | head -1)`,
  '[ -n "$TARGET" ] || { echo NO_VHOST; exit 1; }',
  `ROOT=$(awk '/^website-origin[.]staging[.]vaultsparkstudios[.]com[[:space:]]*[{]/ { inside=1; next } inside && $1 == "root" { print $NF; exit } inside && /^}/ { exit }' "$TARGET")`,
  '[ -n "$ROOT" ] || { echo NO_ROOT; exit 1; }',
  'printf "%s\\n%s\\n" "$TARGET" "$ROOT"',
].join('; ');

try {
  const probe = checked(run('ssh', [...sshBase, discover], { timeout: 60_000 }), 'staging layout probe');
  const [vhost, previousRoot] = String(probe.stdout || '').trim().split(/\r?\n/);
  let remoteRoot = previousRoot;
  if (!safeRemoteRoot(remoteRoot)) throw new Error(`unsafe remote root refused: ${redact(remoteRoot || '(empty)')}`);
  console.log(`deploy-staging: vhost ${vhost} · root ${remoteRoot}`);
  if (PROBE) process.exit(0);
  if (!IMMUTABLE && /^\/opt\/studio\/staging\/website-variant-/.test(remoteRoot)) throw new Error('preserved staging variant requires --immutable; in-place deployment refused');
  let vhostSha256;
  if (IMMUTABLE) {
    if (vhost !== '/etc/caddy/conf.d/website-origin-staging.caddy' || !/^\/opt\/studio\/staging\/(?:website|website-variant-S\d+-[a-f0-9]{24})$/.test(previousRoot)) throw new Error('immutable staging requires the existing dedicated website vhost/root');
    vhostSha256 = checked(run('ssh', [...sshBase, `sha256sum '${vhost}'`]), 'vhost preimage hash').stdout.trim().split(/\s+/)[0];
    if (!/^[a-f0-9]{64}$/.test(vhostSha256)) throw new Error('invalid vhost preimage hash');
    if (EXPECTED_PREDECESSOR && EXPECTED_PREDECESSOR !== `${previousRoot}:${vhostSha256}`) throw new Error('immutable staging refused a changed predecessor');
  }

  const prepared = ISOLATED_DATA ? await prepareIsolatedData({ root: ROOT, getSecret }) : null;
  const packageRoot = prepared?.tree || ROOT;
  if (prepared) {
    console.log(`deploy-staging: private isolated static preparation ${path.relative(ROOT, prepared.reportPath)} · source ${prepared.report.sourceInventorySha256} · runtime isolation requires independent verification`);
    checked(run(process.execPath, [path.join(packageRoot, 'scripts/check-obelisk-redirect-readiness.mjs'), '--require-ready'], { cwd: packageRoot, timeout: 60_000 }), 'Obelisk staging redirect readiness');
    checked(run(process.execPath, [path.join(packageRoot, 'scripts/prune-served-surface.mjs'), '--check'], { cwd: packageRoot }), 'public served-surface reachability');
  }
  const listed = prepared ? null : checked(run('git', ['ls-files', '-co', '--exclude-standard', '-z']), 'git manifest').stdout;
  const manifest = safeManifest(prepared?.files || String(listed).split('\0'))
    // `git ls-files` retains tracked paths deleted in the working tree. Their
    // absence is release state, not an archive error; remote rsync --delete
    // applies it while retaining the old files in the rollback directory.
    .filter((file) => fs.existsSync(path.join(packageRoot, file)));
  for (const required of ['index.html', 'oracle/index.html', 'api/ecosystem-state.json', 'favicon.ico']) {
    if (!manifest.includes(required)) throw new Error(`release manifest missing ${required}`);
  }
  assertArchiveSources(packageRoot, manifest);

  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  // S304: the archive and list paths are REPO-RELATIVE, never absolute
  // Windows paths. GNU tar (Git Bash) parses `C:\...` as a remote host
  // (`Cannot connect to C`), so an os.tmpdir() path breaks the -f argument on
  // exactly this machine class. Relative paths under .cache/ sidestep the
  // colon entirely; tar keeps cwd=ROOT so the NUL-framed manifest entries
  // stay repo-relative.
  const tmpDir = path.join(ROOT, '.cache', 'staging-tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const listRel = path.posix.join('.cache', 'staging-tmp', `vaultspark-staging-${stamp}.files`);
  const archiveRel = path.posix.join('.cache', 'staging-tmp', `vaultspark-staging-${stamp}.tgz`);
  const listPath = path.join(ROOT, listRel);
  const archivePath = path.join(ROOT, archiveRel);
  const remoteArchive = `/tmp/vaultspark-staging-${stamp}.tgz`;
  // NUL framing is required on Windows: BSD tar can otherwise interpret CRLF
  // and edge-case path bytes as empty entries.
  fs.writeFileSync(listPath, Buffer.from(manifest.join('\0'), 'utf8'));
  // The release archive is roughly 4 GB with existing assets and QA evidence.
  // Windows tar was still making progress at the former 15-minute limit. Keep
  // packaging bounded at 30 minutes, separate from upload/remote-command limits.
  const packageArchive = path.relative(packageRoot, archivePath).replaceAll('\\', '/');
  const packageList = path.relative(packageRoot, listPath).replaceAll('\\', '/');
  checked(run('tar', ['-czf', packageArchive, '--null', '-T', packageList], { cwd: packageRoot, timeout: 1_800_000 }), 'release archive');
  const archiveInventory = await verifyStagingArchive(packageRoot, packageArchive, manifest);
  prepared?.assertSourceUnchanged();
  if (IMMUTABLE) remoteRoot = immutableRoot(readDeploymentLock(), contentBoundRootSha256(archiveInventory.inventorySha256, packageRoot, manifest));
  console.log(`deploy-staging: verified exact archive inventory · ${archiveInventory.fileCount} regular files · ${archiveInventory.inventorySha256}`);
  const archiveBytes = fs.statSync(archivePath).size;
  const archiveSha256 = await fileSha256(archivePath);
  // scp shares tar's colon-parsing: a `C:\` source reads as host `C`. Relative.
  // S411: the verified 4 GiB archive was still transferring at five minutes.
  // Bound transfer separately from remote commands, without accepting a partial upload.
  checked(run('scp', ['-i', key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', archiveRel, `${sshTarget}:${remoteArchive}`], { timeout: 1_200_000 }), 'staging upload');
  prepared?.assertSourceUnchanged();

  const deploy = [
    'set -eu',
    `ROOT='${remoteRoot}'`,
    `ARCHIVE='${remoteArchive}'`,
    `STAMP='${stamp}'`,
    `EXPECTED_ARCHIVE_SHA='${archiveSha256}'`,
    'case "$ROOT" in /srv/*|/var/www/*|/opt/studio/staging/*) ;; *) echo UNSAFE_ROOT; exit 1;; esac',
    ROLLBACK_PREFLIGHT,
    'STAGE=$(mktemp -d /tmp/vaultspark-release.XXXXXX)',
    "trap 'rm -rf \"$STAGE\"; rm -f \"$ARCHIVE\"' EXIT",
    'ACTUAL_ARCHIVE_SHA=$(sha256sum "$ARCHIVE" | awk \'{print $1}\')',
    '[ "$ACTUAL_ARCHIVE_SHA" = "$EXPECTED_ARCHIVE_SHA" ] || { echo ARCHIVE_DIGEST_MISMATCH; exit 1; }',
    'tar -xzf "$ARCHIVE" -C "$STAGE"',
    'test -f "$STAGE/index.html"',
    'test -f "$STAGE/oracle/index.html"',
    'test -f "$STAGE/api/ecosystem-state.json"',
    'test -f "$STAGE/favicon.ico"',
    'mkdir -p "$ROOT" "$ROOT/.rollback/$STAMP"',
    'chmod 700 "$ROOT/.rollback" "$ROOT/.rollback/$STAMP"',
    'rsync -a --delete --exclude=.rollback/ --backup --backup-dir="$ROOT/.rollback/$STAMP" "$STAGE/" "$ROOT/"',
    // Windows-created archives do not carry a traversable mode for the release
    // root. Normalize only the public tree; keep rollback snapshots private.
    'chmod 755 "$ROOT"',
    'find "$ROOT" -path "$ROOT/.rollback" -prune -o -type d -exec chmod 755 {} +',
    'find "$ROOT" -path "$ROOT/.rollback" -prune -o -type f -exec chmod 644 {} +',
    ROLLBACK_ARCHIVE,
    `REMOTE_FILE_COUNT=$(find "$ROOT" -path "$ROOT/.rollback" -prune -o -path "$ROOT/${RECEIPT_REL}" -prune -o -type f -print | wc -l | tr -d ' ')`,
    'printf "STAGING_DEPLOYED %s %s\\n" "$STAMP" "$REMOTE_FILE_COUNT"',
  ].join('; ');
  let deployed;
  if (IMMUTABLE) {
    if (SESSION_LOCK_SHA256) readDeploymentLock();
    immutableRequest = { mode: 'activate', oldRoot: previousRoot, newRoot: remoteRoot, stamp, archive: remoteArchive, archiveSha256, vhostSha256, count: manifest.length };
    // Remember the transaction before invocation: uncertain SSH completion must
    // still attempt a compare-and-swap rollback using the persisted host state.
    immutableTransaction = immutableRequest;
    const activated = immutableHost(immutableRequest);
    if (activated.oldRootPreserved !== true || activated.count !== manifest.length) throw new Error('immutable activation acknowledgement differs');
    deployed = { stdout: `STAGING_DEPLOYED ${stamp} ${activated.count}\n` };
  } else {
    deployed = checked(run('ssh', [...sshBase, deploy], { timeout: 300_000 }), 'atomic staging deploy');
  }
  const acknowledgement = parseDeployAcknowledgement(deployed.stdout);
  if (acknowledgement.deployId !== stamp) throw new Error(`remote acknowledgement deploy id ${acknowledgement.deployId} does not match ${stamp}`);
  const remoteFileCount = acknowledgement.remoteFileCount;
  if (remoteFileCount !== manifest.length) throw new Error(`remote file count ${remoteFileCount} does not match bounded manifest ${manifest.length}`);

  // S421: activation reloads the shared Caddy server ("stopping apps"), and the
  // public staging hostname can fail for several seconds afterwards. Probing at
  // once judged a healthy root unreachable and rolled it back twice. Settle on
  // three consecutive 200 responses (bounded at 90s) before the unchanged
  // parity check; a root that never settles still fails that check.
  {
    const settleDeadline = Date.now() + 90_000;
    let consecutive = 0;
    while (consecutive < 3 && Date.now() < settleDeadline) {
      try {
        const response = await fetch('https://website.staging.vaultsparkstudios.com/', { redirect: 'manual', signal: AbortSignal.timeout(10_000), headers: { 'cache-control': 'no-cache' } });
        consecutive = response.status === 200 ? consecutive + 1 : 0;
      } catch { consecutive = 0; }
      if (consecutive < 3) await new Promise(resolve => setTimeout(resolve, 2_000));
    }
    console.log(`deploy-staging: post-activation settle ${consecutive >= 3 ? 'reached' : 'not reached'} before parity`);
  }
  checked(run(process.execPath, [path.join(packageRoot, 'scripts', 'check-staging-parity.mjs')], { cwd: packageRoot, timeout: 120_000 }), 'post-deploy staging parity');
  const parity = JSON.parse(fs.readFileSync(path.join(packageRoot, 'api', 'staging-health.json'), 'utf8'));
  const build = JSON.parse(fs.readFileSync(path.join(packageRoot, 'api', 'build-sha.json'), 'utf8'));
  const candidate = JSON.parse(fs.readFileSync(path.join(packageRoot, 'api', 'candidate-artifact-manifest.json'), 'utf8'));
  const receiptInput = {
    generatedAt: new Date().toISOString(),
    commitSha: build.sha,
    sourceFingerprint: verificationSurfaceFingerprint(ROOT),
    candidateRoot: candidate.root,
    candidateLeafCount: candidate.leafCount,
    archiveSha256,
    archiveBytes,
    deployId: stamp,
    manifestFileCount: manifest.length,
    archiveInventory,
    remoteFileCount,
    remoteRoot,
    parity,
  };

  function installAndReadPublicFile(relative, text, phase) {
    if (!/^(?:api|data)\/[a-z0-9.-]+$/.test(relative)) throw new Error(`unsafe public evidence path: ${relative}`);
    const suffix = relative.endsWith('.json') ? 'json' : 'ndjson';
    const localEvidencePath = path.join(os.tmpdir(), `vaultspark-staging-${stamp}-${phase}.${suffix}`);
    const remoteEvidencePath = `/tmp/vaultspark-staging-${stamp}-${phase}.${suffix}`;
    fs.writeFileSync(localEvidencePath, text, 'utf8');
    try {
      checked(run('scp', ['-i', key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', localEvidencePath, `${sshTarget}:${remoteEvidencePath}`], { timeout: 120_000 }), `${phase} evidence upload`);
      const install = [
        'set -eu',
        `ROOT='${remoteRoot}'`,
        `SOURCE='${remoteEvidencePath}'`,
        `TARGET="$ROOT/${relative}"`,
        `TMP="$TARGET.${stamp}.${phase}.tmp"`,
        'mkdir -p "$(dirname "$TARGET")"',
        'cp "$SOURCE" "$TMP"',
        'chmod 644 "$TMP"',
        'mv -f "$TMP" "$TARGET"',
        'rm -f "$SOURCE"',
        'cat "$TARGET"',
      ].join('; ');
      const installed = checked(run('ssh', [...sshBase, install], { timeout: 120_000 }), `${phase} evidence atomic install`);
      if (String(installed.stdout) !== text) throw new Error(`${phase} evidence remote byte-equality failed`);
    } finally {
      fs.rmSync(localEvidencePath, { force: true });
    }
  }

  function installAndReadReceipt(receipt, phase) {
    validateStagingDeployReceipt(receipt);
    installAndReadPublicFile(RECEIPT_REL, `${JSON.stringify(receipt, null, 2)}\n`, phase);
  }

  const pendingReceipt = createStagingDeployReceipt({ ...receiptInput, remoteVerified: false });
  installAndReadReceipt(pendingReceipt, 'pending');
  const finalReceipt = createStagingDeployReceipt({ ...receiptInput, remoteVerified: true });
  validateStagingDeployReceipt(finalReceipt, { requireVerifiedRemote: true });
  const historyOut = path.join(packageRoot, HISTORY_REL), receiptOut = path.join(packageRoot, RECEIPT_REL);
  const existingHistory = fs.existsSync(historyOut) ? parseStagingDeployHistory(fs.readFileSync(historyOut, 'utf8')) : [];
  const nextHistory = appendStagingDeployHistory(existingHistory, finalReceipt);
  const historyText = renderStagingDeployHistory(nextHistory);
  const continuity = buildContinuitySummary(historyText, finalReceipt);
  installAndReadPublicFile(HISTORY_REL, historyText, 'history');
  installAndReadPublicFile(CONTINUITY_ARTIFACT_PATH, `${JSON.stringify(continuity, null, 2)}\n`, 'continuity');
  installAndReadReceipt(finalReceipt, 'verified');
  if (finalReceipt.state !== 'verified') throw new Error(`post-deploy parity degraded — ${finalReceipt.parity.findings.join(', ')}`);
  if (IMMUTABLE) {
    const finished = immutableHost({ ...immutableRequest, mode: 'finish' });
    if (finished.oldRootPreserved !== true) throw new Error('old staging root preservation unverified');
  }
  prepared?.assertSourceUnchanged();
  writeTextAtomic(historyOut, historyText);
  writeJsonAtomic(receiptOut, finalReceipt);
  writeJsonAtomic(path.join(packageRoot, CONTINUITY_ARTIFACT_PATH), continuity);
  console.log(`deploy-staging: deployed ${manifest.length} file(s) · ${(archiveBytes / 1_048_576).toFixed(1)} MiB archive · rollback ${remoteRoot}/.rollback/${stamp} · receipt ${finalReceipt.receiptId}`);
  const localArchive=finishLocalStagingArchive({root:ROOT,listPath,archivePath,retain:RETAIN_ARCHIVE});
  if(localArchive.retained)console.log(`deploy-staging: retained verified local archive ${localArchive.archivePath}`);
  // The install producer reads the prepared tree after this returns and runs its
  // own retention; a standalone verified deploy removes its prepared copy here.
  if(prepared&&!RETAIN_ARCHIVE)console.log(`deploy-staging: removed verified prepared copy ${removePreparedCopy({root:ROOT,directory:path.dirname(prepared.reportPath)}).removed}`);
  immutableTransaction = null;
} catch (error) {
  if (immutableTransaction) {
    try { immutableHost({ ...immutableTransaction, mode: 'rollback' }); }
    catch (rollbackError) { console.error(`immutable rollback requires inspection: ${redact(String(rollbackError?.message || rollbackError))}`); }
  }
  console.error(`deploy-staging: ${redact(String(error?.message || error))}`);
  process.exit(1);
}
