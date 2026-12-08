import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { confirmedWorkersAiAccount, WORKERS_AI_ACCOUNT_SHA256 } from '../scripts/lib/desk-workers-ai.mjs';

// In-memory fixture replaces only the policy account fingerprint. No real
// credentials, account IDs, network, models or process execution are used.
const account = 'a'.repeat(32), fingerprint = createHash('sha256').update(account).digest('hex');
const dataModule = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const transportSource = fs.readFileSync(new URL('../scripts/lib/desk-workers-ai.mjs', import.meta.url), 'utf8');
const fixtureModule = dataModule(transportSource.replace(WORKERS_AI_ACCOUNT_SHA256, fingerprint));
const transport = await import(fixtureModule);
const probeSource = fs.readFileSync(new URL('../scripts/probe-desk-workers-ai.mjs', import.meta.url), 'utf8');
const probe = await import(dataModule(probeSource.replace("'./lib/desk-workers-ai.mjs'", JSON.stringify(fixtureModule))));
const schema = { type: 'object', properties: { ready: { type: 'boolean' } }, required: ['ready'] };
const options = { account, token: 'synthetic-do-not-log', freeConfirmed: true, messages: [{ role: 'user', content: 'ready' }], schema };
const reply = (response = { ready: true, route: 'workers-ai' }, extra = {}) => new Response(JSON.stringify({ success: true, result: { response, usage: { prompt_tokens: 57, completion_tokens: 12, total_tokens: 69, neurons: 3.98 } }, ...extra }));

test('production account policy is pinned and wrong account or absent Free confirmation makes no call', async () => {
  assert.equal(WORKERS_AI_ACCOUNT_SHA256, 'f122c227a8be3c39a9d4a4a89b1cd10a048f9264d4e57e2e6301d73b8d06ea19');
  assert.equal(confirmedWorkersAiAccount(account, true), false);
  for (const override of [{ account: 'b'.repeat(32) }, { freeConfirmed: false }, { token: '' }, { maxTokens: 2049 }, { messages: [] }]) {
    let calls = 0; const result = await transport.workersAiJson({ ...options, ...override, fetchImpl: () => { calls++; throw Error('must not call'); } });
    assert.equal(result.ok, false); assert.equal(calls, 0);
  }
});
test('one fixed-model JSON request serializes native object and keeps safe usage/provenance', async () => {
  const calls = [];
  const result = await transport.workersAiJson({ ...options, fetchImpl: async (url, init) => { calls.push({ url, init }); return reply(); } });
  assert.equal(calls.length, 1); assert.equal(calls[0].url, `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${transport.WORKERS_AI_MODEL}`);
  const body = JSON.parse(calls[0].init.body); assert.equal(body.max_tokens, 64); assert.equal(body.stream, false); assert.deepEqual(body.response_format, { type: 'json_schema', json_schema: schema });
  assert.equal(calls[0].init.redirect, 'error'); assert.equal(result.ok, true); assert.equal(result.authoritative, false); assert.equal(result.advisory, true);
  assert.equal(result.authoringRoute, 'cloudflare-workers-ai-free'); assert.deepEqual(JSON.parse(result.content), { ready: true, route: 'workers-ai' }); assert.equal(result.usage.neurons, 3.98);
  assert.equal(JSON.stringify(result).includes(options.token), false);
});
test('string JSON is supported but malformed, array and empty responses refuse', async () => {
  assert.equal((await transport.workersAiJson({ ...options, fetchImpl: async () => reply('{"ready":true}') })).ok, true);
  for (const value of ['not-json', '', null, [], 12]) assert.equal((await transport.workersAiJson({ ...options, fetchImpl: async () => reply(value) })).ok, false);
});
test('provider refusals and transport failures never retry or expose body', async () => {
  for (const status of [400, 401, 403, 429, 500, 503]) {
    let calls = 0;
    const result = await transport.workersAiJson({ ...options, fetchImpl: async () => { calls++; return new Response(JSON.stringify({ success: false, errors: [{ code: 10000, message: options.token }] }), { status }); } });
    assert.equal(result.ok, false); assert.equal(calls, 1); assert.equal(result.http, status); assert.equal(JSON.stringify(result).includes(options.token), false);
  }
  let calls = 0; const failed = await transport.workersAiJson({ ...options, fetchImpl: () => { calls++; throw Error(options.token); } });
  assert.equal(failed.ok, false); assert.equal(calls, 1); assert.equal(JSON.stringify(failed).includes(options.token), false);
});
test('oversize request or response refuses without fallback', async () => {
  let calls = 0;
  assert.equal((await transport.workersAiJson({ ...options, messages: [{ role: 'user', content: 'x'.repeat(131073) }], fetchImpl: () => { calls++; } })).ok, false); assert.equal(calls, 0);
  const result = await transport.workersAiJson({ ...options, fetchImpl: async () => { calls++; return new Response('x'.repeat(131073)); } });
  assert.equal(result.ok, false); assert.equal(calls, 1);
});
test('probe rejects account mismatch before catalog and only uses the three existing aliases', async () => {
  let calls = 0; const result = await probe.probeExistingWorkersAi({ env: { CLOUDFLARE_ACCOUNT_ID: 'b'.repeat(32), DESK_WORKERS_AI_FREE_CONFIRMED: 'Workers Free', CF_API_TOKEN: 'synthetic' }, fetchImpl: () => { calls++; } });
  assert.equal(result.ok, false); assert.equal(result.calls, 0); assert.equal(calls, 0);
  assert.deepEqual(probe.EXISTING_ALIASES, ['CF_API_TOKEN', 'CF_WORKER_API_TOKEN', 'CLOUDFLARE_API_TOKEN']);
});
test('eligible keys get at most one64-token completion; denied keys get none; receipt is metadata only', async () => {
  const env = { CLOUDFLARE_ACCOUNT_ID: account, DESK_WORKERS_AI_FREE_CONFIRMED: 'Workers Free', CF_API_TOKEN: 'synthetic-a', CF_WORKER_API_TOKEN: 'synthetic-b', CLOUDFLARE_API_TOKEN: 'synthetic-c' }, calls = [];
  const result = await probe.probeExistingWorkersAi({ env, fetchImpl: async (url, init) => {
    calls.push({ url, init });
    if (url.includes('/models/search')) return init.headers.Authorization.endsWith('synthetic-b') ? new Response('{}', { status: 403 }) : new Response(JSON.stringify({ success: true, result: [{ name: transport.WORKERS_AI_MODEL }] }));
    assert.equal(JSON.parse(init.body).max_tokens, 64); return reply();
  } });
  assert.equal(result.ok, true); assert.equal(calls.length, 5); assert.deepEqual(result.rows.map(r => r.completionCalls), [1, 0, 1]);
  for (const token of Object.values(env).filter(v => v.startsWith('synthetic-'))) assert.equal(JSON.stringify(result).includes(token), false);
  assert.equal(JSON.stringify(result).includes('content'), false);
});
test('manual workflow has read-only permissions and minimal dependency-free checkout', () => {
  const source = fs.readFileSync(new URL('../.github/workflows/desk-workers-ai-probe.yml', import.meta.url), 'utf8');
  assert.match(source, /workflow_dispatch:/); assert.doesNotMatch(source, /schedule:|pull_request:|push:|npm |wrangler |CLOUDFLARE_STUDIO_TOKEN|contents: write/);
  assert.match(source, /contents: read/); assert.match(source, /fetch-depth: 1/); assert.match(source, /persist-credentials: false/); assert.match(source, /node-version: '24'/);
  assert.deepEqual([...source.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]).sort(), ['CLOUDFLARE_ACCOUNT_ID', 'DESK_WORKERS_AI_TOKEN'].sort());
});

