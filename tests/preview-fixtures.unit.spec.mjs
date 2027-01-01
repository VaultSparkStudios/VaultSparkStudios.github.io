// Browser tests must never read the live member database.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from '../scripts/lib/safe-spawn.mjs';
import { FIXTURE_TABLES, PRODUCTION_DATA_ORIGIN, fixtureResponse, fixturesEnabled, rewriteDataOrigin } from '../scripts/lib/preview-fixtures.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const server = path.join(root, 'scripts', 'local-preview-server.mjs');
const ask = (target, options = {}) => fixtureResponse({ url: new URL(target, 'http://127.0.0.1:1'), ...options });
const rows = response => JSON.parse(response.body);

async function start(t, env) {
  const child = spawn(process.execPath, [server], { cwd: root, env: { ...process.env, LOCAL_PREVIEW_HOST: '127.0.0.1', LOCAL_PREVIEW_PORT: '0', ...env }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  t.after(async () => { if (child.exitCode === null) { child.kill(); await once(child, 'exit'); } });
  let output = '';
  for await (const chunk of child.stdout) {
    output += chunk;
    const match = /running at (http:\/\/\S+)/.exec(output);
    if (match) return match[1];
  }
  throw new Error('Preview did not start');
}

test('fixture mode is explicit and only valid on this machine', () => {
  assert.equal(fixturesEnabled({}, '127.0.0.1'), false);
  assert.equal(fixturesEnabled({ LOCAL_PREVIEW_FIXTURES: '0' }, '0.0.0.0'), false);
  assert.equal(fixturesEnabled({ LOCAL_PREVIEW_FIXTURES: '1' }, '127.0.0.1'), true);
  assert.throws(() => fixturesEnabled({ LOCAL_PREVIEW_FIXTURES: '1' }, '0.0.0.0'), /loopback/);
  assert.throws(() => fixturesEnabled({ LOCAL_PREVIEW_FIXTURES: 'yes' }, '127.0.0.1'), /must be 1 or 0/);
  const refused = spawnSync(process.execPath, [server], { cwd: root, env: { ...process.env, LOCAL_PREVIEW_HOST: '0.0.0.0', LOCAL_PREVIEW_PORT: '0', LOCAL_PREVIEW_FIXTURES: '1' }, encoding: 'utf8', timeout: 15_000, windowsHide: true });
  assert.notEqual(refused.status, 0);
});

test('sample reads support the filters, order, limits and counts pages use', () => {
  const total = ask('/__fixture/rest/v1/public_leaderboard?select=id', { prefer: 'count=exact' });
  assert.equal(total.status, 200);
  assert.equal(total.headers['Content-Range'], '0-2/3');
  const sparked = ask('/__fixture/rest/v1/public_leaderboard?select=id&is_sparked=eq.true', { prefer: 'count=exact' });
  assert.equal(sparked.headers['Content-Range'], '0-0/1');
  assert.deepEqual(rows(ask('/__fixture/rest/v1/public_leaderboard?select=points&order=points.asc&limit=2')), [{ points: 25 }, { points: 640 }]);
  assert.deepEqual(rows(ask('/__fixture/rest/v1/public_leaderboard?select=username&points=gte.640&order=points.desc')).map(r => r.username), ['Sample Keeper', 'Sample Scout']);
  assert.deepEqual(rows(ask('/__fixture/rest/v1/polls?select=*')), []);
});

test('writes and unknown requests are refused, never forwarded', () => {
  for (const method of ['POST', 'PATCH', 'PUT', 'DELETE']) assert.equal(ask('/__fixture/rest/v1/polls', { method }).status, 403);
  assert.equal(ask('/__fixture/rest/v1/not_a_table').status, 404);
  assert.equal(ask('/__fixture/rest/v1/constructor').status, 404);
  assert.equal(ask('/__fixture/functions/v1/ask-ignis').status, 404);
  assert.equal(ask('/index.html'), null);
});

test('sample members are plainly synthetic', () => {
  for (const member of FIXTURE_TABLES.public_leaderboard) assert.match(member.username, /^Sample /);
});

test('the served pages and scripts never name the production data host in fixture mode', async t => {
  const origin = await start(t, { LOCAL_PREVIEW_FIXTURES: '1' });
  for (const page of ['/', '/membership/', '/community/', '/assets/supabase-public.js', '/assets/supabase-client.js']) {
    const text = await (await fetch(origin + page)).text();
    assert.ok(!text.includes(PRODUCTION_DATA_ORIGIN), page + ' still names the production data host');
  }
  assert.match(await (await fetch(origin + '/assets/supabase-public.js')).text(), /127\.0\.0\.1:\d+\/__fixture/);
});

test('the ordinary preview serves the committed bytes', async t => {
  const origin = await start(t, { LOCAL_PREVIEW_FIXTURES: '' });
  assert.equal(await (await fetch(origin + '/assets/supabase-public.js')).text(), fs.readFileSync(path.join(root, 'assets/supabase-public.js'), 'utf8'));
  assert.equal((await fetch(origin + '/__fixture/rest/v1/polls')).status, 404);
});

test('a script with an integrity hash never needs the rewrite', () => {
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const [, src] of home.matchAll(/<script[^>]*src="(\/[^"]+)"[^>]*integrity=/g)) {
    const text = fs.readFileSync(path.join(root, src), 'utf8');
    assert.equal(rewriteDataOrigin(text, 'http://127.0.0.1:1'), text, src);
  }
});

test('every hosted job that starts the preview uses sample data', () => {
  const dir = path.join(root, '.github', 'workflows');
  for (const name of fs.readdirSync(dir).filter(file => file.endsWith('.yml'))) {
    const text = fs.readFileSync(path.join(dir, name), 'utf8');
    const starts = text.split('node scripts/local-preview-server.mjs &').length - 1;
    const enabled = text.match(/^\s+LOCAL_PREVIEW_FIXTURES: '1'\s*$/gm)?.length ?? 0;
    assert.equal(enabled, starts, name);
  }
});
