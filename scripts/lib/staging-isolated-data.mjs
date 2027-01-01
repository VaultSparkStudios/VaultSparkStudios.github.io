/** Current-source private static preparation. No provider calls or historical receipts. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from './safe-spawn.mjs';
import { productionInputRows, PRODUCTION_INPUT_PRODUCERS } from './production-input-inventory.mjs';
import { assertArchiveSources } from './staging-archive.mjs';
import { isServed } from './served-surface.mjs';

export const PRODUCTION_DATA_HOST = 'fjnpzjjyhnpmunfoycrp.supabase.co';
export const STAGING_DATA_ORIGIN = 'https://website-data.staging.vaultsparkstudios.com';
const hash = raw => crypto.createHash('sha256').update(raw).digest('hex');
const need = (ok, message) => { if (!ok) throw new Error(message); };
const HISTORIES = new Set(['api/uptime.json', 'api/status-proof.json', 'api/staging-health.json']);

export function staticRelativeImports(source) {
  // Only static module declarations are needed by these inert checker imports.
  // Erase comments and template bodies so documentation/generated code cannot
  // invent dependencies (e.g. secrets.mjs's commented './lib/secrets.mjs').
  let text = '', state = '', escaped = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (state === 'line') { text += c === '\n' ? '\n' : ' '; if (c === '\n') state = ''; continue; }
    if (state === 'block') { if (c === '*' && next === '/') { text += '  '; i++; state = ''; } else text += c === '\n' ? '\n' : ' '; continue; }
    if (state === "'" || state === '"' || state === '`') {
      text += state === '`' ? (c === '\n' ? '\n' : ' ') : c;
      if (!escaped && c === state) state = '';
      if (escaped) escaped = false; else if (c === '\\') escaped = true;
      continue;
    }
    if (c === '/' && next === '/') { state = 'line'; text += '  '; i++; }
    else if (c === '/' && next === '*') { state = 'block'; text += '  '; i++; }
    else if (c === "'" || c === '"' || c === '`') { state = c; text += c === '`' ? ' ' : c; }
    else text += c;
  }
  return [...text.matchAll(/(?:^|;)[ \t]*import(?:\s*[^;]*?\bfrom\s*|\s*)['"](\.[^'"]+)['"]/gm)].map(match => match[1]);
}

export function preparationSourceRows(root, baseRows = productionInputRows(root)) {
  const selected = new Map(baseRows.map(row => [row.file, row]));
  const visited = new Set();
  function collect(file) {
    if (visited.has(file)) return;
    visited.add(file);
    need(/^(?:scripts|config|cloudflare)\//.test(file) && !file.split('/').includes('..'), 'staging checker import outside source namespace');
    assertArchiveSources(root, [file]);
    const raw = fs.readFileSync(path.join(root, file));
    selected.set(file, { file, bytes: raw.length, sha256: hash(raw) });
    for (const imported of staticRelativeImports(raw.toString())) collect(path.posix.normalize(path.posix.join(path.posix.dirname(file), imported)));
  }
  for (const file of ['scripts/check-obelisk-redirect-readiness.mjs', 'scripts/prune-served-surface.mjs', 'scripts/check-staging-parity.mjs']) collect(file);
  return [...selected.values()].sort((a, b) => a.file.localeCompare(b.file));
}

// Reuses the public-key admission and pure transform from the existing
// S418 materialize-candidate.mjs, without invoking its source-pinned producer.
export function stagePublicAnon(value, old) {
  need(typeof value === 'string' && value !== old && /^[A-Za-z0-9_.-]{24,2048}$/.test(value), 'invalid stage public key');
  if (value.startsWith('eyJ')) {
    let claims;
    try { claims = JSON.parse(Buffer.from(value.split('.')[1] || '', 'base64url')); } catch {}
    need(claims?.role === 'anon', 'stage key must be public anon');
  } else need(value.startsWith('sb_publishable_'), 'stage key must be public publishable');
  return value;
}

export function transformStageSource(file, raw, oldAnon, anon) {
  if (HISTORIES.has(file) || file.includes('.shell-') || (!/\.(?:html|js|mjs)$/.test(file) && file !== 'agents.json')) return raw;
  let text = raw.toString('utf8');
  if (file === 'config/csp-policy.mjs') {
    const start = text.indexOf('const THIRD_PARTY_SCRIPT_SOURCES = ['), end = text.indexOf('];', start);
    const literal = `  'https://${PRODUCTION_DATA_HOST}',`;
    need(start >= 0 && end > start && text.slice(start, end).split(literal).length === 2, 'CSP mapping preimage differs');
    text = text.slice(0, start) + text.slice(start, end).replace(literal, '') + text.slice(end);
  }
  text = text.split(PRODUCTION_DATA_HOST).join(new URL(STAGING_DATA_ORIGIN).hostname).split(oldAnon).join(anon);
  if (file === 'assets/vault-sdk.js') {
    const re = /var SUPABASE_ANON = \[([\s\S]*?)\]\.join\('\.'\);/;
    const match = text.match(re);
    need(match, 'vault SDK public-key preimage differs');
    const token = [...match[1].matchAll(/'([^']+)'/g)].map(row => row[1]).join('.');
    let claims;
    try { claims = JSON.parse(Buffer.from(token.split('.')[1] || '', 'base64url')); } catch {}
    need(claims?.role === 'anon' && claims.ref === 'fjnpzjjyhnpmunfoycrp' && anon !== token, 'vault SDK key must be production public anon');
    text = text.replace(re, `var SUPABASE_ANON = '${anon}';`);
  }
  return Buffer.from(text);
}

export function preparedFiles(tree, policy) {
  const selected = [];
  function visit(relative = '') {
    for (const entry of fs.readdirSync(path.join(tree, relative), { withFileTypes: true })) {
      const file = relative ? `${relative}/${entry.name}` : entry.name;
      const s = fs.lstatSync(path.join(tree, file));
      need(!s.isSymbolicLink() && (s.isDirectory() || s.isFile()), 'prepared tree contains a link or special file');
      if (s.isDirectory()) visit(file);
      else if (isServed(file, policy) && file !== 'api/staging-deploy-receipt.json') selected.push(file);
    }
  }
  visit();
  return selected.sort();
}

export function verifyStageEndpoints(tree, files) {
  const failures = files.filter(file => /\.(?:html|js|mjs)$/.test(file) && fs.readFileSync(path.join(tree, file), 'utf8').includes(PRODUCTION_DATA_HOST));
  need(!failures.length, `prepared executable still contains production data endpoint: ${failures.slice(0, 8).join(', ')}`);
}

// Content overlays (S439). Isolated staging serves the same logical scripts as the
// baseline, compiled against its own data service, so their names and digests
// differ. A page sent there must use staging's scripts and staging's data address.
export function stageShellMap({ observedManifest, gitManifest, candidateManifest, readObserved, readGit, oldAnon, anon }) {
  const rows = raw => JSON.parse(raw).assets, observed = rows(observedManifest), git = rows(gitManifest), candidate = rows(candidateManifest);
  const sri = raw => 'sha384-' + crypto.createHash('sha384').update(raw).digest('base64');
  const shells = Object.keys(git).filter(key => git[key].path !== observed[key].path).map(key => {
    const from = git[key].path, to = observed[key].path, before = readGit(from), after = readObserved(to);
    need(hash(before).startsWith(git[key].hash) && hash(after).startsWith(observed[key].hash), `staging script does not match its name: ${to}`);
    return { key, from, to, source: git[key].source, before, after, beforeSri: sri(before), afterSri: sri(after), changed: candidate[key]?.path !== from, candidate: candidate[key]?.path ?? null };
  });
  // Every difference must be the data address, the public key or another staging script's name.
  for (const shell of shells) {
    let derived = transformStageSource(shell.source, shell.before, oldAnon, anon).toString('utf8');
    for (const other of shells) derived = derived.split(other.from).join(other.to).split(other.beforeSri).join(other.afterSri);
    need(Buffer.from(derived).equals(shell.after), `staging script differs from the baseline by more than its data service: ${shell.to}`);
  }
  return shells;
}

export function stageContentBytes(file, raw, { oldAnon, anon, shells }) {
  const out = transformStageSource(file, raw, oldAnon, anon);
  if (!file.endsWith('.html')) return out;
  let text = out.toString('utf8');
  for (const shell of shells) {
    // A script that changed since the baseline has no staging build yet.
    need(!shell.changed || !shell.candidate || !text.includes(shell.candidate), `${file} needs a new staging build of ${shell.key}`);
    text = text.split(shell.from).join(shell.to).split(shell.beforeSri).join(shell.afterSri);
  }
  return Buffer.from(text);
}

export async function prepareIsolatedData({ root, getSecret, sourceRows = preparationSourceRows, runProducer }) {
  const before = sourceRows(root);
  const sourceHash = hash(Buffer.from(JSON.stringify(before)));
  const headRead = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  const sourceHead = headRead.status === 0 && /^[a-f0-9]{40}$/.test(headRead.stdout.trim()) ? headRead.stdout.trim() : null;
  const old = fs.readFileSync(path.join(root, 'assets/supabase-client.js'), 'utf8').match(/const SUPABASE_ANON_KEY = '([^']+)'/)?.[1];
  need(old, 'production data-client key preimage missing');
  const url = await getSecret('WEBSITE_STAGE_SUPABASE_URL', 'website.supabase-stage-client');
  need(url === STAGING_DATA_ORIGIN, 'stage-client URL differs from the existing isolated origin');
  const anon = stagePublicAnon(await getSecret('WEBSITE_STAGE_SUPABASE_ANON_KEY', 'website.supabase-stage-client'), old);
  const parent = path.join(root, '.cache/staging-tmp');
  for (const relative of ['.cache', '.cache/staging-tmp']) {
    const dir = path.join(root, relative);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { mode: 0o700 });
    need(fs.lstatSync(dir).isDirectory() && !fs.lstatSync(dir).isSymbolicLink(), 'private prepared parent is not an owned directory');
  }
  const directory = fs.mkdtempSync(path.join(parent, 'isolated-data-'));
  const tree = path.join(directory, 'tree');
  fs.mkdirSync(tree, { mode: 0o700 });
  const substitutions = [];
  assertArchiveSources(root, before.map(row => row.file));
  for (const row of before) {
    const raw = fs.readFileSync(path.join(root, row.file));
    need(raw.length === row.bytes && hash(raw) === row.sha256, 'source changed during isolated preparation');
    const output = transformStageSource(row.file, raw, old, anon);
    const file = path.join(tree, row.file);
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    fs.writeFileSync(file, output, { flag: 'wx', mode: 0o600 });
    if (!output.equals(raw)) substitutions.push({ file: row.file, sourceSha256: row.sha256, stageSha256: hash(output) });
  }
  // Git-aware builders/checkers must see this materialized tree, rather than
  // inheriting the parent checkout's ignored .cache prefix. Intent-to-add
  // records filenames without creating commits, remotes or content objects.
  const indexPreparedTree = () => {
    const indexed = spawnSync('git', ['add', '--intent-to-add', '--all'], { cwd: tree, encoding: 'utf8', windowsHide: true, timeout: 120000 });
    need(indexed.status === 0 && !indexed.error && !indexed.signal, 'private staging Git inventory failed');
  };
  const initialized = spawnSync('git', ['init', '--quiet', '--initial-branch=main'], { cwd: tree, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  need(initialized.status === 0 && !initialized.error && !initialized.signal, 'private staging Git context failed');
  indexPreparedTree();
  const run = runProducer || ((producer, cwd) => {
    const r = spawnSync(process.execPath, [path.join(cwd, producer)], { cwd, encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 1048576 });
    // No stdout/stderr is retained: prepared browser sources contain public keys.
    need(r.status === 0 && !r.error && !r.signal, `isolated preparation producer failed: ${producer}`);
  });
  for (const producer of PRODUCTION_INPUT_PRODUCERS) await run(producer, tree);
  indexPreparedTree();
  need(JSON.stringify(sourceRows(root)) === JSON.stringify(before), 'production source inventory changed during isolated preparation');
  const policy = JSON.parse(fs.readFileSync(path.join(tree, 'config/served-surface.json')));
  const files = preparedFiles(tree, policy);
  verifyStageEndpoints(tree, files);
  assertArchiveSources(tree, files);
  const rows = files.map(file => { const raw = fs.readFileSync(path.join(tree, file)); return { file, bytes: raw.length, sha256: hash(raw) }; });
  const report = { schemaVersion: 1, scope: 'current-source-isolated-static-preparation', preparedAt: new Date().toISOString(), sourceHead, sourceInventorySha256: sourceHash,
    sourceRows: before, stageOrigin: STAGING_DATA_ORIGIN, stagePublicAnonSha256: hash(Buffer.from(anon)), substitutions,
    producers: PRODUCTION_INPUT_PRODUCERS, servedRows: rows, servedInventorySha256: hash(Buffer.from(JSON.stringify(rows))),
    currentWorkerDataTargetVerified: false, authenticatedAcceptance: false, productionAcceptance: false };
  const reportPath = path.join(directory, 'preparation.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  return { tree, files, reportPath, report, assertSourceUnchanged: () => need(JSON.stringify(sourceRows(root)) === JSON.stringify(before), 'production source changed after isolated preparation') };
}
