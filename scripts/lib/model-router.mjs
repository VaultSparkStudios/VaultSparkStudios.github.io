/**
 * model-router.mjs
 *
 * Centralised Claude model selection for all Studio Ops scripts.
 * Prevents hardcoded model IDs scattered across scripts and enables
 * studio-wide model upgrades in one place.
 *
 * Rules:
 *   COMPLEX  → claude-opus-5-5   (strategy, deep analysis; $4/$20 — S353)
 *   MODERATE → claude-sonnet-5-5 (implementation, code, Q&A, most work — 1M ctx,
 *                                  current published list price $2/$10 — S353)
 *   SIMPLE   → claude-haiku-5-5  (validations, lookups, quick checks; 1M ctx,
 *                                  $0.10/$0.50 to 100K prompt tokens, $0.50/$2.50 above — S469)
 *
 * Model currency (verified 2026-12-11, S447 — official docs and authenticated Models API):
 *   The four configured API selections remain on the account roster.
 *   Haiku 5.5 adopted 2026-12-22 (founder direction, D-S469.8). Fable 5.2, Opus 5.6 and
 *   Sonnet 5.6 stay unadopted pending request-compatibility and cost review. See MODEL_ROUTER_ROSTER_S447.md.
 *
 * Usage:
 *   import { selectModel, MODELS, buildCacheHeaders } from './lib/model-router.mjs';
 *   const model = selectModel('complex');
 *
 * This file is the SINGLE allowed chokepoint for Anthropic API access.
 * The `studio-os-enforcer.yml` CI workflow greps `scripts/` for direct
 * `api.anthropic.com` / `@anthropic-ai/sdk` / hardcoded claude-* model IDs
 * and fails the build if they appear in any file other than this one.
 */

import fs from 'fs';
import {chooseMeasuredRoute} from './model-quality-gate.mjs';
import { priceForOpenAIModel, shortOpenAIModelName } from './openai-model-catalog.mjs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { classifyTurn as _classifyTurn } from './turn-classifier.mjs';

// S121 G3: file-based active-skill fallback for cross-process attribution.
function readActiveSkillFile() {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const cache = path.resolve(__dirname, '..', '..', '.cache', 'active-skill.json');
    const j = JSON.parse(fs.readFileSync(cache, 'utf8'));
    if (j.skill && Date.now() - new Date(j.at).getTime() < 2 * 60 * 60 * 1000) return j.skill;
  } catch {}
  return null;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LEDGER_DEFAULT = path.resolve(__dirname, '..', '..', 'docs', 'cache-ledger.ndjson');

// S353: opus and sonnet moved to the 5.5 generation (Claude API catalog, cached
// 2026-09-25; the studio radar had reported `vendor-catalog-changed` since then).
// Sonnet 5.5 = same $2/$10 as Sonnet 5; Opus 5.5 = $4/$20, CHEAPER than Opus 5.
// The API break that held this back — both 400 on `thinking:{type:'disabled'}` —
// is absorbed by thinkingOff() below, which every caller now asks instead of
// hard-coding `disabled`.
export const MODELS = Object.freeze({
  fable:  'claude-fable-5-1',
  opus:   'claude-opus-5-5',
  sonnet: 'claude-sonnet-5-5',
  haiku:  'claude-haiku-5-5',
});

/** Family names are Studio selectors, never unverified provider API aliases.
 * Explicit version/provider IDs remain pinned; upgrades must preserve caller intent.
 */
export function resolveModel(model = MODELS.sonnet) {
  return Object.hasOwn(MODELS, model) ? MODELS[model] : model;
}

// S471. These are explicit API pins, not promotions into MODELS. A version
// boundary matters for dated IDs and for future generations such as 5-60.
export const CLAUDE_API_PINS = Object.freeze({
  opus56: 'claude-opus-5-6', sonnet56: 'claude-sonnet-5-6', fable52: 'claude-fable-5-2',
});
const matchesPin = (id, pin) => id === pin || id?.startsWith?.(pin + '-') || id?.startsWith?.(pin + '[');
const adaptivePin = id => Object.values(CLAUDE_API_PINS).some(pin => matchesPin(id, pin));

