#!/usr/bin/env node
/**
 * Overlay the content-pure candidate partition onto canonical Hetzner staging.
 *
 * This is the staging-first counterpart to pages-deploy.yml's production
 * content lane. It deliberately leaves auth, Worker code, headers, service
 * workers, member surfaces, and every unrecognised path at the served baseline.
 *
 * Usage:
 *   node scripts/deploy-staging-content.mjs --self-test
 *   node scripts/deploy-staging-content.mjs --repair-permissions
 *   node scripts/deploy-staging-content.mjs --baseline <served-build-sha>
 *   node scripts/deploy-staging-content.mjs --baseline <served-build-sha> --paths "news/index.html assets/news-desk.css"
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from './lib/safe-spawn.mjs';
import { ROLLBACK_PREFLIGHT, ROLLBACK_ARCHIVE } from './archive-staging-rollbacks.mjs';
import { assertArchiveSources, verifyStagingArchive } from './lib/staging-archive.mjs';
import { isDiscoveryPath } from './lib/discovery-content.mjs';
import { deriveNewsReleaseContract, runNewsReleaseContractSelfTest } from './lib/news-release-contract.mjs';

/**
 * S328 — remove ONLY the edge-injected CSP nonce from an HTML body before hashing.
 *
 * The staging edge mints a per-response nonce and stamps it onto every script tag
 * plus a `<meta name="csp-nonce">`. Those bytes exist only in the response and are
 * absent from the committed artifact, so a raw byte comparison of any HTML route
 * could never pass — the gate was failing on transport, not on content.
 *
 * This narrows what is compared; it does not weaken it. Only the nonce ATTRIBUTE
 * and the nonce META element are dropped. Script bodies, `src`, `defer`, tag
 * order, and every other byte remain part of the hash, so a real content change
 * still fails — asserted in both directions in selfTest().
 *
 * Non-HTML routes are returned untouched: the edge does not inject nonces into
 * JSON/NDJSON, so those stay strictly byte-exact.
 */
export function normaliseEdgeNonces(route, buffer) {
  const isHtml = route.endsWith('/') || route.endsWith('.html');
  if (!isHtml) return buffer;
  const normalised = buffer.toString('utf8')
    .replace(/\s+nonce="[A-Za-z0-9+/_=-]*"/g, '')
    .replace(/<meta name="csp-nonce" content="[A-Za-z0-9+/_=-]*">/g, '');
  return Buffer.from(normalised, 'utf8');
}

import { admitDeployment } from './lib/deploy-argv.mjs';
const admitted = admitDeployment({"name":"deploy-staging-content","boolFlags":["--self-test","--repair-permissions"],"valueFlags":["--baseline","--paths"],"modes":["--self-test","--repair-permissions"],"usage":"node scripts/deploy-staging-content.mjs --baseline <sha> [--paths <paths>] | --repair-permissions | --self-test"});
const { classifyPath, partition } = await import('./check-content-lane-purity.mjs');
const { getSecret, redact } = await import('./lib/secrets.mjs');
const { requireObservedStagingShells } = await import('./lib/desk-baseline-variant.mjs');
const { stageContentBytes, stagePublicAnon, stageShellMap, verifyStageEndpoints } = await import('./lib/staging-isolated-data.mjs');

const ROOT = path.resolve(import.meta.dirname, '..');
const STAGING_URL = 'https://website.staging.vaultsparkstudios.com';
const STAGING_ORIGIN = 'website-origin.staging.vaultsparkstudios.com';
const SHELL_MANIFEST = 'assets/shell-manifest.json';

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: options.timeout || 120_000,
    ...options,
  });
}

function checked(result, label) {
  if (result.status === 0) return result;
  const output = redact(`${result.stdout || ''}${result.stderr || ''}`.trim());
  throw new Error(`${label} failed${output ? `  ${output.slice(0, 800)}` : ''}`);
}

export function safeRemoteRoot(value) {
  const root = String(value || '').trim().replace(/\/+$/, '');
  return String(value || '') === root
    && path.posix.normalize(root) === root
    && /^(?:\/(?:srv|var\/www)\/[A-Za-z0-9._/-]+|\/opt\/studio\/staging\/[A-Za-z0-9._/-]+)$/.test(root)
    && !root.includes('..')
    && root.split('/').filter(Boolean).length >= 3;
}

export function validBaseline(value) {
  return /^[a-f0-9]{40}$/.test(String(value || ''));
}

function baselineArg() {
  const inline = process.argv.find((arg) => arg.startsWith('--baseline='));
  if (inline) return inline.slice('--baseline='.length);
  const index = process.argv.indexOf('--baseline');
  return index >= 0 ? process.argv[index + 1] : '';
}

