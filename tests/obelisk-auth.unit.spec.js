import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { PublicFormRateLimiter } from '../cloudflare/public-form-rate-limit.mjs';
import { authSessionCreate } from '../cloudflare/auth-state-store.mjs';
import authWorker from '../cloudflare/security-headers-worker.js';
import {
  safeReturnPath,
  verifyObeliskIdToken,
  ensureSupabaseIdentityLink,
  issueSupabaseCompatibilitySession,
  authenticateObeliskRequest,
  handleObeliskAuthRequest,
  revokeObeliskTokens,
  endSessionUrl,
  supabaseSessionFresh,
  linkFailureCode,
  linkFailureReceipt,
  LINK_FAILURE_CODES,
  journeyReceipt,
  __test,
} from '../cloudflare/obelisk-auth.js';

test('S305: journey receipts are bounded and identifier-free even under hostile detail', () => {
  const hostile = {
    attempted: true,
    revoked: ['refresh_token', 'access_token'],
    failed: [],
    reason: 'user f@x.com sub obk_9f2 token eyJhbGciOiJFUzI1NiJ9.payload.sig',
    email: 'f@x.com',
    sub: 'obk_9f2',
  };
  const logout = journeyReceipt('logout', hostile);
  const serialized = JSON.stringify(logout);
  assert.equal(logout.leg, 'logout');
  assert.equal(logout.attempted, true);
  assert.equal(logout.revoked, 2);
  assert.equal(logout.failed, 0);
  assert.equal(logout.reason, null, 'a reason outside the bounded set must not pass through');
  assert.ok(!/@|eyJ|obk_/.test(serialized), 'no email/JWT/subject shapes may survive');

  const callback = journeyReceipt('callback', hostile);
  assert.deepEqual(Object.keys(callback).sort(), ['at', 'leg', 'version'], 'non-logout legs carry no detail at all');

  assert.equal(journeyReceipt('evil-leg').leg, 'unknown');
  assert.equal(journeyReceipt('logout', { reason: 'not_implemented', attempted: false }).reason, 'not_implemented');
});

function durableFixture() {
  const objects = new Map(), calls = [];
  return { objects, calls, idFromName: name => name, get(name) {
    if (!objects.has(name)) {
      const values = new Map(); let queue = Promise.resolve();
      const storage = { get: async key => structuredClone(values.get(key)), put: async (key, value) => values.set(key, structuredClone(value)),
        delete: async key => values.delete(key), setAlarm: async value => { storage.alarmAt = value; },
        transaction(fn) { const next = queue.then(() => fn(storage)); queue = next.catch(() => {}); return next; } };
      objects.set(name, { values, storage, object: new PublicFormRateLimiter({ storage }) });
    }
    return { fetch: async (url, init) => { calls.push({ name, ...JSON.parse(init.body) }); return objects.get(name).object.fetch(new Request(url, init)); } };
  } };
}
function onlyFlow(kv) { return [...kv.durable.objects].find(([name]) => name.startsWith('auth-flow:'))[1].values.get('auth-state'); }
class FakeKv {
  constructor() { this.values = new Map(); this.durable = durableFixture(); }
  async get(key) { return this.values.get(key) || null; }
  async put(key, value) { this.values.set(key, value); }
  async delete(key) { this.values.delete(key); }
}

function response(body, status = 200) {
  return Response.json(body, { status });
}

function cookieValue(headers, name) {
  const values = typeof headers.getSetCookie === 'function'
    ? headers.getSetCookie()
    : [headers.get('set-cookie') || ''];
  const match = values.join('\n').match(new RegExp(`(?:^|\\n|,\\s*)${name}=([^;]*)`));
  return match?.[1] || null;
}

function b64url(value) {
  const bytes = value instanceof Uint8Array ? value : new TextEncoder().encode(value);
  return Buffer.from(bytes).toString('base64url');
}

async function identityFixture({ issuer = 'https://identity.test', audience = 'vaultsparkstudios-website', nonce = 'nonce-1' } = {}) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  Object.assign(jwk, { kid: 'current', use: 'sig', alg: 'ES256' });
  const claims = {
    iss: issuer,
    aud: audience,
    sub: 'obl_person_123',
    email: 'member@example.com',
    email_verified: true,
    name: 'Vault Member',
    nonce,
    iat: Math.floor(Date.now() / 1000) - 5,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const header = b64url(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: 'current' }));
  const payload = b64url(JSON.stringify(claims));
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(`${header}.${payload}`)
  );
  return { token: `${header}.${payload}.${b64url(new Uint8Array(signature))}`, claims, jwk };
}

test('safeReturnPath permits only bounded same-origin paths', () => {
  assert.equal(safeReturnPath('/investor-portal/?tab=updates'), '/investor-portal/?tab=updates');
  assert.equal(safeReturnPath('https://evil.example/x'), '/vault-member/');
  assert.equal(safeReturnPath('//evil.example/x'), '/vault-member/');
  assert.equal(safeReturnPath('/ok\r\nSet-Cookie:x=1'), '/vault-member/');
});

test('signed session values reject tampering', async () => {
  const env = { CSRF_SIGNING_KEY: 'test-signing-key-with-sufficient-entropy' };
  const signed = await __test.signedValue('session_123', env);
  assert.equal(await __test.verifySignedValue(signed, env), 'session_123');
  assert.equal(await __test.verifySignedValue(`${signed}x`, env), null);
});

test('corrupt flow state fails closed before token exchange', async () => {
  const kv = new FakeKv();
  const env = {
    RATE_LIMIT: kv, FORM_RATE_LIMIT: kv.durable,
    CSRF_SIGNING_KEY: 'corrupt-flow-signing-key-with-sufficient-entropy',
    OBELISK_ISSUER: 'https://identity.test',
  };
  const fetchImpl = async (input) => {
    if (String(input).endsWith('/.well-known/openid-configuration')) {
      return response({
        issuer: 'https://identity.test',
        authorization_endpoint: 'https://identity.test/authorize',
        token_endpoint: 'https://identity.test/token',
        jwks_uri: 'https://identity.test/jwks',
      });
    }
    throw new Error('token exchange must not run for corrupt flow state');
  };
  const start = await handleObeliskAuthRequest(
    new Request('https://vaultsparkstudios.com/login?return=/vault-member/'), env, null, { fetchImpl }
  );
  const authorization = new URL(start.headers.get('location'));
  const state = authorization.searchParams.get('state');
  onlyFlow(kv).record = null;
  const flowCookie = cookieValue(start.headers, 'vs_obelisk_flow');
  const callback = await handleObeliskAuthRequest(new Request(
    `https://vaultsparkstudios.com/auth/callback?code=one-time-code&state=${encodeURIComponent(state)}`,
    { headers: { Cookie: `vs_obelisk_flow=${flowCookie}` } }
  ), env, null, { fetchImpl });
  assert.equal(callback.status, 302);
  assert.equal(new URL(callback.headers.get('location'), 'https://vaultsparkstudios.com').searchParams.get('auth_error'), 'flow_expired');
  assert.equal(await kv.get(`auth:flow:${state}`), null);
});

test('bridge outage rejects a stale browser session and clears legacy storage', async () => {
  const source = await readFile(new URL('../assets/supabase-client.js', import.meta.url), 'utf8');
  let session = {
    access_token: 'stale-access',
    refresh_token: 'stale-refresh',
    user: { id: 'stale-user', email: 'stale@example.com' },
  };
  const storage = {
    'sb-project-auth-token': JSON.stringify(session),
    removeItem(key) { delete this[key]; },
  };
  const auth = {
    async getSession() { return { data: { session }, error: null }; },
    async setSession(next) { session = { ...next, user: { id: 'linked-user' } }; return { data: { session }, error: null }; },
    async signOut() { session = null; return { data: {}, error: null }; },
  };
  const window = {
    supabase: {
      createClient(_url, _key, options) {
        assert.equal(options.auth.persistSession, false);
        assert.equal(options.auth.autoRefreshToken, false);
        return { auth };
      },
    },
    localStorage: storage,
    fetch: async () => { throw new Error('bridge offline'); },
    location: { pathname: '/vault-member/', search: '', hash: '', assign() {} },
    dispatchEvent() {},
  };
  class CustomEvent { constructor(type, options) { this.type = type; this.detail = options?.detail; } }
  vm.runInNewContext(source, { window, URL, URLSearchParams, CustomEvent, Promise, Error, Object }, {
    filename: 'assets/supabase-client.js',
  });
  const authority = await window.VSAuthReady;
  const loaded = await window.VSSupabase.auth.getSession();
  assert.equal(authority.authenticated, false);
  assert.equal(loaded.data.session, null);
  assert.match(loaded.error.message, /bridge is unreachable/);
  assert.equal(storage['sb-project-auth-token'], undefined);
});

