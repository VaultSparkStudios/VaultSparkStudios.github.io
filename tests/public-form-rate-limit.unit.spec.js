import test from 'node:test';
import assert from 'node:assert/strict';
import { PublicFormRateLimiter, checkDurableFormRateLimit } from '../cloudflare/public-form-rate-limit.mjs';
import { authFlowCreate, authFlowClaim, authSessionCreate, authSessionRead, authSessionUpdate, authSessionRevoke,
  authSessionRefreshAcquire, authSessionRefreshRelease, AUTH_REFRESH_LEASE_MS,
  AUTH_FLOW_TTL_MS, AUTH_SESSION_TTL_MS, AUTH_STATE_MAX_BYTES } from '../cloudflare/auth-state-store.mjs';

function fixture(previous) {
  let record = previous, queue = Promise.resolve();
  const storage = {
    get: async () => record,
    put: async (_key, value) => { record = value; },
    transaction(fn) { const next = queue.then(() => fn(storage)); queue = next.catch(() => {}); return next; },
  };
  const object = new PublicFormRateLimiter({ storage });
  let identifier;
  const env = {
    RATE_LIMIT: { get: async () => '0', put: async () => { throw new Error('KV put() limit exceeded for the day.'); } },
    FORM_RATE_LIMIT: { idFromName(name) { identifier = name; return name; }, get() {
      return { fetch: (url, init) => object.fetch(new Request(url, init)) };
    } },
  };
  return { env, identifier: () => identifier };
}

test('exhausted shared KV writes do not break signup; concurrent attempts still enforce three per hour', async () => {
  const f = fixture();
  const results = await Promise.all(Array.from({ length: 10 }, () => checkDurableFormRateLimit(f.env, '192.0.2.12', '/desk/dispatch/subscribe')));
  assert.equal(results.filter(result => result.allowed).length, 3);
  assert.equal(results.filter(result => !result.allowed).length, 7);
  assert.match(f.identifier(), /^[a-f0-9]{64}$/);
  assert.ok(!f.identifier().includes('192.0.2.12'));
});

test('migration preserves legacy attempts and next hourly window resets', async () => {
  const f = fixture({ window: Math.floor(Date.now() / 3600000) - 1, count: 3 });
  f.env.RATE_LIMIT.get = async () => '2';
  assert.deepEqual(await checkDurableFormRateLimit(f.env, '192.0.2.12', '/desk/dispatch/subscribe'), { allowed: true, remaining: 0 });
  assert.deepEqual(await checkDurableFormRateLimit(f.env, '192.0.2.12', '/desk/dispatch/subscribe'), { allowed: false, remaining: 0 });
});

test('legacy reads can fail while durable enforcement remains active; durable outages fail closed', async () => {
  const f = fixture();
  f.env.RATE_LIMIT.get = async () => { throw new Error('KV unavailable'); };
  assert.equal((await checkDurableFormRateLimit(f.env, '192.0.2.12', '/desk/dispatch/subscribe')).allowed, true);
  f.env.FORM_RATE_LIMIT.get = () => ({ fetch: async () => new Response('Unavailable', { status: 503 }) });
  await assert.rejects(checkDurableFormRateLimit(f.env, '192.0.2.12', '/desk/dispatch/subscribe'), /counter unavailable/);
});

function authFixture() {
  const objects = new Map();
  const env = { FORM_RATE_LIMIT: { idFromName: name => name, get(name) {
    if (!objects.has(name)) {
      const values = new Map(); let queue = Promise.resolve();
      const storage = { get: async key => structuredClone(values.get(key)), put: async (key, value) => values.set(key, structuredClone(value)),
        delete: async key => values.delete(key), setAlarm: async time => { storage.alarmAt = time; },
        transaction(fn) { const next = queue.then(() => fn(storage)); queue = next.catch(() => {}); return next; } };
      objects.set(name, { storage, values, object: new PublicFormRateLimiter({ storage }) });
    }
    return { fetch: (url, init) => objects.get(name).object.fetch(new Request(url, init)) };
  } } };
  return { env, objects };
}
const flow = () => ({ nonce: 'n'.repeat(43), verifier: 'v'.repeat(64), returnTo: '/vault-member/', intent: 'signin' });
const session = () => ({ version: 1, createdAt: Date.now(), lastSeenAt: Date.now(), obelisk: { sub: 'unit-only-subject', idTokenExpiresAt: Date.now() + 3600000 },
  supabase: { access_token: 'unit-only-token', user: { id: 'unit-only-user' } }, link: { userId: 'unit-only-user' } });