function changedPaths(range) {
  const output = checked(
    run('git', ['diff', '--name-only', '--diff-filter=ACMRT', range]),
    'candidate path discovery',
  ).stdout;
  return output.split(/\r?\n/).map((entry) => entry.trim()).filter(Boolean);
}

function requestedPathsArg() {
  const inline = process.argv.find((arg) => arg.startsWith('--paths='));
  const index = process.argv.indexOf('--paths');
  const raw = inline ? inline.slice('--paths='.length) : index >= 0 ? process.argv[index + 1] : null;
  return raw === null ? null : String(raw).trim().split(/\s+/).filter(Boolean);
}

export function selectPromotablePaths(changed, requested = null) {
  const candidate = partition(changed);
  if (requested === null) return candidate;
  const wanted = [...new Set(requested)].sort();
  if (!wanted.length) throw new Error('scoped content release requires at least one path');
  const changedSet = new Set(changed);
  const allowedSet = new Set(candidate.promotable);
  for (const rel of wanted) {
    if (!changedSet.has(rel)) throw new Error(`scoped path is not changed since staging baseline: ${rel}`);
    if (!allowedSet.has(rel)) throw new Error(`scoped path is not promotable static content: ${rel}`);
  }
  return { ...candidate, promotable: wanted, deployable: true, detail: `${wanted.length} scoped content path(s) selected from ${candidate.promotable.length} promotable candidate path(s)` };
}

function deletedContentPaths(range) {
  const output = checked(
    run('git', ['diff', '--name-status', '--find-renames=50%', range]),
    'candidate deletion discovery',
  ).stdout;
  return contentRemovalsFromDiff(output, file => fs.existsSync(path.join(ROOT, file)));
}

export function contentRemovalsFromDiff(output, exists) {
  const removed = [];
  for (const line of output.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const fields = line.split('\t');
    const status = fields[0];
    const oldPath = status === 'D' ? fields[1] : status.startsWith('R') ? fields[1] : '';
    if (!oldPath || exists(oldPath)) continue;
    if (classifyPath(oldPath).ok && /^[A-Za-z0-9._/-]+$/.test(oldPath)) removed.push(oldPath);
  }
  return [...new Set(removed)].sort();
}

// A content overlay retains the executable baseline and its shell manifest.
// Deleted/renamed candidate bundles are therefore not necessarily obsolete on
// the host: the retained manifest can still need them for the next Desk release.
export function preserveBaselineShell({ manifestBytes, promotable, removals, readBaseline, readCandidate }) {
  const manifest = JSON.parse(manifestBytes);
  if (manifest?.schemaVersion !== '1.0' || !manifest.assets || typeof manifest.assets !== 'object'
      || Array.isArray(manifest.assets) || !Object.keys(manifest.assets).length) throw new Error('invalid retained shell manifest');
  const protectedPaths = new Set([SHELL_MANIFEST]);
  const hashes = new Map();
  for (const row of Object.values(manifest.assets)) {
    const match = typeof row?.path === 'string' && /^(?:assets|vault-member)\/[A-Za-z0-9._-]+\.shell-([a-f0-9]{10,64})\.(?:js|css)$/.exec(row.path);
    if (!match || match[1] !== row.hash || protectedPaths.has(row.path)) throw new Error('invalid retained shell asset');
    protectedPaths.add(row.path);
    hashes.set(row.path, row.hash);
  }
  for (const file of promotable) {
    if (protectedPaths.has(file)) {
      const expected = file === SHELL_MANIFEST ? Buffer.from(manifestBytes) : Buffer.from(readBaseline(file));
      if (hashes.has(file) && !crypto.createHash('sha256').update(expected).digest('hex').startsWith(hashes.get(file))) throw new Error(`retained shell content address mismatch: ${file}`);
      if (!expected.equals(Buffer.from(readCandidate(file)))) throw new Error(`candidate overwrites retained shell: ${file}`);
    }
  }
  return removals.filter(file => !protectedPaths.has(file));
}