test('portal bootstrap stays anonymous without requesting compatibility credentials', async () => {
  const source = await readFile(new URL('../assets/supabase-client.js', import.meta.url), 'utf8');
  let session = null;
  const calls = [];
  const auth = {
    async getSession() { return { data: { session }, error: null }; },
    async setSession(next) { session = next; return { data: { session }, error: null }; },
    async signOut() { session = null; return { data: {}, error: null }; },
  };
  const window = {
    supabase: { createClient() { return { auth }; } },
    localStorage: { removeItem() {} },
    fetch: async (url) => {
      calls.push(url);
      if (url === '/api/auth/me') return response({ ok: true, identity: null });
      throw new Error(`unexpected credential request: ${url}`);
    },
    location: { pathname: '/vault-member/', search: '', hash: '', assign() {} },
    dispatchEvent() {},
  };
  class CustomEvent { constructor(type, options) { this.type = type; this.detail = options?.detail; } }
  vm.runInNewContext(source, { window, URL, URLSearchParams, CustomEvent, Promise, Error, Object }, {
    filename: 'assets/supabase-client.js',
  });
  const authority = await window.VSAuthReady;
  assert.equal(authority.authenticated, false);
  assert.deepEqual(calls, ['/api/auth/me']);
});

test('ambient identity requests a compatibility bearer only after verified edge identity', async () => {
  const source = await readFile(new URL('../assets/signed-in-state.js', import.meta.url), 'utf8');
  const listeners = new Map();
  const document = {
    readyState: 'complete',
    body: { setAttribute() {} },
    documentElement: { setAttribute() {} },
    addEventListener(type, callback) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(callback);
    },
    removeEventListener(type, callback) { listeners.get(type)?.delete(callback); },
    dispatchEvent(event) { listeners.get(event.type)?.forEach((callback) => callback(event)); },
  };
  const calls = [];
  const identity = {
    provider: 'obelisk',
    sub: 'obl_person_123',
    supabaseUserId: '33333333-3333-4333-8333-333333333333',
    email: 'member@example.com',
    name: 'Vault Member',
  };
  const dataSession = {
    access_token: 'memory-only-access',
    refresh_token: 'memory-only-refresh',
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: identity.supabaseUserId, email: identity.email },
  };
  const window = {
    fetch: async (url) => {
      calls.push(url);
      if (url === '/api/auth/me') return response({ ok: true, identity });
      if (url === '/api/auth/session') return response({ ok: true, identity, supabase: dataSession });
      return response({}, 404);
    },
    dispatchEvent() {},
  };
  class CustomEvent { constructor(type, options) { this.type = type; this.detail = options?.detail; } }
  vm.runInNewContext(source, {
    window, document, CustomEvent, Promise, Date, Error, Object, setTimeout: (callback) => callback(),
  }, { filename: 'assets/signed-in-state.js' });
  const publicIdentity = await window.VSSignedInState.whenReady();
  assert.equal(publicIdentity.identityId, identity.sub);
  assert.deepEqual(calls, ['/api/auth/me']);
  const loaded = await window.VSSignedInState.getDataSession();
  assert.equal(loaded.access_token, 'memory-only-access');
  assert.deepEqual(calls, ['/api/auth/me', '/api/auth/session']);
  assert.equal(window.VSSignedInState.getDataSessionCached().user.id, identity.supabaseUserId);
});

test('ES256 verification enforces issuer, audience, nonce, signature, and verified email', async () => {
  const fixture = await identityFixture();
  const config = { issuer: fixture.claims.iss, clientId: fixture.claims.aud };
  const fetchImpl = async (input) => {
    const url = String(input);
    if (url.endsWith('/.well-known/openid-configuration')) {
      return response({ issuer: config.issuer, authorization_endpoint: `${config.issuer}/authorize`, token_endpoint: `${config.issuer}/token`, jwks_uri: `${config.issuer}/jwks` });
    }
    if (url.endsWith('/jwks')) return response({ keys: [fixture.jwk] });
    throw new Error(`unexpected URL: ${url}`);
  };
  const claims = await verifyObeliskIdToken(fixture.token, { config, nonce: 'nonce-1', fetchImpl });
  assert.equal(claims.sub, 'obl_person_123');
  await assert.rejects(
    verifyObeliskIdToken(fixture.token, { config, nonce: 'wrong', fetchImpl }),
    /id_token_nonce_invalid/
  );
});

test('identity continuity keeps an existing UUID and auth email when the provider email changes', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const userId = '11111111-1111-4111-8111-111111111111';
  const claims = { sub: 'obl_person_123', email: 'member@example.com' };
  const calls = [];
  let user = {
    id: userId,
    email: claims.email,
    last_sign_in_at: '2026-01-01T00:00:00Z',
    app_metadata: { obelisk_sub: claims.sub, existing_role: 'member' },
  };
  const fetchImpl = async (input, init = {}) => {
    const url = String(input);
    const method = init.method || 'GET';
    calls.push({ url, method, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/auth/v1/admin/users?page=') && method === 'GET') return response({ users: [user] });
    if (url.endsWith(`/auth/v1/admin/users/${userId}`) && method === 'PUT') {
      const body = JSON.parse(init.body);
      user = { ...user, app_metadata: body.app_metadata };
      return response(user);
    }
    throw new Error(`unexpected request: ${method} ${url}`);
  };
  const link = await ensureSupabaseIdentityLink(claims, { config, serviceRole: 'service-role', fetchImpl });
  assert.equal(link.userId, userId);
  assert.equal(link.compatibilityEmail, claims.email);
  const rotated = await ensureSupabaseIdentityLink(
    { ...claims, email: 'new-address@example.com' },
    { config, serviceRole: 'service-role', fetchImpl }
  );
  assert.equal(rotated.userId, userId);
  assert.equal(rotated.email, 'new-address@example.com');
  assert.equal(rotated.compatibilityEmail, claims.email);
  assert.equal(user.app_metadata.obelisk_verified_email, 'new-address@example.com');
  assert.equal(user.app_metadata.existing_role, 'member');
  assert.equal(user.email, claims.email);
  assert.equal(calls.filter((call) => call.method === 'PUT').every((call) => !('email' in call.body)), true);
});

test('first Obelisk login creates one confirmed compatibility user with privileged link metadata', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const claims = { sub: 'obl_person_new', email: 'new@example.com', name: 'New Member' };
  const userId = '12121212-1212-4212-8212-121212121212';
  const calls = [];
  let user = null;
  const fetchImpl = async (input, init = {}) => {
    const url = String(input);
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, method, body });
    if (url.includes('/auth/v1/admin/users?page=') && method === 'GET') return response({ users: user ? [user] : [] });
    if (url.endsWith('/auth/v1/admin/users') && method === 'POST') {
      user = { id: userId, email: body.email, app_metadata: body.app_metadata };
      return response(user);
    }
    if (url.endsWith(`/auth/v1/admin/users/${userId}`) && method === 'PUT') {
      user = { ...user, app_metadata: body.app_metadata };
      return response(user);
    }
    throw new Error(`unexpected request: ${method} ${url}`);
  };
  const linked = await ensureSupabaseIdentityLink(claims, { config, serviceRole: 'service-role', fetchImpl });
  assert.equal(linked.userId, userId);
  assert.equal(linked.existing, false);
  const create = calls.find((call) => call.method === 'POST');
  assert.equal(create.body.email_confirm, true);
  assert.equal(create.body.app_metadata.obelisk_sub, claims.sub);
  assert.equal(create.body.user_metadata.display_name, claims.name);
});

test('duplicate privileged subject links fail closed', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const claims = { sub: 'obl_duplicate', email: 'first@example.com' };
  const fetchImpl = async () => response({ users: [
    { id: 'one', email: claims.email, app_metadata: { obelisk_sub: claims.sub } },
    { id: 'two', email: 'second@example.com', app_metadata: { obelisk_sub: claims.sub } },
  ] });
  await assert.rejects(
    ensureSupabaseIdentityLink(claims, { config, serviceRole: 'service-role', fetchImpl }),
    /identity_subject_duplicate/
  );
});
test('compatibility session is issued server-side from a non-delivery magic-link token', async () => {
  const calls = [];
  const config = { supabaseUrl: 'https://supabase.test', supabaseAnonKey: 'anon' };
  const fetchImpl = async (input, init) => {
    calls.push({ url: String(input), init });
    if (String(input).endsWith('/admin/generate_link')) return response({ hashed_token: 'hashed-one-time-token' });
    if (String(input).endsWith('/auth/v1/verify')) {
      assert.deepEqual(JSON.parse(init.body), { token_hash: 'hashed-one-time-token', type: 'email' });
      return response({ access_token: 'access', refresh_token: 'refresh', user: { id: 'user-id' } });
    }
    throw new Error('unexpected request');
  };
  const session = await issueSupabaseCompatibilitySession('member@example.com', { config, serviceRole: 'service', fetchImpl });
  assert.equal(session.user.id, 'user-id');
  assert.equal(calls.length, 2);
});

test('ambient identity is a clean null projection while compatibility credentials fail closed', async () => {
  const env = { RATE_LIMIT: new FakeKv(), CSRF_SIGNING_KEY: 'anonymous-projection-signing-key' };
  const me = await handleObeliskAuthRequest(new Request('https://vaultsparkstudios.com/api/auth/me'), env);
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { ok: true, identity: null });
  const session = await handleObeliskAuthRequest(new Request('https://vaultsparkstudios.com/api/auth/session'), env);
  assert.equal(session.status, 401);
  assert.deepEqual(await session.json(), { ok: false, code: 'not_authenticated' });
});

