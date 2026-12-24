/**
 * modelPricing — model IDs + per-model USD price table for IGNIS edge functions.
 *
 * Pure module (no remote imports) so Node tests can import it too.
 *
 * The SQL RPC increment_ignis_meter (20261224010000_ignis_haiku_5_5_price.sql)
 * holds the authoritative copy of these prices; the meter writes are priced
 * there. This table is the edge-side mirror used for logging/estimates and is
 * kept in lockstep by tests/s368-wave0-security.unit.spec.mjs.
 *
 * Prices are USD per million tokens. Verify against the current pricing page
 * (https://www.anthropic.com/pricing) whenever a model ID changes. Values below
 * were rechecked 2026-12-23 against the first-party pricing reference:
 * https://platform.claude.com/docs/en/about-claude/pricing
 */

export const SONNET_MODEL = 'claude-sonnet-5-5';
export const HAIKU_MODEL = 'claude-haiku-5-5';
export const OPUS_MODEL = 'claude-opus-5-5';

/** Ordered fallback chain when the primary model fails (retired 4-5/4-6 IDs dropped). */
export const MODEL_FALLBACKS: readonly string[] = [HAIKU_MODEL];

export type ModelPrice = {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number; // 5-minute ephemeral write = 1.25x input
  /**
   * Second rate card for long prompts. When the prompt (uncached input + cache
   * reads + cache writes) is over `overTokens`, every rate is multiplied by `times`.
   */
  longPrompt?: { overTokens: number; times: number };
};

// verify against current pricing page
export const MODEL_PRICES: Record<string, ModelPrice> = {
  'claude-sonnet-5-5': { input: 2.00, output: 10.00, cacheRead: 0.10, cacheWrite: 2.50 },
  // Haiku 5.5: $0.10 / $0.50 up to a 100,000-token prompt; $0.50 / $2.50 above it.
  'claude-haiku-5-5': {
    input: 0.10, output: 0.50, cacheRead: 0.01, cacheWrite: 0.125,
    longPrompt: { overTokens: 100_000, times: 5 },
  },
  // Kept so usage recorded against the older Haiku is still priced at what it cost.
  'claude-haiku-4-5': { input: 1.00, output: 5.00, cacheRead: 0.10, cacheWrite: 1.25 },
  'claude-opus-5-5': { input: 4.00, output: 20.00, cacheRead: 0.20, cacheWrite: 5.00 },
  // Legacy default for unknown/omitted models (Sonnet 4.6 rates). Deliberately
  // the most expensive non-Opus row so an unpriced model over-counts toward caps.
  default: { input: 3.00, output: 15.00, cacheRead: 0.30, cacheWrite: 3.75 },
};

/** Map a (possibly dated / provider-prefixed) model ID onto a price row key. */
export function priceKeyFor(model: string | null | undefined): string {
  const m = String(model || '').toLowerCase();
  if (m.includes('claude-sonnet-5-5')) return 'claude-sonnet-5-5';
  if (m.includes('claude-haiku-5-5')) return 'claude-haiku-5-5';
  if (m.includes('claude-haiku-4-5')) return 'claude-haiku-4-5';
  if (m.includes('claude-opus-5-5')) return 'claude-opus-5-5';
  return 'default';
}

export function estimateUsd(
  model: string | null | undefined,
  usage: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number } | null | undefined,
): number {
  if (!usage) return 0;
  const p = MODEL_PRICES[priceKeyFor(model)];
  const input = Number(usage.input_tokens || 0);
  const cacheRead = Number(usage.cache_read_input_tokens || 0);
  const cacheWrite = Number(usage.cache_creation_input_tokens || 0);
  const times = p.longPrompt && input + cacheRead + cacheWrite > p.longPrompt.overTokens ? p.longPrompt.times : 1;
  return times * (
    input * p.input +
    Number(usage.output_tokens || 0) * p.output +
    cacheRead * p.cacheRead +
    cacheWrite * p.cacheWrite
  ) / 1_000_000;
}

/**
 * Extra request fields per model. Sonnet 5.5 and Haiku 5.5 both run adaptive
 * thinking when `thinking` is omitted, and thinking counts toward max_tokens.
 * These short-reply chat routes (base max_tokens 256-512) were tuned without
 * thinking, so each model gets its own "off" setting: Sonnet 5.5 accepts only
 * between_tools, Haiku 5.5 accepts disabled (at the default effort). Every
 * other model gets nothing.
 */
export function modelRequestExtras(model: string): Record<string, unknown> {
  const key = priceKeyFor(model);
  if (key === 'claude-sonnet-5-5') return { thinking: { type: 'between_tools' } };
  if (key === 'claude-haiku-5-5') return { thinking: { type: 'disabled' } };
  return {};
}

/**
 * Haiku 5.5 counts the same text as about 30 percent more tokens than the
 * older Haiku these caps were tuned on, so its replies get 40 percent more
 * room. Other models keep the cap they were tuned with.
 */
export function replyTokenCap(model: string, base: number): number {
  return priceKeyFor(model) === 'claude-haiku-5-5' ? Math.ceil(base * 1.4) : base;
}

/** What to show when the model declines a request (stop_reason "refusal"). */
export const REFUSAL_REPLY = 'I can\u2019t help with that one. Ask me about the studio, its games or membership instead.';

/** Join the text blocks of a Messages reply. Blocks of any other type are skipped. */
export function replyTextOf(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block && (block as { type?: string }).type === 'text')
    .map((block) => String((block as { text?: string }).text || ''))
    .join('')
    .trim();
}
