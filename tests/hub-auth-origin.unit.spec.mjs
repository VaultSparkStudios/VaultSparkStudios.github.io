import test from 'node:test';
import assert from 'node:assert/strict';
import { handleHubRequest } from '../cloudflare/hub-auth.js';

const ENV = { HUB_SESSION_SECRET: 'test-session-secret', HUB_AUTH_USER: 'owner', HUB_AUTH_PASSWORD: 'test-password' };

async function signedInCookie(env) {
  const res = await handleHubRequest(new Request('https://hub.vaultsparkstudios.com/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: env.HUB_AUTH_PASSWORD }),
  }), env);
  assert.equal(res.status, 200);
  return res.headers.get('Set-Cookie').split(';')[0];
}

async function proxiedUrl(env, path) {
  const cookie = await signedInCookie(env);
  const seen = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (req) => { seen.push(new URL(req.url)); return new Response('hub page', { status: 200 }); };
  try {
    const res = await handleHubRequest(new Request(`https://hub.vaultsparkstudios.com${path}`, { headers: { Cookie: cookie } }), env);
    assert.equal(res.status, 200);
  } finally { globalThis.fetch = original; }
  assert.equal(seen.length, 1);
  return seen[0];
}

test('a signed-in Hub request proxies to the Cloudflare Pages deploy', async () => {
  const url = await proxiedUrl(ENV, '/projects/');
  assert.equal(url.origin, 'https://vaultsparkstudios-website.pages.dev');
  assert.equal(url.pathname, '/studio-hub/projects/');
});

test('the Hub never proxies to the legacy github.io copy or the apex', async () => {
  const url = await proxiedUrl(ENV, '/');
  assert.notEqual(url.hostname, 'vaultsparkstudios.github.io');
  assert.notEqual(url.hostname, 'vaultsparkstudios.com');
  assert.equal(url.pathname, '/studio-hub/');
});

test('HUB_ORIGIN still overrides the default origin', async () => {
  const url = await proxiedUrl({ ...ENV, HUB_ORIGIN: 'https://origin.example.test/' }, '/');
  assert.equal(url.origin, 'https://origin.example.test');
});