test('auth flow uses isolated opaque object IDs and exactly one atomic claim', async () => {
  const f = authFixture(), id = 'f'.repeat(43), value = flow(); await authFlowCreate(f.env, id, value);
  const results = await Promise.all(Array.from({ length: 12 }, () => authFlowClaim(f.env, id)));
  assert.equal(results.filter(Boolean).length, 1); assert.deepEqual(results.find(Boolean), value);
  assert.match([...f.objects.keys()][0], /^auth-flow:v1:[a-f0-9]{64}$/);
  assert.ok(![...f.objects.keys()][0].includes(id));
  const object = [...f.objects.values()][0], row = object.values.get('auth-state');
  assert.equal(row.state, 'consumed'); assert.equal(row.record, undefined);
  assert.ok(Math.abs(row.expiresAt - Date.now() - AUTH_FLOW_TTL_MS) < 3000);
  assert.equal(object.storage.alarmAt, row.expiresAt);
  await assert.rejects(authFlowCreate(f.env, id, value), /auth_state_unavailable/, 're-delivered create cannot resurrect consumed flow');
});

test('auth session is immediately visible, versioned, identity-bound and cannot resurrect after revocation', async () => {
  const f = authFixture(), id = 's'.repeat(43), value = session(); await authSessionCreate(f.env, id, value);
  assert.equal([...f.objects.values()][0].values.get('auth-state').expiresAt, value.createdAt + AUTH_SESSION_TTL_MS, 'absolute 30-day session lifetime');
  const first = await authSessionRead(f.env, id); assert.deepEqual(first.record, value); assert.equal(first.revision, 1);
  const concurrent = await Promise.all([1, 2].map(n => authSessionUpdate(f.env, id, { ...value, lastSeenAt: Date.now(), note: n }, first.revision)));
  assert.ok(concurrent.every(x => x.revision === 2), 'one revision wins, conflict reads current authority instead of overwriting');
  assert.equal([...f.objects.values()][0].values.get('auth-state').revision, 2);
  assert.equal(await authSessionUpdate(f.env, id, { ...value, obelisk: { ...value.obelisk, sub: 'foreign' } }, 2), null);
  await authSessionRevoke(f.env, id); assert.equal(await authSessionRead(f.env, id), null);
  assert.equal(await authSessionUpdate(f.env, id, value, 2), null, 'in-flight refresh cannot undo logout');
  await assert.rejects(authSessionCreate(f.env, id, value), /auth_state_unavailable/);
  const row = [...f.objects.values()][0].values.get('auth-state'); assert.equal(row.state, 'revoked'); assert.equal(row.record, undefined);
  assert.ok(row.expiresAt >= value.createdAt + AUTH_SESSION_TTL_MS);
  assert.match([...f.objects.keys()][0], /^auth-session:v3:[a-f0-9]{64}$/);
});

test('flow and session expiry reject reads and alarm cleanup deletes only the auth record', async () => {
  for (const kind of ['flow', 'session']) {
    const f = authFixture(), id = 'e'.repeat(43);
    if (kind === 'flow') await authFlowCreate(f.env, id, flow()); else await authSessionCreate(f.env, id, session());
    const object = [...f.objects.values()][0], row = object.values.get('auth-state');
    row.expiresAt = Date.now() - 1; object.values.set('counter', { window: 1, count: 2 });
    assert.equal(await (kind === 'flow' ? authFlowClaim(f.env, id) : authSessionRead(f.env, id)), null);
    await object.object.alarm(); assert.equal(object.values.has('auth-state'), false); assert.deepEqual(object.values.get('counter'), { window: 1, count: 2 });
  }
});

