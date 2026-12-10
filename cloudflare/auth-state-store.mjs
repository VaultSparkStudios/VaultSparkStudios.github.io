// Private Worker-to-Durable-Object auth state. No public route, KV fallback,
// browser-supplied authority, new binding, or provider credential is introduced.
export const AUTH_FLOW_TTL_MS = 600000;
export const AUTH_SESSION_TTL_MS = 30 * 86400000;
export const AUTH_REFRESH_LEASE_MS = 60000;
export const AUTH_STATE_MAX_BYTES = 131072;
const HOST = 'auth-state.internal', KEY = 'auth-state', VERSION = 1;
const object = v => v && typeof v === 'object' && !Array.isArray(v);
const exact = (v, keys) => object(v) && Object.keys(v).sort().join('|') === [...keys].sort().join('|');
const string = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\r\n\0]/.test(v);
const bounded = v => { try { return new TextEncoder().encode(JSON.stringify(v)).length <= AUTH_STATE_MAX_BYTES; } catch { return false; } };
export function validAuthFlow(v) {
  return exact(v, ['nonce', 'verifier', 'returnTo', 'intent']) && /^[A-Za-z0-9_-]{43}$/.test(v.nonce)
    && /^[A-Za-z0-9_-]{64}$/.test(v.verifier) && string(v.returnTo, 1024) && v.returnTo.startsWith('/')
    && !v.returnTo.startsWith('//') && !v.returnTo.includes('\\') && ['signin', 'signup'].includes(v.intent);
}
export function validAuthSession(v, now = Date.now()) {
  return object(v) && v.version === 1 && Number.isFinite(v.createdAt) && Number.isFinite(v.lastSeenAt)
    && v.createdAt > 0 && v.createdAt <= now + 60000 && v.lastSeenAt >= v.createdAt && v.lastSeenAt <= now + 60000
    && v.createdAt + AUTH_SESSION_TTL_MS > now && object(v.obelisk) && string(v.obelisk.sub, 512)
    && Number.isFinite(v.obelisk.idTokenExpiresAt) && v.obelisk.idTokenExpiresAt > 0
    && object(v.supabase) && string(v.supabase.access_token, 32768) && object(v.supabase.user)
    && string(v.supabase.user.id, 128) && object(v.link) && v.link.userId === v.supabase.user.id && bounded(v);
}
function unavailable() { return new Error('auth_state_unavailable'); }
async function call(env, kind, id, body) {
  if (!env?.FORM_RATE_LIMIT || !/^[A-Za-z0-9_-]{43}$/.test(id) || !['flow', 'session'].includes(kind)) throw unavailable();
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
    const opaque = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
    const name = `auth-${kind}:${kind === 'flow' ? 'v1' : 'v3'}:${opaque}`;
    const stub = env.FORM_RATE_LIMIT.get(env.FORM_RATE_LIMIT.idFromName(name));
    const response = await stub.fetch(`https://${HOST}/${kind}`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-VS-Auth-State': String(VERSION) }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    const raw = await response.arrayBuffer();
    if (!response.ok || raw.byteLength > AUTH_STATE_MAX_BYTES + 4096) throw unavailable();
    const result = JSON.parse(new TextDecoder().decode(raw));
    if (!object(result) || typeof result.status !== 'string') throw unavailable();
    return result;
  } catch { throw unavailable(); }
}
export async function authFlowCreate(env, state, record) {
  if (!validAuthFlow(record)) throw unavailable();
  const result = await call(env, 'flow', state, { operation: 'create', record });
  if (result.status !== 'created') throw unavailable();
}
export async function authFlowClaim(env, state) {
  const result = await call(env, 'flow', state, { operation: 'claim' });
  if (result.status === 'claimed' && validAuthFlow(result.record)) return result.record;
  if (['missing', 'consumed', 'expired', 'invalid'].includes(result.status)) return null;
  throw unavailable();
}
export async function authSessionCreate(env, id, record) {
  if (!validAuthSession(record)) throw unavailable();
  const result = await call(env, 'session', id, { operation: 'create', record });
  if (result.status !== 'created') throw unavailable();
}
export async function authSessionRead(env, id) {
  const result = await call(env, 'session', id, { operation: 'read' });
  if (result.status === 'active' && validAuthSession(result.record) && Number.isSafeInteger(result.revision) && result.revision > 0) return result;
  if (['missing', 'revoked', 'expired', 'invalid'].includes(result.status)) return null;
  throw unavailable();
}
export async function authSessionUpdate(env, id, record, revision, owner = null) {
  if (!validAuthSession(record)) throw unavailable();
  const result = await call(env, 'session', id, { operation: 'update', record, revision, ...(owner === null ? {} : { owner }) });
  if (result.status === 'updated') return { record, revision: result.revision };
  if (result.status === 'conflict') return authSessionRead(env, id);
  if (['missing', 'revoked', 'expired', 'invalid'].includes(result.status)) return null;
  throw unavailable();
}
export async function authSessionRefreshAcquire(env, id, revision, owner) {
  const result = await call(env, 'session', id, { operation: 'refresh-acquire', revision, owner });
  if (!['acquired', 'busy', 'conflict', 'missing', 'revoked', 'expired', 'invalid'].includes(result.status)) throw unavailable();
  return result.status;
}
export async function authSessionRefreshRelease(env, id, revision, owner) {
  const result = await call(env, 'session', id, { operation: 'refresh-release', revision, owner });
  if (!['released', 'conflict', 'missing', 'revoked', 'expired', 'invalid'].includes(result.status)) throw unavailable();
}
export async function authSessionRevoke(env, id, revision = null) {
  const result = await call(env, 'session', id, { operation: 'revoke', ...(revision === null ? {} : { revision }) });
  if (result.status === 'conflict' && revision !== null) return false;
  if (result.status !== 'revoked') throw unavailable();
  return true;
}
export function isAuthStateRequest(request) { return new URL(request.url).hostname === HOST; }
async function requestBody(request) {
  if (!request.body) throw Error('invalid');
  const reader = request.body.getReader(), chunks = []; let size = 0;
  try { for (;;) { const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength; if (size > AUTH_STATE_MAX_BYTES + 1024) throw Error('invalid'); chunks.push(value); } }
  finally { await reader.cancel().catch(() => {}); }
  const raw = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { raw.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
}
export async function handleAuthStateRequest(request, state) {
  const url = new URL(request.url), kind = url.pathname.slice(1);
  if (url.origin !== 'https://' + HOST || url.search || !['flow', 'session'].includes(kind) || request.method !== 'POST'
      || request.headers.get('X-VS-Auth-State') !== String(VERSION)) return Response.json({ status: 'invalid' }, { status: 400 });
  let body; try { body = await requestBody(request); } catch { return Response.json({ status: 'invalid' }, { status: 400 }); }
  const op = body?.operation, refreshOp = ['refresh-acquire', 'refresh-release'].includes(op);
  const keys = op === 'create' ? ['operation', 'record'] : op === 'update' ? ['operation', 'record', 'revision', ...(Object.hasOwn(body, 'owner') ? ['owner'] : [])]
    : refreshOp ? ['operation', 'revision', 'owner']
    : op === 'revoke' && Object.hasOwn(body, 'revision') ? ['operation', 'revision'] : ['operation'];
  if (!exact(body, keys) || !(kind === 'flow' ? ['create', 'claim'] : ['create', 'read', 'update', 'revoke', 'refresh-acquire', 'refresh-release']).includes(op)
      || (op === 'create' && !(kind === 'flow' ? validAuthFlow(body.record) : validAuthSession(body.record)))
      || (op === 'update' && (!validAuthSession(body.record) || !Number.isSafeInteger(body.revision) || body.revision < 1))
      || (op === 'revoke' && Object.hasOwn(body, 'revision') && (!Number.isSafeInteger(body.revision) || body.revision < 1))
      || (refreshOp && (!Number.isSafeInteger(body.revision) || body.revision < 1 || !/^[A-Za-z0-9_-]{43}$/.test(body.owner)))
      || (op === 'update' && Object.hasOwn(body, 'owner') && !/^[A-Za-z0-9_-]{43}$/.test(body.owner))) {
    return Response.json({ status: 'invalid' }, { status: 400 });
  }
  const result = await state.storage.transaction(async storage => {
    const now = Date.now(), previous = await storage.get(KEY);
    if (previous && previous.kind !== kind) return { status: 'invalid' };
    if (op === 'revoke') {
      if (Object.hasOwn(body, 'revision') && previous?.state === 'active' && previous.revision !== body.revision) return { status: 'conflict' };
      // Retain the revocation through the entire credential lifetime. A late
      // refresh/create must never turn a tombstone back into an active record.
      const expiresAt = Math.max(previous?.expiresAt || 0, now + AUTH_SESSION_TTL_MS);
      await storage.put(KEY, { kind, state: 'revoked', expiresAt }); await state.storage.setAlarm(expiresAt);
      return { status: 'revoked' };
    }
    if (op === 'create') {
      if (previous) return { status: 'conflict' };
      const expiresAt = kind === 'flow' ? now + AUTH_FLOW_TTL_MS : body.record.createdAt + AUTH_SESSION_TTL_MS;
      await storage.put(KEY, { kind, state: 'active', expiresAt, revision: 1, record: body.record }); await state.storage.setAlarm(expiresAt);
      return { status: 'created' };
    }
    if (!previous) return { status: 'missing' };
    if (!Number.isFinite(previous.expiresAt) || previous.expiresAt <= now) return { status: 'expired' };
    if (previous.state !== 'active') return { status: kind === 'flow' ? 'consumed' : 'revoked' };
    if (!(kind === 'flow' ? validAuthFlow(previous.record) : validAuthSession(previous.record, now))) return { status: 'invalid' };
    if (op === 'claim') {
      await storage.put(KEY, { kind, state: 'consumed', expiresAt: previous.expiresAt });
      return { status: 'claimed', record: previous.record };
    }
    if (op === 'read') return { status: 'active', record: previous.record, revision: previous.revision };
    if (body.revision !== previous.revision) return { status: 'conflict' };
    if (op === 'refresh-acquire') {
      if (previous.refreshLease?.expiresAt > now) return { status: 'busy' };
      await storage.put(KEY, { ...previous, refreshLease: { owner: body.owner, expiresAt: now + AUTH_REFRESH_LEASE_MS } });
      return { status: 'acquired' };
    }
    if (op === 'refresh-release') {
      if (previous.refreshLease?.owner !== body.owner) return { status: 'conflict' };
      const { refreshLease, ...released } = previous; await storage.put(KEY, released); return { status: 'released' };
    }
    if (previous.refreshLease?.expiresAt > now && body.owner !== previous.refreshLease.owner) return { status: 'conflict' };
    if (Object.hasOwn(body, 'owner') && (previous.refreshLease?.owner !== body.owner || previous.refreshLease.expiresAt <= now)) return { status: 'conflict' };
    if (body.record.createdAt !== previous.record.createdAt || body.record.obelisk.sub !== previous.record.obelisk.sub
        || body.record.supabase.user.id !== previous.record.supabase.user.id) return { status: 'invalid' };
    const revision = previous.revision + 1;
    const { refreshLease, ...committed } = previous;
    await storage.put(KEY, { ...committed, revision, record: body.record }); return { status: 'updated', revision };
  });
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
export async function expireAuthState(storage) {
  const row = await storage.get(KEY); if (!row) return;
  if (Number.isFinite(row.expiresAt) && row.expiresAt > Date.now()) await storage.setAlarm(row.expiresAt);
  else await storage.delete(KEY);
}
