import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { spawnSync } from '../scripts/lib/safe-spawn.mjs';
import { stageContentBytes, stageShellMap, stagePublicAnon, transformStageSource, verifyStageEndpoints, prepareIsolatedData, staticRelativeImports, PRODUCTION_DATA_HOST, STAGING_DATA_ORIGIN } from '../scripts/lib/staging-isolated-data.mjs';

const old = 'sb_publishable_unit_test_production_only';
const anon = 'sb_publishable_unit_test_isolated_only';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

test('anonymous activity feeds follow the configured data service and never report missing data as zero', async () => {
  const file = 'assets/supabase-public.js';
  const source = fs.readFileSync(file);
  const version = sha(Buffer.from(source.toString().replace(/\r\n/g, '\n'))).slice(0, 12);
  assert.ok(fs.readFileSync('index.html', 'utf8').includes(`src="${file}?v=${version}"`),
    'Update the homepage public client version when the client changes');
  for (const isolated of [true, false]) {
    const requests = [];
    const window = {};
    const client = isolated ? transformStageSource(file, source, old, anon) : source;
    runInNewContext(client.toString(), { window, URLSearchParams, fetch: async url => {
      requests.push(new URL(url).origin);
      return { ok: true, headers: { get: () => '0-0/9' }, json: async () => [] };
    } });
    for (const table of ['public_leaderboard', 'challenge_submissions', 'game_sessions']) {
      const query = window.VSPublic.from(table).select('id').count();
      const response = await query.get();
      assert.equal(response.error, isolated ? 'feed_unavailable' : null);
      assert.equal(response.count, isolated ? null : 9);
      assert.equal(await query.headCount(), isolated ? null : 9);
    }
    assert.equal(requests.length, isolated ? 0 : 6);
    await window.VSPublic.from('other_public_feed').get();
    assert.deepEqual([...new Set(requests)], [isolated ? STAGING_DATA_ORIGIN : 'https://' + PRODUCTION_DATA_HOST]);
  }
});

test('checker import closure ignores commented examples and generated template imports', () => {
  assert.deepEqual(staticRelativeImports(`/*\nimport { fake } from './lib/lib/missing.mjs';\n*/\nimport { real } from './real.mjs';\nconst generated = \`\nimport './not-an-input.mjs';\n\`;\n// import './comment.mjs';\nimport './side-effect.mjs';`), ['./real.mjs', './side-effect.mjs']);
  assert.deepEqual(staticRelativeImports("import{x}from'./one.mjs';import{y}from'./two.mjs';"), ['./one.mjs', './two.mjs']);
});

test('public stage key rejects service role, unchanged production and malformed input', () => {
  assert.equal(stagePublicAnon(anon, old), anon);
  const token = role => 'eyJ0eXAiOiJKV1QifQ.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.fixture-signature';
  assert.throws(() => stagePublicAnon(token('service_role'), old));
  assert.equal(stagePublicAnon(token('anon'), old), token('anon'));
  for (const key of [old, '', 'arbitrary-key-that-is-not-public']) assert.throws(() => stagePublicAnon(key, old));
});