test('authorization-code + PKCE callback creates a live edge session without exposing Obelisk tokens', async () => {
  const issuer = 'https://roundtrip-identity.test';
  const kv = new FakeKv();
  const env = {
    RATE_LIMIT: kv, FORM_RATE_LIMIT: kv.durable,
    CSRF_SIGNING_KEY: 'roundtrip-signing-key-with-sufficient-entropy',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role',
    OBELISK_ISSUER: issuer,
    OBELISK_REDIRECT_URI: 'https://vaultsparkstudios.com/auth/callback',
  };
  let fixture;
  const supabaseUserId = '22222222-2222-4222-8222-222222222222';
  const fetchImpl = async (input, init = {}) => {
    const url = String(input);
    if (url === `${issuer}/.well-known/openid-configuration`) {
      return response({ issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`, jwks_uri: `${issuer}/jwks` });
    }
    if (url === `${issuer}/jwks`) return response({ keys: [fixture.jwk] });
    if (url === `${issuer}/token`) {
      assert.equal(new URLSearchParams(init.body).get('code_verifier'), flow.verifier, 'exact stored PKCE verifier used once');
      return response({ id_token: fixture.token, access_token: 'obelisk-access', refresh_token: 'obelisk-refresh', expires_in: 3600 });
    }
    if (url.includes('/auth/v1/admin/users?page=') && (init.method || 'GET') === 'GET') {
      return response({ users: [{
        id: supabaseUserId,
        email: fixture.claims.email,
        last_sign_in_at: '2026-01-01T00:00:00Z',
        app_metadata: { obelisk_sub: fixture.claims.sub },
      }] });
    }
    if (url.endsWith(`/auth/v1/admin/users/${supabaseUserId}`) && init.method === 'PUT') {
      const body = JSON.parse(init.body);
      return response({ id: supabaseUserId, email: fixture.claims.email, app_metadata: body.app_metadata });
    }
    if (url.endsWith('/auth/v1/admin/generate_link')) return response({ hashed_token: 'bridge-token' });
    if (url.endsWith('/auth/v1/verify')) {
      return response({
        access_token: 'supabase-access', refresh_token: 'supabase-refresh', expires_at: Math.floor(Date.now() / 1000) + 3600,
        expires_in: 3600, token_type: 'bearer', user: { id: supabaseUserId, email: fixture.claims.email },
      });
    }
    throw new Error(`unexpected request: ${url} ${init.method || 'GET'}`);
  };

  const start = await handleObeliskAuthRequest(
    new Request('https://vaultsparkstudios.com/login?return=/investor-portal/&intent=signin'), env, null, { fetchImpl }
  );
  assert.equal(start.status, 302);
  const authorization = new URL(start.headers.get('location'));
  assert.equal(authorization.origin, issuer);
  assert.equal(authorization.searchParams.get('code_challenge_method'), 'S256');
  assert.match(authorization.searchParams.get('code_challenge'), /^[A-Za-z0-9_-]{43}$/);
  const state = authorization.searchParams.get('state');
  const flow = onlyFlow(kv).record;
  fixture = await identityFixture({ issuer, nonce: flow.nonce });
  const flowCookie = cookieValue(start.headers, 'vs_obelisk_flow');

  const callback = await handleObeliskAuthRequest(new Request(
    `https://vaultsparkstudios.com/auth/callback?code=one-time-code&state=${encodeURIComponent(state)}`,
    { headers: { Cookie: `vs_obelisk_flow=${flowCookie}` } }
  ), env, null, { fetchImpl });
  assert.equal(callback.status, 302);
  assert.equal(callback.headers.get('location'), '/investor-portal/');
  const sessionCookie = cookieValue(callback.headers, 'vs_portal_session');
  assert.ok(sessionCookie);

  const sessionRequest = new Request('https://vaultsparkstudios.com/api/auth/session', {
    headers: { Cookie: `vs_portal_session=${sessionCookie}` },
  });
  const loaded = await authenticateObeliskRequest(sessionRequest, env, { fetchImpl });
  assert.equal(loaded.record.obelisk.sub, fixture.claims.sub);
  const sessionResponse = await handleObeliskAuthRequest(sessionRequest, env, null, { fetchImpl });
  const body = await sessionResponse.json();
  assert.equal(body.identity.provider, 'obelisk');
  assert.equal(body.identity.supabaseUserId, supabaseUserId);
  assert.equal(body.supabase.access_token, 'supabase-access');
  assert.equal(JSON.stringify(body).includes('obelisk-access'), false);
  assert.equal(JSON.stringify(body).includes('obelisk-refresh'), false);
  const logout = await handleObeliskAuthRequest(new Request('https://vaultsparkstudios.com/api/auth/logout', {
    method: 'POST', headers: { Cookie: `vs_portal_session=${sessionCookie}`, Origin: 'https://vaultsparkstudios.com' },
  }), env, null, { fetchImpl });
  assert.equal((await logout.json()).storeCleared, true);
  assert.equal((await handleObeliskAuthRequest(sessionRequest, env, null, { fetchImpl })).status, 401, 'replayed signed cookie cannot restore a revoked durable session');
  assert.equal([...kv.values.keys()].some(key => /^auth:(flow|session):/.test(key)), false);
});

// --- S302: provider-side logout ---------------------------------------------
// Deleting our KV record only ends OUR session. Without revocation the Obelisk
// grant and its refresh token stay alive, so "sign out" signed the user out of
// nothing durable. These pin the contract, including that it must fail open.

const REVOKE_CONFIG = Object.freeze({
  issuer: 'https://identity.test',
  clientId: 'test-client',
  redirectUri: 'https://app.test/auth/callback',
});

function discoveryDoc(extra = {}) {
  return {
    issuer: 'https://identity.test',
    authorization_endpoint: 'https://identity.test/auth/authorize',
    token_endpoint: 'https://identity.test/auth/token',
    jwks_uri: 'https://identity.test/auth/jwks',
    revocation_endpoint: 'https://identity.test/auth/revoke',
    end_session_endpoint: 'https://identity.test/auth/logout',
    ...extra,
  };
}

function revocationHarness({ discovery = discoveryDoc(), revokeStatus = 200, throwOnRevoke = false } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    const href = String(url);
    calls.push({ url: href, options });
    if (href.endsWith('/.well-known/openid-configuration')) {
      if (!discovery) throw new Error('discovery down');
      return response(discovery);
    }
    if (href === discovery?.revocation_endpoint) {
      if (throwOnRevoke) throw new Error('network down');
      return new Response('', { status: revokeStatus });
    }
    throw new Error(`unexpected request: ${href}`);
  };
  return { calls, fetchImpl };
}

const REVOKE_RECORD = Object.freeze({
  obelisk: { accessToken: 'obelisk-access-token', refreshToken: 'obelisk-refresh-token' },
});

test('logout revokes both provider tokens, refresh first', async () => {
  const { calls, fetchImpl } = revocationHarness();
  const result = await revokeObeliskTokens(REVOKE_RECORD, { config: REVOKE_CONFIG, fetchImpl });

  assert.equal(result.attempted, true);
  assert.deepEqual(result.revoked, ['refresh_token', 'access_token']);
  assert.deepEqual(result.failed, []);

  const revokes = calls.filter((call) => call.url === 'https://identity.test/auth/revoke');
  assert.equal(revokes.length, 2);
  // Refresh first: it is the durable credential, so if the second call never
  // lands the long-lived grant is already dead.
  assert.match(revokes[0].options.body, /token_type_hint=refresh_token/);
  assert.match(revokes[1].options.body, /token_type_hint=access_token/);
  assert.equal(revokes[0].options.method, 'POST');
});

test('a revoked token is never placed in a URL', async () => {
  const { calls, fetchImpl } = revocationHarness();
  await revokeObeliskTokens(REVOKE_RECORD, { config: REVOKE_CONFIG, fetchImpl });
  for (const call of calls) {
    assert.equal(call.url.includes('obelisk-access-token'), false);
    assert.equal(call.url.includes('obelisk-refresh-token'), false);
  }
  // ...and they DO travel in the body, so the assertion above is not vacuous.
  const body = calls.find((call) => call.url.endsWith('/auth/revoke')).options.body;
  assert.equal(body.includes('obelisk-refresh-token'), true);
});

test('a provider that rejects revocation never traps the user signed in', async () => {
  for (const harness of [
    revocationHarness({ revokeStatus: 503 }),
    revocationHarness({ throwOnRevoke: true }),
    revocationHarness({ discovery: null }),
    revocationHarness({ discovery: discoveryDoc({ revocation_endpoint: undefined }) }),
  ]) {
    const result = await revokeObeliskTokens(REVOKE_RECORD, { config: REVOKE_CONFIG, fetchImpl: harness.fetchImpl });
    assert.equal(result.revoked.length, 0);           // nothing revoked
    assert.ok(Array.isArray(result.failed));           // but it reported, and
    assert.doesNotThrow(() => JSON.stringify(result)); // it never threw
  }
});

test('an already-invalid token still counts as revoked (RFC 7009 section 2.2)', async () => {
  const { fetchImpl } = revocationHarness({ revokeStatus: 200 });
  const result = await revokeObeliskTokens(
    { obelisk: { refreshToken: 'already-dead' } }, { config: REVOKE_CONFIG, fetchImpl },
  );
  assert.deepEqual(result.revoked, ['refresh_token']);
});

test('a session with no provider tokens reports not-attempted rather than success', async () => {
  const { fetchImpl } = revocationHarness();
  const result = await revokeObeliskTokens({ obelisk: {} }, { config: REVOKE_CONFIG, fetchImpl });
  assert.equal(result.attempted, false);
  assert.deepEqual(result.revoked, []);
});

test('the end-session URL carries the client and a post-logout return, never a token', () => {
  const url = endSessionUrl(discoveryDoc(), { config: REVOKE_CONFIG });
  const parsed = new URL(url);
  assert.equal(parsed.origin + parsed.pathname, 'https://identity.test/auth/logout');
  assert.equal(parsed.searchParams.get('client_id'), 'test-client');
  assert.equal(parsed.searchParams.get('post_logout_redirect_uri'), 'https://app.test/');
  assert.equal(url.includes('id_token'), false);
});

test('a provider without an end-session endpoint yields null, not a broken URL', () => {
  assert.equal(endSessionUrl(discoveryDoc({ end_session_endpoint: undefined }), { config: REVOKE_CONFIG }), null);
  assert.equal(endSessionUrl(null, { config: REVOKE_CONFIG }), null);
});

test('an advertised-but-unimplemented revocation route is not a failure, and is only paid for once', async () => {
  // Obelisk advertises revocation_endpoint and answers 404 unknown-auth-route.
  // `failed` invites a retry on every sign-out; `not_implemented` is a
  // cross-repo finding. They must not share a verdict.
  const issuer = 'https://not-implemented.test';
  const discovery = discoveryDoc({
    issuer,
    authorization_endpoint: `${issuer}/auth/authorize`,
    token_endpoint: `${issuer}/auth/token`,
    jwks_uri: `${issuer}/auth/jwks`,
    revocation_endpoint: `${issuer}/auth/revoke`,
  });
  let revokeAttempts = 0;
  const fetchImpl = async (url) => {
    const href = String(url);
    if (href.endsWith('/.well-known/openid-configuration')) return response(discovery);
    if (href === discovery.revocation_endpoint) {
      revokeAttempts += 1;
      return Response.json({ ok: false, reason: 'unknown-auth-route' }, { status: 404 });
    }
    throw new Error(`unexpected request: ${href}`);
  };
  const config = { ...REVOKE_CONFIG, issuer };

  const first = await revokeObeliskTokens(REVOKE_RECORD, { config, fetchImpl });
  assert.equal(first.reason, 'not_implemented');
  assert.deepEqual(first.failed, []);          // not a failure
  assert.deepEqual(first.revoked, []);         // and not a success
  assert.equal(revokeAttempts, 1);

  // Second sign-out must short-circuit rather than pay for the round trip again.
  const second = await revokeObeliskTokens(REVOKE_RECORD, { config, fetchImpl });
  assert.equal(second.reason, 'not_implemented');
  assert.equal(revokeAttempts, 1, 'the doomed call must not be repeated');
});

// --- S302: the silent sign-out --------------------------------------------
// We bookkept freshness from expires_at while supabase-js reads the access
// token's own exp and refreshes on its own initiative. Trusting our field while
// the browser trusts the token is how a member ended up signed out in the UI
// while signed in at the edge.

function jwtWithExp(expSeconds) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ exp: expSeconds, sub: 'user' }));
  return `${header}.${body}.signature`;
}