async function readServedFile(file) {
  const response = await fetch(`${STAGING_URL}/${file}?content-lane-preflight=${Date.now()}`, {
    redirect: 'error', signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`served staging ${file} returned HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function retainedShellPreflight(manifestHash, discover) {
  // Content producers take rollback first, then the static activation lock.
  // The Desk receiver/static activator only take static; neither takes rollback
  // while holding it. Keep both locks through mutation and rollback archival.
  return [
    ROLLBACK_PREFLIGHT,
    'exec 8<>/run/lock/vaultspark-S418-static.lock',
    'flock -n -x 8 || { echo STAGING_STATIC_ACTIVATION_ACTIVE; exit 1; }',
    `[ "$ROOT" = "$(${discover})" ] || { echo STAGING_ROOT_CHANGED; exit 1; }`,
    `[ "$(sha256sum "$ROOT/${SHELL_MANIFEST}" | awk '{print $1}')" = '${manifestHash}' ] || { echo RETAINED_SHELL_MANIFEST_CHANGED; exit 1; }`,
  ];
}

async function readServedBaseline() {
  const response = await fetch(`${STAGING_URL}/api/build-sha.json?content-lane-preflight=${Date.now()}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(20_000),
    headers: { accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`served staging build receipt returned HTTP ${response.status}`);
  return response.json();
}

async function verifyRoutes(newsPage) {
  const candidateFeed = fs.readFileSync(path.join(ROOT, 'api', 'news-desk-feed.json'));
  const candidateClaims = fs.readFileSync(path.join(ROOT, 'api', 'news-desk-claims.ndjson'));
  const candidateEvidence = deriveNewsReleaseContract(JSON.parse(candidateFeed.toString('utf8')), candidateClaims.toString('utf8'));
  const probes = [
    ['/news/', 'class="desk-display"'],
    ['/assets/news-desk.css', '.desk-display'],
  ];
  for (const [route, marker] of probes) {
    const response = await fetch(`${STAGING_URL}${route}?content-lane-verify=${Date.now()}`, {
      signal: AbortSignal.timeout(20_000),
    });
    const body = await response.text();
    if (!response.ok || !body.includes(marker)) {
      throw new Error(`staging verification failed for ${route} (HTTP ${response.status}, marker=${body.includes(marker)})`);
    }
    console.log(`  ok ${route} � HTTP ${response.status}`);
  }

  const exact = [
    [candidateEvidence.route, newsPage],
    ['/api/news-desk-feed.json', candidateFeed],
    ['/api/news-desk-claims.ndjson', candidateClaims],
  ];
  const live = new Map();
  for (const [route, candidate] of exact) {
    const response = await fetch(`${STAGING_URL}${route}?content-lane-verify=${Date.now()}`, { signal: AbortSignal.timeout(20_000) });
    const bytes = Buffer.from(await response.arrayBuffer());
    // HTML is compared through the edge, which mints a per-response CSP nonce and
    // stamps it onto every script tag plus a <meta name="csp-nonce">. Those bytes
    // are edge-injected transport, not content, so hashing them raw made this gate
    // structurally unpassable for any HTML route (S328). JSON/NDJSON are untouched
    // by that injection and stay byte-exact with no normalisation at all.
    const candidateHash = crypto.createHash('sha256').update(normaliseEdgeNonces(route, candidate)).digest('hex');
    const liveHash = crypto.createHash('sha256').update(normaliseEdgeNonces(route, bytes)).digest('hex');
    if (!response.ok || candidateHash !== liveHash) throw new Error(`staging exact-byte verification failed for ${route} (HTTP ${response.status})`);
    live.set(route, bytes);
    console.log(`  ok ${route} � exact ${liveHash.slice(0, 12)}`);
  }
  const liveEvidence = deriveNewsReleaseContract(
    JSON.parse(live.get('/api/news-desk-feed.json').toString('utf8')),
    live.get('/api/news-desk-claims.ndjson').toString('utf8'),
  );
  if (JSON.stringify(liveEvidence) !== JSON.stringify(candidateEvidence)) throw new Error('staging newest-edition claim contract differs from candidate');
  console.log(`  ok newest ${candidateEvidence.date} � ${candidateEvidence.factCount} fact / ${candidateEvidence.stanceCount} stance rows`);
}

// Returns (file, bytes) => the bytes staging should serve. Unchanged when staging
// runs the same scripts as Git. Refuses any other difference before anything is sent.
async function stagingPreparer({ baseline, baselineManifest, servedManifest }) {
  if (servedManifest.equals(baselineManifest)) return (_file, raw) => raw;
  requireObservedStagingShells({ observedManifest: servedManifest, gitManifest: baselineManifest });
  const git = file => checked(run('git', ['show', `${baseline}:${file}`], { encoding: null }), 'baseline shell asset').stdout;
  const before = JSON.parse(baselineManifest).assets, after = JSON.parse(servedManifest).assets, served = new Map();
  await Promise.all(Object.keys(before).filter(key => before[key].path !== after[key].path).map(async key => served.set(after[key].path, await readServedFile(after[key].path))));
  const keyOf = raw => String(raw).match(/const SUPABASE_ANON_KEY = '([^']+)'/)?.[1];
  const client = Object.values(after).find(row => row.source === 'assets/supabase-client.js').path;
  const oldAnon = keyOf(git('assets/supabase-client.js')), anon = stagePublicAnon(keyOf(served.get(client)), oldAnon);
  const shells = stageShellMap({ observedManifest: servedManifest, gitManifest: baselineManifest, candidateManifest: fs.readFileSync(path.join(ROOT, SHELL_MANIFEST)), readGit: git, readObserved: file => served.get(file), oldAnon, anon });
  return (file, raw) => stageContentBytes(file, raw, { oldAnon, anon, shells });
}

function prepareTree(prepare, promotable, tree) {
  let adapted = 0;
  for (const file of promotable) {
    const raw = fs.readFileSync(path.join(ROOT, file)), out = prepare(file, raw), to = path.join(tree, file);
    if (!out.equals(raw)) adapted++;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, out, { flag: 'wx' });
  }
  verifyStageEndpoints(tree, promotable);
  console.log(`deploy-staging-content: ${adapted} of ${promotable.length} files prepared for the staging data service`);
  return tree;
}

