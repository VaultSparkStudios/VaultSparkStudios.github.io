/**
 * s368-wave0-security.unit.spec.mjs — hermetic checks for the S368 Wave 0
 * server-side security + AI cost changes (docs/AUDIT_2026-10-02.md):
 *   ignis-cache-privacy · ai-endpoint-abuse-caps · model-currency-and-caching ·
 *   definer-rpc-caller-trust · portal-xss-admin-server-side · csp-tightening
 *
 *   node --test tests/s368-wave0-security.unit.spec.mjs
 *
 * The edge-function helpers are plain TypeScript with no remote imports, so
 * Node's built-in type stripping (Node >= 23.6) imports them directly.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { priceForModel } from '../scripts/lib/model-router.mjs';

import {
  buildReplyCacheKey,
  buildSearchCacheKey,
  countUserTurns,
  interviewStageFromHistory,
  interviewTurnCapExceeded,
  intelVersionOf,
  promptIsPersonalized,
  replyCacheAllowed,
  INTERVIEW_MAX_USER_TURNS,
} from '../supabase/functions/_shared/ignisCache.ts';
import {
  HAIKU_MODEL,
  MODEL_FALLBACKS,
  MODEL_PRICES,
  REFUSAL_REPLY,
  SONNET_MODEL,
  estimateUsd,
  modelRequestExtras,
  priceKeyFor,
  replyTextOf,
  replyTokenCap,
} from '../supabase/functions/_shared/modelPricing.ts';
import {
  DECLINED_MESSAGE,
  HAIKU_MODEL as HUB_HAIKU_MODEL,
  SHORT_REPLY_FIELDS,
  readReply,
  shortRequestBody,
  startWithUserTurn,
} from '../studio-hub/src/utils/claudeModel.js';
import { WORKER_CSP, PAGE_CSP } from '../config/csp-policy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

// ── ignis-cache-privacy ─────────────────────────────────────────────────────

test('S368 cache: two members with personalised prompts never share a cache entry', async () => {
  // Simulated shared cache with the exact read/write gate ask-ignis uses.
  const cache = new Map();
  async function ask({ mode, planTier, context, question, memoryBlock, profileBlock, history = [] }) {
    const personalized = promptIsPersonalized(mode === 'interview', memoryBlock, profileBlock);
    const allowed = replyCacheAllowed({ isMultiTurn: history.length > 0, personalized });
    const key = allowed ? await buildReplyCacheKey({ mode, planTier, context, question }) : '';
    if (allowed && cache.has(key)) return { reply: cache.get(key), hit: true };
    const reply = `answer for ${memoryBlock || profileBlock || 'nobody'}`;
    if (allowed) cache.set(key, reply);
    return { reply, hit: false };
  }

  const q = 'What should I play next?';
  const a = await ask({ mode: 'oracle', planTier: 'vault_sparked:std', context: null, question: q,
    memoryBlock: '── PRIOR CONVERSATION MEMORY ── member A likes Voidfall', profileBlock: 'Deep member' });
  const b = await ask({ mode: 'oracle', planTier: 'vault_sparked:std', context: null, question: q,
    memoryBlock: '── PRIOR CONVERSATION MEMORY ── member B likes MindFrame', profileBlock: 'Newer member' });
  assert.equal(a.hit, false);
  assert.equal(b.hit, false, 'member B must not receive member A\'s cached reply');
  assert.notEqual(a.reply, b.reply);
  assert.equal(cache.size, 0, 'personalised replies are never written to the shared cache');

  // A non-personalised reply is cached and served to the same mode/tier/context only.
  const anon1 = await ask({ mode: 'interview', planTier: 'free:std', context: null, question: 'Starting the interview.', memoryBlock: '', profileBlock: '' });
  const anon2 = await ask({ mode: 'interview', planTier: 'free:std', context: null, question: 'Starting the interview.', memoryBlock: '', profileBlock: '' });
  assert.equal(anon1.hit, false);
  assert.equal(anon2.hit, true);
});

test('S368 cache key binds mode, tier, context and normalised question', async () => {
  const base = { mode: 'oracle', planTier: 'vault_sparked:std', context: '/games/', question: 'What is VaultFront?' };
  const k = await buildReplyCacheKey(base);
  assert.match(k, /^[0-9a-f]{64}$/);
  assert.equal(await buildReplyCacheKey({ ...base, question: '  what is vaultfront  ' }), k, 'normalisation is stable');
  assert.notEqual(await buildReplyCacheKey({ ...base, mode: 'interview' }), k);
  assert.notEqual(await buildReplyCacheKey({ ...base, planTier: 'vault_sparked_pro:pro' }), k);
  assert.notEqual(await buildReplyCacheKey({ ...base, context: '/universe/' }), k);
  assert.notEqual(await buildReplyCacheKey({ ...base, context: null }), k);
});

test('S368 interview mode never counts as personalised; oracle with memory or profile does', () => {
  assert.equal(promptIsPersonalized(true, 'memory', 'profile'), false);
  assert.equal(promptIsPersonalized(false, '', ''), false);
  assert.equal(promptIsPersonalized(false, 'memory', ''), true);
  assert.equal(promptIsPersonalized(false, '', 'profile'), true);
  assert.equal(replyCacheAllowed({ isMultiTurn: true, personalized: false }), false);
});

// ── ai-endpoint-abuse-caps ──────────────────────────────────────────────────

test('S368 interview stage comes from history, not the client turn counter', () => {
  assert.equal(interviewStageFromHistory([]), 0);
  assert.equal(interviewStageFromHistory([{ role: 'assistant', content: 'q1' }, { role: 'user', content: 'a1' }]), 0);
  const two = [{ role: 'assistant' }, { role: 'user' }, { role: 'assistant' }, { role: 'user' }];
  assert.equal(interviewStageFromHistory(two), 1);
  assert.equal(interviewStageFromHistory([...two, { role: 'assistant' }, { role: 'user' }]), 2);
  assert.equal(interviewStageFromHistory(Array.from({ length: 20 }, () => ({ role: 'user' }))), 2, 'clamped to final stage');
  assert.equal(countUserTurns('nope'), 0);
});

test('S368 interview turn cap refuses histories longer than the interview can produce', () => {
  const ok = Array.from({ length: INTERVIEW_MAX_USER_TURNS }, () => ({ role: 'user', content: 'x' }));
  assert.equal(interviewTurnCapExceeded(ok), false);
  assert.equal(interviewTurnCapExceeded([...ok, { role: 'user', content: 'x' }]), true);
});

test('S368 ask-ignis: interview pinned to Haiku, generic 502, fail-closed for anonymous', () => {
  const src = read('supabase/functions/ask-ignis/index.ts');
  assert.match(src, /interviewMode\s*\?\s*\[HAIKU_MODEL\]/, 'interview model chain is Haiku only');
  assert.match(src, /isCapBreached\(supabase, meterFunctionName, \{ failClosed: !membership\.authenticated \}\)/);
  assert.doesNotMatch(src, /triedModels/, '502 body must not echo the model chain');
  assert.doesNotMatch(src, /detail:\s*lastErrText/, '502 body must not echo the upstream error');
  assert.match(src, /interviewTurnCapExceeded\(body\.history\)/);
  // The client-supplied interviewTurn is not used to compute the stage.
  assert.doesNotMatch(src, /Number\(body\.interviewTurn/);
});

test('public search retains corpus-versioned caching without a paid inference entrypoint', () => {
  const src = read('supabase/functions/semantic-search/index.ts');
  assert.doesNotMatch(src, /ANTHROPIC_API_KEY|OPENAI_API_KEY|api\.anthropic|api\.openai/);
  assert.match(src, /setCachedSearch\(supabase, cacheKey, payload\)/);
  assert.match(src, /SEARCH_CACHE_TTL_MS/);
});

test('S368 search cache key: query + sources + intel version', async () => {
  const v1 = intelVersionOf({ schemaVersion: '1.2', generatedAt: '2026-10-01T00:00:00Z' });
  const v2 = intelVersionOf({ schemaVersion: '1.2', generatedAt: '2026-10-02T00:00:00Z' });
  const k = await buildSearchCacheKey('VaultFront release', ['pulse', 'catalog'], v1);
  assert.equal(await buildSearchCacheKey('vaultfront release!', ['catalog', 'pulse'], v1), k);
  assert.notEqual(await buildSearchCacheKey('VaultFront release', ['catalog'], v1), k);
  assert.notEqual(await buildSearchCacheKey('VaultFront release', ['pulse', 'catalog'], v2), k);
  assert.equal(intelVersionOf(null), 'na:na');
});

test('S368 tokenMeter: cap check honours failClosed on read error and exception', () => {
  const src = read('supabase/functions/_shared/tokenMeter.ts');
  assert.match(src, /failClosed\?: boolean/);
  assert.match(src, /if \(error\) \{[\s\S]*?return failClosed;/);
  assert.match(src, /catch \(err\) \{[\s\S]*?return failClosed;/);
  assert.match(src, /p_model: model/);
});

// ── model-currency-and-caching ──────────────────────────────────────────────

test('S368 models: current IDs, retired fallbacks gone, beta header dropped', () => {
  assert.equal(SONNET_MODEL, 'claude-sonnet-5-5');
  assert.equal(HAIKU_MODEL, 'claude-haiku-5-5');
  assert.deepEqual([...MODEL_FALLBACKS], [HAIKU_MODEL]);
  for (const rel of ['supabase/functions/ask-ignis/index.ts', 'supabase/functions/semantic-search/index.ts']) {
    const src = read(rel);
    assert.doesNotMatch(src, /claude-sonnet-4-[56]/, `${rel} still names a retired Sonnet`);
    assert.doesNotMatch(src, /prompt-caching-2024-07-31/, `${rel} still sends the obsolete beta header`);
  }
});

test('S368 ask-ignis system blocks: one cached static prefix, per-request data uncached', () => {
  const src = read('supabase/functions/ask-ignis/index.ts');
  assert.match(src, /\{ type: 'text', text: staticBlock, cache_control: \{ type: 'ephemeral' \} \}/);
  assert.match(src, /systemMessages\.push\(\{ type: 'text', text: dynamicBlock \}\)/);
  assert.equal((src.match(/cache_control:/g) || []).length, 1, 'exactly one breakpoint');
  assert.match(src, /\[pageContextBlock, memoryBlock, profileBlock\]/);
});

test('S368 Sonnet 5.5 and Haiku 5.5 requests turn thinking down; other models send nothing extra', () => {
  assert.deepEqual(modelRequestExtras('claude-sonnet-5-5'), { thinking: { type: 'between_tools' } });
  assert.deepEqual(modelRequestExtras(HAIKU_MODEL), { thinking: { type: 'disabled' } });
  assert.deepEqual(modelRequestExtras('claude-haiku-4-5-20251001'), {});
  assert.deepEqual(modelRequestExtras('claude-sonnet-4-6'), {});
});

test('S368 price table: per-model pricing, SQL and TS mirror agree', () => {
  assert.equal(priceKeyFor('claude-haiku-4-5-20251001'), 'claude-haiku-4-5');
  assert.equal(priceKeyFor(undefined), 'default');
  const usage = { input_tokens: 1_000_000, output_tokens: 1_000_000 };
  assert.equal(estimateUsd('claude-sonnet-5-5', usage), 12);
  assert.equal(estimateUsd('claude-sonnet-5-5', { cache_read_input_tokens: 1_000_000 }), 0.10);
  assert.equal(priceForModel('claude-sonnet-5-5').cacheRead, 0.10);
  assert.equal(priceForModel('claude-sonnet-5').cacheRead, 0.20, 'the older Sonnet generation retains its own price');
  assert.equal(priceKeyFor(HAIKU_MODEL), 'claude-haiku-5-5');
  // Usage recorded against the older Haiku keeps its own price.
  assert.equal(estimateUsd('claude-haiku-4-5-20251001', usage), 6);
  // Haiku 5.5: a prompt of up to 100,000 tokens is $0.10 in and $0.50 out per million.
  const short = { input_tokens: 100_000, output_tokens: 1_000_000, cache_read_input_tokens: 0 };
  assert.equal(Number(estimateUsd(HAIKU_MODEL, short).toFixed(6)), 0.51);
  assert.equal(Number(estimateUsd(HAIKU_MODEL, { cache_read_input_tokens: 100_000 }).toFixed(6)), 0.001);
  assert.equal(Number(estimateUsd(HAIKU_MODEL, { cache_creation_input_tokens: 80_000 }).toFixed(6)), 0.01);
  // One token over, counting cached input, and every rate is five times higher.
  const long = { input_tokens: 60_000, cache_read_input_tokens: 40_001, output_tokens: 1_000_000 };
  assert.equal(Number(estimateUsd(HAIKU_MODEL, long).toFixed(6)), Number((5 * (60_000 * 0.10 + 40_001 * 0.01 + 1_000_000 * 0.50) / 1_000_000).toFixed(6)));
  assert.equal(estimateUsd('mystery-model', usage), 18);

  const sql = read('supabase/migrations/20261224010000_ignis_haiku_5_5_price.sql');
  const rows = [
    ['claude-sonnet-5-5', MODEL_PRICES['claude-sonnet-5-5']],
    ['claude-haiku-4-5', MODEL_PRICES['claude-haiku-4-5']],
    ['claude-opus-5-5', MODEL_PRICES['claude-opus-5-5']],
  ];
  for (const [model, p] of rows) {
    const re = new RegExp(`like '%${model}%' then\\s+v_in_rate := ${p.input.toFixed(2)}; v_out_rate := ${p.output.toFixed(2)};\\s*v_read_rate := ${p.cacheRead.toFixed(2)}; v_write_rate := ${p.cacheWrite.toFixed(2)};`);
    assert.match(sql, re, `SQL price row for ${model} must match modelPricing.ts`);
  }
  const haiku = MODEL_PRICES['claude-haiku-5-5'];
  assert.deepEqual(haiku, { input: 0.10, output: 0.50, cacheRead: 0.01, cacheWrite: 0.125, longPrompt: { overTokens: 100_000, times: 5 } });
  assert.match(sql, /like '%claude-haiku-5-5%' then\s+v_in_rate := 0\.10; v_out_rate := 0\.50; v_read_rate := 0\.01; v_write_rate := 0\.125;/, 'SQL price row for Haiku 5.5 must match modelPricing.ts');
  assert.match(sql, /\+ greatest\(coalesce\(p_cache_create, 0\), 0\) > 100000 then\s+v_in_rate := v_in_rate \* 5; v_out_rate := v_out_rate \* 5;\s+v_read_rate := v_read_rate \* 5; v_write_rate := v_write_rate \* 5;/, 'SQL long-prompt rate card must match modelPricing.ts');
  assert.ok(sql.indexOf("'%claude-haiku-5-5%'") < sql.indexOf("'%claude-haiku-4-5%'"), 'both Haiku rows present');
  assert.match(sql, /p_model\s+text\s+default null/);
  assert.match(sql, /revoke execute on function public\.increment_ignis_meter\(text, bigint, bigint, bigint, bigint, text\) from anon;/);
});

// ── haiku-5-5-move (S436) ───────────────────────────────────────────────────

test('S436 Haiku 5.5 replies get 40 percent more room; other models keep their cap', () => {
  assert.equal(replyTokenCap(HAIKU_MODEL, 512), 717);
  assert.equal(replyTokenCap(HAIKU_MODEL, 256), 359);
  assert.equal(replyTokenCap('claude-sonnet-5-5', 512), 512);
  assert.equal(replyTokenCap('claude-haiku-4-5-20251001', 512), 512);
});

test('S436 reply text is read by block type, and a declined reply is answered and never cached', () => {
  assert.equal(replyTextOf([{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: ' Hello ' }]), 'Hello');
  assert.equal(replyTextOf([{ type: 'thinking', thinking: 'not for the visitor', text: 'nor this' }]), '');
  assert.equal(replyTextOf(undefined), '');
  assert.ok(REFUSAL_REPLY.length > 20);
  const src = read('supabase/functions/ask-ignis/index.ts');
  assert.match(src, /max_tokens: replyTokenCap\(model, interviewMode \? INTERVIEW_MAX_TOKENS : 512\)/);
  assert.match(src, /const refused = claudeJson\.stop_reason === 'refusal';/);
  assert.match(src, /replyTextOf\(claudeJson\.content\) \|\| \(refused \? REFUSAL_REPLY : ''\)/);
  assert.match(src, /if \(cacheEligible && reply && !refused\)/, 'declined reply is not cached');
  assert.match(src, /if \(cacheEligible && finalReply && !refused\)/, 'declined stream is not cached');
  assert.match(src, /obj\.delta\?\.stop_reason === 'refusal'/, 'the stream watches for a decline');
  assert.match(src, /obj\.delta\?\.type === 'text_delta'/, 'only text deltas build the reply');
  assert.doesNotMatch(src, /temperature|top_p|top_k|budget_tokens/, 'no setting Haiku 5.5 rejects');
});

test('S436 no edge function or Hub caller names the older Haiku model', () => {
  for (const rel of [
    'supabase/functions/ask-ignis/index.ts',
    'studio-hub/src/utils/aiPrescriptions.js',
    'studio-hub/src/components/aiCopilotView.js',
    'studio-hub/src/components/globalSearch.js',
    'studio-hub/src/events/settingsEvents.js',
  ]) {
    const src = read(rel);
    assert.doesNotMatch(src, /claude-haiku-4-5/, `${rel} still names the older Haiku`);
    assert.doesNotMatch(src, /content\?\.\[0\]|content\[0\]/, `${rel} reads the first block by position`);
    assert.doesNotMatch(src, /temperature|top_p|top_k|budget_tokens/, `${rel} sends a setting Haiku 5.5 rejects`);
  }
  for (const rel of [
    'studio-hub/src/utils/aiPrescriptions.js',
    'studio-hub/src/components/aiCopilotView.js',
    'studio-hub/src/components/globalSearch.js',
    'studio-hub/src/events/settingsEvents.js',
  ]) {
    const src = read(rel);
    assert.match(src, /shortRequestBody\(/, `${rel} builds its request through the shared module`);
    assert.doesNotMatch(src, /model:\s*["']claude-/, `${rel} names a model of its own`);
    assert.doesNotMatch(src, /Haiku 4\.5/, `${rel} still shows the older Haiku name`);
  }
  assert.match(read('studio-hub/sw.js'), /"\.\/src\/utils\/claudeModel\.js"/, 'the new module is available offline');
});

test('S436 Hub requests: Haiku 5.5, thinking off, no rejected fields, user turn first', () => {
  assert.equal(HUB_HAIKU_MODEL, 'claude-haiku-5-5');
  assert.equal(HUB_HAIKU_MODEL, HAIKU_MODEL, 'the Hub and the edge functions name the same model');
  const body = shortRequestBody({ maxTokens: 170, messages: [{ role: 'user', content: 'Hi' }] });
  assert.deepEqual(body, {
    model: 'claude-haiku-5-5',
    max_tokens: 170,
    thinking: { type: 'disabled' },
    messages: [{ role: 'user', content: 'Hi' }],
  });
  const chat = shortRequestBody({ maxTokens: 840, stream: true, system: 'S', messages: body.messages });
  assert.equal(chat.stream, true);
  assert.equal(chat.system, 'S');
  assert.equal('stream' in shortRequestBody({ maxTokens: 1, messages: [], stream: false }), false);
  assert.deepEqual(SHORT_REPLY_FIELDS, { thinking: { type: 'disabled' } });

  const window = startWithUserTurn([{ role: 'assistant', content: 'a' }, { role: 'user', content: 'q' }, { role: 'assistant', content: 'b' }]);
  assert.deepEqual(window.map((m) => m.role), ['user', 'assistant']);
  assert.deepEqual(startWithUserTurn(null), []);
});

test('S436 Hub replies: text by type, a decline reported as a decline', () => {
  assert.deepEqual(
    readReply({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: ' Ship it. ' }] }),
    { text: 'Ship it.', refused: false },
  );
  assert.deepEqual(readReply({ stop_reason: 'refusal', content: [] }), { text: '', refused: true });
  assert.deepEqual(readReply({ stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: '' }] }), { text: '', refused: false });
  assert.deepEqual(readReply(null), { text: '', refused: false });
  assert.match(DECLINED_MESSAGE, /declined/);
});

// ── definer-rpc-caller-trust ────────────────────────────────────────────────

test('S368 caller-trust migration: RPCs bind to auth.uid() and lose anon EXECUTE', () => {
  const sql = read('supabase/migrations/supabase-s368-caller-trust.sql');
  assert.match(sql, /submit_weekly_score\(p_user_id uuid, p_game_slug text, p_score integer\)/, 'signature kept for clients');
  assert.match(sql, /p_user_id <> v_uid then\s+return jsonb_build_object\('ok', false, 'error', 'user_mismatch'\)/);
  assert.match(sql, /revoke execute on function public\.submit_weekly_score\(uuid, text, integer\) from anon;/);
  assert.match(sql, /follower_id = auth\.uid\(\)/);
  assert.match(sql, /vm\.public_profile = true/);
  assert.match(sql, /revoke execute on function public\.get_following_feed\(uuid, integer\) from anon;/);
  assert.match(sql, /create or replace view public\.teams_public[\s\S]*?select id, name, total_points, created_at/);
  assert.doesNotMatch(sql.match(/create or replace view public\.teams_public[\s\S]*?;/)[0], /invite_code/);
  assert.match(sql, /create or replace view public\.fan_art_vote_counts[\s\S]*?count\(\*\)/);
  assert.match(sql, /array\['challenge_streak', 'last_challenge_date', 'rank_name'\]/);
  assert.match(sql, /cols := cols \|\| 'username_lower'::text/);
});

test('S368 /member/ lookup is exact (eq on username_lower), never ilike', () => {
  const html = read('member/index.html');
  assert.doesNotMatch(html, /username=ilike\./);
  assert.match(html, /username_lower=eq\.'\+encodeURIComponent\(raw\.toLowerCase\(\)\)/);
});

// ── portal-xss-admin-server-side ────────────────────────────────────────────

function loadPortalHelpers() {
  const src = read('vault-member/portal-features.js');
  const start = src.indexOf('// ── Shared portal escaping helpers');
  const end = src.indexOf('// ── Fan Art Moderation');
  assert.ok(start > 0 && end > start, 'helper block located');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src.slice(start, end) + '\nthis.h = { escHtml, escAttr, safeUrl, safeStoragePath, csvCell };', ctx);
  return ctx.h;
}

test('S368 portal escaping helpers', () => {
  const { escHtml, escAttr, safeUrl, safeStoragePath } = loadPortalHelpers();
  assert.equal(escHtml('<img src=x onerror="a()">'), '&lt;img src=x onerror=&quot;a()&quot;&gt;');
  assert.equal(escHtml("it's"), 'it&#39;s');
  assert.equal(escHtml(0), '0');
  assert.equal(escHtml(null), '');
  assert.equal(escAttr('a`b'), 'a&#96;b');

  assert.equal(safeUrl('https://example.com/a.png'), 'https://example.com/a.png');
  assert.equal(safeUrl('/games/'), '/games/');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl(' JaVaScRiPt:alert(1)'), '');
  assert.equal(safeUrl('java\tscript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,<script>'), '');
  assert.equal(safeUrl('//evil.example/x'), '');

  assert.equal(safeStoragePath('user-1/art 1.png'), 'user-1/art%201.png');
  assert.equal(safeStoragePath('../secret'), '');
  assert.equal(safeStoragePath('a/"onerror=x'), 'a/%22onerror%3Dx');
});

test('S368 CSV export neutralises formula injection', () => {
  const { csvCell } = loadPortalHelpers();
  for (const lead of ['=', '+', '-', '@', '\t', '\r']) {
    assert.ok(csvCell(lead + 'cmd').startsWith("'") || csvCell(lead + 'cmd').startsWith("\"'"), `leading ${JSON.stringify(lead)} is prefixed`);
  }
  assert.equal(csvCell('=HYPERLINK("x")'), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell(42), '42');
  assert.match(read('vault-member/portal-features.js'), /\.map\(csvCell\)\.join\(','\)/);
});

test('S368 portal: fan-art file paths and archive/challenge titles are escaped; admin needs is_vault_admin()', () => {
  const features = read('vault-member/portal-features.js');
  assert.doesNotMatch(features, /fan-art\/\$\{r\.file_path\}/, 'raw file_path no longer interpolated');
  assert.match(features, /safeStoragePath\(r\.file_path\)/);
  const challenges = read('vault-member/portal-challenges.js');
  assert.doesNotMatch(challenges, /<span class="file-title">\$\{f\.title\}<\/span>/);
  assert.doesNotMatch(challenges, /\$\{f\.classification\}/);
  assert.doesNotMatch(challenges, /<div class="challenge-title">\$\{ch\.title\}<\/div>/);
  assert.match(challenges, /rpc\('record_challenge_streak'\)/);
  const auth = read('vault-member/portal-auth.js');
  assert.match(auth, /rpc\('is_vault_admin'\)/);
  assert.match(auth, /if \(_currentMember\?\._id !== member\._id \|\| !window\.VSPortalLoop\) return;/);
  const denied = auth.match(/if \(error \|\| data !== true\) \{([\s\S]*?)\n\s*\}/);
  assert.ok(denied, 'only a successful server approval reaches Vault Command');
  assert.match(denied[1], /resetVaultCommand\(\)/);
  assert.match(denied[1], /\breturn;/);
  assert.doesNotMatch(denied[1], /mountVaultCommand\(/);
});

// ── csp-tightening ──────────────────────────────────────────────────────────

function trackedJsdelivrUrls() {
  const files = execFileSync('git', ['ls-files', '*.html', '*.js'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((f) => f && !f.startsWith('.cache/'));
  const urls = new Set();
  for (const f of files) {
    let text;
    try { text = readFileSync(path.join(ROOT, f), 'utf8'); } catch { continue; }
    for (const m of text.matchAll(/https:\/\/cdn\.jsdelivr\.net\/[^"'\s)>]+/g)) urls.add(m[0]);
  }
  return [...urls];
}

test('S368 CSP: jsdelivr is path-scoped and every used jsdelivr script stays allowed', () => {
  for (const csp of [WORKER_CSP, PAGE_CSP]) {
    const scriptSrc = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src '));
    const sources = scriptSrc.split(/\s+/).slice(1);
    assert.ok(!sources.includes('https://cdn.jsdelivr.net'), 'no bare jsdelivr host');
    const jsd = sources.filter((s) => s.startsWith('https://cdn.jsdelivr.net/'));
    assert.ok(jsd.length >= 1);
    for (const url of trackedJsdelivrUrls()) {
      const allowed = jsd.some((s) => (s.endsWith('/') ? url.startsWith(s) : url === s));
      assert.ok(allowed, `${url} is used by a tracked page but not allowed by script-src`);
    }
  }
});

test('S368 worker no longer sends the deprecated X-XSS-Protection header', () => {
  const src = read('cloudflare/security-headers-worker.js');
  const block = src.slice(src.indexOf('const SECURITY_HEADERS = {'), src.indexOf('};', src.indexOf('const SECURITY_HEADERS = {')));
  assert.doesNotMatch(block, /X-XSS-Protection/i);
  assert.match(src, /const REMOVE_HEADERS = \[[^\]]*'x-xss-protection'/);
});