test('a token that expires before our bookkeeping says is not fresh', () => {
  const now = 1_000_000_000_000;
  // expires_at claims an hour of life; the token itself expires in 10 seconds.
  const session = { expires_at: Math.floor(now / 1000) + 3600, access_token: jwtWithExp(Math.floor(now / 1000) + 10) };
  assert.equal(supabaseSessionFresh(session, now), false);
});

test('a healthy pair is fresh', () => {
  const now = 1_000_000_000_000;
  const soon = Math.floor(now / 1000) + 3600;
  assert.equal(supabaseSessionFresh({ expires_at: soon, access_token: jwtWithExp(soon) }, now), true);
});

test('bookkeeping alone cannot certify a session whose token is already dead', () => {
  const now = 1_000_000_000_000;
  const session = { expires_at: Math.floor(now / 1000) + 3600, access_token: jwtWithExp(Math.floor(now / 1000) - 60) };
  assert.equal(supabaseSessionFresh(session, now), false);
});

test('an unreadable or absent expiry is never fresh', () => {
  const now = 1_000_000_000_000;
  assert.equal(supabaseSessionFresh({ access_token: 'not-a-jwt' }, now), false);
  assert.equal(supabaseSessionFresh({}, now), false);
  assert.equal(supabaseSessionFresh(null, now), false);
});

test('the refresh skew is honoured, so a pair about to die is refreshed early', () => {
  const now = 1_000_000_000_000;
  const inOneMinute = Math.floor(now / 1000) + 60;      // inside the 2-minute skew
  assert.equal(supabaseSessionFresh({ expires_at: inOneMinute, access_token: jwtWithExp(inOneMinute) }, now), false);
});

// ── S303: structured receipt on identity-link FAILURE ─────────────────────────

test('a link failure maps to its bounded code family, never free text', () => {
  assert.equal(linkFailureCode(new Error('identity_email_duplicate: 2 rows for x@y.z')), 'identity_email_duplicate');
  assert.equal(linkFailureCode(new Error('supabase_user_scan_limit')), 'supabase_user_scan_limit');
  assert.equal(linkFailureCode(new Error('something exploded: jane@example.com sub=ob_123')), 'unknown');
  assert.equal(linkFailureCode(null), 'unknown');
});

test('the failure receipt carries no identifier — even when the error message does', () => {
  const err = new Error('token_exchange_failed for jane@example.com sub=ob_9f31 token=eyJabc');
  const receipt = linkFailureReceipt(err, 'exchange');
  const serialized = JSON.stringify(receipt);
  assert.equal(receipt.code, 'token_exchange_failed');
  assert.equal(receipt.plane, 'exchange');
  assert.ok(!serialized.includes('jane'), 'email leaked into receipt');
  assert.ok(!serialized.includes('ob_9f31'), 'subject leaked into receipt');
  assert.ok(!serialized.includes('eyJ'), 'token leaked into receipt');
  assert.deepEqual(Object.keys(receipt).sort(), ['at', 'code', 'plane', 'version'], 'receipt shape is closed — new fields need a new privacy review');
});

test('an unrecognized plane is recorded as unknown, not trusted', () => {
  assert.equal(linkFailureReceipt(new Error('x'), 'lateral-move').plane, 'unknown');
});

test('LINK_FAILURE_CODES is the only vocabulary auth_detail can speak', () => {
  for (const code of LINK_FAILURE_CODES) {
    assert.match(code, /^[a-z_]+$/, `code ${code} must be a bounded snake_case token`);
  }
  assert.ok(LINK_FAILURE_CODES.has('unknown'), 'the fallback family must itself be bounded');
});

// ── S304: public.obelisk_identity_link — indexed fast path + fallback ────────

function linkTableHarness({ linkRows = {}, users = {} } = {}) {
  const calls = [];
  const state = { linkRows: { ...linkRows }, users: { ...users } };
  const fetchImpl = async (input, init = {}) => {
    const url = String(input);
    const method = init.method || 'GET';
    calls.push({ url, method });
    if (url.includes('/rest/v1/obelisk_identity_link?obelisk_sub=eq.') && method === 'GET') {
      const sub = decodeURIComponent(url.split('obelisk_sub=eq.')[1].split('&')[0]);
      const userId = state.linkRows[sub];
      return response(userId ? [{ user_id: userId }] : []);
    }
    if (url.endsWith('/rest/v1/obelisk_identity_link') && method === 'POST') {
      const body = JSON.parse(init.body);
      const existing = state.linkRows[body.obelisk_sub];
      if (existing && existing !== body.user_id) return response({ message: 'duplicate key' }, 409);
      const takenBy = Object.entries(state.linkRows).find(([, uid]) => uid === body.user_id);
      if (takenBy && takenBy[0] !== body.obelisk_sub) return response({ message: 'duplicate key' }, 409);
      state.linkRows[body.obelisk_sub] = body.user_id;
      return response([{ obelisk_sub: body.obelisk_sub, user_id: body.user_id }]);
    }
    const byId = url.match(/\/auth\/v1\/admin\/users\/([^/?]+)$/);
    if (byId && method === 'GET') {
      const u = state.users[decodeURIComponent(byId[1])];
      return u ? response(u) : response({ message: 'not found' }, 404);
    }
    if (byId && method === 'PUT') {
      const u = state.users[decodeURIComponent(byId[1])];
      const body = JSON.parse(init.body);
      state.users[u.id] = { ...u, app_metadata: body.app_metadata };
      return response(state.users[u.id]);
    }
    if (url.includes('/auth/v1/admin/users?page=') && method === 'GET') {
      return response({ users: Object.values(state.users) });
    }
    throw new Error(`unexpected request: ${method} ${url}`);
  };
  return { calls, state, fetchImpl };
}

test('S304 fast path: a returning linked member resolves with ZERO admin scans', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const userId = '33333333-3333-4333-8333-333333333333';
  const claims = { sub: 'obl_fast_1', email: 'fast@example.com' };
  const h = linkTableHarness({
    linkRows: { obl_fast_1: userId },
    users: { [userId]: { id: userId, email: 'fast@example.com', app_metadata: { obelisk_sub: 'obl_fast_1' } } },
  });
  const link = await ensureSupabaseIdentityLink(claims, { config, serviceRole: 'sr', fetchImpl: h.fetchImpl });
  assert.equal(link.userId, userId);
  assert.equal(link.existing, true);
  assert.equal(h.calls.filter((c) => c.url.includes('/auth/v1/admin/users?page=')).length, 0, 'no full scan may run on the fast path');
});