test('a scoped Desk credential is qualified alone and never falls back to deployment tokens', async () => {
  for (const status of [200, 403]) {
    const calls=[];
    const result=await probe.probeExistingWorkersAi({env:{CLOUDFLARE_ACCOUNT_ID:account,DESK_WORKERS_AI_FREE_CONFIRMED:'Workers Free',DESK_WORKERS_AI_TOKEN:'synthetic-desk',CF_API_TOKEN:'synthetic-deploy'},fetchImpl:async(url,init)=>{
      calls.push(url);assert.equal(init.headers.Authorization,'Bearer synthetic-desk');
      if(url.includes('/models/search'))return new Response(JSON.stringify({success:true,result:[{name:transport.WORKERS_AI_MODEL}]}),{status});
      return reply();
    }});
    assert.equal(result.ok,status===200);assert.equal(calls.length,status===200?2:1);
    assert.deepEqual(result.rows.map(row=>row.alias),['DESK_WORKERS_AI_TOKEN']);
  }
});
test('identical credential aliases share one probe without logging credential values or hashes', async () => {
  const token = 'synthetic-same-key', calls = [];
  const result = await probe.probeExistingWorkersAi({ env: { CLOUDFLARE_ACCOUNT_ID: account, DESK_WORKERS_AI_FREE_CONFIRMED: 'Workers Free', CF_API_TOKEN: token, CF_WORKER_API_TOKEN: token, CLOUDFLARE_API_TOKEN: token }, fetchImpl: async (url, init) => {
    calls.push({ url, init });
    return url.includes('/models/search') ? new Response(JSON.stringify({ success: true, result: [{ name: transport.WORKERS_AI_MODEL }] })) : reply();
  } });
  assert.equal(result.ok, true); assert.equal(calls.length, 2); assert.deepEqual(result.rows.map(row => row.completionCalls), [1, 0, 0]);
  assert.equal(result.rows[0].alias, 'CF_API_TOKEN');
  assert.deepEqual(result.rows.slice(1).map(row => [row.state, row.duplicateOf]), [['duplicate-credential-alias', 'CF_API_TOKEN'], ['duplicate-credential-alias', 'CF_API_TOKEN']]);
  const safe = JSON.stringify(result); assert.equal(safe.includes(token), false); assert.equal(safe.includes(createHash('sha256').update(token).digest('hex')), false);
});
