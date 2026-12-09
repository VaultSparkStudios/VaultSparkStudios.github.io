// Hermetic execution of the real edge handler; no network/provider adapters.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import * as access from '../supabase/functions/_shared/membershipAccess.ts';

function harness({state = 'active-eternal', cached = false, providerConfigured = true} = {}) {
  const sourcePath = process.env.ETERNAL_BOUNDARY_SOURCE || 'supabase/functions/eternal-intelligence/index.ts';
  const source = fs.readFileSync(sourcePath, 'utf8').replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];\s*/gm, '');
  const counts = {publicReads: 0, modelCalls: 0, cacheReads: 0, capChecks: 0, rateChecks: 0, meterCalls: 0};
  const member = state === 'free' ? {plan_key: 'free'} : {plan_key: 'vault_sparked_pro'};
  const subscription = state === 'legacy-eternal' || state === 'free' ? null : {
    plan: state === 'active-sparked' ? 'vault_sparked' : 'vault_sparked_pro',
    status: state === 'canceled' ? 'canceled' : 'active',
    current_period_end: state === 'expired' ? '2000-01-01T00:00:00Z' : '2099-01-01T00:00:00Z',
  };
  const dispatch = {title: 'Cached Eternal Dispatch', dek: 'Existing shared briefing', sections: [{heading: 'Existing', body: 'Published fixture facts.'}]};
  const query = table => {
    const q = {};
    for (const key of ['select', 'eq', 'gt']) q[key] = () => q;
    q.maybeSingle = async () => {
      if ((state === 'member-throw' && table === 'vault_members') || (state === 'subscription-throw' && table === 'subscriptions')) throw Error('Local query unavailable');
      if (table === 'ignis_response_cache') { counts.cacheReads++; return {data: cached ? {reply: JSON.stringify(dispatch), model: 'historical-fixture'} : null, error: null}; }
      const error = (state === 'both-error' || state === 'member-error' && table === 'vault_members' || state === 'subscription-error' && table === 'subscriptions') ? {message: 'Local query unavailable'} : null;
      return {data: error ? null : table === 'vault_members' ? member : subscription, error};
    };
    q.upsert = async () => { throw Error('Unexpected cache write in a no-generation test'); };
    return q;
  };
  const client = {from: query, auth: {getUser: async () => ({data: {user: state === 'anonymous' ? null : {id: 'local-fixture-user'}}, error: null})}};
  const env = {SUPABASE_URL: 'https://db.fixture.test', SUPABASE_SERVICE_ROLE_KEY: 'local-fixture', SUPABASE_ANON_KEY: 'local-fixture', APP_URL: 'https://site.fixture.test', PUBLIC_INTEL_URL: 'https://site.fixture.test/api/public-intelligence.json', ...(providerConfigured ? {HETZNER_INFERENCE_BASE_URL: 'https://inference.fixture.test', HETZNER_INFERENCE_API_KEY: 'local-fixture'} : {})};
  let handler;
  vm.runInNewContext(stripTypeScriptTypes(source), {
    ...access, Request, Response, Headers, URL, TextEncoder, crypto: webcrypto, console,
    serve: fn => {handler = fn;}, createClient: () => client,
    nonAnonymousAiRateUserId: user => user?.id,
    enforceAiRequestLimit: async () => {counts.rateChecks++; return null;},
    isPaused: () => false,
    isCapBreached: async () => {counts.capChecks++; return false;},
    meterCall: async () => {counts.meterCalls++;}, tierPersonaSuffix: () => '',
    fetch: async url => {
      if (String(url) === env.PUBLIC_INTEL_URL) {counts.publicReads++; return Response.json({project: {}, portfolio: {}, pulse: {}, catalog: []});}
      counts.modelCalls++;
      throw Error('External/model request forbidden in hermetic test: ' + url);
    },
    Deno: {env: {get: name => env[name]}},
  });
  return {counts, request: (method = 'GET', probe = false) => handler(new Request('https://edge.fixture.test/eternal-intelligence' + (method === 'GET' && probe ? '?probe=1' : ''), {method, headers: {'Content-Type': 'application/json', ...(state !== 'anonymous' ? {Authorization: 'Bearer local-fixture'} : {})}, ...(method === 'POST' ? {body: JSON.stringify({probe})} : {})}))};
}

for (const state of ['anonymous', 'free', 'expired', 'canceled', 'active-sparked', 'member-error', 'subscription-error', 'both-error', 'member-throw', 'subscription-throw']) {
  for (const method of ['GET', 'POST']) for (const providerConfigured of [true, false]) test(`${state} ${method} refuses generation with provider ${providerConfigured ? 'configured' : 'absent'}`, async () => {
    const h = harness({state, providerConfigured});
    const response = await h.request(method);
    const unavailable = state.endsWith('-error') || state.endsWith('-throw');
    assert.equal(response.status, unavailable ? 503 : state === 'anonymous' ? 401 : 403);
    assert.equal((await response.json()).code, unavailable ? 'membership_unavailable' : state === 'anonymous' ? 'auth_required' : 'eternal_required');
    assert.equal(h.counts.publicReads, 0);
    assert.equal(h.counts.cacheReads, 0);
    assert.equal(h.counts.capChecks, 0);
    assert.equal(h.counts.modelCalls, 0);
    assert.equal(h.counts.meterCalls, 0);
  });
}

for (const state of ['active-eternal', 'legacy-eternal']) for (const method of ['GET', 'POST']) {
  test(`${state} ${method} legitimate probe retains no-generation behavior`, async () => {
    const h = harness({state}); const response = await h.request(method, true);
    assert.equal(response.status, 200); assert.equal((await response.json()).probe, true);
    assert.equal(h.counts.publicReads + h.counts.cacheReads + h.counts.capChecks + h.counts.modelCalls + h.counts.meterCalls, 0);
  });
  test(`${state} ${method} legitimate cached dispatch retains no-generation behavior`, async () => {
    const h = harness({state, cached: true}); const response = await h.request(method);
    assert.equal(response.status, 200); const body = await response.json();
    assert.equal(body.dispatch.title, 'Cached Eternal Dispatch'); assert.equal(body.intelligence.semanticCache, true);
    assert.equal(h.counts.publicReads, 1); assert.equal(h.counts.cacheReads, 1);
    assert.equal(h.counts.capChecks + h.counts.modelCalls + h.counts.meterCalls, 0);
  });
}

test('legitimate paid cache miss without model configuration retains grounded fallback', async () => {
  const h = harness({providerConfigured: false}); const response = await h.request();
  assert.equal(response.status, 200); assert.equal((await response.json()).intelligence.mode, 'grounded-template-fallback');
  assert.equal(h.counts.modelCalls + h.counts.meterCalls, 0);
});
