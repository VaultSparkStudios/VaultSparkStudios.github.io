/**
 * Public Ask the Vault: cited excerpts from the studio's published corpus.
 * BM25 retrieval, corpus-versioned caching and request limits remain in place.
 * Cache misses use source excerpts; this endpoint never calls a paid model.
 * Paid conversational Ask IGNIS retains its separate membership/quota checks.
 * Existing cached answers may identify their historical model; cache reads
 * and every newly produced answer use zero inference tokens.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';
import { enforceAiRequestLimit, verifiedAiUser } from '../_shared/aiRequestLimit.ts';
import { buildSearchCacheKey } from '../_shared/ignisCache.ts';
import {
  DEFAULT_K,
  type AskVaultOutcome,
  type Citation,
  type CorpusIndex,
  type Passage,
  type Retrieval,
  buildIndex,
  buildPassages,
  corpusVersion,
  selectPassages,
  stripCitationMarkers,
  suggestionsFor,
  usageRow,
} from '../_shared/vaultGrounding.ts';

const MAX_QUERY_LEN = 200;
const MAX_OUTPUT_TOKENS = 400;
const SEARCH_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CORPUS_TTL_MS = 10 * 60 * 1000;
const FEED_TIMEOUT_MS = 5000;
const CACHE_NAMESPACE = ['ask-vault-v1'];

// supabase-js@2 from esm.sh ships generics that resolve to `never` without a
// generated Database type; the untyped client is what every caller here needs.
// deno-lint-ignore no-explicit-any
type Db = any;

type AskPayload = {
  answer: string;
  citations: Citation[];
  noAnswer: boolean;
  suggestions: Array<{ title: string; url: string }>;
  model: string | null;
  corpusVersion: string;
};

// ── Corpus (in-isolate cache, stale-on-error) ────────────────────────────────

type Corpus = { passages: Passage[]; index: CorpusIndex; version: string; builtAt: number };
let corpusCache: Corpus | null = null;
let corpusInflight: Promise<Corpus | null> | null = null;

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(FEED_TIMEOUT_MS) });
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

async function readLocalCorpusText(file: string): Promise<string | null> {
  // Only fixed published files are read from the deployment's read-only mount.
  try { return await Deno.readTextFile(`/public-corpus/${file}`); } catch { return null; }
}

function parseJson(text: string | null): unknown {
  if (!text) return null;
  try { return JSON.parse(text); } catch { return null; }
}

async function loadCorpus(): Promise<Corpus | null> {
  if (corpusCache && Date.now() - corpusCache.builtAt < CORPUS_TTL_MS) return corpusCache;
  if (corpusInflight) return corpusInflight;
  const origin = (Deno.env.get('PUBLIC_SITE_ORIGIN') || 'https://vaultsparkstudios.com').replace(/\/$/, '');
  const intelUrl = Deno.env.get('PUBLIC_INTEL_URL') || `${origin}/api/public-intelligence.json`;
  const localCorpus = Deno.env.get('SEMANTIC_SEARCH_CORPUS_SOURCE') === 'local';
  corpusInflight = (async () => {
    const [intelText, llmsFull, deskText] = await Promise.all([
      localCorpus ? readLocalCorpusText('api/public-intelligence.json') : fetchText(intelUrl),
      localCorpus ? readLocalCorpusText('.well-known/llms-full.txt') : fetchText(`${origin}/.well-known/llms-full.txt`),
      localCorpus ? readLocalCorpusText('api/news-desk-feed.json') : fetchText(`${origin}/api/news-desk-feed.json`),
    ]);
    const passages = buildPassages({ intel: parseJson(intelText), llmsFull, desk: parseJson(deskText) });
    // A partial fetch must not replace a fuller corpus we already hold.
    if (!passages.length || (corpusCache && passages.length < corpusCache.passages.length * 0.5)) {
      if (corpusCache) corpusCache = { ...corpusCache, builtAt: Date.now() - CORPUS_TTL_MS + 60_000 };
      return corpusCache;
    }
    corpusCache = { passages, index: buildIndex(passages), version: corpusVersion(passages), builtAt: Date.now() };
    return corpusCache;
  })().finally(() => { corpusInflight = null; });
  return corpusInflight;
}

// ── Response cache ───────────────────────────────────────────────────────────

async function getCachedSearch(
  supabase: Db,
  key: string,
): Promise<AskPayload | null> {
  try {
    const { data, error } = await supabase
      .from('semantic_search_cache')
      .select('payload')
      .eq('cache_key', key)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();
    if (error || !data) return null;
    const payload = (data as { payload?: AskPayload }).payload;
    return payload && typeof payload.answer === 'string' && Array.isArray(payload.citations) ? payload : null;
  } catch {
    return null;
  }
}

async function setCachedSearch(
  supabase: Db,
  key: string,
  payload: AskPayload,
): Promise<void> {
  try {
    await supabase.from('semantic_search_cache').upsert({
      cache_key: key,
      payload,
      model: payload.model,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + SEARCH_CACHE_TTL_MS).toISOString(),
    }, { onConflict: 'cache_key' });
  } catch { /* non-fatal: the next identical query retrieves from the corpus again */ }
}

