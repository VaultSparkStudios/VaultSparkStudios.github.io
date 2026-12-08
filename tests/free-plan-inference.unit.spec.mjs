// Execute the actual edge handler with hermetic data/provider adapters.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import * as access from '../supabase/functions/_shared/membershipAccess.ts';

for (const providerConfigured of [true, false]) for (const state of ['anonymous', 'free', 'expired', 'canceled', 'subscription-error', 'member-error', 'active-sparked', 'active-eternal']) for (const mode of ['oracle', 'interview']) {
  test(`${state} membership enforces the ${mode} inference boundary (${providerConfigured ? 'configured' : 'absent'} provider)`, async () => {
    const signedIn = state !== 'anonymous';
    const paid = state.startsWith('active-');
    const lookupFailure = state.endsWith('-error');
    const source = fs.readFileSync('supabase/functions/ask-ignis/index.ts', 'utf8').replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];\s*/gm, '');
    let handler, providerCalls = 0;
    function query(table) {
      if(lookupFailure)return {select(){return this;},eq(){return this;},maybeSingle:async()=>({
        data:table==='vault_members'?state==='member-error'?null:{plan_key:'vault_sparked_pro',is_sparked:true}:table==='subscriptions'&&state==='member-error'?{plan:'vault_sparked_pro',status:'active',current_period_end:'2099-01-01T00:00:00Z'}:null,
        error:table===(state==='member-error'?'vault_members':'subscriptions')?{code:'PGRST116',message:'Local lookup unavailable'}:null,
      })};
      return { select() { return this; }, eq() { return this; }, maybeSingle: async () => ({ data:
        ['expired', 'canceled'].includes(state) || paid ? table === 'vault_members' ? { plan_key: 'vault_sparked_pro', is_sparked: true } : table === 'subscriptions' ? { plan: state === 'active-sparked' ? 'vault_sparked' : 'vault_sparked_pro', status: state === 'canceled' ? 'canceled' : 'active', current_period_end: paid ? '2099-01-01T00:00:00Z' : '2000-01-01T00:00:00Z' } : null : null,
      }) };
    }
    const client = { from: query, auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'fixture-member' } : null } }) } };
    const context = {
      ...access, Response, Request, Headers, console,
      SONNET_MODEL: 'fixture-model',
      createClient: () => client,
      nonAnonymousAiRateUserId: user => user?.id,
      enforceAiRequestLimit: async () => null,
      isPaused: () => false,
      isCapBreached: async () => false,
      interviewStageFromHistory: () => 0,
      interviewTurnCapExceeded: () => false,
      fetch: async () => { providerCalls++; throw new Error('Provider must not be contacted'); },
      Deno: { env: { get: name => name === 'ANTHROPIC_API_KEY' && !providerConfigured ? undefined : 'fixture-only' }, serve: fn => { handler = fn; } },
    };
    vm.runInNewContext(stripTypeScriptTypes(source), context);
    const response = await handler(new Request('https://fixture.test/ask-ignis', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(signedIn ? { Authorization: 'Bearer fixture-only' } : {}) },
      body: JSON.stringify({ mode, message: 'Help me choose a plan', probe: paid || lookupFailure }),
    }));
    assert.equal(response.status, lookupFailure ? 503 : paid ? 200 : 403);
    const body = await response.json();
    if (lookupFailure) assert.equal(body.code,'membership_unavailable');
    else if (paid) { assert.equal(body.probe, true); assert.equal(body.access.unlimited, state === 'active-eternal'); }
    else assert.equal(body.code, 'membership_required');
    assert.equal(providerCalls, 0);
  });
}