test('auth RPC refuses wrong routes/methods/version, arbitrary operations and oversized bodies without storage writes', async () => {
  const f = authFixture(), stub = f.env.FORM_RATE_LIMIT.get('hermetic-only');
  for (const [url, init] of [
    ['https://auth-state.internal/unknown', { operation: 'create', record: flow() }],
    ['https://auth-state.internal/flow?caller=override', { operation: 'claim' }],
    ['https://auth-state.internal/flow', { operation: 'deleteAll' }],
    ['https://auth-state.internal/flow', { operation: 'claim', arbitrary: true }],
    ['https://auth-state.internal/flow', { operation: 'create', record: { ...flow(), nonce: 'invalid' } }],
    ['https://auth-state.internal/flow', { operation: 'create', record: { ...flow(), verifier: 'invalid' } }],
    ['https://auth-state.internal/session', { operation: 'create', record: { ...session(), padding: 'x'.repeat(AUTH_STATE_MAX_BYTES + 2048) } }],
  ]) {
    const r = await stub.fetch(url, { method: 'POST', headers: { 'X-VS-Auth-State': '1' }, body: JSON.stringify(init) }); assert.equal(r.status, 400);
  }
  assert.equal((await stub.fetch('https://auth-state.internal/flow', { method: 'GET' })).status, 400);
  assert.equal((await stub.fetch('https://auth-state.internal/flow', { method: 'POST', body: '{}' })).status, 400);
  assert.equal([...f.objects.values()][0].values.size, 0);
});

test('session refresh racing revocation ends revoked in either serialized order', async () => {
  for (const order of ['update-first', 'revoke-first']) {
    const f = authFixture(), id = 'r'.repeat(43), value = session(); await authSessionCreate(f.env, id, value);
    const update = () => authSessionUpdate(f.env, id, { ...value, lastSeenAt: Date.now() }, 1), revoke = () => authSessionRevoke(f.env, id);
    await Promise.all(order === 'update-first' ? [update(), revoke()] : [revoke(), update()]);
    assert.equal(await authSessionRead(f.env, id), null); assert.equal([...f.objects.values()][0].values.get('auth-state').state, 'revoked');
  }
});

test('a failed stale refresh cannot invalidate a newer session revision', async () => {
  const f = authFixture(), id = 'c'.repeat(43), value = session(); await authSessionCreate(f.env, id, value);
  await authSessionUpdate(f.env, id, { ...value, lastSeenAt: Date.now() }, 1);
  assert.equal(await authSessionRevoke(f.env, id, 1), false);
  assert.equal((await authSessionRead(f.env, id)).revision, 2);
  assert.equal(await authSessionRevoke(f.env, id, 2), true);
  assert.equal(await authSessionRead(f.env, id), null);
});

test('refresh ownership is bounded, owner/revision-specific and cannot outlive revocation', async () => {
  const f=authFixture(),id='t'.repeat(43),a='a'.repeat(43),b='b'.repeat(43),value=session();await authSessionCreate(f.env,id,value);
  assert.equal(await authSessionRefreshAcquire(f.env,id,1,a),'acquired');assert.equal(await authSessionRefreshAcquire(f.env,id,1,b),'busy');
  const row=[...f.objects.values()][0].values.get('auth-state');assert.ok(Math.abs(row.refreshLease.expiresAt-Date.now()-AUTH_REFRESH_LEASE_MS)<3000);
  await authSessionRefreshRelease(f.env,id,1,b);assert.equal([...f.objects.values()][0].values.get('auth-state').refreshLease.owner,a);
  row.refreshLease.expiresAt=Date.now()-1;assert.equal(await authSessionRefreshAcquire(f.env,id,1,b),'acquired');
  await authSessionUpdate(f.env,id,{...value,lastSeenAt:Date.now(),note:'late'},1,a);assert.equal([...f.objects.values()][0].values.get('auth-state').revision,1);
  assert.equal((await authSessionUpdate(f.env,id,{...value,lastSeenAt:Date.now()},1,b)).revision,2);
  await authSessionRevoke(f.env,id);assert.equal(await authSessionRefreshAcquire(f.env,id,2,a),'revoked');
  assert.equal(await authSessionUpdate(f.env,id,value,2,b),null);
});