/** The newest News page as staging should serve it. Read before the upload, so a problem stops the release first. */
function expectedNewsPage(prepare) {
  const feed = JSON.parse(fs.readFileSync(path.join(ROOT, 'api', 'news-desk-feed.json'), 'utf8'));
  const { route } = deriveNewsReleaseContract(feed, fs.readFileSync(path.join(ROOT, 'api', 'news-desk-claims.ndjson'), 'utf8'));
  const file = route.replace(/^\//, '') + 'index.html';
  return prepare(file, fs.readFileSync(path.join(ROOT, file)));
}

async function repairPermissions() {
  const key = getSecret('HETZNER_SSH_KEY_PATH', 'hetzner.ssh');
  const host = getSecret('HETZNER_HOST', 'hetzner.ssh');
  const sshTarget = String(host).includes('@') ? String(host) : `root@${host}`;
  const sshBase = ['-i', key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', sshTarget];
  const repair = [
    'set -eu',
    `TARGET=$(grep -rFl "${STAGING_ORIGIN} {" /etc/caddy/conf.d /etc/caddy/Caddyfile 2>/dev/null | grep -vE '[.]vss-|[.]bak$|[.]tmp$' | head -1)`,
    '[ -n "$TARGET" ] || { echo NO_VHOST; exit 1; }',
    `ROOT=$(awk '/^website-origin[.]staging[.]vaultsparkstudios[.]com[[:space:]]*[{]/ { inside=1; next } inside && $1 == "root" { print $NF; exit } inside && /^}/ { exit }' "$TARGET")`,
    '[ -n "$ROOT" ] || { echo NO_ROOT; exit 1; }',
    'case "$ROOT" in /srv/*|/var/www/*|/opt/studio/staging/*) ;; *) echo UNSAFE_ROOT; exit 1;; esac',
    'chmod 755 "$ROOT"',
    'find "$ROOT" -path "$ROOT/.rollback" -prune -o -type d -exec chmod 755 {} +',
    'find "$ROOT" -path "$ROOT/.rollback" -prune -o -type f -exec chmod 644 {} +',
    'printf "STAGING_CONTENT_PERMISSIONS_REPAIRED\\n"',
  ].join('; ');
  const result = checked(run('ssh', [...sshBase, repair], { timeout: 120_000 }), 'bounded staging permission repair');
  console.log(redact(result.stdout.trim()));
}

function selfTest() {
  const cases = [
    ['accepts a full Git SHA', validBaseline('a'.repeat(40))],
    ['rejects a short Git SHA', !validBaseline('abc123')],
    ['accepts a bounded staging root', safeRemoteRoot('/var/www/website/staging')],
    ['rejects a broad web root', !safeRemoteRoot('/var/www')],
    ['rejects traversal', !safeRemoteRoot('/var/www/site/../other')],
    ['rejects aliases that bypass exact rollback guards', ['/opt/studio/staging/website/', '/opt/studio/staging/./website', '/opt/studio/staging//website', ' /opt/studio/staging/website'].every(root => !safeRemoteRoot(root))],
    ['News markup is content', classifyPath('news/index.html').ok],
    ['exact discovery roots are content', classifyPath('sitemap.xml').ok && classifyPath('.well-known/llms.txt').ok],
    ['auth markup is withheld', !classifyPath('auth/callback.html').ok],
    ['scoped release selects changed content only', selectPromotablePaths(['news/index.html', 'api/site-health.json'], ['news/index.html']).promotable.join(',') === 'news/index.html'],
    ['scoped release rejects unchanged paths', (() => { try { selectPromotablePaths(['news/index.html'], ['news/personas/rex/index.html']); return false; } catch { return true; } })()],
    ['scoped release rejects sensitive paths', (() => { try { selectPromotablePaths(['news/index.html', 'auth/index.html'], ['auth/index.html']); return false; } catch { return true; } })()],
    ['scoped release rejects empty selection', (() => { try { selectPromotablePaths(['news/index.html'], []); return false; } catch { return true; } })()],
    ...(() => {
      const baseline = Buffer.from('retained application bytes');
      const hash = crypto.createHash('sha256').update(baseline).digest('hex').slice(0, 10);
      const asset = `assets/app.shell-${hash}.js`;
      const manifestBytes = Buffer.from(JSON.stringify({ schemaVersion: '1.0', assets: { app: { path: asset, hash } } }));
      const protect = (options = {}) => preserveBaselineShell({ manifestBytes, promotable: [], removals: [], readBaseline: () => baseline, readCandidate: () => baseline, ...options });
      const refuses = options => { try { protect(options); return false; } catch { return true; } };
      return [
        ['candidate deletion keeps the retained baseline shell', protect({ removals: [asset] }).length === 0],
        ['candidate rename keeps its retained old path and removes unrelated obsolete content', protect({ removals: contentRemovalsFromDiff(`R100\t${asset}\tassets/new.shell-aaaaaaaaaa.js\nD\tnews/obsolete/index.html\nD\tassets/old.shell-aaaaaaaaaa.js\n`, () => false) }).join(',') === 'assets/old.shell-aaaaaaaaaa.js,news/obsolete/index.html'],
        ['existing candidate paths are not cleanup targets', contentRemovalsFromDiff(`D\t${asset}\nR100\tnews/old/index.html\tnews/new/index.html\n`, () => true).length === 0],
        ['sensitive deleted paths remain outside content cleanup', contentRemovalsFromDiff('D\tauth/index.html\nD\t../index.html\nD\tnews/obsolete/index.html\n', () => false).join(',') === 'news/obsolete/index.html'],
        ['retained manifest is never deleted', protect({ removals: [SHELL_MANIFEST] }).length === 0],
        ['byte-identical baseline asset overlay is allowed', protect({ promotable: [asset] }).length === 0],
        ['different bytes cannot overwrite a retained baseline asset', refuses({ promotable: [asset], readCandidate: () => Buffer.from('changed bytes') })],
        ['different manifest cannot replace the retained manifest', refuses({ promotable: [SHELL_MANIFEST], readCandidate: () => Buffer.from('{}') })],
        ['missing baseline blob refuses an overlay', refuses({ promotable: [asset], readBaseline: () => { throw Error('missing'); } })],
        ['corrupt baseline blob refuses even a byte-identical overlay', refuses({ promotable: [asset], readBaseline: () => Buffer.from('corrupt'), readCandidate: () => Buffer.from('corrupt') })],
        ['unrelated new bundle remains promotable', protect({ promotable: ['assets/new.shell-aaaaaaaaaa.js'], readCandidate: () => { throw Error('unrelated should not be read'); } }).length === 0],
        ['malformed manifest refuses cleanup', refuses({ manifestBytes: Buffer.from('{}'), removals: ['news/obsolete/index.html'] })],
        ['manifest filename and hash mismatch refuses cleanup', refuses({ manifestBytes: Buffer.from(JSON.stringify({ schemaVersion: '1.0', assets: { app: { path: asset, hash: 'ffffffffffffff' } } })) })],
        ['manifest traversal refuses cleanup', refuses({ manifestBytes: Buffer.from(JSON.stringify({ schemaVersion: '1.0', assets: { app: { path: '../' + asset, hash } } })) })],
        ['duplicate retained asset paths refuse cleanup', refuses({ manifestBytes: Buffer.from(JSON.stringify({ schemaVersion: '1.0', assets: { app: { path: asset, hash }, duplicate: { path: asset, hash } } })) })],
        ['private portal shell references are retained without making them promotable', (() => {
          const portal = `vault-member/portal.shell-${hash}.js`;
          return !classifyPath(portal).ok && protect({ manifestBytes: Buffer.from(JSON.stringify({ schemaVersion: '1.0', assets: { portal: { path: portal, hash } } })), removals: [portal] }).length === 0;
        })()],
        ['actual aa506 baseline preserves all 69 references including portal shells', (() => {
          // Exact Git blob from aa506d16fb1c9d34f008323e6db7e068b66bef22;
          // checked-in fixture also works in shallow test checkouts.
          const raw = fs.readFileSync(path.join(ROOT, 'tests/fixtures/staging-baseline-shell-aa506d16.json'));
          const paths = Object.values(JSON.parse(raw).assets).map(row => row.path);
          return crypto.createHash('sha256').update(raw).digest('hex') === 'b484179fc92e656252ffa76043ccbbfc05d4b2fee8ace36ddbf3dbd2a4b5f144'
            && paths.length === 69 && paths.some(file => file.startsWith('vault-member/'))
            && preserveBaselineShell({ manifestBytes: raw, promotable: [], removals: paths, readBaseline: () => { throw Error('not needed'); }, readCandidate: () => { throw Error('not needed'); } }).length === 0;
        })()],
        ['remote preflight locks rollback then static before root and manifest checks', (() => {
          const commands = retainedShellPreflight('a'.repeat(64), 'printf /opt/studio/staging/website');
          return commands[0] === ROLLBACK_PREFLIGHT && commands[1].includes('exec 8<>') && commands[2].includes('flock -n -x 8') && commands[3].includes('STAGING_ROOT_CHANGED') && commands[4].includes('RETAINED_SHELL_MANIFEST_CHANGED');
        })()],
      ];
    })(),
    // S328 — edge-injected CSP nonces are transport, not content. These assert in
    // BOTH directions, so the normalisation can neither rot inert nor quietly
    // swallow a real content difference.
    ...(() => {
      const local = Buffer.from('<html><script>a()</script><script src="/x.js" defer></script></html>');
      const served = Buffer.from('<html><script nonce="dnNfNTk1ODQ1OV9ub25jZQ__">a()</script><script src="/x.js" defer nonce="dnNfNTk1ODQ1OV9ub25jZQ__"></script><meta name="csp-nonce" content="dnNfNTk1ODQ1OV9ub25jZQ__"></html>');
      const changed = Buffer.from('<html><script nonce="dnNfNTk1ODQ1OV9ub25jZQ__">b()</script><script src="/x.js" defer nonce="dnNfNTk1ODQ1OV9ub25jZQ__"></script><meta name="csp-nonce" content="dnNfNTk1ODQ1OV9ub25jZQ__"></html>');
      const eq = (a, b) => normaliseEdgeNonces('/news/', a).equals(normaliseEdgeNonces('/news/', b));
      return [
        ['nonce-injected HTML matches its committed source', eq(local, served)],
        ['a real HTML content change still fails', !eq(local, changed)],
        ['two different nonces normalise to the same bytes',
          eq(served, Buffer.from(served.toString('utf8').replaceAll('dnNfNTk1ODQ1OV9ub25jZQ__', 'AAAAdifferentNONCE99')))],
        ['a JSON route is never normalised',
          normaliseEdgeNonces('/api/news-desk-feed.json', served).equals(served)],
        ['src and defer survive normalisation',
          normaliseEdgeNonces('/news/', served).toString('utf8').includes('<script src="/x.js" defer>')],
        ['no nonce attribute survives',
          !/nonce=/.test(normaliseEdgeNonces('/news/', served).toString('utf8'))],
      ];
    })(),
  ];
  const failed = cases.filter(([, ok]) => !ok);
  for (const [name, ok] of cases) console.log(`  ${ok ? 'ok' : 'fail'} ${name}`);
  try {
    const contractCases = runNewsReleaseContractSelfTest((line) => console.log(line.replace(/^  /, '  ')));
    console.log(`deploy-staging-content --self-test: ${cases.length - failed.length + contractCases}/${cases.length + contractCases}`);
  } catch (error) {
    console.error(error.message);
    failed.push(['News release contract', false]);
  }
  process.exit(failed.length ? 1 : 0);
}

if (process.argv.includes('--self-test')) selfTest();
if (process.argv.includes('--repair-permissions')) {
  try {
    await repairPermissions();
    const { sha } = await readServedBaseline();
    if (!validBaseline(sha)) throw new Error('served staging baseline is missing');
    const baselineManifest = checked(run('git', ['show', `${sha}:${SHELL_MANIFEST}`], { encoding: null }), 'baseline shell manifest').stdout;
    await verifyRoutes(expectedNewsPage(await stagingPreparer({ baseline: sha, baselineManifest, servedManifest: await readServedFile(SHELL_MANIFEST) })));
    console.log('deploy-staging-content: permission repair verified; content is reachable');
    process.exit(0);
  } catch (error) {
    console.error(`deploy-staging-content: ${redact(String(error?.message || error))}`);
    process.exit(1);
  }
}

const baseline = baselineArg();
if (!validBaseline(baseline)) {
  console.error('deploy-staging-content: --baseline requires the exact 40-character SHA served by staging');
  process.exit(2);
}

try {
  checked(run('git', ['cat-file', '-e', `${baseline}^{commit}`]), 'baseline resolution');
  const served = await readServedBaseline();
  if (served.sha !== baseline) {
    throw new Error(`served staging baseline is ${String(served.sha || '(missing)').slice(0, 12)}, not requested ${baseline.slice(0, 12)}`);
  }

  const range = `${baseline}..HEAD`;
  const requested = requestedPathsArg();
  const part = selectPromotablePaths(changedPaths(range), requested);
  if (!part.deployable) throw new Error(part.detail);
  const promotable = part.promotable
    .filter((entry) => entry !== 'api/build-sha.json')
    .filter((entry) => fs.existsSync(path.join(ROOT, entry)));
  const baselineManifest = checked(run('git', ['show', `${baseline}:${SHELL_MANIFEST}`], { encoding: null }), 'baseline shell manifest').stdout;
  const servedManifest = await readServedFile(SHELL_MANIFEST);
  const isolated = !servedManifest.equals(baselineManifest);
  const prepare = await stagingPreparer({ baseline, baselineManifest, servedManifest }), newsPage = expectedNewsPage(prepare);
  let removals = preserveBaselineShell({
    manifestBytes: baselineManifest,
    promotable,
    removals: requested === null ? deletedContentPaths(range) : [],
    readBaseline: file => checked(run('git', ['show', `${baseline}:${file}`], { encoding: null }), 'baseline shell asset').stdout,
    readCandidate: file => fs.readFileSync(path.join(ROOT, file)),
  });
  if (!promotable.length) throw new Error('no existing promotable files remain after build-receipt exclusion');
  if (isolated) removals = preserveBaselineShell({
    manifestBytes: servedManifest,
    promotable,
    removals,
    readBaseline: file => checked(run('git', ['show', `${baseline}:${file}`], { encoding: null }), 'baseline shell asset').stdout,
    readCandidate: file => fs.readFileSync(path.join(ROOT, file)),
  });

  // S368: pass the path list through a file. A large release (1,300+ paths) is
  // ~80 KB as one argument, past the Windows ~32K command-line limit, so the gate
  // never started and the deploy failed with no output.
  const pathsFile = path.join(os.tmpdir(), `staging-content-paths-${process.pid}.txt`);
  fs.writeFileSync(pathsFile, promotable.join('\n'));
  try {
    checked(
      run(process.execPath, [
        path.join(ROOT, 'scripts', 'check-content-hotfix-gate.mjs'),
        `--paths-file=${pathsFile}`,
        `--baseline=${baseline}`,
      ], { timeout: 300_000 }),
      'content reference gate',
    );
  } finally {
    fs.rmSync(pathsFile, { force: true });
  }

  let key;
  let host;
  key = getSecret('HETZNER_SSH_KEY_PATH', 'hetzner.ssh');
  host = getSecret('HETZNER_HOST', 'hetzner.ssh');
  const sshTarget = String(host).includes('@') ? String(host) : `root@${host}`;
  const sshBase = ['-i', key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', sshTarget];
  const discover = [
    'set -eu',
    `TARGET=$(grep -rFl "${STAGING_ORIGIN} {" /etc/caddy/conf.d /etc/caddy/Caddyfile 2>/dev/null | grep -vE '[.]vss-|[.]bak$|[.]tmp$' | head -1)`,
    '[ -n "$TARGET" ] || { echo NO_VHOST; exit 1; }',
    `ROOT=$(awk '/^website-origin[.]staging[.]vaultsparkstudios[.]com[[:space:]]*[{]/ { inside=1; next } inside && $1 == "root" { print $NF; exit } inside && /^}/ { exit }' "$TARGET")`,
    '[ -n "$ROOT" ] || { echo NO_ROOT; exit 1; }',
    'printf "%s\\n" "$ROOT"',
  ].join('; ');
  const remoteRoot = checked(run('ssh', [...sshBase, discover], { timeout: 60_000 }), 'staging layout probe').stdout.trim();
  if (!safeRemoteRoot(remoteRoot)) throw new Error(`unsafe remote root refused: ${redact(remoteRoot || '(empty)')}`);

  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const tempDir = path.join(ROOT, '.cache', 'staging-content-tmp');
  fs.mkdirSync(tempDir, { recursive: true });
  const listPath = path.join(tempDir, `content-${stamp}.files`);
  const archivePath = path.join(tempDir, `content-${stamp}.tgz`);
  const packageRoot = isolated ? fs.mkdtempSync(path.join(tempDir, 'tree-')) : ROOT;
  process.on('exit', () => {
    for (const leftover of [listPath, archivePath, ...(isolated ? [packageRoot] : [])]) fs.rmSync(leftover, { recursive: true, force: true });
  });
  if (isolated) prepareTree(prepare, promotable, packageRoot);
  assertArchiveSources(packageRoot, promotable);
  // tar reads a drive letter as a remote host, so both names stay relative.
  const listRel = path.relative(packageRoot, listPath).replaceAll('\\', '/');
  const archiveRel = path.relative(packageRoot, archivePath).replaceAll('\\', '/');
  fs.writeFileSync(listPath, Buffer.from(promotable.join('\0'), 'utf8'));
  checked(run('tar', ['-czf', archiveRel, '--null', '-T', listRel], { cwd: packageRoot, timeout: 300_000 }), 'content archive');
  const archiveInventory = await verifyStagingArchive(packageRoot, archiveRel, promotable);
  console.log(`deploy-staging-content: verified exact archive inventory · ${archiveInventory.fileCount} regular files · ${archiveInventory.inventorySha256}`);
  const archiveSha = crypto.createHash('sha256').update(fs.readFileSync(archivePath)).digest('hex');
  const remoteArchive = `/tmp/vaultspark-content-${stamp}.tgz`;
  checked(run('scp', ['-i', key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', path.relative(ROOT, archivePath).replaceAll('\\', '/'), `${sshTarget}:${remoteArchive}`], { timeout: 300_000 }), 'content upload');

  const head = checked(run('git', ['rev-parse', 'HEAD']), 'HEAD resolution').stdout.trim();
  const remoteDeploy = [
    'set -eu',
    `ROOT='${remoteRoot}'`,
    `ARCHIVE='${remoteArchive}'`,
    `STAMP='${stamp}'`,
    `EXPECTED_SHA='${archiveSha}'`,
    `BASELINE='${baseline}'`,
    `CONTENT_HEAD='${head}'`,
    `CONTENT_COUNT='${promotable.length}'`,
    `DELETE_PATHS='${removals.join(' ')}'`,
    'case "$ROOT" in /srv/*|/var/www/*|/opt/studio/staging/*) ;; *) echo UNSAFE_ROOT; exit 1;; esac',
    ...retainedShellPreflight(crypto.createHash('sha256').update(servedManifest).digest('hex'), discover),
    'ACTUAL_SHA=$(sha256sum "$ARCHIVE" | awk \'{print $1}\')',
    '[ "$ACTUAL_SHA" = "$EXPECTED_SHA" ] || { echo ARCHIVE_DIGEST_MISMATCH; exit 1; }',
    'STAGE=$(mktemp -d /tmp/vaultspark-content.XXXXXX)',
    'trap \'rm -rf "$STAGE"; rm -f "$ARCHIVE"\' EXIT',
    'tar -xzf "$ARCHIVE" -C "$STAGE"',
    'mkdir -p "$ROOT/.rollback/$STAMP"',
    'rsync -a --backup --backup-dir="$ROOT/.rollback/$STAMP" "$STAGE/" "$ROOT/"',
    'for p in $DELETE_PATHS; do if [ -f "$ROOT/$p" ]; then mkdir -p "$ROOT/.rollback/$STAMP/$(dirname "$p")"; cp -p "$ROOT/$p" "$ROOT/.rollback/$STAMP/$p"; rm -f "$ROOT/$p"; fi; done',
    // Windows-created archives do not carry web-server-safe traversal modes.
    // Normalize only the validated public tree; rollback snapshots stay private.
    'chmod 755 "$ROOT"',
    'find "$ROOT" -path "$ROOT/.rollback" -prune -o -type d -exec chmod 755 {} +',
    'find "$ROOT" -path "$ROOT/.rollback" -prune -o -type f -exec chmod 644 {} +',
    ROLLBACK_ARCHIVE,
    'NOW=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)',
    'DAY=$(date -u +%Y-%m-%d)',
    'mkdir -p "$ROOT/api"',
    'printf \'{\\n  "schemaVersion": "1.1",\\n  "generatedAt": "%s",\\n  "sha": "%s",\\n  "baselineSha": "%s",\\n  "builtAt": "%s",\\n  "deployedBy": "staging-content-lane",\\n  "contentLaneHead": "%s",\\n  "contentLanePaths": "%s",\\n  "contentLanePathSetSha256": null,\\n  "workflowRunId": null\\n}\\n\' "$DAY" "$BASELINE" "$BASELINE" "$NOW" "$CONTENT_HEAD" "$CONTENT_COUNT paths" > "$ROOT/api/build-sha.json"',
    'printf "STAGING_CONTENT_DEPLOYED %s %s %s\\n" "$STAMP" "$CONTENT_COUNT" `echo "$DELETE_PATHS" | wc -w | tr -d " "`',
  ].join('; ');
  const deployed = checked(run('ssh', [...sshBase, remoteDeploy], { timeout: 300_000 }), 'atomic staging content deploy');
  console.log(redact(deployed.stdout.trim()));
  await verifyRoutes(newsPage);
  if (promotable.some(isDiscoveryPath)) {
    const discoveryFile = path.join(os.tmpdir(), `staging-discovery-paths-${process.pid}.txt`);
    fs.writeFileSync(discoveryFile, promotable.filter(isDiscoveryPath).join('\n'));
    try {
      checked(run(process.execPath, [path.join(ROOT, 'scripts', 'check-discovery-content-lane.mjs'), '--paths-file', discoveryFile, '--origin', STAGING_URL], { timeout: 120_000 }), 'served staging discovery verification');
    } finally {
      fs.rmSync(discoveryFile, { force: true });
    }
  }
  console.log(`deploy-staging-content: verified ${promotable.length} overlay(s), ${removals.length} safe removal(s), identity untouched`);
} catch (error) {
  console.error(`deploy-staging-content: ${redact(String(error?.message || error))}`);
  process.exit(1);
}