/** Models whose thinking cannot be switched off at all (explicit disabled = 400). */
function cannotDisableThinking(id) {
  return adaptivePin(id) || /^claude-(?:(?:fable|mythos)-|opus-5-5(?=$|-|\[))/.test(id);
}

/**
 * S353 — the `thinking` value that means "no thinking" for THIS model, or null when
 * the parameter must be omitted. Model-behavior knowledge lives at the chokepoint:
 *   Sonnet 5 / Opus 5 / Haiku 5.5 → { type: 'disabled' }  (accepted)
 *   Sonnet 5.5                   → { type: 'between_tools' } (disabled is a 400;
 *                                  accepted at effort ≤ high, which is the default)
 *   Opus 5.5, Opus and Sonnet 5.6, Fable, Mythos → null. Omit thinking and
 *                                  give the request token headroom instead
 *   everything else              → null (no thinking unless asked)
 */
export function thinkingOff(model) {
  const id = resolveModel(model);
  if (cannotDisableThinking(id)) return null;
  if (String(id).startsWith('claude-sonnet-5-5')) return { type: 'between_tools' };
  if (adaptiveThinkingByDefault(id)) return { type: 'disabled' };
  return null;
}

export function normalizeThinking(model, thinking) {
  const id = resolveModel(model);
  const alwaysAdaptive = cannotDisableThinking(id);
  if (adaptivePin(id) && thinking != null) {
    if (thinking.budget_tokens !== undefined || thinking.budgetTokens !== undefined)
      throw Error('This pin cannot honor a thinking budget. Select adaptive thinking and an explicit output_config.effort.');
    if (thinking.type !== 'adaptive') throw Error('This pin requires adaptive thinking. Omit thinking or set type to adaptive.');
  }
  if (thinking?.type === 'disabled') {
    if (alwaysAdaptive) throw new Error('Selected family requires adaptive thinking; choose an eligible lower tier for no-thinking work');
    // A caller asking for "off" gets this model's working spelling of off.
    const off = thinkingOff(id);
    return off ?? thinking;
  }
  if (thinking?.type === 'enabled' && (alwaysAdaptive || adaptiveThinkingByDefault(id))) return { type: 'adaptive' };
  if (alwaysAdaptive && thinking?.type && thinking.type !== 'adaptive')
    throw new Error('Selected family requires adaptive thinking');
  return thinking;
}

// Reviewed 2026-10-01: structured outputs and top-level effort are GA.
// https://platform.claude.com/docs/en/build-with-claude/structured-outputs
export const CLAUDE_EFFORT_VALUES = Object.freeze(['low', 'medium', 'high', 'xhigh', 'max']);

// Accept Studio's older flat JSON helper input, but send the current API shape.
export function normalizeClaudeOutputConfig(config) {
  if (config == null || config === false) return null;
  if (typeof config !== 'object' || Array.isArray(config)) throw Error('outputConfig must be an object');
  const normalized = { ...config };
  if (Object.hasOwn(config, 'type') || Object.hasOwn(config, 'schema')) {
    if (config.format !== undefined) throw Error('Choose outputConfig.format or the legacy flat schema, not both');
    normalized.format = { type: config.type, schema: config.schema };
    delete normalized.type;
    delete normalized.schema;
  }
  if (normalized.effort !== undefined && !CLAUDE_EFFORT_VALUES.includes(normalized.effort))
    throw Error('Unsupported Claude outputConfig.effort');
  if (normalized.format != null && (typeof normalized.format !== 'object' || Array.isArray(normalized.format)
    || normalized.format.type !== 'json_schema' || !normalized.format.schema
    || typeof normalized.format.schema !== 'object' || Array.isArray(normalized.format.schema)))
    throw Error('outputConfig.format requires type json_schema and a schema object');
  return normalized;
}

function validateClaudeThinkingEffort(model, thinking, config, messages) {
  if (!String(model).startsWith('claude-sonnet-5-5') || thinking?.type !== 'between_tools') return;
  // Never silently raise thinking or lower effort to repair a conflicting request.
  const effort = config?.effort ?? 'high';
  if (!['low', 'medium', 'high'].includes(effort)) throw Error('Sonnet 5.5 between_tools thinking requires low, medium or high effort');
  if (Array.isArray(messages) && messages.some(m => m?.output_config?.effort !== undefined && m.output_config.effort !== effort))
    throw Error('Sonnet 5.5 between_tools cannot change effort mid-conversation');
}

// Shared by single calls, individual batch entries and raw Messages requests.
// Never rewrite history, silently discard a caller budget or raise max_tokens.
export function preparePinnedMessage(input, { batch = false, options } = {}) {
  if (!adaptivePin(input?.model)) return input;
  const body = { ...input };
  // Pass the same options through the high-level single and batch builders.
  // Raw messages already use wire names.
  if (options) {
    for (const [key, alias] of [['tool_choice','toolChoice'], ['temperature'], ['top_k','topK'], ['top_p','topP'],
      ['prefix_mismatch_behavior','prefixMismatchBehavior'], ['output_config','outputConfig']]) {
      if (alias && options[key] !== undefined && options[alias] !== undefined) throw Error('Duplicate option for ' + key);
      const value = options[key] !== undefined ? options[key] : alias && options[alias];
      if (value !== undefined) body[key] = value;
    }
    if (options.context_management !== undefined) {
      if (body.context_management || options.compaction) throw Error('Duplicate context management options');
      body.context_management = options.context_management;
    }
    if (batch && options.compaction) {
      const plan = options.compaction === true ? buildCompactionConfig() : options.compaction;
      if (!plan.context_management?.edits) throw Error('Missing compaction edits');
      body.context_management = plan.context_management;
    }
  }
  const cap = body.max_tokens;
  if (!Number.isSafeInteger(cap) || cap < (batch ? 1 : 0) || cap > 128_000)
    throw Error('Invalid max_tokens for the pinned model. Use an integer up to 128000. Batches require a positive limit.');
  if (body.thinking != null) body.thinking = normalizeThinking(body.model, body.thinking);
  else delete body.thinking;
  if (body.messages?.at(-1)?.role === 'assistant') throw Error('This pin rejects assistant prefill. Use output_config.format.');
  for (const key of ['temperature', 'top_p', 'top_k']) {
    if (body[key] !== undefined) throw Error(`This pin does not support ${key}. Omit sampling controls.`);
  }
  if (body.tool_choice !== undefined && !['auto', 'none'].includes(body.tool_choice?.type))
    throw Error('This pin accepts only auto or none for tool_choice.');
  const binding = body.thinking?.block_binding;
  if (body.prefix_mismatch_behavior !== undefined || body.block_binding !== undefined || options?.block_binding !== undefined)
    throw Error('Use thinking.block_binding.prefix_mismatch_behavior to protect history.');
  if (binding !== undefined && binding?.prefix_mismatch_behavior !== 'error')
    throw Error('Keep the original thinking history and prefix_mismatch_behavior set to error.');
  // Batch items without an explicit binding can silently lose earlier thinking.
  // The original messages must stay byte-for-byte intact.
  if (body.messages?.some(m => m?.role === 'assistant') && !binding) {
    body.thinking = { type:'adaptive', ...body.thinking, block_binding:{ prefix_mismatch_behavior:'error' } };
  }
  const config = normalizeClaudeOutputConfig(body.output_config) ?? {};
  // Small text jobs have little headroom for adaptive thinking. Zero is a
  // cache warm-up. Preserve the caller's explicit effort and schema.
  if (cap > 0 && cap < 4096 && config.effort === undefined) config.effort = 'low';
  if (Object.keys(config).length) body.output_config = config;
  else delete body.output_config;
  const edits = body.context_management?.edits ?? [];
  if (matchesPin(body.model, CLAUDE_API_PINS.opus56) && edits.some(edit => /^compact_/.test(edit?.type))) {
    // Studio safeguard based on the Opus 5.6 migration guidance. The API
    // itself can truncate the summary without an error.
    const minimum = ['xhigh','max'].includes(config.effort) ? 64_000 : 16_000;
    if (cap < minimum) throw Error(`Opus 5.6 compaction needs max_tokens of at least ${minimum}. Change the cap explicitly or disable compaction.`);
  }
  return body;
}

export function prepareBatch(requests) {
  return requests.map(row => adaptivePin(row?.params?.model)
    ? { ...row, params: preparePinnedMessage(row.params, { batch: true }) } : row);
}

function pinnedHeaders(headers, bodies) {
  const betas = new Set((headers['anthropic-beta'] || '').split(',').map(s => s.trim()).filter(Boolean));
  for (const body of bodies) {
    if (!adaptivePin(body?.model)) continue;
    if (body.thinking?.block_binding) betas.add('thinking-binding-controls-2026-08-01');
    if (body.thinking?.display === 'updates') betas.add('thinking-display-updates-2026-08-18');
    if (body.context_management?.edits?.some(edit => /^compact_/.test(edit?.type))) betas.add('compact-2026-01-12');
  }
  if (betas.size) headers['anthropic-beta'] = [...betas].join(',');
  return headers;
}

export const MODEL_CURRENCY = Object.freeze({
  // S353 review of the changed catalog (radar observed 2026-09-28T06:05Z): Opus 5.5
  // + Sonnet 5.5 added. Reviewed: IDs, list prices, and breaking changes (disabled
  // thinking 400s, forced tool_choice 400s — no studio caller uses forced
  // tool_choice; Opus 5.5 default effort is `medium`). Basis: Claude API model
  // catalog in the bundled claude-api skill (cached 2026-09-25).
  verifiedAt: '2026-09-28T00:00:00Z',
  maxAgeDays: 7,
  radarSourceId: 'anthropic-models-overview',
  radarContentSha256: 'db842d24bf7261e14b40578927c152e3ae88d3918a50f73910bbfb5cb70336ba',
  sources: [
    'https://platform.claude.com/docs/en/models/fable-5-1/overview',
    'https://platform.claude.com/docs/en/models/opus-5-5/overview',
    'https://platform.claude.com/docs/en/models/sonnet-5-5/overview',
    'https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions',
  ],
});

// The existing scheduled/startup radar supplies vendor evidence. A changed catalog
// requires a compatibility/price review before its IDs become current; unknown
// behavior must never silently spend more or route to a restricted model family.
export function assessModelCurrency(radar, now = Date.now()) {
  const source = radar?.sources?.find(s => s.id === MODEL_CURRENCY.radarSourceId);
  if (!source || source.status !== 'ok' || !source.contentSha256) return { ok: false, reason: 'vendor-evidence-unavailable' };
  if (source.contentSha256 !== MODEL_CURRENCY.radarContentSha256) return { ok: false, reason: 'vendor-catalog-changed' };
  const maxAge = MODEL_CURRENCY.maxAgeDays * 86400000;
  const observed = Date.parse(source.observedAt);
  if (!Number.isFinite(observed) || now - observed > maxAge || observed > now) return { ok: false, reason: 'vendor-evidence-stale' };
  if (now - Date.parse(MODEL_CURRENCY.verifiedAt) > maxAge) return { ok: false, reason: 'model-review-stale' };
  return { ok: true, reason: 'current-reviewed-catalog' };
}

/**
 * S244 (D-S244.3) — models that run ADAPTIVE thinking when the `thinking`
 * param is omitted (a silent default change with the sonnet-5 tier). Small
 * extraction-style requests on these models must disable thinking explicitly,
 * or the whole max_tokens budget can burn inside thinking blocks and return
 * ZERO text (stop_reason max_tokens) — 16/23 of the S244 genius batch failed
 * exactly this way. Fable/Mythos tier is adaptive-ALWAYS but rejects an
 * explicit disabled with a 400 — never route it through this predicate.
 * Model-behavior knowledge lives HERE (the chokepoint), never in callers.
 */
export function adaptiveThinkingByDefault(model) {
  // S310: Opus 5 runs ADAPTIVE thinking when `thinking` is omitted — unlike
  // Opus 4.8/4.7, which run without it. Bumping MODELS.opus to claude-opus-5
  // without adding it here would silently reintroduce the S244 outage on every
  // small-output request: adaptive thinking burns the whole max_tokens budget
  // and the call returns ZERO text. The model bump and this predicate are one
  // change, never two.
  const id = String(model || '');
  // S469: Haiku 5.5 thinks by default too; Haiku 4.5 did not.
  return id.startsWith('claude-sonnet-5') || id.startsWith('claude-opus-5') || id.startsWith('claude-haiku-5');
}

/**
 * Context window sizes (tokens), keyed by resolved model ID or agent name.
 * Kept here — alongside MODELS — so the chokepoint remains the single place
 * that knows anything model-specific. Consumers (e.g. scripts/context-meter.mjs)
 * import this instead of hardcoding their own map.
 */
export const CONTEXT_WINDOWS = {
  [MODELS.fable]:  1_000_000,
  [MODELS.opus]:   1_000_000, // Opus 5: 1M ctx (verified 2026-08-31)
  [MODELS.sonnet]: 1_000_000, // Sonnet 5: 1M ctx native (verified 2026-07-01)
  [MODELS.haiku]:  1_000_000, // Haiku 5.5 (S469); the price rises above 100K prompt tokens
  'claude-haiku-4-5': 200_000,
  'opus-1m':       1_000_000,
  // Codex CLI 0.144.6 corrected GPT-5.6 Sol/Terra/Luna context metadata to
  // 272K (official changelog, 2026-07-18). Keep this provider-specific: a
  // Claude extended-context setting must never silently recalibrate Codex.
  'codex-272k':     272_000,
  default:         200_000,
};

export function contextWindowForAgent(agent) {
  // Studio Ops founder runs the newest Opus at 1M context across Claude Code sessions.
  // Set CLAUDE_CONTEXT_LIMIT=200000 to pin to the legacy 200K window.
  if (agent === 'claude-code') {
    if (process.env.CLAUDE_CONTEXT_LIMIT) return parseInt(process.env.CLAUDE_CONTEXT_LIMIT, 10);
    return CONTEXT_WINDOWS['opus-1m'];
  }
  if (agent === 'codex') {
    if (process.env.CODEX_CONTEXT_LIMIT) return parseInt(process.env.CODEX_CONTEXT_LIMIT, 10);
    return CONTEXT_WINDOWS['codex-272k'];
  }
  return CONTEXT_WINDOWS.default;
}

/**
 * Anthropic list-price per 1M tokens, keyed by resolved model ID.
 * Kept here — alongside MODELS — so the chokepoint remains the single place
 * in scripts/ that references claude-* model IDs verbatim.
 */
// Official Sonnet 5 list pricing, verified 2026-09-15.
const SONNET5_PRICE = { input: 2.00, cacheWrite: 2.50, cacheRead: 0.20, output: 10.00 };
// S353 — 5.5 generation list prices (Claude API catalog, cached 2026-09-25).
// cacheWrite follows the 1.25× input rule the other rows use.
// The 5.5 and 5.6 rows share a rate. Claude list prices checked 2026-12-23.
// cacheWrite is the five-minute rate. These figures are estimates, never invoices.
const SONNET55_PRICE = { input: 2.00, cacheWrite: 2.50, cacheRead: 0.10, output: 10.00 };
const OPUS55_PRICE   = { input: 4.00, cacheWrite: 5.00, cacheRead: 0.20, output: 20.00 };
const FABLE52_PRICE  = { input: 8.00, cacheWrite: 10.0, cacheRead: 0.20, output: 40.00 };
// S469 — Haiku 5.5 is priced per request by prompt length, cache reads and writes included.
// https://platform.claude.com/docs/en/about-claude/pricing (read 2026-12-22)
const HAIKU55_LONG_PROMPT_TOKENS = 100_000;
const HAIKU55_PRICE      = { input: 0.10, cacheWrite: 0.125, cacheRead: 0.01, output: 0.50 };
const HAIKU55_LONG_PRICE = { input: 0.50, cacheWrite: 0.625, cacheRead: 0.05, output: 2.50 };
const HAIKU45_PRICE      = { input: 1.00, cacheWrite: 1.25, cacheRead: 0.10, output: 5.00 };
const OPUS5_PRICE    = { input: 5.00, cacheWrite: 6.25, cacheRead: 0.50, output: 25.00 };

/**
 * Superseded model IDs → the current model of the same family (S343).
 *
 * Lives HERE because this file is the studio's model chokepoint and
 * tier1-model-router-chokepoint enforces that every model ID does — which is how
 * this map arrived: it was first written inside check-routine-model-currency.mjs
 * and the gate correctly refused it.
 *
 * An entry here is not "an old model that still works". Each of these is priced
 * ABOVE its replacement (see PRICING_PER_MTOK: sonnet-4-6 is $3.00/$15.00 against
 * sonnet-5's $2.00/$10.00) while being the weaker model, so it costs more per
 * token AND needs more tokens for the same work. Add a family's predecessor here
 * the moment MODELS moves, or the next 94-day drift has nowhere to be detected.
 */
/**
 * Does this string name a Claude model at all? (S344)
 *
 * Matches `claude-` + family segments + a version digit — the same shape
 * check-model-router-adherence.mjs hunts for, kept here because the chokepoint owns
 * model-ID knowledge. `claude-code`, `claude-agent-sdk` and `claude.ai` carry no
 * version digit and are correctly not models.
 *
 * Exists so a consumer can distinguish "a Claude model I do not recognise" (which is
 * by definition NOT current, and therefore a finding) from "an id belonging to some
 * other provider" (which this studio's MODELS map cannot judge at all). Collapsing
 * those two is how a currency guard passes on the very drift it was built to catch.
 */
export function isClaudeModelId(value) {
  return typeof value === 'string' && /^claude-(?:[a-z]+-)*\d[A-Za-z0-9._[\]-]*$/.test(value);
}

/**
 * Is this the current model for its family? (S344)
 *
 * The ONLY authority is membership in MODELS. SUPERSEDED_MODELS below improves the
 * MESSAGE by naming the replacement; it must never be what decides current-vs-stale,
 * because a hand-maintained list is exactly the thing that goes unmaintained.
 */
export function isCurrentModelId(value) {
  return Object.values(MODELS).includes(value);
}

/**
 * Strip a trailing -YYYYMMDD snapshot suffix from a model id. (S345)
 *
 * Provider APIs return the canonical DATED id (claude-haiku-4-5-20251001) while MODELS
 * holds the undated alias (claude-haiku-4-5). They name the same model, so any consumer
 * comparing an API response to MODELS reports false drift without this. Two such
 * consumers were written in one session before the second one noticed.
 *
 * This drops the DATE, never the VERSION: claude-sonnet-4-6-20250101 normalises to
 * claude-sonnet-4-6, which is still absent from MODELS and still reads as stale. It is
 * therefore safe to compose with isCurrentModelId() and cannot launder a superseded model
 * into a current one.
 */
export function undatedModelId(value) {
  return typeof value === 'string' ? value.replace(/-\d{8}$/, '') : value;
}

/** Do two model ids name the same model, ignoring snapshot-date suffixes? (S345) */
export function sameModelId(a, b) {
  return undatedModelId(a) === undatedModelId(b);
}

/**
 * S353 — catalog successors verified CURRENT but not yet adopted by MODELS.
 *
 * Introduced when routines moved to claude-sonnet-5-5 ahead of MODELS (both 5.5
 * models 400 on `thinking:{type:'disabled'}`, which two batch callers sent). The
 * same session migrated those callers onto thinkingOff() and adopted 5.5 in MODELS,
 * so the map is empty again. Keep it: the next release will need the same bridge.
 * A row whose target is already in MODELS is stale — the tier-2 contract test fails.
 */
export const CATALOG_SUCCESSORS = Object.freeze({
  verifiedAt: '2026-09-28',
  source: 'Claude API model catalog (bundled claude-api skill, cached 2026-09-25): IDs, pricing, breaking changes',
  ids: Object.freeze({}),
});

/** The model every cloud routine runs (docs/ROUTINE_PR_CONTRACT.md). */
export const ROUTINE_MODEL = MODELS.sonnet;

export function isCatalogSuccessorId(value) {
  return Object.values(CATALOG_SUCCESSORS.ids).includes(value);
}

export const SUPERSEDED_MODELS = Object.freeze({
  'claude-sonnet-5':   MODELS.sonnet, // S353: superseded by Sonnet 5.5 at the same price
  'claude-opus-5':     MODELS.opus,   // S353: superseded by Opus 5.5, which is cheaper
  'claude-sonnet-4-6': MODELS.sonnet,
  'claude-sonnet-4-5': MODELS.sonnet,
  'claude-opus-4-8':   MODELS.opus,
  'claude-opus-4-1':   MODELS.opus,
  'claude-haiku-4-5':  MODELS.haiku,  // S469: a tenth of the price up to 100K prompt tokens
  'claude-haiku-3-5':  MODELS.haiku,
});

/**
 * Provider lifecycle, as a FIELD rather than a comment. (S346 — corrects S345 #9)
 *
 * S345 read "claude-haiku-4-5 · not sooner than October 15, 2026" as "retires in four
 * weeks". It does not: that column is a FLOOR on an ACTIVE model, and Anthropic promises
 * at least 60 days' notice before any retirement. The real defect was that retirement
 * dates lived only in comments (see the Opus 4.1 note in PRICING_BY_ID), so nothing
 * could warn when a notice actually landed. Keys are undated ids; look up through
 * modelLifecycle(), which strips snapshot dates.
 *
 * Refresh by re-reading LIFECYCLE_SOURCE; bump LIFECYCLE_CHECKED_AT. A table older than
 * LIFECYCLE_MAX_AGE_DAYS answers `unknown` — stale evidence may not certify `active`.
 */
export const LIFECYCLE_SOURCE = 'https://platform.claude.com/docs/en/about-claude/model-deprecations';
export const LIFECYCLE_CHECKED_AT = '2026-09-18';
export const LIFECYCLE_MAX_AGE_DAYS = 30;
export const LIFECYCLE_NOTICE_DAYS = 60;
export const MODEL_LIFECYCLE = Object.freeze({
  'claude-fable-5-1':  { status: 'active',  notBefore: '2027-09-01' },
  'claude-fable-5':    { status: 'active',  notBefore: '2027-06-09' },
  // S353: listed as current models in the catalog; no retirement floor was in the
  // evidence read, so none is invented — re-read LIFECYCLE_SOURCE to add one.
  'claude-opus-5-5':   { status: 'active' },
  'claude-sonnet-5-5': { status: 'active' },
  'claude-opus-5':     { status: 'active',  notBefore: '2027-07-24' },
  'claude-opus-4-8':   { status: 'active',  notBefore: '2027-05-28' },
  'claude-opus-4-7':   { status: 'active',  notBefore: '2027-04-16' },
  'claude-opus-4-6':   { status: 'active',  notBefore: '2027-02-05' },
  'claude-opus-4-5':   { status: 'active',  notBefore: '2026-11-24' },
  'claude-opus-4-1':   { status: 'retired', retiresOn: '2026-08-05', replacement: 'claude-opus-4-8' },
  'claude-sonnet-5':   { status: 'active',  notBefore: '2027-06-30' },
  'claude-sonnet-4-6': { status: 'active',  notBefore: '2027-02-17' },
  'claude-sonnet-4-5': { status: 'deprecated', retiresOn: '2026-11-30', replacement: 'claude-sonnet-5-5', checkedAt: '2026-10-01' },
  'claude-haiku-5-5':  { status: 'active',  notBefore: '2027-10-07', checkedAt: '2026-12-22' },
  'claude-haiku-4-5':  { status: 'active',  notBefore: '2026-10-15', checkedAt: '2026-12-22' },
});

const DAY_MS = 86_400_000;

/**
 * Where does a model stand in its provider lifecycle?
 * → { id, state: 'active'|'deprecated'|'retiring-soon'|'retired'|'unknown', reason, ...entry }
 * `floorPassed` on an active model means a notice may now arrive — still >= 60 days of runway.
 */
export function modelLifecycle(modelId, { now = Date.now(), checkedAt = LIFECYCLE_CHECKED_AT, table = MODEL_LIFECYCLE } = {}) {
  const id = undatedModelId(resolveModel(modelId));
  const nowMs = new Date(now).getTime();
  const entry = table[id];
  if (!entry) return { id, state: 'unknown', reason: 'not in the lifecycle table — unjudgeable, not current' };
  const observedAt = entry.checkedAt || checkedAt;
  const ageDays = (nowMs - new Date(observedAt).getTime()) / DAY_MS;
  if (!(ageDays >= 0 && ageDays <= LIFECYCLE_MAX_AGE_DAYS)) {
    return { id, state: 'unknown', lastKnown: entry.status, reason: `lifecycle table checked ${observedAt} (age ${Math.floor(ageDays)}d; valid range 0..${LIFECYCLE_MAX_AGE_DAYS}d) — re-read ${LIFECYCLE_SOURCE}` };
  }
  const retiresMs = entry.retiresOn ? new Date(entry.retiresOn).getTime() : NaN;
  if (entry.status === 'retired' || (Number.isFinite(retiresMs) && nowMs >= retiresMs)) {
    return { id, ...entry, state: 'retired', reason: `retired ${entry.retiresOn}${entry.replacement ? ` → ${entry.replacement}` : ''}` };
  }
  if (entry.status === 'deprecated') {
    const daysLeft = Number.isFinite(retiresMs) ? Math.ceil((retiresMs - nowMs) / DAY_MS) : null;
    const soon = daysLeft != null && daysLeft <= LIFECYCLE_NOTICE_DAYS;
    return { id, ...entry, daysLeft, state: soon ? 'retiring-soon' : 'deprecated', reason: `deprecated; retires ${entry.retiresOn ?? 'date unannounced'}${entry.replacement ? ` → ${entry.replacement}` : ''}` };
  }
  const floorPassed = entry.notBefore ? nowMs >= new Date(entry.notBefore).getTime() : false;
  return { id, ...entry, floorPassed, state: 'active', reason: floorPassed ? `active; past its ${entry.notBefore} floor — a notice may arrive (≥${LIFECYCLE_NOTICE_DAYS}d runway)` : `active; not retired before ${entry.notBefore}` };
}

export const PRICING_PER_MTOK = {
  [MODELS.fable]:  { input: 10.00, cacheWrite: 12.50, cacheRead: 0.25, output: 50.00 },
  [MODELS.opus]:   OPUS55_PRICE,   // Opus 5.5 (S353)
  [MODELS.sonnet]: SONNET55_PRICE, // Sonnet 5.5 (S353)
  [MODELS.haiku]:  HAIKU55_PRICE,  // Haiku 5.5 (S469); priceForModel() applies the long-prompt rate
};

// Exact-prefix per-generation overrides (single source of truth — consumers use
// priceForModel(), never their own tables). Legacy generations keep their own price.
export const PRICING_BY_ID = {
  [CLAUDE_API_PINS.fable52]:  FABLE52_PRICE,
  [CLAUDE_API_PINS.opus56]:   OPUS55_PRICE,
  [CLAUDE_API_PINS.sonnet56]: SONNET55_PRICE,
  [MODELS.fable]: PRICING_PER_MTOK[MODELS.fable],
  'claude-fable-5':    { input: 10.00, cacheWrite: 12.50, cacheRead: 1.00, output: 50.00 },
  // S353: explicit rows — prefix matching would otherwise price claude-sonnet-5-5
  // off the claude-sonnet-5 row, and the MODELS bump would reprice Opus 5 as 5.5.
  'claude-opus-5-5':   OPUS55_PRICE,
  'claude-opus-5':     OPUS5_PRICE,
  'claude-sonnet-5-5': SONNET55_PRICE,
  'claude-opus-4-8':   { input:  5.00, cacheWrite:  6.25, cacheRead: 0.50, output: 25.00 },
  'claude-opus-4-1':   { input: 15.00, cacheWrite: 18.75, cacheRead: 1.50, output: 75.00 }, // retires 2026-08-05
  'claude-sonnet-5':   SONNET5_PRICE,
  'claude-sonnet-4-6': { input:  3.00, cacheWrite:  3.75, cacheRead: 0.30, output: 15.00 },
  'claude-haiku-5-5':  HAIKU55_PRICE,
  'claude-haiku-4-5':  HAIKU45_PRICE,
};

/** Resolve price for any model ID: exact-prefix override first, tier substring fallback. */
export function priceForModel(modelId, options = {}) {
  if (/^(?:openai\/)?(?:gpt-|chatgpt-|o[134](?:-|$))/.test(modelId || '')) {
    const price = priceForOpenAIModel(modelId, options);
    if (!price) throw new Error('OpenAI price is unverified for model ' + modelId);
    return price;
  }
  if (!modelId) return PRICING_PER_MTOK[MODELS.sonnet];
  modelId = resolveModel(modelId);
  if (modelId.startsWith('claude-haiku-5-5') && options.inputTokens > HAIKU55_LONG_PROMPT_TOKENS) return HAIKU55_LONG_PRICE;
  for (const prefix of Object.keys(PRICING_BY_ID).sort((a, b) => b.length - a.length)) {
    if (matchesPin(modelId, prefix)) return PRICING_BY_ID[prefix];
  }
  if (modelId.includes('fable'))  return PRICING_PER_MTOK[MODELS.fable];
  if (modelId.includes('opus'))   return PRICING_PER_MTOK[MODELS.opus];
  if (modelId.includes('haiku'))  return PRICING_PER_MTOK[MODELS.haiku];
  return PRICING_PER_MTOK[MODELS.sonnet];
}

// The cache multiplier stacks with the batch discount (Claude pricing,
// 2026-12-23). Keep caller caps and historical ledger entries untouched.
const batchPrice = p => Object.fromEntries(Object.entries(p).map(([k, rate]) => [k, rate * 0.5]));
export const BATCH_PRICING_PER_MTOK = Object.fromEntries(
  Object.entries(PRICING_BY_ID).map(([model, p]) => [model, batchPrice(p)])
);
export const FALLBACK_PRICE = PRICING_PER_MTOK[MODELS.sonnet];

// Top-level input and output exclude compaction. Iterations include the
// ordinary message too, so use one source for each counter, never both.
function aggregateClaudeUsage(usage) {
  const parts = usage?.iterations;
  if (parts == null) return usage;
  if (!Array.isArray(parts) || !parts.length) return null;
  const result = {};
  for (const key of ['input_tokens','output_tokens','cache_creation_input_tokens','cache_read_input_tokens']) {
    const required = key === 'input_tokens' || key === 'output_tokens';
    if (!required && !parts.some(p => p?.[key] != null)) {
      if (usage[key] != null) result[key] = usage[key];
      continue;
    }
    let total = 0;
    for (const part of parts) {
      const n = part?.[key] ?? (required ? null : 0);
      if (!Number.isSafeInteger(n) || n < 0) return null;
      total += n;
    }
    result[key] = total;
  }
  if (parts.some(p => p?.cache_creation)) {
    result.cache_creation = {};
    for (const ttl of ['ephemeral_5m_input_tokens','ephemeral_1h_input_tokens']) {
      const values = parts.map(p => p?.cache_creation?.[ttl] ?? 0);
      if (values.some(n => !Number.isSafeInteger(n) || n < 0)) return null;
      result.cache_creation[ttl] = values.reduce((sum,n) => sum+n, 0);
    }
  } else if (usage.cache_creation) result.cache_creation = usage.cache_creation;
  return result;
}

// List-price estimate only. Legacy usage without TTL detail assumes five
// minutes. The aggregate includes both durations, so count the split only once.
export function estimateClaudeUsageUsd(model, usage, { batch = false } = {}) {
  const id = typeof model === 'string' ? resolveModel(model).replace(/-\d{8}$/, '') : '';
  usage = aggregateClaudeUsage(usage);
  if (!Object.hasOwn(PRICING_BY_ID, id) || usage?.input_tokens == null || usage?.output_tokens == null) return null;
  const hour = usage.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  const five = usage.cache_creation?.ephemeral_5m_input_tokens ?? 0;
  const created = usage.cache_creation_input_tokens ?? (hour + five);
  const read = usage.cache_read_input_tokens ?? 0;
  const input = usage.input_tokens;
  const output = usage.output_tokens;
  if (![hour, five, created, read, input, output].every(n => Number.isSafeInteger(n) && n >= 0) || created < hour + five)
    throw Error('Invalid token totals for Claude usage estimate');
  const sync = priceForModel(model, { inputTokens: input + read + created });
  const p = batch ? batchPrice(sync) : sync;
  return (input * p.input + output * p.output + read * p.cacheRead +
    (created - hour) * p.cacheWrite + hour * 2 * p.input) / 1_000_000;
}

/**
 * Short human-friendly name for a model ID ("opus" / "sonnet" / "haiku").
 */
export function shortModelName(id) {
  id = id ? resolveModel(id) : id;
  if (/^(?:openai\/)?(?:gpt-|chatgpt-|o[134](?:-|$))/.test(id || '')) return shortOpenAIModelName(id);
  if (id?.startsWith('claude-fable'))  return 'fable';
  if (id?.startsWith('claude-opus'))   return 'opus';
  if (id?.startsWith('claude-sonnet')) return 'sonnet';
  if (id?.startsWith('claude-haiku'))  return 'haiku';
  return id || 'unknown';
}

/**
 * Select model by task complexity tier.
 * @param {'complex'|'moderate'|'simple'} complexity
 * @returns {string} model ID
 */
export function selectModel(complexity = 'moderate') {
  switch (complexity) {
    case 'fable':    return MODELS.fable; // explicit frontier opt-in, never inferred
    case 'complex':  return MODELS.opus;
    case 'moderate': return MODELS.sonnet;
    case 'simple':   return MODELS.haiku;
    default:         return MODELS.sonnet;
  }
}

/**
 * Infer complexity from question/task text.
 * @param {string} text
 * @returns {'complex'|'moderate'|'simple'}
 */
export function inferComplexity(text) {
  const lower = text.toLowerCase();
  if (/\b(design|architect|strategy|refactor|plan|analyse|analyze|review|compare|synthesize|cross-project|portfolio|predict)\b/.test(lower)) {
    return 'complex';
  }
  if (/\b(validate|check|verify|status|list|count|is there|does it|find|show)\b/.test(lower)) {
    return 'simple';
  }
  return 'moderate';
}

/**
 * Build extended thinking config for Opus calls.
 * @param {number} budgetTokens — max thinking tokens (default 8000)
 * @returns {object} thinking config block
 */
export function buildThinkingConfig(budgetTokens = 8000) {
  return { type: 'enabled', budget_tokens: budgetTokens };
}

/**
 * Add cache_control to a content block (for prompt caching).
 * Minimum cacheable block is 1024 tokens. Mark the LAST large block in a
 * multi-block system prompt to cache everything up to and including it.
 *
 * @param {object} block - message content block
 * @param {object} [opts]
 * @param {'5m'|'1h'} [opts.ttl='5m'] - cache TTL; 1h uses extended-cache-ttl beta
 * @returns {object} block with cache_control added
 */
export function withCache(block, opts = {}) {
  const ttl = opts.ttl || '5m';
  const cc = ttl === '1h'
    ? { type: 'ephemeral', ttl: '1h' }
    : { type: 'ephemeral' };
  return { ...block, cache_control: cc };
}

/**
 * Shorthand for 1-hour cached blocks (stable context that rarely changes).
 */
export function withLongCache(block) { return withCache(block, { ttl: '1h' }); }

/**
 * Build standard API request headers (no SDK required).
 * @param {string} apiKey
 * @param {object} [opts]
 * @param {boolean} [opts.useThinking=false]   - interleaved-thinking-2025-05-14
 * @param {boolean} [opts.longCache=false]     - extended-cache-ttl-2025-04-11
 * @param {boolean} [opts.files=false]         - files-api-2025-04-14
 * @param {boolean} [opts.compaction=false]    - compact-2026-01-12 (G5)
 * @param {boolean} [opts.contextEditing=false]- context-management-2025-06-27 (G9)
 * @param {boolean} [opts.mcpServers=false]    - mcp-client-2025-11-20 (G2)
 * @param {boolean} [opts.managedAgents=false] - managed-agents-2026-04-01
 * @returns {object} headers
 */
export function buildHeaders(apiKey, opts = {}) {
  const {
    useThinking = false, longCache = false, files = false,
    compaction = false, contextEditing = false, mcpServers = false,
    managedAgents = false,
    // S114 additions
    memory = false, citations = false, webSearch = false, codeExecution = false,
  } = opts;
  const headers = {
    'Content-Type':       'application/json',
    'x-api-key':          apiKey,
    'anthropic-version':  '2023-06-01',
  };
  const betas = [];
  if (useThinking)    betas.push('interleaved-thinking-2025-05-14');
  if (longCache)      betas.push('extended-cache-ttl-2025-04-11');
  if (files)          betas.push('files-api-2025-04-14');
  if (compaction)     betas.push('compact-2026-01-12');
  if (contextEditing) betas.push('context-management-2025-06-27');
  if (mcpServers)     betas.push('mcp-client-2025-11-20');
  if (managedAgents)  betas.push('managed-agents-2026-04-01');
  // S114 betas
  if (memory)         betas.push('context-management-2025-06-27');   // memory tool ships under context-management beta
  if (citations)      betas.push('citations-2025-04-01');
  if (webSearch)      betas.push('web-search-2025-03-13');
  if (codeExecution)  betas.push('code-execution-2025-05-22');
  // output_config.format and top-level effort need no beta header.
  if (betas.length) headers['anthropic-beta'] = [...new Set(betas)].join(',');
  return headers;
}

/**
 * G5 — Build a server-side compaction config block for long-running calls.
 * The Compaction API (beta `compact-2026-01-12`) summarises older turns when
 * the input window crosses `triggerTokens`. Replaces our handoff-trim heuristic
 * for `/go` passes and any multi-step agent loop.
 *
 * The request limit also caps the summary. See preparePinnedMessage.
 *
 * @param {object} [opts]
 * @param {number} [opts.triggerTokens=50000] - min input tokens before compaction triggers (>=50k required)
 * @param {string} [opts.strategy='compact_20260112'] - server strategy identifier
 * @returns {{ context_management: object }} request-body fragment to spread into the call body
 */
export function buildCompactionConfig({ triggerTokens = 50_000, strategy = 'compact_20260112' } = {}) {
  return {
    context_management: {
      edits: [{ type: strategy, trigger: { type: 'input_tokens', value: Math.max(50_000, triggerTokens) } }],
    },
  };
}

/**
 * G9 — Build a context-editing config block.
 * Selectively clears tool_use / tool_result / thinking blocks from older turns
 * to keep the working window fresh on probe-heavy scripts (doctor, IGNIS rescore,
 * audit sweeps) without losing system prompt or recent messages.
 *
 * Pairs with the `context-management-2025-06-27` beta header (set via
 * `buildHeaders({ contextEditing: true })`).
 *
 * @param {object} [opts]
 * @param {boolean} [opts.clearToolUses=true]  - clear_tool_uses_20250919
 * @param {boolean} [opts.clearThinking=true]  - clear_thinking_20251015
 * @param {number}  [opts.keepLast=4]          - preserve N most-recent turns intact
 * @returns {{ context_management: object }} request-body fragment to spread into the call body
 */
export function buildContextEditingConfig({ clearToolUses = true, clearThinking = true, keepLast = 4 } = {}) {
  const edits = [];
  if (clearToolUses) edits.push({ type: 'clear_tool_uses_20250919', keep: { type: 'turns', value: keepLast } });
  if (clearThinking) edits.push({ type: 'clear_thinking_20251015',  keep: { type: 'turns', value: keepLast } });
  return { context_management: { edits } };
}

/**
 * G1 — Build a Managed-Agents Outcome rubric for a unit of work.
 *
 * The Outcomes API (public beta May 6 2026, managed-agents-2026-04-01) runs a
 * separate Claude grader against the agent's final output, with the rubric as
 * its evaluation prompt. On failure the grader's feedback loops back to the
 * agent for another attempt.
 *
 * This is the canonical Anthropic surface for "success criteria" / "goals" on
 * agent work. We use it to wrap each genius-list item with a measurable rubric
 * that /go can pass when invoking an Outcomes-aware managed-agent session.
 *
 * @param {object} args
 * @param {string} args.title            - short identifier (e.g. genius-list item title)
 * @param {string} args.intent           - one-line description of what success looks like
 * @param {string[]} [args.successCriteria=[]] - bullet criteria the grader must verify
 * @param {string[]} [args.disallow=[]]  - explicit anti-patterns the grader must reject
 * @param {number} [args.maxAttempts=2]  - retry budget before giving up
 * @param {string} [args.graderModel]    - override grader model (defaults to Sonnet 4.6)
 * @returns {{ outcome: object }} request-body fragment for managed-agents session.create
 */
export function buildOutcome({ title, intent, successCriteria = [], disallow = [], maxAttempts = 2, graderModel } = {}) {
  const rubricLines = [];
  rubricLines.push(`# Success rubric — ${title}`);
  rubricLines.push('');
  rubricLines.push(`## Intent`);
  rubricLines.push(intent || '(unspecified)');
  if (successCriteria.length) {
    rubricLines.push('');
    rubricLines.push(`## Must satisfy ALL`);
    for (const c of successCriteria) rubricLines.push(`- ${c}`);
  }
  if (disallow.length) {
    rubricLines.push('');
    rubricLines.push(`## Must NOT do`);
    for (const d of disallow) rubricLines.push(`- ${d}`);
  }
  rubricLines.push('');
  rubricLines.push(`## Verdict`);
  rubricLines.push(`Emit exactly one of: PASS, FAIL, NEEDS_REVISION — followed by 1-3 sentences of evidence.`);
  return {
    outcome: {
      name: title,
      max_attempts: maxAttempts,
      evaluator: {
        model: resolveModel(graderModel || MODELS.sonnet),
        rubric: rubricLines.join('\n'),
      },
    },
  };
}

/**
 * G2 — Build the `mcp_servers` API param for remote MCP without a local client.
 * Anthropic forwards tool calls to the remote MCP server with OAuth token
 * refresh handled server-side; credentials live in the Anthropic vault.
 *
 * Pairs with the `mcp-client-2025-11-20` beta header (set via
 * `buildHeaders({ mcpServers: true })`).
 *
 * @param {Array<{name:string,url:string,vaultId?:string,authToken?:string,toolAllowlist?:string[]}>} servers
 * @returns {{ mcp_servers: object[] }} request-body fragment
 */
// ─────────────────────────────────────────────────────────────────────────────
// S114 — Anthropic capability builders (Files API · Memory tool · Citations · Web Search · Code Execution)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * S114 G11 — Build a content block referencing an uploaded file by ID.
 * Use with Files API beta. Upload via `uploadFile()` (separate helper)
 * or pre-upload manually; pass file_id here.
 *
 * @param {string} fileId - id returned by Files API upload (file_*)
 * @param {string} [type='document'] - 'document' | 'image' | 'container_upload'
 * @returns {object} content block to push into messages[].content[]
 */
export function fileBlock(fileId, type = 'document') {
  return { type, source: { type: 'file', file_id: fileId } };
}

/**
 * S114 G12 — Build a memory tool definition for the request body.
 * Beta `context-management-2025-06-27`. The model can call `memory_*` tools
 * to persist between turns. Storage is per-agent; agent supplies a memory
 * backend via tool-result.
 *
 * @returns {object} tool definition to push into body.tools[]
 */
export function memoryTool() {
  return {
    type: 'memory_20250818',
    name: 'memory',
  };
}

/**
 * S114 G13 — Build a citations request fragment. When enabled, document
 * blocks gain `citations: { enabled: true }` and the model's text output
 * contains citation references back to the source documents.
 *
 * @param {Array} documents - array of {fileId|source, title?}
 * @returns {object[]} content blocks ready to push into messages[0].content[]
 */
export function citedDocuments(documents) {
  if (!Array.isArray(documents) || documents.length === 0) return [];
  return documents.map(d => ({
    type: 'document',
    source: d.fileId
      ? { type: 'file', file_id: d.fileId }
      : (d.source || { type: 'text', media_type: 'text/plain', data: d.text || '' }),
    title: d.title,
    citations: { enabled: true },
  }));
}

/**
 * S114 G14 — Build a web_search server-side tool block.
 * Beta `web-search-2025-03-13`. Model can issue queries; results are
 * fetched server-side and returned as tool_result content blocks.
 *
 * @param {object} [opts]
 * @param {number} [opts.maxUses=5] - max number of search queries per turn
 * @param {Array<string>} [opts.allowedDomains] - allowlist; if set, only these domains return results
 * @param {Array<string>} [opts.blockedDomains] - denylist
 * @returns {object} tool definition for body.tools[]
 */
export function webSearchTool({ maxUses = 5, allowedDomains, blockedDomains } = {}) {
  const tool = {
    type: 'web_search_20250305',
    name: 'web_search',
    max_uses: maxUses,
  };
  if (allowedDomains) tool.allowed_domains = allowedDomains;
  if (blockedDomains) tool.blocked_domains = blockedDomains;
  return tool;
}

/**
 * S114 G15 — Build a code_execution server-side tool block.
 * Beta `code-execution-2025-05-22`. Python sandbox attached to a container.
 * Returns tool_result with stdout/stderr/file outputs.
 *
 * @returns {object} tool definition for body.tools[]
 */
export function codeExecutionTool() {
  return {
    type: 'code_execution_20250825',
    name: 'code_execution',
  };
}

export function buildMcpServers(servers) {
  if (!Array.isArray(servers) || servers.length === 0) return {};
  return {
    mcp_servers: servers.map(s => {
      const entry = { type: 'url', url: s.url, name: s.name };
      if (s.vaultId)        entry.authorization_token = { vault_id: s.vaultId };
      else if (s.authToken) entry.authorization_token = { type: 'bearer', token: s.authToken };
      if (Array.isArray(s.toolAllowlist) && s.toolAllowlist.length) {
        entry.tool_configuration = { allowed_tools: s.toolAllowlist };
      }
      return entry;
    }),
  };
}

/**
 * Make a Claude API messages call via raw https (no SDK dependency).
 * Returns the parsed response or throws on error.
 *
 * @param {object} opts
 * @param {string} opts.apiKey
 * @param {string} opts.model
 * @param {number} opts.maxTokens
 * @param {string|Array} opts.system
 * @param {Array} opts.messages
 * @param {object} [opts.thinking] - extended thinking config
 * @param {boolean|object} [opts.compaction]   - true → defaults, or buildCompactionConfig() result (G5)
 * @param {boolean|object} [opts.contextEditing] - true → defaults, or buildContextEditingConfig() result (G9)
 * @param {Array} [opts.mcpServers] - array of {name,url,vaultId|authToken,toolAllowlist} (G2)
 * @param {string} [opts.cachePrefix] - S178: stable canon/system prefix to prompt-cache.
 *   When set, it is prepended to `system` as a cache_control'd text block (the stable
 *   prefix is cached; any string `system` becomes a non-cached per-call tail). Use for
 *   the byte-identical canon/rubric preamble shared across many calls (~90% input savings
 *   on repeat). `cachePrefixTtl` ('5m'|'1h', default '1h') picks the cache window.
 * @param {'5m'|'1h'} [opts.cachePrefixTtl='1h']
 * @param {boolean|object} [opts.memory=false] - S178: enable the native memory tool
 *   (memory_20250818, ships under context-management beta). true → default tool def;
 *   object → reserved for future per-tool config. No-op for callers that don't set it.
 * @returns {Promise<object>} parsed API response
 */
export function callClaude(options, httpsModule) {
  const { apiKey, model, maxTokens, system, messages, thinking, longCache = false,
    logAs = null, compaction = false, contextEditing = false, mcpServers = null, tools = null,
    memory = false, citations = false, webSearch = false, codeExecution = false, outputConfig = false,
    files = false, turnClassify = true, cachePrefix = null, cachePrefixTtl = '1h',
    qualityComparison = null, qualityContext = null, taskClass = null, experimentId = null } = options;
  const selected = chooseMeasuredRoute({requestedModel:model,baselineModel:resolveModel(model),comparison:qualityComparison,context:qualityContext,familySelectors:Object.keys(MODELS)});
  const eligibleSurface = !selected.changed || (qualityComparison?.candidate?.surface === 'claude-api' && taskClass && taskClass === qualityComparison.taskClass && isClaudeModelId(selected.model));
  const routedModel = eligibleSurface ? selected.model : resolveModel(model);
  // Keywords may suggest a future trial, but cannot override model intent or a
  // measured route. Subscription CLI evidence cannot promote a metered API route.
  let classifyTag = selected.changed && eligibleSurface ? `quality:${selected.comparisonSha256}` : null;
  if (turnClassify && process.env.TURN_CLASSIFY_DISABLED !== '1') {
    try {
      const lastUserMsg = Array.isArray(messages) ? messages.filter(m => m.role === 'user').slice(-1)[0] : null;
      const prompt = lastUserMsg ? (typeof lastUserMsg.content === 'string' ? lastUserMsg.content : JSON.stringify(lastUserMsg.content)) : (system || '');
      const verdict = _classifyTurn({ prompt });
      if (!classifyTag) classifyTag = `proposal-only:${verdict.model}:${verdict.reason}`;
    } catch { /* classifier optional — never break callers */ }
  }
  if (options.max_tokens !== undefined && maxTokens !== undefined) throw Error('Duplicate max_tokens option');
  const body = { model: routedModel, max_tokens: maxTokens === undefined ? options.max_tokens : maxTokens, messages };
  // S178 — prompt-caching on a stable canon/system prefix. The prefix is emitted
  // as a cache_control'd block (cached across calls); a string `system` is kept as
  // a non-cached per-call tail. An array `system` is preserved as-is after the prefix.
  if (cachePrefix) {
    const prefixBlock = cachePrefixTtl === '1h'
      ? withCache({ type: 'text', text: cachePrefix }, { ttl: '1h' })
      : withCache({ type: 'text', text: cachePrefix }, { ttl: cachePrefixTtl || '5m' });
    const tail = system
      ? (typeof system === 'string' ? [{ type: 'text', text: system }] : (Array.isArray(system) ? system : [system]))
      : [];
    body.system = [prefixBlock, ...tail];
  } else if (system) {
    body.system = system;
  }
  if (thinking) body.thinking = normalizeThinking(routedModel, thinking);
  // S469: Haiku callers were written for a model that did not think unless asked. On Haiku 5.5
  // a small limit could be spent on thinking and return no text, so small calls keep it off.
  // A caller that sets thinking or effort has chosen, and is left alone.
  else if (/^claude-haiku-5/.test(routedModel) && maxTokens < 4096 && !outputConfig?.effort) body.thinking = thinkingOff(routedModel);

  // G5/G9 — merge context_management edits (compaction + clear_tool_uses + clear_thinking)
  const cm = { edits: [] };
  if (compaction) {
    const c = (compaction === true) ? buildCompactionConfig() : compaction;
    if (c?.context_management?.edits) cm.edits.push(...c.context_management.edits);
  }
  if (contextEditing) {
    const e = (contextEditing === true) ? buildContextEditingConfig() : contextEditing;
    if (e?.context_management?.edits) cm.edits.push(...e.context_management.edits);
  }
  if (cm.edits.length) body.context_management = cm;

  // G2 — mcp_servers param
  if (Array.isArray(mcpServers) && mcpServers.length) {
    Object.assign(body, buildMcpServers(mcpServers));
  }

  // S114 G11-G15 — auto-assemble tools array from opt-in flags
  const toolsList = Array.isArray(tools) ? [...tools] : [];
  if (memory)        toolsList.push(memoryTool());
  if (webSearch)     toolsList.push(typeof webSearch === 'object' ? webSearchTool(webSearch) : webSearchTool());
  if (codeExecution) toolsList.push(codeExecutionTool());
  if (toolsList.length) body.tools = toolsList;
  const normalizedOutput = normalizeClaudeOutputConfig(outputConfig);
  if (normalizedOutput) body.output_config = normalizedOutput;
  validateClaudeThinkingEffort(routedModel, body.thinking, normalizedOutput, messages);

  // Auto-detect 1h cache usage in system/messages to flip the beta header on
  const detectLong = (blocks) => Array.isArray(blocks) && blocks.some(b => b?.cache_control?.ttl === '1h');
  const autoLong = longCache
    || (!!cachePrefix && cachePrefixTtl === '1h')
    || detectLong(body.system)
    || detectLong(system)
    || detectLong(messages?.flatMap?.(m => m?.content || []) || []);

  const useThinking = !!thinking;
  const prepared = preparePinnedMessage(body, { options });
  const headers = buildHeaders(apiKey, {
    useThinking: useThinking && !adaptivePin(routedModel),
    longCache:      autoLong,
    files,
    compaction:     !!compaction,
    contextEditing: !!contextEditing,
    mcpServers:     Array.isArray(mcpServers) && mcpServers.length > 0,
    memory:         !!memory,
    citations:      !!citations,
    webSearch:      !!webSearch,
    codeExecution:  !!codeExecution,
  });
  pinnedHeaders(headers, [prepared]);
  const payload = JSON.stringify(prepared);
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const https = httpsModule;
    const req = https.request({
      hostname: 'api.anthropic.com',
      path:     '/v1/messages',
      method:   'POST',
      headers:  { ...headers, 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) reject(new Error(`API error: ${parsed.error.message}`));
          else {
            // Auto-log to ledger. Script identifier from explicit logAs,
            // then env (OPS_SCRIPT_NAME), else 'unknown'. Never throws.
            try {
              logMetrics({
                script: logAs || process.env.OPS_SCRIPT_NAME || 'unknown',
                model: parsed.model || routedModel,
                observedModel: parsed.model || null,
                requestedModel: model,
                routedModel,
                requestId: res.headers?.['request-id'] || null,
                responseId: parsed.id || null,
                usageKind: 'api-response',
                billingSurface: 'metered-api',
                usage: parsed.usage,
                mode: useThinking ? 'think' : (autoLong ? 'long-cache' : null),
                routing: classifyTag || undefined,
                taskClass, experimentId, elapsedMs: Date.now()-startedAt,
              });
            } catch { /* metrics must never break callers */ }
            resolve(parsed);
          }
        } catch (e) {
          reject(new Error(`JSON parse error: ${e.message}`));
        }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Call Claude with a JSON schema and return parsed JSON.
 * Keeps structured JSON callers on one parser. Domain/schema validation still
 * belongs to the caller; refusals and incomplete responses never count as final.
 */
export async function callClaudeJson(opts, httpsModule) {
  const { schema, outputConfig, ...callOpts } = opts;
  const config = normalizeClaudeOutputConfig(outputConfig) || {};
  if (!config.format && schema) config.format = { type: 'json_schema', schema };
  if (!config.format) throw new Error('callClaudeJson requires schema or outputConfig.format.schema');
  const response = await callClaude({ ...callOpts, outputConfig: config }, httpsModule);
  if (response.stop_reason !== 'end_turn') {
    const error = new Error('Claude structured output did not complete with end_turn');
    error.code = 'CLAUDE_JSON_INCOMPLETE';
    error.stopReason = response.stop_reason ?? null;
    throw error;
  }
  return extractJsonOutput(response);
}

export function extractJsonOutput(response) {
  for (const block of response?.content || []) {
    if (block?.type === 'json' && block.json != null) return block.json;
    if (block?.type === 'input_json' && block.input_json != null) return block.input_json;
    if (block?.json != null) return block.json;
    if (block?.input_json != null) return block.input_json;
    if (typeof block?.text === 'string') {
      const text = block.text.trim();
      if (!text) continue;
      try { return JSON.parse(text); } catch {}
    }
  }
  throw new Error('Claude response did not contain parseable JSON output');
}
/**
 * Call Claude with Haiku-first escalation.
 *
 * Token-reduction pattern (v3.1): start at Haiku for ~10-15x cost savings;
 * if the response contains the user-provided `escalationSignal` (e.g. "UNCERTAIN"),
 * retry with Sonnet. A second retry with Opus is possible for extended tasks.
 *
 * Cheaper than picking Opus upfront for tasks where Haiku would have sufficed.
 *
 * @param {object} opts - same shape as callClaude plus:
 * @param {string} [opts.escalationSignal='UNCERTAIN'] - text Haiku should emit when out of depth
 * @param {string} [opts.ceiling='sonnet'] - max model to escalate to: 'sonnet' | 'opus'
 * @param {function} [opts.onEscalate] - callback(model) when escalation triggers
 * @returns {Promise<{response, escalated: boolean, finalModel: string}>}
 */
export async function callWithEscalation(opts, httpsModule) {
  const {gradeResponse,escalationModels=[],minimumQuality=1,onEscalate}=opts;
  if (typeof gradeResponse !== 'function') throw Error('Escalation requires an explicit response rubric');
  if (!Array.isArray(escalationModels) || escalationModels.length>2 || !Number.isFinite(minimumQuality) || minimumQuality<0 || minimumQuality>1) throw Error('Invalid bounded escalation policy');
  const order=[resolveModel(opts.model),...escalationModels.map(resolveModel)];
  if (new Set(order).size!==order.length || order.some(m=>!isClaudeModelId(m))) throw Error('Escalation models must be explicit, distinct Claude IDs or family selectors');
  let last;
  for (let i = 0; i < order.length; i++) {
    const model = order[i];
    const resp = await callClaude({ ...opts, model,turnClassify:false }, httpsModule);
    const rubric = await gradeResponse(resp,{model,attempt:i});
    const accepted = rubric?.mandatoryPass===true && Number.isFinite(rubric?.quality) && rubric.quality>=minimumQuality && rubric.quality<=1;
    last = { response: resp, escalated: i > 0, finalModel: resp.model||model,accepted,rubric };
    if (accepted || i === order.length - 1) return last;
    if (onEscalate) onEscalate(order[i + 1]);
  }
  return last;
}

/**
 * Semantic response cache — dedupes repeat calls with identical system+user hash.
 * Stored under `.ops-cache/semantic/<sha256>.json` (gitignored).
 * Returns cached response if hash matches and is under `ttlSec` old.
 */
export function semanticCacheKey(system, messages, model) {
  const normalized = JSON.stringify({ m: model, s: typeof system === 'string' ? system : JSON.stringify(system), u: messages });
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function loadSemanticCache(key, ttlSec = 3600) {
  const cacheDir = path.resolve(__dirname, '..', '..', '.ops-cache', 'semantic');
  const file = path.join(cacheDir, `${key}.json`);
  try {
    const stat = fs.statSync(file);
    if ((Date.now() - stat.mtimeMs) / 1000 > ttlSec) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch { return null; }
}

export function storeSemanticCache(key, response) {
  const cacheDir = path.resolve(__dirname, '..', '..', '.ops-cache', 'semantic');
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(path.join(cacheDir, `${key}.json`), JSON.stringify(response));
  } catch { /* cache never breaks callers */ }
}

/**
 * Upload a file to the Anthropic Files API; returns file_id.
 * Use for static context that's re-sent across many calls (SOUL.md, CANON, rubrics).
 *
 * NOTE: requires `anthropic-beta: files-api-2025-04-14` and multipart/form-data.
 * Minimal implementation below uses raw https; pass `filename`, `content`, `mimeType`.
 */
export function uploadFile({ apiKey, filename, content, mimeType = 'text/plain' }, httpsModule) {
  const boundary = '----studio-ops-' + Date.now();
  const payloadParts = [
    `--${boundary}`,
    `Content-Disposition: form-data; name="file"; filename="${filename}"`,
    `Content-Type: ${mimeType}`,
    '',
    content,
    `--${boundary}--`,
    '',
  ];
  const payload = payloadParts.join('\r\n');
  const headers = {
    ...buildHeaders(apiKey, { files: true }),
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Content-Length': Buffer.byteLength(payload),
  };
  // Files API doesn't use x-api-key; it uses anthropic-version + auth via key in the same header style
  return new Promise((resolve, reject) => {
    const req = httpsModule.request({
      hostname: 'api.anthropic.com',
      path:     '/v1/files',
      method:   'POST',
      headers,
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Session budget tracker — lightweight dollar cap per session.
 * Writes running total to `.ops-cache/session-budget.json` (gitignored).
 * Returns `{ spent, remaining, overBudget }`.
 */
export function trackSessionBudget({ usage, model, cap = 5.0 }) {
  const cost = estimateClaudeUsageUsd(model, usage);
  if (cost === null) throw Error('Unpriced model or incomplete session usage. Budget cannot be verified.');

  const file = path.resolve(__dirname, '..', '..', '.ops-cache', 'session-budget.json');
  let state;
  try { state = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { state = { session: null, spent: 0, cap }; }
  state.spent = (state.spent || 0) + cost;
  state.cap = cap;
  state.lastUpdated = new Date().toISOString();
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state, null, 2));
  } catch { /* budget never breaks callers */ }
  return { spent: state.spent, remaining: cap - state.spent, overBudget: state.spent > cap };
}

/**
 * Append a single NDJSON metrics line for a Claude call.
 *
 * Writes to `docs/cache-ledger.ndjson` by default. Override with the
 * `OPS_CACHE_LEDGER` env var or the `logPath` option. Silently no-ops on
 * filesystem errors — metrics must never break a primary API call path.
 *
 * @param {object} opts
 * @param {string} opts.script    - caller identifier (e.g. "ask-protocol")
 * @param {string} opts.model     - resolved model ID
 * @param {object} opts.usage     - parsed.usage from Claude response
 * @param {string} [opts.mode]    - optional sub-mode (e.g. "think", "search")
 * @param {string} [opts.logPath] - override path
 */
export function logMetrics({ script, model, usage, mode = null, logPath = null,
  requestedModel = null, routedModel = null, requestId = null, responseId = null,
  usageKind = 'api-response', billingSurface = 'metered-api', routing = null,
  taskClass = null, experimentId = null, elapsedMs = null, providerUsage = null, usageComplete = true, observedModel = null }) {
  if (!usage) return;
  if (usage.iterations != null) {
    const totals = aggregateClaudeUsage(usage);
    if (!totals) usageComplete = false;
    usage = totals || {};
  }
  if (isClaudeModelId(resolveModel(model)) &&
      ![usage.input_tokens,usage.output_tokens].every(n => Number.isSafeInteger(n) && n >= 0)) {
    usageComplete = false;
  }
  const target = logPath || process.env.OPS_CACHE_LEDGER || LEDGER_DEFAULT;
  const entry = {
    ts:           new Date().toISOString(),
    script,
    mode,
    model,
    observedModel,
    requestedModel,
    routedModel,
    requestId,
    responseId,
    usageKind,
    billingSurface,
    costBasis: usageComplete ? 'usage-times-catalog-price-estimate' : 'usage-incomplete-cost-unknown',
    billingReconciled: false,
    billedUSD: null,
    routing,
    taskClass, experimentId, elapsedMs, usageComplete, ...(providerUsage?{providerUsage}:{}),
    input:        usage.input_tokens               ?? (usageComplete ? 0 : null),
    output:       usage.output_tokens              ?? (usageComplete ? 0 : null),
    cache_read:   usage.cache_read_input_tokens    ?? (usageComplete ? 0 : null),
    cache_create: usage.cache_creation_input_tokens ?? (usageComplete ? 0 : null),
    ...(usage.cache_creation ? {cache_create_1h: usage.cache_creation.ephemeral_1h_input_tokens ?? 0} : {}),
    // S117 + S121 G3: per-skill attribution. STUDIO_SKILL env first; falls back
    // to .cache/active-skill.json (set by `node scripts/set-active-skill.mjs <slug>`
    // at skill entry — file-based to survive across PowerShell subprocesses where
    // env vars don't propagate).
    skill:        process.env.STUDIO_SKILL || readActiveSkillFile(),
  };
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.appendFileSync(target, JSON.stringify(entry) + '\n');
  } catch { /* metrics must never break callers */ }
}

/**
 * Generic Anthropic REST call (non-messages endpoints: vaults, sessions, files, etc.)
 * Keeps api.anthropic.com confined to the chokepoint for all endpoint families.
 *
 * @param {object} opts
 * @param {string} opts.apiKey
 * @param {string} opts.method     - GET | POST | DELETE | PATCH
 * @param {string} opts.path       - e.g. '/v1/vaults'
 * @param {object} [opts.body]     - JSON body (omit for GET/DELETE)
 * @param {string} [opts.betaHeader] - extra anthropic-beta value(s)
 * @returns {Promise<{ status: number, body: object }>}
 */
export function callAnthropicRaw({ apiKey, method, path, body = null, betaHeader = null }, httpsModule) {
  const headers = buildHeaders(apiKey);
  if (betaHeader) headers['anthropic-beta'] = betaHeader;
  if (body && String(method).toUpperCase() === 'POST') {
    const endpoint = path.split(/[?#]/, 1)[0].replace(/\/$/, '');
    if (endpoint === '/v1/messages') {
      body = preparePinnedMessage(body);
      pinnedHeaders(headers, [body]);
    }
    if (endpoint === '/v1/messages/batches' && Array.isArray(body.requests)) {
      body = { ...body, requests: prepareBatch(body.requests) };
      pinnedHeaders(headers, body.requests.map(row => row?.params));
    }
  }
  const payload = body ? JSON.stringify(body) : null;
  if (payload) headers['Content-Length'] = Buffer.byteLength(payload);

  return new Promise((resolve, reject) => {
    const req = httpsModule.request(
      { hostname: 'api.anthropic.com', path, method, headers },
      (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
          catch (e) { reject(new Error(`JSON parse error: ${e.message}\nRaw: ${data.slice(0, 200)}`)); }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

/**
 * Submit a Messages Batch (50% cost discount, async).
 * Returns batch object with id for polling.
 */
export function submitBatch(apiKey, requests, httpsModule) {
  const items = prepareBatch(requests);
  const payload = JSON.stringify({ requests: items });
  const headers = pinnedHeaders(buildHeaders(apiKey), items.map(row => row?.params));

  return new Promise((resolve, reject) => {
    const https = httpsModule;
    const req = https.request({
      hostname: 'api.anthropic.com',
      path:     '/v1/messages/batches',
      method:   'POST',
      headers:  { ...headers, 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`Batch submit parse error: ${e.message}`)); }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Poll batch status until complete.
 * Returns results array when done.
 */
export async function pollBatch(apiKey, batchId, httpsModule, { pollIntervalMs = 10000, maxWaitMs = 600000 } = {}) {
  const headers = buildHeaders(apiKey);
  const start = Date.now();

  while (Date.now() - start < maxWaitMs) {
    const status = await new Promise((resolve, reject) => {
      const https = httpsModule;
      const req = https.request({
        hostname: 'api.anthropic.com',
        path:     `/v1/messages/batches/${batchId}`,
        method:   'GET',
        headers,
      }, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
          try { resolve(JSON.parse(data)); }
          catch (e) { reject(e); }
        });
      });
      req.on('error', reject);
      req.end();
    });

    if (status.processing_status === 'ended') {
      return status;
    }
    process.stderr.write(`  Batch ${batchId}: ${status.processing_status} (${status.request_counts?.processing ?? '?'} processing)...\n`);
    await new Promise(r => setTimeout(r, pollIntervalMs));
  }
  throw new Error(`Batch ${batchId} timed out after ${maxWaitMs / 1000}s`);
}

/**
 * Fetch all results for a completed batch (streams NDJSON from results endpoint).
 * Returns array of { custom_id, result: { type, message } | { type, error } }.
 */
export function fetchBatchResults(apiKey, batchId, httpsModule) {
  const headers = buildHeaders(apiKey);
  return new Promise((resolve, reject) => {
    const req = httpsModule.request({
      hostname: 'api.anthropic.com',
      path:     `/v1/messages/batches/${batchId}/results`,
      method:   'GET',
      headers,
    }, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        const results = raw
          .split('\n')
          .filter(Boolean)
          .map(line => { try { return JSON.parse(line); } catch { return null; } })
          .filter(Boolean);
        resolve(results);
      });
    });
    req.on('error', reject);
    req.end();
  });
}
