import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from '../scripts/lib/safe-spawn.mjs';
import { selectedAuthoringRoute, selectedAuthoringInference, workersAiAuthor, authorDraft, authoredBy } from '../scripts/author-news-edition.mjs';
import { WORKERS_AI_ACCOUNT_SHA256, WORKERS_AI_MODEL } from '../scripts/lib/desk-workers-ai.mjs';

test('explicit Workers AI and Max routes are exclusive and never select implicit fallback', () => {
  const workers = () => 'workers', subscription = () => 'subscription', legacy = () => 'legacy';
  assert.equal(selectedAuthoringRoute(['--workers-ai']), 'cloudflare-workers-ai-free');
  assert.equal(selectedAuthoringInference(['--workers-ai'], { workers, subscription, legacy }), workers);
  assert.equal(selectedAuthoringInference(['--subscription-cli'], { workers, subscription, legacy }), subscription);
  assert.equal(selectedAuthoringInference([], { workers, subscription, legacy }), legacy);
  for (const args of [['--workers-ai', '--subscription-cli'], ['--workers-ai', '--workers-ai'], ['--workers-ai=true'], ['--subscription-cli=true']]) assert.throws(() => selectedAuthoringRoute(args));
});
test('Workers AI refuses absent account/Free/token rather than using other environment credentials', async () => {
  let calls = 0;
  const result = await workersAiAuthor({ messages: [{ role: 'user', content: 'ready' }], maxTokens: 2048, temperature: 0.7 }, {
    env: { HETZNER_INFERENCE_API_KEY: 'synthetic', ANTHROPIC_API_KEY: 'synthetic', CLOUDFLARE_API_TOKEN: 'synthetic' }, fetchImpl: () => { calls++; throw Error('must not call'); },
  });
  assert.equal(result.ok, false); assert.equal(calls, 0);
});
test('native JSON proposal uses original closed schema and preserves provider provenance', async () => {
  const account = 'a'.repeat(32), fingerprint = createHash('sha256').update(account).digest('hex');
  const data = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  const transportSource = fs.readFileSync(new URL('../scripts/lib/desk-workers-ai.mjs', import.meta.url), 'utf8').replace(WORKERS_AI_ACCOUNT_SHA256, fingerprint);
  const transportModule = data(transportSource);
  let source = fs.readFileSync(new URL('../scripts/author-news-edition.mjs', import.meta.url), 'utf8');
  source = source.replace("'./lib/desk-workers-ai.mjs'", JSON.stringify(transportModule));
  source = source.replace(/from '(\.\/?[^']+)'/g, (_, relative) => 'from ' + JSON.stringify(new URL(relative, new URL('../scripts/author-news-edition.mjs', import.meta.url)).href));
  // ROOT only locates real files in CLI/self-tests; this fixture calls only the
  // exported adapter. Replace the data-URL-incompatible root expression.
  source = source.replace('path.resolve(path.dirname(fileURLToPath(import.meta.url)), \'..\')', JSON.stringify(process.cwd()));
  const fixture = await import(data(source)); let calls = 0;
  const result = await fixture.workersAiAuthor({ messages: [{ role: 'user', content: 'proposal' }], maxTokens: 2048, temperature: 0.7 }, {
    env: { CLOUDFLARE_ACCOUNT_ID: account, DESK_WORKERS_AI_TOKEN: 'synthetic-worker-only', DESK_WORKERS_AI_FREE_CONFIRMED: 'Workers Free' },
    fetchImpl: async (_url, init) => { calls++; const body = JSON.parse(init.body);
      assert.equal(body.max_tokens, 2048); assert.equal(body.response_format.json_schema.additionalProperties, false);
      assert.ok(body.response_format.json_schema.properties.visual.properties.relationships); assert.equal(body.tools, undefined);
      return new Response(JSON.stringify({ success: true, result: { response: { headline: 'A proposal' } } }));
    },
  });
  assert.equal(calls, 1); assert.equal(result.content, '{"headline":"A proposal"}');
  const receipt = authoredBy(result, 1); assert.equal(receipt.model, WORKERS_AI_MODEL); assert.equal(receipt.route, 'cloudflare-workers-ai-free'); assert.equal(receipt.fellBack, false);
});
test('provider refusal stops original author loop immediately without retry or draft write', async () => {
  let calls = 0;
  const draft = { topic: { title: 'Sourced item' }, story: { slug: 'sourced-item', facts: [{ text: 'An observed fact.', sourceUrl: 'https://example.test/source' }], stances: [], predictions: [] }, _authoring: { cast: [], constraints: {} } };
  const result = await authorDraft(draft, { attempts: 3, dryRun: true, infer: async () => { calls++; return { ok: false, state: 'quota-or-capacity-denied', reason: 'no fallback' }; } });
  assert.equal(result.ok, false); assert.equal(result.state, 'quota-or-capacity-denied'); assert.equal(calls, 1); assert.equal(result.attempt, 1);
});
test('CLI dry-run performs no credential/model work and excessive hosted attempts refuse', () => {
  const script = new URL('../scripts/author-news-edition.mjs', import.meta.url);
  const run = args => spawnSync(process.execPath, [fileURLToPath(script), ...args], { encoding: 'utf8', windowsHide: true, timeout: 15000 });
  const preview = run(['--workers-ai', '--dry-run']); assert.equal(preview.status, 0); assert.match(preview.stdout, /no processes, model calls or writes/);
  const excessive = run(['--workers-ai', '--attempts', '4', '--dry-run']); assert.notEqual(excessive.status, 0); assert.match(excessive.stderr, /at most 3 attempts/);
});
test('four existing hosted slots use only dedicated Workers AI token and retain all publication gates', () => {
  const workflow = fs.readFileSync(new URL('../.github/workflows/news-publish.yml', import.meta.url), 'utf8');
  const author = workflow.slice(workflow.indexOf('      - name: Author the judgment fields'), workflow.indexOf('      - name: Render and inspect article-bound editorial art'));
  assert.deepEqual([...author.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]), ['DESK_WORKERS_AI_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']);
  assert.match(author, /--workers-ai/); assert.match(author, /--edition/); assert.doesNotMatch(author, /HETZNER|ANTHROPIC|subscription-cli|CLOUDFLARE_STUDIO_TOKEN/);
  assert.equal((workflow.match(/- cron:/g) || []).length, 4);
  for (const marker of ['--scoped-draft', 'scripts/news-draft-edition.mjs --promote', 'Desk gates — the decision surface', 'scripts/check-news-claim-parity.mjs', 'scripts/build-news-desk.mjs --check']) assert.ok(workflow.includes(marker), marker);
});