test('a content page sent to isolated staging uses the staging scripts, digests and data address', () => {
  const sri = b => 'sha384-' + crypto.createHash('sha384').update(b).digest('base64');
  const client = (host, key, end = '') => Buffer.from(`const url='https://${host}'; const key='${key}';${end}`);
  const live = client(PRODUCTION_DATA_HOST, old), stage = client(new URL(STAGING_DATA_ORIGIN).hostname, anon), same = Buffer.from('shared');
  const shell = (name, raw) => ({ source: `assets/${name}.js`, path: `assets/${name}.shell-${sha(raw).slice(0, 10)}.js`, hash: sha(raw).slice(0, 10) });
  const manifest = assets => Buffer.from(JSON.stringify({ schemaVersion: '1.0', assets }));
  const git = { client: shell('client', live), other: shell('other', same) }, observed = { client: shell('client', stage), other: shell('other', same) };
  const map = (candidate, readObserved = () => stage) => stageShellMap({ observedManifest: manifest(observed), gitManifest: manifest(git), candidateManifest: manifest(candidate), readGit: () => live, readObserved, oldAnon: old, anon });
  const page = client => Buffer.from(`<link rel="preconnect" href="https://${PRODUCTION_DATA_HOST}"><script src="/${client.path}" integrity="${sri(live)}"></script><script src="/${git.other.path}"></script><template><script src="/${client.path}"></script></template>`);
  const shells = map({ ...git, added: shell('added', same) });
  assert.deepEqual(shells.map(s => s.key), ['client'], 'shared scripts stay as they are');
  assert.equal(stageContentBytes('faith/index.html', page(git.client), { oldAnon: old, anon, shells }).toString(),
    `<link rel="preconnect" href="${STAGING_DATA_ORIGIN}"><script src="/${observed.client.path}" integrity="${sri(stage)}"></script><script src="/${git.other.path}"></script><template><script src="/${observed.client.path}"></script></template>`);
  const image = Buffer.from([0, 255, 1]);
  assert.equal(stageContentBytes('assets/faith/card.png', image, { oldAnon: old, anon, shells }), image);
  const changed = shell('client', Buffer.from('new client'));
  assert.throws(() => stageContentBytes('faith/index.html', page(changed), { oldAnon: old, anon, shells: map({ ...git, client: changed }) }), /needs a new staging build of client/);
  assert.throws(() => map(git, () => Buffer.from('tampered')), /does not match its name/);
  const patched = client(new URL(STAGING_DATA_ORIGIN).hostname, anon, ' extra();');
  assert.throws(() => stageShellMap({ observedManifest: manifest({ ...observed, client: shell('client', patched) }), gitManifest: manifest(git), candidateManifest: manifest(git), readGit: () => live, readObserved: () => patched, oldAnon: old, anon }), /more than its data service/);
});

test('source mapping rewrites data hostname and public key without editing hashed bundles/history', () => {
  const raw = Buffer.from(`const url='https://${PRODUCTION_DATA_HOST}'; const key='${old}';`);
  assert.equal(transformStageSource('assets/supabase-client.js', raw, old, anon).toString(), `const url='${STAGING_DATA_ORIGIN}'; const key='${anon}';`);
  assert.equal(transformStageSource('assets/client.shell-abcdef1234.js', raw, old, anon), raw);
  assert.equal(transformStageSource('api/staging-health.json', raw, old, anon), raw);
});

test('CSP mapping removes production script source while preserving stage connect source', () => {
  const raw = Buffer.from(`const THIRD_PARTY_SCRIPT_SOURCES = [\n  'https://${PRODUCTION_DATA_HOST}',\n];\nconst connect = 'https://${PRODUCTION_DATA_HOST}';`);
  const mapped = transformStageSource('config/csp-policy.mjs', raw, old, anon).toString();
  assert.ok(!mapped.includes(PRODUCTION_DATA_HOST));
  assert.ok(mapped.includes(STAGING_DATA_ORIGIN));
  assert.throws(() => transformStageSource('config/csp-policy.mjs', Buffer.from('unexpected'), old, anon));
});