test('S304 self-heal: an orphan link row (metadata write never landed) completes the link', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const userId = '44444444-4444-4444-8444-444444444444';
  const claims = { sub: 'obl_orphan_1', email: 'orphan@example.com' };
  const h = linkTableHarness({
    linkRows: { obl_orphan_1: userId },
    users: { [userId]: { id: userId, email: 'orphan@example.com', app_metadata: {} } },
  });
  const link = await ensureSupabaseIdentityLink(claims, { config, serviceRole: 'sr', fetchImpl: h.fetchImpl });
  assert.equal(link.userId, userId);
  assert.equal(h.state.users[userId].app_metadata.obelisk_sub, 'obl_orphan_1', 'orphan row self-healed via the metadata write');
});

test('S304 slow path writes the link row BEFORE the metadata write', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const userId = '55555555-5555-4555-8555-555555555555';
  const claims = { sub: 'obl_order_1', email: 'order@example.com' };
  const h = linkTableHarness({
    users: { [userId]: { id: userId, email: 'order@example.com', app_metadata: {} } },
  });
  await ensureSupabaseIdentityLink(claims, { config, serviceRole: 'sr', fetchImpl: h.fetchImpl });
  const insertIndex = h.calls.findIndex((c) => c.method === 'POST' && c.url.endsWith('/rest/v1/obelisk_identity_link'));
  const putIndex = h.calls.findIndex((c) => c.method === 'PUT');
  assert.ok(insertIndex >= 0 && putIndex >= 0 && insertIndex < putIndex, 'link insert must precede the privileged metadata write');
});

test('S304 fail-closed: a subject already linked to a DIFFERENT user is identity_subject_duplicate', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const userA = '66666666-6666-4666-8666-666666666666';
  const userB = '77777777-7777-4777-8777-777777777777';
  const claims = { sub: 'obl_dup_1', email: 'b@example.com' };
  const h = linkTableHarness({
    users: { [userB]: { id: userB, email: 'b@example.com', app_metadata: {} } },
  });
  // Simulate a concurrent callback landing the subject on userA between the
  // fast-path miss and the slow-path insert.
  const baseFetch = h.fetchImpl;
  let firstLookupDone = false;
  const racingFetch = async (input, init = {}) => {
    const url = String(input);
    if (url.includes('obelisk_sub=eq.') && !firstLookupDone) {
      firstLookupDone = true;
      return response([]);
    }
    if (url.includes('obelisk_sub=eq.')) return response([{ user_id: userA }]);
    if (url.endsWith('/rest/v1/obelisk_identity_link') && (init.method || 'GET') === 'POST') {
      return response({ message: 'duplicate key' }, 409);
    }
    return baseFetch(input, init);
  };
  await assert.rejects(
    ensureSupabaseIdentityLink(claims, { config, serviceRole: 'sr', fetchImpl: racingFetch }),
    /identity_subject_duplicate/,
  );
});

test('S304 fallback: with the table absent the legacy scan path still links end-to-end', async () => {
  const config = { supabaseUrl: 'https://supabase.test', issuer: 'https://identity.test' };
  const userId = '88888888-8888-4888-8888-888888888888';
  const claims = { sub: 'obl_legacy_1', email: 'legacy@example.com' };
  let user = { id: userId, email: 'legacy@example.com', app_metadata: {} };
  const fetchImpl = async (input, init = {}) => {
    const url = String(input);
    const method = init.method || 'GET';
    if (url.includes('/rest/v1/obelisk_identity_link')) return response({ message: 'relation does not exist' }, 404);
    if (url.includes('/auth/v1/admin/users?page=') && method === 'GET') return response({ users: [user] });
    if (url.endsWith(`/auth/v1/admin/users/${userId}`) && method === 'PUT') {
      user = { ...user, app_metadata: JSON.parse(init.body).app_metadata };
      return response(user);
    }
    throw new Error(`unexpected request: ${method} ${url}`);
  };
  const link = await ensureSupabaseIdentityLink(claims, { config, serviceRole: 'sr', fetchImpl });
  assert.equal(link.userId, userId);
  assert.equal(user.app_metadata.obelisk_sub, claims.sub);
});

test('S319: a broken provider discovery yields an honest 503, never a Worker crash', async () => {
  // obeliskgate.com/.well-known/openid-configuration answered 200 with HTML (its
  // SPA catch-all shadowed the discovery path), so authorization_endpoint was
  // undefined, getDiscovery threw, nothing caught it, and Cloudflare returned
  // error 1101 — HTTP 500 on /login in BOTH production and staging.
  const puts = [], durable = durableFixture();
  const env = {
    FORM_RATE_LIMIT: durable,
    RATE_LIMIT: { put: async (k, v) => { puts.push([k, v]); }, get: async () => null, delete: async () => {} },
    OBELISK_SESSION_SIGNING_KEY: 'x'.repeat(48),
    OBELISK_CLIENT_ID: 'client',
  };
  const htmlDiscovery = async () => new Response('<!doctype html><html lang="en">', {
    status: 200, headers: { 'content-type': 'text/html' },
  });

  const response = await handleObeliskAuthRequest(
    new Request('https://vaultsparkstudios.com/login?intent=signin&return=/vault-member/'),
    env, null, { fetchImpl: htmlDiscovery },
  );

  assert.equal(response.status, 503, 'a provider outage is 503, not 500 and not a throw');
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.code, 'identity_provider_unavailable', 'the surface names the real cause');
  assert.equal(puts.length, 0, 'a login that cannot start must not persist an orphan flow record');
});

test('S319: a healthy provider still starts the flow and persists exactly one record', async () => {
  // The other direction: the guard must not have turned every login into a 503.
  const puts = [], durable = durableFixture();
  const env = {
    FORM_RATE_LIMIT: durable,
    RATE_LIMIT: { put: async (k, v) => { puts.push([k, v]); }, get: async () => null, delete: async () => {} },
    OBELISK_SESSION_SIGNING_KEY: 'x'.repeat(48),
    OBELISK_CLIENT_ID: 'client',
  };
  const goodDiscovery = async (url) => new Response(JSON.stringify({
    issuer: 'https://obeliskgate.com',
    authorization_endpoint: 'https://obeliskgate.com/authorize',
    token_endpoint: 'https://obeliskgate.com/token',
    jwks_uri: 'https://obeliskgate.com/jwks',
  }), { status: 200, headers: { 'content-type': 'application/json' } });

  const response = await handleObeliskAuthRequest(
    new Request('https://vaultsparkstudios.com/login?intent=signin&return=/vault-member/'),
    env, null, { fetchImpl: goodDiscovery },
  );

  assert.equal(response.status, 302, 'a healthy provider redirects to authorize');
  assert.ok((response.headers.get('location') || '').startsWith('https://obeliskgate.com/authorize?'), 'redirects to the provider authorize endpoint');
  assert.equal(puts.length, 0, 'no new auth state is written to legacy KV');
  assert.equal(durable.calls.filter(x => x.operation === 'create').length, 1, 'exactly one durable flow is persisted');
});

test('a durable store outage fails closed even when legacy KV is configured', async () => {
  // Measured in production 2026-08-18: /login returned HTTP 500 body "error code:
  // 1101" because free-tier KV writes were exhausted by the /v/rum beacon writing
  // a rate-limit counter on every request to the same namespace. The rejection
  // escaped startLogin and the runtime returned 1101.
  const env = {
    FORM_RATE_LIMIT: { idFromName: x => x, get: () => ({ fetch: async () => { throw Error('durable unavailable'); } }) },
    RATE_LIMIT: {
      put: async () => { throw new Error('KV PUT failed: 10048 free usage limit reached'); },
      get: async () => null,
      delete: async () => {},
    },
    OBELISK_SESSION_SIGNING_KEY: 'x'.repeat(48),
    OBELISK_CLIENT_ID: 'client',
  };
  const goodDiscovery = async () => new Response(JSON.stringify({
    issuer: 'https://obeliskgate.com',
    authorization_endpoint: 'https://obeliskgate.com/authorize',
    token_endpoint: 'https://obeliskgate.com/token',
    jwks_uri: 'https://obeliskgate.com/jwks',
  }), { status: 200, headers: { 'content-type': 'application/json' } });

  const response = await handleObeliskAuthRequest(
    new Request('https://vaultsparkstudios.com/login?intent=signin'),
    env, null, { fetchImpl: goodDiscovery },
  );

  assert.equal(response.status, 503, 'a storage fault is a named 503, not a crash and not a 500');
  const body = await response.json();
  assert.equal(body.code, 'auth_store_unavailable');
  // Fails CLOSED: no redirect to the provider without a persisted flow record,
  // because the callback would have no nonce or verifier to check.
  assert.equal(response.headers.get('location'), null, 'a login without flow state must not proceed to the provider');
});

