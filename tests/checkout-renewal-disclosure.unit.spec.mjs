import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import * as policy from '../supabase/functions/create-checkout/policy.ts';
import { normalizePlanKey } from '../supabase/functions/_shared/membershipAccess.ts';

// D-S434.3 supersedes positive new-checkout expectations. Existing price and
// webhook policy coverage remains in s368-membership-checkout.unit.spec.mjs.
function checkout(slug, flags = {}) {
  let handler;
  const calls = { stripe: 0, httpClient: 0, supabase: 0, network: 0, secretReads: 0 };
  class Stripe {
    constructor() { calls.stripe += 1; throw new Error('New checkout must not construct Stripe'); }
    static createFetchHttpClient() { calls.httpClient += 1; throw new Error('No Stripe HTTP client'); }
  }
  const source = fs.readFileSync(new URL(`../supabase/functions/${slug}/index.ts`, import.meta.url), 'utf8')
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '');
  vm.runInNewContext(stripTypeScriptTypes(source), {
    ...policy, normalizePlanKey, Stripe,
    createClient: () => { calls.supabase += 1; throw new Error('No account lookup for closed checkout'); },
    fetch: () => { calls.network += 1; throw new Error('No network'); },
    serve: fn => { handler = fn; }, Request, Response, console,
    Deno: { env: { get: key => { if (key === 'STRIPE_SECRET_KEY') calls.secretReads += 1; return ({ APP_URL: 'https://vaultsparkstudios.com', ANNUAL_ENABLED: 'true', GIFT_ENABLED: 'true', STRIPE_PRICE_ID: 'price_legacy', STRIPE_GIFT_PRICE_ID: 'price_gift', ...flags })[key]; } } },
  });
  return { calls, async request({ method = 'POST', plan = 'vault_sparked', bearer = true } = {}) {
    return handler(new Request('https://functions.example.test/' + slug, { method,
      headers: { ...(bearer ? { Authorization: 'Bearer synthetic-owned-member' } : {}), Origin: 'https://vaultsparkstudios.com', 'Content-Type': 'application/json' },
      ...(method === 'POST' ? { body: JSON.stringify({ plan, recipient_username: 'synthetic' }) } : {}),
    }));
  } };
}

test('actual membership handler closes every new checkout before any client or secret access, regardless of legacy flags', async () => {
  for (const plan of ['vault_sparked', 'vault_sparked_pro', 'vault_sparked_annual', 'vault_sparked_pro_annual', 'promogrind_pro', 'unknown']) {
    for (const bearer of [false, true]) {
      const route = checkout('create-checkout');
      const response = await route.request({ plan, bearer });
      assert.equal(response.status, 410);
      assert.equal((await response.json()).code, 'checkout_unavailable');
      assert.deepEqual(route.calls, { stripe: 0, httpClient: 0, supabase: 0, network: 0, secretReads: 0 });
    }
  }
});

test('actual gift handler stays closed even when GIFT_ENABLED and price are configured', async () => {
  for (const bearer of [false, true]) {
    const route = checkout('create-gift-checkout');
    const response = await route.request({ bearer });
    assert.equal(response.status, 410);
    assert.equal((await response.json()).code, 'gift_unavailable');
    assert.deepEqual(route.calls, { stripe: 0, httpClient: 0, supabase: 0, network: 0, secretReads: 0 });
  }
});

test('preflight retains owned CORS without opening checkout; other methods fail closed', async () => {
  for (const slug of ['create-checkout', 'create-gift-checkout']) {
    const route = checkout(slug);
    const preflight = await route.request({ method: 'OPTIONS' });
    assert.equal(preflight.status, 200);
    assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), 'https://vaultsparkstudios.com');
    assert.equal((await route.request({ method: 'GET' })).status, 410);
    assert.deepEqual(route.calls, { stripe: 0, httpClient: 0, supabase: 0, network: 0, secretReads: 0 });
  }
});