test('split SDK anon token is rewritten only with correct production anon role/ref', () => {
  const token = 'eyJ0eXAiOiJKV1QifQ.' + Buffer.from(JSON.stringify({ role: 'anon', ref: 'fjnpzjjyhnpmunfoycrp' })).toString('base64url') + '.sig';
  const raw = Buffer.from(`var SUPABASE_ANON = [${token.split('.').map(p => `'${p}'`).join(',')}].join('.');`);
  assert.equal(transformStageSource('assets/vault-sdk.js', raw, old, anon).toString(), `var SUPABASE_ANON = '${anon}';`);
  assert.throws(() => transformStageSource('assets/vault-sdk.js', Buffer.from('no split token'), old, anon));
});

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stage-data-unit-'));
  fs.mkdirSync(path.join(root, 'assets'));
  fs.mkdirSync(path.join(root, 'config'));
  fs.writeFileSync(path.join(root, 'assets/supabase-client.js'), `const SUPABASE_URL = 'https://${PRODUCTION_DATA_HOST}';\nconst SUPABASE_ANON_KEY = '${old}';`);
  fs.writeFileSync(path.join(root, 'index.html'), '<p>fixture</p>');
  fs.writeFileSync(path.join(root, 'config/served-surface.json'), JSON.stringify({ exact: ['index.html'], prefixes: ['assets/'] }));
  const names = ['assets/supabase-client.js', 'config/served-surface.json', 'index.html'];
  const rows = () => names.map(file => { const b = fs.readFileSync(path.join(root, file)); return { file, bytes: b.length, sha256: sha(b) }; });
  const secret = async key => key.endsWith('_URL') ? STAGING_DATA_ORIGIN : anon;
  return { root, rows, secret, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test('private preparation preserves production bytes, records exact hashes and runs only four producers', async () => {
  const f = fixture();
  try {
    assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: f.root, windowsHide: true }).status, 0);
    fs.writeFileSync(path.join(f.root, '.gitignore'), '.cache/\n');
    assert.equal(spawnSync('git', ['add', '--intent-to-add', '--all'], { cwd: f.root, windowsHide: true }).status, 0);
    const before = f.rows(), calls = [];
    const prepared = await prepareIsolatedData({ root: f.root, getSecret: f.secret, sourceRows: f.rows, runProducer: (script, cwd) => {
      calls.push(script);
      assert.ok(cwd.startsWith(path.join(f.root, '.cache/staging-tmp/isolated-data-')));
      const files = spawnSync('git', ['ls-files'], { cwd, encoding: 'utf8', windowsHide: true });
      assert.equal(files.status, 0);
      assert.ok(files.stdout.split('\n').includes('index.html'), 'Git-aware builders see the prepared tree, not its ignored parent prefix');
      if (calls.length === 1) fs.writeFileSync(path.join(cwd, 'assets/producer-generated.js'), '/* local generated fixture */');
    } });
    assert.deepEqual(f.rows(), before);
    assert.equal(calls.length, 4);
    assert.equal(prepared.report.substitutions.length, 1);
    assert.equal(prepared.report.currentWorkerDataTargetVerified, false);
    assert.equal(prepared.report.stagePublicAnonSha256, sha(Buffer.from(anon)));
    assert.ok(!fs.readFileSync(prepared.reportPath, 'utf8').includes(anon));
    assert.ok(!prepared.files.some(file => file.startsWith('config/')));
    assert.ok(!prepared.files.some(file => file.startsWith('.git/')));
    const tracked = spawnSync('git', ['ls-files'], { cwd: prepared.tree, encoding: 'utf8', windowsHide: true });
    assert.ok(tracked.stdout.split('\n').includes('assets/producer-generated.js'), 'post-build inventory includes generated assets');
    assert.notEqual(spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: prepared.tree, windowsHide: true }).status, 0, 'private build creates no commit');
    prepared.assertSourceUnchanged();
    fs.appendFileSync(path.join(f.root, 'index.html'), 'changed');
    assert.throws(prepared.assertSourceUnchanged, /source changed/);
  } finally { f.cleanup(); }
});

test('wrong stage origin refuses before scratch allocation or producer calls', async () => {
  const f = fixture();
  try {
    await assert.rejects(prepareIsolatedData({ root: f.root, getSecret: async () => 'https://' + PRODUCTION_DATA_HOST, sourceRows: f.rows }), /stage-client URL/);
    assert.ok(!fs.existsSync(path.join(f.root, '.cache')));
  } finally { f.cleanup(); }
});

test('producer-side source mutation and untransformed executable both fail closed', async () => {
  const f = fixture();
  try {
    await assert.rejects(prepareIsolatedData({ root: f.root, getSecret: f.secret, sourceRows: f.rows, runProducer: () => fs.appendFileSync(path.join(f.root, 'index.html'), '.') }), /source inventory changed/);
    assert.throws(() => verifyStageEndpoints(f.root, ['assets/supabase-client.js']), /production data endpoint/);
  } finally { f.cleanup(); }
});