test('callback durable claim outage yields a named 503 without any KV authority', async () => {
  // S319 fixed this crash class in startLogin and stopped there. `.delete()` is a
  // KV *write*, and finishLogin issued one before any try block — so the same
  // free-tier quota exhaustion that took /login down rejected on /auth/callback,
  // escaped the Worker fetch handler, and Cloudflare answered 1101 / HTTP 500.
  // This leg is the costlier one: the member has already completed the passkey
  // ceremony by the time they reach it.
  const kv = new FakeKv();
  const env = {
    RATE_LIMIT: kv, FORM_RATE_LIMIT: kv.durable,
    OBELISK_SESSION_SIGNING_KEY: 'x'.repeat(48),
    OBELISK_CLIENT_ID: 'client',
  };
  const discovery = async () => new Response(JSON.stringify({
    issuer: 'https://obeliskgate.com',
    authorization_endpoint: 'https://obeliskgate.com/authorize',
    token_endpoint: 'https://obeliskgate.com/token',
    jwks_uri: 'https://obeliskgate.com/jwks',
  }), { status: 200, headers: { 'content-type': 'application/json' } });

  const start = await handleObeliskAuthRequest(
    new Request('https://vaultsparkstudios.com/login?intent=signin'), env, null, { fetchImpl: discovery },
  );
  assert.equal(start.status, 302, 'precondition: the start leg succeeds while KV is healthy');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const flowCookie = cookieValue(start.headers, 'vs_obelisk_flow');
  assert.ok(state && flowCookie, 'precondition: a flow record and signed cookie exist');

  // Exhaust the quota only now, so the failure is isolated to the callback leg.
  const ordinaryGet = kv.durable.get; kv.durable.get = name => { const stub = ordinaryGet(name); return { fetch: (url, init) => { if (JSON.parse(init.body).operation === 'claim') throw Error('durable claim unavailable'); return stub.fetch(url, init); } }; };

  const callback = await handleObeliskAuthRequest(new Request(
    `https://vaultsparkstudios.com/auth/callback?code=one-time-code&state=${encodeURIComponent(state)}`,
    { headers: { Cookie: `vs_obelisk_flow=${flowCookie}` } },
  ), env, null, { fetchImpl: discovery });

  assert.equal(callback.status, 503, 'a storage fault on the callback is a named 503, not a crash and not a 500');
  assert.equal((await callback.json()).code, 'auth_store_unavailable');
});

test('the isolated staging Worker validates logout against its public origin', async () => {
  const stage = 'https://website.staging.vaultsparkstudios.com';
  const worker = 'https://vaultspark-security-headers-staging.founder-d73.workers.dev';
  const production = 'https://vaultsparkstudios.com';
  const unrelatedWorker = 'https://unrelated.workers.dev';
  const env = { PUBLIC_ORIGIN: stage, PORTAL_GATE_COOKIE: 'vs_portal_session_staging' };

  const requestLogout = (destination, origin, bindings = env, method = 'POST') => {
    const headers = new Headers({ 'X-Forwarded-Host': new URL(stage).host, 'X-Forwarded-Proto': 'https' });
    if (origin !== undefined) headers.set('Origin', origin);
    return handleObeliskAuthRequest(new Request(`${destination}/api/auth/logout`, { method, headers }), bindings);
  };

  const allowed = await requestLogout(worker, stage);
  assert.equal(allowed.status, 200);
  assert.equal((await allowed.json()).providerLogout.reason, 'no_session');
  assert.match(allowed.headers.get('Set-Cookie'), /^vs_portal_session_staging=;.*Max-Age=0$/);
  assert.equal((await requestLogout(stage, stage)).status, 200);
  assert.equal((await requestLogout(production, production, { PUBLIC_ORIGIN: production })).status, 200);
  assert.equal((await requestLogout(worker, stage, env, 'GET')).status, 403);
  for (const origin of [undefined, 'null', worker, production, `${stage}.example.com`, `${stage}, ${stage}`]) {
    const rejected = await requestLogout(worker, origin);
    assert.equal(rejected.status, 403, `unexpected acceptance for ${origin}`);
    assert.equal(rejected.headers.has('Set-Cookie'), false);
  }
  assert.equal((await requestLogout(worker, stage, {})).status, 403);
  assert.equal((await requestLogout(worker, production, { PUBLIC_ORIGIN: production })).status, 403);
  assert.equal((await requestLogout(unrelatedWorker, stage)).status, 403);
  assert.equal((await requestLogout(production, stage, { PUBLIC_ORIGIN: production })).status, 403);
});

test('S321: logout still ends the browser session when the store delete fails, and reports it', async () => {
  // The third instance of the same class — but this one must NOT 503. Clearing the
  // signed cookie is what actually ends the member's session, and it succeeds
  // regardless of KV. Failing the request would leave the credential in the
  // browser: strictly worse. So it degrades, and says so rather than claiming a
  // clean logout (CANON-031).
  const kv = new FakeKv();
  const env = {
    RATE_LIMIT: kv, FORM_RATE_LIMIT: kv.durable,
    OBELISK_SESSION_SIGNING_KEY: 'x'.repeat(48),
    OBELISK_CLIENT_ID: 'client',
  };
  const sessionId = 'a'.repeat(43);
  await authSessionCreate(env, sessionId, { version: 1, createdAt: Date.now(), lastSeenAt: Date.now(), obelisk: { sub: 'obl_x', idTokenExpiresAt: Date.now()+3600000 }, supabase: { access_token: 'fixture', user: { id: 'uuid' } }, link: { userId: 'uuid' } });
  const signed = await __test.signedValue('v3.' + sessionId, env);
  const ordinaryGet = kv.durable.get; kv.durable.get = name => { const stub = ordinaryGet(name); return { fetch: (url, init) => { if (JSON.parse(init.body).operation === 'revoke') throw Error('durable revoke unavailable'); return stub.fetch(url, init); } }; };

  const response = await handleObeliskAuthRequest(new Request('https://vaultsparkstudios.com/api/auth/logout', {
    method: 'POST',
    headers: { Cookie: `vs_portal_session=${signed}`, Origin: 'https://vaultsparkstudios.com' },
  }), env, null, { fetchImpl: async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }) });

  assert.equal(response.status, 200, 'the browser-side logout succeeded, so the request did not fail');
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.storeCleared, false, 'the degraded store delete is reported, not hidden');
  assert.match(cookieValue(response.headers, 'vs_portal_session') ?? '', /^$/, 'the session cookie is cleared regardless');
});

test('S367: a near-expiry compatibility token is renewed from the edge, and a revoked edge signs the tab out', async () => {
  const source = await readFile(new URL('../assets/supabase-client.js', import.meta.url), 'utf8');
  const identity = { provider: 'obelisk', sub: 'obl_person_refresh', supabaseUserId: '44444444-4444-4444-8444-444444444444' };
  const nowSec = Math.floor(Date.now() / 1000);
  let session = null;
  let edgeState = 'live';
  let issued = 0;
  const calls = [];
  const auth = {
    async getSession() { return { data: { session }, error: null }; },
    async setSession(next) {
      issued += 1;
      // First pair is about to expire; later pairs are fresh.
      session = { ...next, expires_at: issued === 1 ? nowSec + 60 : nowSec + 3600 };
      return { data: { session }, error: null };
    },
    async signOut() { session = null; return { data: {}, error: null }; },
  };
  const events = [];
  const window = {
    supabase: { createClient() { return { auth }; } },
    localStorage: { removeItem() {} },
    fetch: async (url) => {
      calls.push(url);
      if (url === '/api/auth/me') return response({ ok: true, identity });
      if (url === '/api/auth/session') {
        if (edgeState === 'revoked') return response({ ok: false, code: 'not_authenticated' }, 401);
        return response({ ok: true, identity, supabase: { access_token: `access-${calls.length}`, refresh_token: `refresh-${calls.length}` } });
      }
      throw new Error(`unexpected request: ${url}`);
    },
    location: { pathname: '/vault-member/', search: '', hash: '', assign() {} },
    dispatchEvent(event) { events.push(event.detail); },
  };
  class CustomEvent { constructor(type, options) { this.type = type; this.detail = options?.detail; } }
  vm.runInNewContext(source, { window, URL, URLSearchParams, CustomEvent, Promise, Error, Object, Number, Date }, {
    filename: 'assets/supabase-client.js',
  });
  assert.equal((await window.VSAuthReady).authenticated, true);
  const renewed = await window.VSSupabase.auth.getSession();
  assert.equal(calls.filter((c) => c === '/api/auth/session').length, 2, 'renewed from the edge, not from GoTrue');
  assert.ok(renewed.data.session.expires_at > nowSec + 3000, 'fresh pair installed');

  session = { ...session, expires_at: nowSec + 30 };
  window.VSCompatibilitySession = session;
  edgeState = 'revoked';
  const afterRevoke = await window.VSSupabase.auth.getSession();
  assert.equal(afterRevoke.data.session, null);
  assert.equal(events.at(-1).authenticated, false, 'revocation at the edge signs the tab out');
});