// ── Measurement ──────────────────────────────────────────────────────────────

async function recordUsage(
  supabase: Db | null,
  row: ReturnType<typeof usageRow>,
): Promise<void> {
  console.log(`[ask-vault] ${JSON.stringify(row)}`);
  if (!supabase) return;
  try {
    await supabase.from('ask_vault_usage').insert(row);
  } catch { /* measurement must never break an answer */ }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function toWire(payload: AskPayload, cached: boolean) {
  const linkSet = payload.noAnswer ? payload.suggestions : payload.citations;
  return {
    ...payload,
    cached,
    synthesis: payload.noAnswer
      ? 'No grounded answer in the studio knowledge surface for that question yet.'
      : stripCitationMarkers(payload.answer),
    sources: linkSet.slice(0, 3).map((c) => ({ title: c.title, href: c.url, snippet: '' })),
  };
}

function noAnswerPayload(retrieval: Retrieval, version: string, model: string | null): AskPayload {
  return { answer: '', citations: [], noAnswer: true, suggestions: suggestionsFor(retrieval), model, corpusVersion: version };
}

// ── Handler ──────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  const allowedOrigin = Deno.env.get('SEMANTIC_SEARCH_ALLOWED_ORIGIN') || 'https://vaultsparkstudios.com';
  const cors = corsHeaders(allowedOrigin);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const supabase: Db = createClient(supabaseUrl, supabaseKey);
  const meterDb = supabaseUrl ? supabase : null;

  const authClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') || supabaseKey);
  const verifiedUserId = await verifiedAiUser(authClient, req.headers.get('Authorization'));
  const rateRefusal = await enforceAiRequestLimit({
    req, endpoint: 'semantic-search', supabase, verifiedUserId, serverKey: supabaseKey,
  }, cors);
  if (rateRefusal) return rateRefusal;

  let body: { query?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const query = String(body?.query ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LEN);
  if (query.length < 3) return json({ error: 'Query must be at least 3 characters.' }, 400);

  const corpus = await loadCorpus();
  if (!corpus) return json({ error: 'Ask the Vault is unavailable right now.' }, 503);

  const retrieval = selectPassages(query, corpus.index, DEFAULT_K);
  const base = { corpusPassages: corpus.passages.length, corpusVersion: corpus.version, topScore: retrieval.topScore, coverage: retrieval.coverage };

  // ── Zero-token gate: nothing in the corpus is close enough to answer from ──
  if (!retrieval.answerable) {
    await recordUsage(meterDb, usageRow({ outcome: 'no_answer_short_circuit', ...base }));
    return json(toWire(noAnswerPayload(retrieval, corpus.version, null), false));
  }

  // Existing corpus-versioned answers remain safe to read without inference.
  const cacheKey = supabaseUrl ? await buildSearchCacheKey(query, CACHE_NAMESPACE, corpus.version) : '';
  if (cacheKey) {
    const hit = await getCachedSearch(supabase, cacheKey);
    if (hit) {
      await recordUsage(meterDb, usageRow({ outcome: 'cache_hit', model: hit.model, passagesSent: 0, ...base }));
      return json(toWire(hit, true));
    }
  }

  // Source excerpts keep public/Free search independent of inference budgets.
  const excerpts = retrieval.passages.slice(0, 3);
  const payload: AskPayload = {
    answer: excerpts.map((passage, index) => {
      const text = passage.text.length > 420
        ? passage.text.slice(0, 420).replace(/\s+\S*$/, '') + '…'
        : passage.text;
      return 'From ' + passage.title + ': ' + text + ' [' + (index + 1) + ']';
    }).join('\n\n'),
    citations: excerpts.map((passage, index) => ({ n: index + 1, title: passage.title, url: passage.url })),
    noAnswer: false,
    suggestions: [],
    model: null,
    corpusVersion: corpus.version,
  };
  await recordUsage(meterDb, usageRow({ outcome: 'answer', model: null, passagesSent: 0, groundingChars: 0, usdEstimate: 0, ...base }));
  if (cacheKey) await setCachedSearch(supabase, cacheKey, payload);
  return json(toWire(payload, false));
});
