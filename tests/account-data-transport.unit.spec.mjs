import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../supabase/functions/account-data/core.mjs';
import { createAdapters } from '../supabase/functions/account-data/adapters.mjs';
import { createStatusHandler } from '../supabase/functions/account-data/status-handler.mjs';
import { removeWebsiteKitMarketing } from '../supabase/functions/account-data/kit-marketing.mjs';
const stall=()=>new ReadableStream({pull(){return new Promise(()=>{});},cancel(){return new Promise(()=>{});}});
const oversized=size=>new ReadableStream({start(c){c.enqueue(new Uint8Array(size));},cancel(){return new Promise(()=>{});}});

const base = 'https://fjnpzjjyhnpmunfoycrp.supabase.co';
const origin = 'https://vaultsparkstudios.com';
const actor = { id: '59117868-884e-4c4f-9830-bde0ef7e453c', email: 'member@example.test', email_confirmed_at: '2025-01-01' };
function statusRequest(body = { action: 'status' }, method = 'POST', site = origin, auth = 'Bearer member') {
  return new Request(base + '/functions/v1/account-data', {
    method, headers: { Origin: site, Authorization: auth, 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}
const statusHandler = fetchImpl => createStatusHandler({ base, serviceKey: 'service-test', fetchImpl });

test('restricted status release excludes every write, export, processing and caller identity field', async () => {
  let calls = 0;
  const serve = statusHandler(() => { calls++; throw Error('no provider I/O expected'); });
  for (const body of [null, {}, [], { action: 'status', user_id: actor.id }, { action: 'status', confirmation: 'yes' },
    ...['delete', 'process', 'export', 'unknown'].map(action => ({ action }))]) {
    assert.equal((await serve(statusRequest(body))).status, 400);
  }
  assert.equal((await serve(statusRequest('a'.repeat(2049)))).status, 413);
  assert.equal((await serve(statusRequest(undefined, 'GET'))).status, 405);
  assert.equal((await serve(statusRequest(undefined, 'POST', origin, ''))).status, 401);
  assert.equal((await serve(statusRequest(undefined, 'POST', 'https://website.staging.vaultsparkstudios.com'))).status, 403);
  const preflight = await serve(statusRequest(undefined, 'OPTIONS'));
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/);
  assert.equal(calls, 0);
});
test('status lookup uses only the verified account and filters the response', async () => {
  for (const job of [null, { id: actor.id, state: 'processing', requested_at: '2026-02-01', email: actor.email, billing: {} }]) {
    const calls = [];
    const response = await statusHandler(async (url, options) => {
      calls.push({ url, ...options });
      return Response.json(calls.length === 1 ? actor : job);
    })(statusRequest());
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { job: job && { id: job.id, state: job.state, requested_at: job.requested_at, erased_at: null, completed_at: null } });
    assert.deepEqual(calls.map(c => [c.url, c.method, c.headers.authorization, c.redirect]), [
      [base + '/auth/v1/user', 'GET', 'Bearer member', 'error'],
      [base + '/rest/v1/rpc/website_account_status', 'POST', 'Bearer service-test', 'error'],
    ]);
    assert.deepEqual(JSON.parse(calls[1].body), { p_user_id: actor.id });
  }
});
test('unverified or anonymous actors never reach status and the data origin must match exactly', async () => {
  for (const patch of [{ id: '' }, { email: null }, { email_confirmed_at: null }, { is_anonymous: true }]) {
    let calls = 0;
    const result = await statusHandler(() => { calls++; return Response.json({ ...actor, ...patch }); })(statusRequest());
    assert.equal(result.status, 401);
    assert.equal(calls, 1);
  }
  for (const wrong of [base + '/', base + '.invalid', 'http://gateway:8000@invalid']) {
    const serve = createStatusHandler({ base: wrong, serviceKey: 'service-test', fetchImpl: assert.fail });
    assert.equal((await serve(statusRequest())).status, 503);
  }
  const denied = statusHandler(() => new Response(stall(), { status: 401 }));
  assert.equal((await denied(statusRequest())).status, 401);
});
test('invalid status and missing backend responses cannot clear the enrollment guard', async () => {
  for (const result of [new Response(null, { status: 204 }), new Response(''), Response.json([]),
    Response.json({ id: actor.id, state: 'erased', requested_at: '2026-02-01' }),
    new Response('private error', { status: 503 }), new Response(oversized(131073))]) {
    const serve = statusHandler(url => url.endsWith('/user') ? Response.json(actor) : result);
    const response = await serve(statusRequest());
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'account_data_unavailable', retryable: true });
  }
});
const env=name=>({APP_URL:'https://website.staging.vaultsparkstudios.com',SUPABASE_URL:'http://gateway:8000',SUPABASE_SERVICE_ROLE_KEY:'test-only',ACCOUNT_DATA_FROM_EMAIL:'studio@example.test',BREVO_API_KEY:'test-only',KIT_API_KEY:'test-only',KIT_ACCOUNT_ID:'42'}[name]);
test('stalled and oversized anonymous account requests terminate before any identity or provider operation',{timeout:2000},async()=>{
 const handler=createHandler({origins:['https://vaultsparkstudios.com'],readTimeoutMs:10,authenticate(){throw Error('must not authenticate');}});
 for(const[body,status]of [[stall(),400],[oversized(2049),413]]){
  const result=await handler(new Request('https://isolated.example.test/account-data',{method:'POST',body,duplex:'half'}));
  assert.equal(result.status,status);
 }
});
test('stalled provider Auth observation and Kit response terminate even if cancellation never settles',{timeout:2000},async()=>{
 const adapters=createAdapters({env,readTimeoutMs:10,fetchImpl:async()=>new Response(stall())});
 await assert.rejects(adapters.authenticate('untrusted-test-token'),/read_timeout/);
 await assert.rejects(removeWebsiteKitMarketing('member@example.test',{env,readTimeoutMs:10,fetchImpl:async()=>new Response(stall())}),/read_timeout/);
});
test('oversized or unacknowledged confirmation bodies cannot count as accepted deletion email',{timeout:2000},async()=>{
 const job={id:'11111111-1111-4111-8111-111111111111',email:'member@example.test'};
 const large=createAdapters({env,readTimeoutMs:10,fetchImpl:async()=>new Response(oversized(128*1024+1))});
 await assert.rejects(large.providers.confirmDeletion(job),/body_too_large/);
 const empty=createAdapters({env,readTimeoutMs:10,fetchImpl:async()=>new Response(null,{status:204})});
 await assert.rejects(empty.providers.confirmDeletion(job),/confirmation_unverified/);
});