async function progressionFixture({tokenSubject='own-user',anonymous=false}={}) {
 const kv=new FakeKv(),env={RATE_LIMIT:kv,FORM_RATE_LIMIT:kv.durable,OBELISK_SESSION_SIGNING_KEY:'progression-only-signing-fixture-key',SUPABASE_URL:'https://isolated-data.test',SUPABASE_ANON_KEY:'configured-public-key',SUPABASE_SERVICE_ROLE_KEY:'never-profile-fixture-key'};
 const sid='p'.repeat(43),exp=Math.floor(Date.now()/1000)+3600;
 const token=b64url('{}')+'.'+b64url(JSON.stringify({sub:tokenSubject,exp}))+'.fixture';
 if(!anonymous)await authSessionCreate(env,sid,{version:1,createdAt:Date.now(),lastSeenAt:Date.now(),obelisk:{sub:'own-obelisk',idTokenExpiresAt:Date.now()+3600000},supabase:{user:{id:'own-user'},access_token:token,expires_at:exp},link:{userId:'own-user'}});
 const cookie=await __test.signedValue('v3.'+sid,env),calls=[];
 async function invoke(rows=[],{status=200,path='/api/auth/progression',method='GET',throws=false}={}) {
  return handleObeliskAuthRequest(new Request('https://website-stage.test'+path,{method,headers:{Cookie:'vs_portal_session='+cookie}}),env,null,{fetchImpl:async(url,options)=>{calls.push({url:String(url),options});if(throws)throw Error('private provider detail');return Response.json(rows,{status});}});
 }
 return {invoke,calls,env,token};
}
test('progression: configured backend and caller JWT yield minimal own row, never service role',async()=>{
 const f=await progressionFixture();const r=await f.invoke([{id:'own-user',points:7500,email:'must-not-return',plan:'must-not-return'}]);
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,identity:{sub:'own-obelisk',supabaseUserId:'own-user'},progression:{id:'own-user',points:7500}});
 assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(f.calls.length,1);const {url,options}=f.calls[0],u=new URL(url);
 assert.equal(u.origin,'https://isolated-data.test');assert.equal(u.pathname,'/rest/v1/vault_members');assert.deepEqual(Object.fromEntries(u.searchParams),{select:'id,points',id:'eq.own-user',limit:'1'});
 assert.equal(options.method,'GET');assert.equal(options.redirect,'error');assert.equal(options.headers.apikey,f.env.SUPABASE_ANON_KEY);assert.equal(options.headers.Authorization,'Bearer '+f.token);assert(!JSON.stringify(options).includes(f.env.SUPABASE_SERVICE_ROLE_KEY));
});
test('progression: authenticated identity without website row remains no member; anonymous refuses',async()=>{
 const f=await progressionFixture();assert.equal((await (await f.invoke([])).json()).progression,null);
 const anon=await progressionFixture({anonymous:true});assert.equal((await anon.invoke()).status,401);assert.equal(anon.calls.length,0);
 const mismatch=await progressionFixture({tokenSubject:'another-user'});assert.equal((await mismatch.invoke()).status,401);assert.equal(mismatch.calls.length,0);
});
test('progression: mismatched/malformed/provider responses refuse without exposing detail',async()=>{
 const f=await progressionFixture();
 for(const rows of [[{id:'other',points:99999}],[{id:'own-user',points:'7500'}],[{id:'own-user',points:-1}],[{id:'own-user',points:1.5}],[{id:'own-user',points:null}],[null],[{id:'own-user',points:0},{id:'own-user',points:0}],{points:99999}]){const r=await f.invoke(rows);assert.equal(r.status,502);assert.equal((await r.json()).ok,false);}
 for(const opts of [{status:500},{throws:true}]){const r=await f.invoke([],opts);assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/private provider|never-profile|Bearer/);}
 const zero=await f.invoke([{id:'own-user',points:0}]);assert.equal((await zero.json()).progression.points,0);
});
test('progression: exact GET route accepts no caller identity/query and preserves session shape',async()=>{
 const f=await progressionFixture();assert.equal((await f.invoke([],{method:'POST'})).status,405);assert.equal((await f.invoke([],{path:'/api/auth/progression?id=other'})).status,400);assert.equal(f.calls.length,0);
 const session=await f.invoke([],{path:'/api/auth/session'});const value=await session.json();assert(value.supabase.access_token);assert.equal(value.progression,undefined);assert.equal(f.calls.length,0);
});

async function progressionStateFixture(fetchReply) {
 const identity={provider:'obelisk',userId:'own-user',identityId:'own-obelisk'},events={},calls=[];let change;
 const document={readyState:'complete',documentElement:{setAttribute(){}},body:{setAttribute(){}},addEventListener(n,f){events[n]=f;},removeEventListener(){},dispatchEvent(e){events[e.type]?.(e);}};
 const window={VSIdentity:{getSession:async()=>identity,onChange(f){change=f;}},fetch:async(url,options)=>{calls.push({url,options});return fetchReply(url,options);}};
 vm.runInNewContext(await readFile(new URL('../assets/signed-in-state.js',import.meta.url),'utf8'),{window,document,Promise,AbortController,Error,Number,setTimeout,clearTimeout,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}}});
 await window.VSSignedInState.whenReady();return {state:window.VSSignedInState,calls,change};
}
function progressionPayload(points=7500){return {ok:true,identity:{sub:'own-obelisk',supabaseUserId:'own-user'},progression:{id:'own-user',points}};}
test('progression facade: only same-origin GET, valid same-subject profile and absence accepted',async()=>{
 const f=await progressionStateFixture(async()=>Response.json(progressionPayload()));assert.equal((await f.state.readOwnProgression()).points,7500);
 assert.equal(f.calls[0].url,'/api/auth/progression');assert.equal(f.calls[0].options.credentials,'same-origin');assert.equal(f.calls[0].options.method,'GET');assert.equal(f.calls[0].options.cache,'no-store');assert.equal(f.calls[0].options.headers.Authorization,undefined);
 const absent=await progressionStateFixture(async()=>Response.json({...progressionPayload(),progression:null}));assert.equal(await absent.state.readOwnProgression(),null);
});
test('progression facade: foreign subject/row and malformed values reject',async()=>{
 for(const patch of [{identity:{sub:'other',supabaseUserId:'own-user'}},{progression:{id:'other',points:99999}},{progression:{id:'own-user',points:'99999'}},{progression:{id:'own-user',points:-1}},{ok:false}]){const f=await progressionStateFixture(async()=>Response.json({...progressionPayload(),...patch}));await assert.rejects(f.state.readOwnProgression());}
 const denied=await progressionStateFixture(async()=>new Response('denied',{status:401}));await assert.rejects(denied.state.readOwnProgression());
});
test('progression facade: sign-out and same-subject sign-in race invalidates pending reply',async()=>{
 for(const resign of [false,true]){let done;const f=await progressionStateFixture(()=>new Promise(r=>{done=r;}));const pending=f.state.readOwnProgression();await new Promise(r=>setImmediate(r));f.change({type:'SIGNED_OUT'});if(resign)f.change({type:'SIGNED_IN',session:{provider:'obelisk',userId:'own-user',identityId:'own-obelisk'}});done(Response.json(progressionPayload()));await assert.rejects(pending,/changed/);}
});


async function durableFlowFixture(label = 'flow') {
 const kv = new FakeKv(), authKvCalls = [];
 for (const method of ['get', 'put', 'delete']) { const prior = kv[method].bind(kv); kv[method] = async (key, ...args) => {
  if (/^auth:(flow|session):/.test(key)) { authKvCalls.push({method}); throw Error('stale auth KV must never be consulted'); }
  return prior(key, ...args);
 }; }
 const issuer='https://durable-'+label+'.test',env={RATE_LIMIT:kv,FORM_RATE_LIMIT:kv.durable,OBELISK_ISSUER:issuer,OBELISK_SESSION_SIGNING_KEY:'durable-hermetic-fixture-key-no-live-authority'}, calls=[];
 const fetchImpl=async(input,init={})=>{calls.push(String(input));if(String(input).endsWith('/.well-known/openid-configuration'))return Response.json({issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',jwks_uri:issuer+'/jwks'});return Response.json({error:'invalid_grant'},{status:400});};
 const start=await handleObeliskAuthRequest(new Request('https://rp.test/login?return=/vault-member/'),env,null,{fetchImpl});assert.equal(start.status,302);
 const state=new URL(start.headers.get('location')).searchParams.get('state'), cookie=cookieValue(start.headers,'vs_obelisk_flow');
 const request=(query='',headers={})=>new Request('https://rp.test/auth/callback?state='+state+query,{headers:{Cookie:'vs_obelisk_flow='+cookie,...headers}});
 return {kv,env,fetchImpl,calls,authKvCalls,state,cookie,request};
}

test('durable auth ignores stale KV, incomplete callbacks preserve flow and browser cookie',async()=>{
 const f=await durableFlowFixture('incomplete'),incomplete=await handleObeliskAuthRequest(f.request(),f.env,null,{fetchImpl:f.fetchImpl});
 assert.equal(new URL(incomplete.headers.get('location'),'https://rp.test').searchParams.get('auth_error'),'code_missing');
 assert.equal(incomplete.headers.get('set-cookie'),null,'no clear of the still-valid browser context');
 assert.equal(onlyFlow(f.kv).state,'active');
 const terminal=await handleObeliskAuthRequest(f.request('&error=access_denied'),f.env,null,{fetchImpl:f.fetchImpl});
 assert.equal(new URL(terminal.headers.get('location'),'https://rp.test').searchParams.get('auth_error'),'provider_denied');
 assert.equal(onlyFlow(f.kv).state,'consumed');assert.deepEqual(f.authKvCalls,[]);
});

test('HEAD and explicit prefetch/prerender never create or consume flow state',async()=>{
 const f=await durableFlowFixture('speculation'),before=f.kv.durable.calls.length;
 for(const path of ['/login','/auth/callback'])for(const headers of [{Purpose:'prefetch'},{'Sec-Purpose':'prefetch;prerender'}]){
  const r=await handleObeliskAuthRequest(new Request('https://rp.test'+path,{headers}),f.env,null,{fetchImpl:f.fetchImpl});assert.equal(r.status,204);
 }
 for(const path of ['/login','/auth/callback'])assert.equal((await handleObeliskAuthRequest(new Request('https://rp.test'+path,{method:'HEAD'}),f.env,null,{fetchImpl:f.fetchImpl})).status,405);
 assert.equal(f.kv.durable.calls.length,before);assert.equal(onlyFlow(f.kv).state,'active');
});

test('concurrent terminal callbacks have one atomic winner and only one token exchange',async()=>{
 const f=await durableFlowFixture('concurrent');
 const replies=await Promise.all([1,2].map(()=>handleObeliskAuthRequest(f.request('&code=hermetic-code'),f.env,null,{fetchImpl:f.fetchImpl})));
 const errors=replies.map(r=>new URL(r.headers.get('location'),'https://rp.test').searchParams.get('auth_error')).sort();
 assert.deepEqual(errors,['bridge_failed','flow_expired']);assert.equal(f.calls.filter(x=>x.endsWith('/token')).length,1);assert.deepEqual(f.authKvCalls,[]);
});

test('expired, malformed nonce/PKCE and context mismatch fail before token exchange',async()=>{
 for(const kind of ['expired','nonce','pkce','malformed','context']){
  const f=await durableFlowFixture('invalid-'+kind),row=onlyFlow(f.kv);
  if(kind==='expired')row.expiresAt=Date.now()-1;
  else if(kind==='nonce')row.record.nonce='invalid';
  else if(kind==='pkce')row.record.verifier='invalid';
  else if(kind==='malformed')row.record=null;
  else row.record.returnTo='/investor-portal/';
  const r=await handleObeliskAuthRequest(f.request('&code=hermetic-code'),f.env,null,{fetchImpl:f.fetchImpl});
  assert.equal(new URL(r.headers.get('location'),'https://rp.test').searchParams.get('auth_error'),kind==='context'?'state_invalid':'flow_expired');assert.equal(f.calls.filter(x=>x.endsWith('/token')).length,0);
 }
});

test('mismatched state or tampered cookie cannot claim a genuine flow',async()=>{
 const f=await durableFlowFixture('state');
 for(const r of [new Request('https://rp.test/auth/callback?state='+ 'x'.repeat(43)+'&code=fixture',{headers:{Cookie:'vs_obelisk_flow='+f.cookie}}),new Request(f.request('&code=fixture').url,{headers:{Cookie:'vs_obelisk_flow='+f.cookie+'tampered'}})]){
  const reply=await handleObeliskAuthRequest(r,f.env,null,{fetchImpl:f.fetchImpl});assert.equal(new URL(reply.headers.get('location'),'https://rp.test').searchParams.get('auth_error'),'state_invalid');
 }
 assert.equal(onlyFlow(f.kv).state,'active');
});

test('no durable binding or durable read failure fails closed with no auth KV fallback',async()=>{
 const f=await durableFlowFixture('unavailable');delete f.env.FORM_RATE_LIMIT;
 const login=await handleObeliskAuthRequest(new Request('https://rp.test/login'),f.env,null,{fetchImpl:f.fetchImpl});assert.equal(login.status,503);
 const callback=await handleObeliskAuthRequest(f.request('&code=fixture'),f.env,null,{fetchImpl:f.fetchImpl});assert.equal(callback.status,503);assert.equal((await callback.json()).code,'auth_store_unavailable');assert.deepEqual(f.authKvCalls,[]);
});

test('legacy KV sessions require re-login; signed v3 cookie cannot fall back to stale KV',async()=>{
 const f=await durableFlowFixture('legacy'),sid='z'.repeat(43);await f.kv.values.set('auth:session:'+sid,JSON.stringify({version:1}));
 for(const plain of [sid,'v3.'+sid]){
  const cookie=await __test.signedValue(plain,f.env),r=await handleObeliskAuthRequest(new Request('https://rp.test/api/auth/session',{headers:{Cookie:'vs_portal_session='+cookie}}),f.env,null,{fetchImpl:f.fetchImpl});assert.equal(r.status,401);
 }
 assert.deepEqual(f.authKvCalls,[]);
});

test('durable session outage is an honest JSON/private-route 503, not guest fallback or Worker1101',async()=>{
 const env={PORTAL_GATE_ENABLED:'1',OBELISK_SESSION_SIGNING_KEY:'hermetic-outage-key-no-live-authority',FORM_RATE_LIMIT:{idFromName:x=>x,get:()=>({fetch:async()=>{throw Error('private unavailable detail');}})},RATE_LIMIT:{get:async()=>{throw Error('legacy auth read must not run');}}};
 const signed=await __test.signedValue('v3.'+'o'.repeat(43),env),headers={Cookie:'vs_portal_session='+signed};
 for(const path of ['/api/auth/me','/api/auth/session']){
  const r=await handleObeliskAuthRequest(new Request('https://rp.test'+path,{headers}),env,null);assert.equal(r.status,503);assert.equal((await r.json()).code,'auth_store_unavailable');
 }
 const gated=await authWorker.fetch(new Request('https://vaultsparkstudios.com/investor-portal/',{headers:{...headers,'User-Agent':'Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36'}}),env,{waitUntil(){}});
 assert.equal(gated.status,503);const body=await gated.text();assert.match(body,/edge_handler_unavailable/);assert.doesNotMatch(body,/private unavailable|legacy auth|1101/);
});

test('concurrent expired-session loser cannot refresh/revoke before the winning refresh commits',async()=>{
 const issuer='https://refresh-owner.test',fixture=await identityFixture({issuer}),kv=new FakeKv();
 const env={FORM_RATE_LIMIT:kv.durable,RATE_LIMIT:kv,OBELISK_ISSUER:issuer,OBELISK_SESSION_SIGNING_KEY:'hermetic-refresh-ownership-signing-key'};
 const sid='l'.repeat(43),now=Date.now(),exp=Math.floor(now/1000)+3600;
 await authSessionCreate(env,sid,{version:1,createdAt:now,lastSeenAt:now,obelisk:{sub:fixture.claims.sub,idTokenExpiresAt:now-1,refreshToken:'unit-provider-refresh'},supabase:{access_token:'unit-compatibility-token',expires_at:exp,user:{id:'unit-refresh-user'}},link:{userId:'unit-refresh-user'}});
 const signed=await __test.signedValue('v3.'+sid,env),request=()=>new Request('https://vaultsparkstudios.com/api/auth/session',{headers:{Cookie:'vs_portal_session='+signed}});
 let release,entered;const held=new Promise(resolve=>{release=resolve;}),inside=new Promise(resolve=>{entered=resolve;});let refreshCalls=0;
 const fetchImpl=async(input)=>{const url=String(input);
  if(url.endsWith('/.well-known/openid-configuration'))return Response.json({issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',jwks_uri:issuer+'/jwks'});
  if(url.endsWith('/jwks'))return Response.json({keys:[fixture.jwk]});
  if(url.endsWith('/token')){refreshCalls++;if(refreshCalls>1)return Response.json({error:'invalid_grant'},{status:400});entered();await held;return Response.json({id_token:fixture.token,access_token:'new-provider-access',refresh_token:'new-provider-refresh'});}
  throw Error('unexpected hermetic refresh path');
 };
 const winning=handleObeliskAuthRequest(request(),env,null,{fetchImpl});await inside;
 try{const loser=await handleObeliskAuthRequest(request(),env,null,{fetchImpl});assert.equal(loser.status,503,'loser is unavailable, never authorized with expired token');assert.equal(refreshCalls,1,'second request never reuses provider refresh token');const row=[...kv.durable.objects.values()][0].values.get('auth-state');assert.equal(row.state,'active');assert.equal(row.revision,1,'winner has not committed yet');}finally{release();}
 const winner=await winning;assert.equal(winner.status,200);assert.equal((await winner.json()).identity.sub,fixture.claims.sub);
 assert.equal((await handleObeliskAuthRequest(request(),env,null,{fetchImpl})).status,200);assert.equal(refreshCalls,1,'new revision reused without another provider refresh');
});

test('ambiguous provider refresh failure returns no bearer and does not revoke shared session',async()=>{
 const f=await durableFlowFixture('refresh-failed'),sid='b'.repeat(43),now=Date.now();
 await authSessionCreate(f.env,sid,{version:1,createdAt:now,lastSeenAt:now,obelisk:{sub:'unit-sub',idTokenExpiresAt:now-1,refreshToken:'unit-refresh'},supabase:{access_token:'expired-unit',expires_at:1,user:{id:'unit-user'}},link:{userId:'unit-user'}});
 const signed=await __test.signedValue('v3.'+sid,f.env),r=await handleObeliskAuthRequest(new Request('https://rp.test/api/auth/session',{headers:{Cookie:'vs_portal_session='+signed}}),f.env,null,{fetchImpl:f.fetchImpl});assert.equal(r.status,401);assert.equal((await r.json()).supabase,undefined);
 const row=[...f.kv.durable.objects].find(([name])=>name.startsWith('auth-session:'))[1].values.get('auth-state');assert.equal(row.state,'active');assert.equal(row.refreshLease,undefined);assert.equal(row.revision,1);
});
