#!/usr/bin/env node
/**
 * check-news-copy-quality.mjs — reader-facing copy defects in the published
 * Desk corpus.
 *
 * THE BUG THIS EXISTS TO PREVENT.
 *
 * "biowepon" shipped in a published story hook on 2026-09-12 and propagated
 * everywhere the hook travels: the article deck, the derived meta description,
 * /news/, the homepage Desk module, api/news-desk.json and
 * api/news-desk-feed.json. Six surfaces, one typo, zero gates. All six existing
 * check-news-* validators look at STRUCTURE (slugs, claim hashes, engagement
 * coherence, stats, disclosure, visual proof) — not one of them reads the prose
 * a human actually reads. A misspelling in the lead sentence of the flagship
 * story is the most visible possible defect and was the least guarded.
 *
 * WHY THIS IS SPELL-CHECK-SHAPED WITHOUT BEING A SPELL CHECKER.
 *
 * A general dictionary is the wrong tool here: this corpus is dense with model
 * names, company names, and jargon that any dictionary calls a misspelling, and
 * a gate that cries wolf on "DeepSeek" gets switched off within a week. So the
 * spelling rule is deliberately narrow and evidence-driven:
 *
 *   1. CURATED MISSPELLINGS — an explicit wrong → right map. Zero ambiguity.
 *   2. NEAR-MISS OF A DOMAIN TERM — a word ≥7 characters that is exactly ONE
 *      edit away from a term in DOMAIN_TERMS and is not itself allowlisted.
 *      This is the rule that catches "biowepon" (one deletion from "bioweapon")
 *      and, crucially, the NEXT unknown mangling of a domain word, which no
 *      wrong→right list can enumerate in advance.
 *
 * ALLOWLIST is the pressure valve: every legitimate term the near-miss rule
 * could otherwise reach lives there, so the gate stays silent on real
 * vocabulary. Adding a word to ALLOWLIST is the correct fix for a false
 * positive; loosening the rule is not.
 *
 * The remaining rules are mechanical, high-confidence copy defects that no
 * reviewer should have to catch by eye.
 *
 * Deterministic and offline: reads only data/news-desk/days/*.json.
 *
 * Usage:
 *   node scripts/check-news-copy-quality.mjs              # gate (exit 1 on findings)
 *   node scripts/check-news-copy-quality.mjs --json       # machine output
 *   node scripts/check-news-copy-quality.mjs --self-test
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DAYS = path.join(ROOT, 'data', 'news-desk', 'days');

/* ── Vocabulary ──────────────────────────────────────────────────────────── */

/**
 * Terms the near-miss rule measures against. Proper nouns and hard technical
 * jargon ONLY — never ordinary English. A generic word here (e.g. "training")
 * would flag its innocent neighbours ("draining"), which is how a gate like
 * this earns its way into the ignore pile.
 */
export const DOMAIN_TERMS = new Set([
  'bioweapon', 'bioweapons', 'biosecurity', 'biothreat',
  'anthropic', 'cloudflare', 'supabase', 'deepseek', 'moonshot', 'kubernetes',
  'nvidia', 'qualcomm', 'microsoft', 'alphabet', 'mistral', 'perplexity',
  'benchmark', 'benchmarks', 'benchmarking',
  'inference', 'throughput', 'latency', 'quantization', 'quantisation',
  'transformer', 'transformers', 'tokenizer', 'tokenizers',
  'embedding', 'embeddings', 'parameter', 'parameters',
  'hallucination', 'hallucinations', 'orchestration', 'interpretability',
  'datacenter', 'datacentre', 'accelerator', 'accelerators',
  'checkpoint', 'checkpoints', 'guardrail', 'guardrails',
]);

/**
 * Known-good terms. Everything in DOMAIN_TERMS is implicitly allowed; this set
 * adds (a) short names the curated map handles instead, (b) acronyms, and
 * (c) ordinary long English words that sit one edit from a domain term and
 * would otherwise be flagged — each one a real false positive this list exists
 * to suppress.
 */
export const ALLOWLIST = new Set([
  ...DOMAIN_TERMS,
  // Companies, labs, products, models.
  'openai', 'chatgpt', 'gpt', 'claude', 'opus', 'sonnet', 'haiku', 'gemini',
  'llama', 'codex', 'cursor', 'copilot', 'bedrock', 'vertex', 'azure', 'aws',
  'huggingface', 'hugging', 'face', 'meta', 'apple', 'google', 'amazon',
  'tesla', 'oracle', 'databricks', 'snowflake', 'stripe', 'vercel', 'netlify',
  'github', 'gitlab', 'docker', 'wrangler', 'playwright', 'deno', 'node',
  'mtia', 'metaroce', 'captivecrunch', 'vaultspark', 'obelisk', 'ignis',
  'grok', 'mixtral', 'qwen', 'kimi', 'phi', 'olmo', 'falcon',
  // Acronyms and initialisms (also see ACRONYMS for the caps rule).
  'ai', 'agi', 'api', 'apis', 'llm', 'llms', 'gpu', 'gpus', 'cpu', 'tpu',
  'rdma', 'roce', 'sdk', 'cli', 'ui', 'ux', 'url', 'urls', 'http', 'https',
  'json', 'html', 'css', 'rag', 'moe', 'sota', 'flops', 'vram', 'nvlink',
  'ceo', 'cto', 'cfo', 'coo', 'gdpr', 'fda', 'sec', 'doj', 'nist', 'eu', 'us',
  // Ordinary English one edit from a domain term — suppressed deliberately.
  'reference', 'references', 'referenced', 'deference', 'difference',
  'parameters', 'perimeter', 'perimeters', 'barometer',
  'inferences', 'interface', 'interfaces',
  'benchmarked', 'tendency', 'latent', 'patency',
  'transfer', 'transformed', 'transforms',
  'checkpointed', 'accelerated', 'accelerate',
  'microsofts', 'alphabets',
]);

/** Explicit wrong → right. Cheap, exact, and covers the short names the near-miss rule skips. */
export const MISSPELLINGS = new Map(Object.entries({
  biowepon: 'bioweapon',
  bioweapen: 'bioweapon',
  bioweopon: 'bioweapon',
  anthropoc: 'Anthropic',
  antropic: 'Anthropic',
  anthorpic: 'Anthropic',
  openia: 'OpenAI',
  opeai: 'OpenAI',
  nvidea: 'Nvidia',
  nvida: 'Nvidia',
  gemeni: 'Gemini',
  cluade: 'Claude',
  claud: 'Claude',
  moonshoot: 'Moonshot',
  deepseak: 'DeepSeek',
  huggingfance: 'Hugging Face',
  cloudflair: 'Cloudflare',
  cloudfare: 'Cloudflare',
  supabse: 'Supabase',
  benchmarck: 'benchmark',
  benchmarkes: 'benchmarks',
  infrence: 'inference',
  inferance: 'inference',
  paramaters: 'parameters',
  paramters: 'parameters',
  throughtput: 'throughput',
  thoughput: 'throughput',
  lantency: 'latency',
  latancy: 'latency',
  quantisization: 'quantization',
  tranformer: 'transformer',
  transfomer: 'transformer',
  embeddigs: 'embeddings',
  seperate: 'separate',
  seperately: 'separately',
  occured: 'occurred',
  occurence: 'occurrence',
  recieve: 'receive',
  recieved: 'received',
  begining: 'beginning',
  definately: 'definitely',
  accomodate: 'accommodate',
  neccessary: 'necessary',
  publically: 'publicly',
  compatability: 'compatibility',
  existance: 'existence',
  independant: 'independent',
  maintenence: 'maintenance',
  perfomance: 'performance',
  performace: 'performance',
  releived: 'relieved',
  supress: 'suppress',
  supressed: 'suppressed',
  threshhold: 'threshold',
  untill: 'until',
  wich: 'which',
  teh: 'the',
  adn: 'and',
}));

/** Acronyms that may legitimately appear in caps without reading as shouting. */
export const ACRONYMS = new Set([
  'AI', 'AGI', 'API', 'APIS', 'LLM', 'LLMS', 'GPU', 'GPUS', 'CPU', 'TPU', 'NPU',
  'RDMA', 'ROCE', 'MTIA', 'SDK', 'CLI', 'UI', 'UX', 'URL', 'HTTP', 'HTTPS',
  'JSON', 'HTML', 'CSS', 'RAG', 'MOE', 'SOTA', 'FLOPS', 'VRAM', 'NVLINK',
  'CEO', 'CTO', 'CFO', 'COO', 'GDPR', 'FDA', 'SEC', 'DOJ', 'NIST', 'EU', 'US',
  'USA', 'UK', 'GTG', 'IP', 'ML', 'NLP', 'OS', 'PR', 'QA', 'RL', 'RLHF', 'SLA',
  'TLS', 'VPN', 'XSS', 'CSP', 'DNS', 'SSO', 'MFA', 'PQC', 'TBA',
  // Brands whose own house style is all-caps — flagging these reads as noise.
  'NVIDIA', 'IBM', 'AMD', 'ARM', 'TSMC', 'HBM', 'PCIE', 'DDR', 'SRAM', 'DRAM',
  'CUDA', 'ROCM', 'MLPERF', 'NASA', 'DARPA', 'MIT', 'IEEE', 'ACM', 'UNCTAD',
  'TRELLIS', // 3D generation product name; NVIDIA's published house style.
  'WIRED', // Publisher house style, not a shouted adjective.
  'KEXAONE', // K-EXAONE model brand; punctuation is stripped by the caps rule.
  // The astronomical object database that Discovery stories cite for their cross-checks. Its own
  // spelling is all capitals; the rule rejected every late edition from 2026-12-21 to 12-24 for it.
  'SIMBAD',
  // Organizations, instruments and data services the Discovery catalog names in the passages the
  // Desk quotes word for word (all public records read 2026-12-26): UFO report centers, the CHIME
  // radio telescope, the ATLAS and ASAS-SN sky surveys, KAGRA and the gravitational wave archive,
  // and the ocean and ice data services.
  'MUFON', 'NUFORC', 'CHIME', 'ATLAS', 'ASASSN', 'KAGRA', 'GWOSC', 'ERDDAP', 'NSIDC',
]);

/** Brands and identifiers that legitimately begin a sentence in lowercase. */
export const LOWERCASE_SENTENCE_OK = new Set([
  'iphone', 'ipad', 'ipados', 'ios', 'macos', 'ebay', 'openai', 'gpt', 'o1',
  'o3', 'o4', 'e', 'x', 'llama', 'deepseek', 'vLLM'.toLowerCase(), 'nano',
]);

/**
 * Abbreviations whose trailing period does NOT end a sentence. Without these,
 * "paged at 3 a.m. because someone…" reads as a sentence starting lowercase —
 * a false positive straight out of the live corpus.
 */
export const ABBREVIATIONS = new Set([
  'a.m', 'p.m', 'inc', 'llc', 'ltd', 'co', 'corp', 'vs', 'etc', 'e.g', 'i.e',
  'no', 'dr', 'mr', 'mrs', 'ms', 'prof', 'fig', 'approx', 'est', 'al', 'st',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
  'u.s', 'u.k', 'q1', 'q2', 'q3', 'q4',
]);

/* ── Text helpers ────────────────────────────────────────────────────────── */

const MIN_NEAR_MISS_LEN = 7;

/** Exactly one substitution, insertion, or deletion apart. */
export function isOneEdit(a, b) {
  if (a === b) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1) return false;
  let i = 0;
  let j = 0;
  let slack = 1;
  while (i < short.length && j < long.length) {
    if (short[i] === long[j]) { i++; j++; continue; }
    if (!slack) return false;
    slack = 0;
    if (short.length === long.length) { i++; j++; } else { j++; }
  }
  return true;
}

/**
 * Spell-checkable segments.
 *
 * Tokens KEEP digits so a version identifier stays one token, hyphenated
 * compounds are then split, and any segment carrying a digit is dropped.
 * Product identifiers are not dictionary words, and the first version of this
 * tokenizer — letters only, hyphens collapsed — manufactured two false
 * positives on the live corpus by joining across the hyphen: "DeepSeek-V3"
 * became "deepseekv" (one edit from "deepseek") and "200B-parameter" became
 * "bparameter" (one edit from "parameter"). Neither is a typo.
 */
const segments = (text) => (String(text).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || [])
  .flatMap((token) => token.split(/[-–—]/))
  .filter((segment) => segment && /[A-Za-z]/.test(segment) && !/\d/.test(segment));
/** Bare comparison form: lowercase, apostrophes/possessives dropped. */
const bare = (word) => String(word).toLowerCase().replace(/['’]s$/, '').replace(/['’-]/g, '');

const allowed = (word) => {
  const w = bare(word);
  if (!w) return true;
  if (ALLOWLIST.has(w)) return true;
  // Plurals/possessives of allowlisted terms.
  if (w.endsWith('s') && ALLOWLIST.has(w.slice(0, -1))) return true;
  if (w.endsWith('es') && ALLOWLIST.has(w.slice(0, -2))) return true;
  return false;
};

/**
 * Split prose into sentences without treating abbreviations, initials, or
 * decimals as terminators.
 */
export function sentences(text) {
  const out = [];
  const src = String(text);
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    if (!'.!?'.includes(src[i])) continue;
    const next = src.slice(i + 1);
    if (!/^["'”’)\]]*\s/.test(next) && i !== src.length - 1) continue;
    // A question/exclamation can belong to a quoted example inside a clause:
    // from 'what did I spend?' to 'why am I spending this?' Do not turn its
    // explicit lowercase connective into a new sentence. Require a matching
    // opening quote; ordinary lowercase sentences after questions still fail.
    if (src[i] !== '.') {
      const continuation = next.match(/^(["'”’])[^\S\r\n\u2028\u2029]+(?:and|or|but|to|than|because|while|before|after)\b/);
      if (continuation) {
        const opening = ({ '”': '“', '’': '‘' })[continuation[1]] || continuation[1];
        if (new RegExp('(?:^|[\\s([{])' + opening).test(src.slice(start, i))) continue;
      }
    }
    // A question can modify a terminal noun: the 'where are we?' part.
    // Bind the actual quote pair immediately after a determiner, rather than
    // accepting any earlier opener. Keep this separate from clause connectives:
    // "She asked 'Why?' part of ..." is still a lowercase sentence defect.
    if (src[i] === '?' && /^["'”’][^\S\r\n\u2028\u2029]+part\.(?=\s|$)/.test(next)) {
      const opening = ({ '”': '“', '’': '‘' })[next[0]] || next[0];
      const modifier = new RegExp('\\b(?:the|a|an)[^\\S\\r\\n\\u2028\\u2029]+'
        + opening + '[^"\'“”‘’\\r\\n\\u2028\\u2029]*$', 'i');
      if (modifier.test(src.slice(start, i))) continue;
    }
    if (src[i] === '.') {
      // An ellipsis is not a terminator. "It was just... there." is one
      // sentence; treating the last dot as an end made "there." read as a
      // sentence starting lowercase — a false positive from the live corpus.
      if (src[i - 1] === '.' || src[i + 1] === '.') continue;
      const before = src.slice(start, i);
      const lastToken = (before.match(/[A-Za-z][A-Za-z.]*$/) || [''])[0].toLowerCase();
      // Abbreviation, single initial, or a numeric decimal: not a sentence end.
      if (ABBREVIATIONS.has(lastToken) || /^[a-z]$/.test(lastToken) || /\d$/.test(before)) continue;
      // S363 — a period tucked inside a parenthetical that the clause CONTINUES
      // past in lowercase is an abbreviation, not a sentence end:
      //   "Josh Hawley (R-Mo.) launched an investigation into OpenAI"
      // `lastToken` stops at the hyphen and reads `mo`, so no vocabulary list
      // catches it, and the live 2026-09-20 corpus was reported as a reader-facing
      // copy defect for correct English. Structural rather than a word list, and
      // the same false-positive class as the ellipsis case above: a real sentence
      // does not end inside a parenthesis and resume lowercase outside it. A
      // parenthetical that IS a whole sentence still splits, because its
      // continuation is capitalised — "(This was late.) It shipped anyway."
      if (/^[)\]]+\s+[a-z]/.test(src.slice(i + 1))) continue;
    }
    let end = i + 1;
    while (end < src.length && /["'”’)\]]/.test(src[end])) end++;
    out.push(src.slice(start, end).trim());
    start = end;
  }
  const tail = src.slice(start).trim();
  if (tail) out.push(tail);
  return out.filter(Boolean);
}

/* ── Rules ───────────────────────────────────────────────────────────────── */

const RULES = [
  {
    id: 'misspelling',
    run(text) {
      const out = [];
      for (const word of segments(text)) {
        const w = bare(word);
        const fix = MISSPELLINGS.get(w);
        if (fix) out.push({ text: word, detail: `misspelling — did you mean "${fix}"?` });
      }
      return out;
    },
  },
  {
    id: 'near-miss-domain-term',
    run(text) {
      const out = [];
      const seen = new Set();
      for (const word of segments(text)) {
        const w = bare(word);
        if (w.length < MIN_NEAR_MISS_LEN || seen.has(w)) continue;
        if (allowed(word) || MISSPELLINGS.has(w)) continue;
        for (const term of DOMAIN_TERMS) {
          if (term.length < MIN_NEAR_MISS_LEN) continue;
          if (!isOneEdit(w, term)) continue;
          seen.add(w);
          out.push({ text: word, detail: `one edit from the domain term "${term}" but is not an allowed spelling` });
          break;
        }
      }
      return out;
    },
  },
  {
    id: 'doubled-word',
    run(text) {
      const out = [];
      // Tokenize whole compounds before comparing adjacent words. Apostrophes
      // join a word only when letters follow, so quotation marks cannot hide
      // duplicates while contractions remain a single word.
      const src = String(text);
      const words = [...src.matchAll(/[A-Za-z]+(?:[-\u2010\u2011'’][A-Za-z]+)*/g)];
      for (let i = 1; i < words.length; i++) {
        const previous = words[i - 1], current = words[i];
        const gap = src.slice(previous.index + previous[0].length, current.index);
        if (current[0].length < 2 || current[0].toLowerCase() !== previous[0].toLowerCase() || !/^\s+$/.test(gap)) continue;
        out.push({ text: src.slice(previous.index, current.index + current[0].length), detail: `the word "${previous[0]}" is repeated` });
      }
      return out;
    },
  },
  {
    id: 'unbalanced-delimiter',
    run(text) {
      const src = String(text);
      const out = [];
      const count = (ch) => src.split(ch).length - 1;
      const pairs = [['(', ')'], ['[', ']'], ['{', '}'], ['“', '”']];
      for (const [open, close] of pairs) {
        if (count(open) !== count(close)) {
          out.push({ text: `${open}${close}`, detail: `unbalanced ${open}${close} (${count(open)} open, ${count(close)} close)` });
        }
      }
      if (count('"') % 2 !== 0) out.push({ text: '"', detail: `odd number of straight double quotes (${count('"')})` });
      return out;
    },
  },
  {
    id: 'markdown-artifact',
    run(text) {
      const out = [];
      const patterns = [
        [/\*\*/, '** bold markers'],
        [/~~/, '~~ strikethrough markers'],
        [/`/, 'backtick'],
        [/\[[^\]\n]+\]\([^)\n]+\)/, 'markdown link'],
        [/(^|\n)\s*#{1,6}\s/, 'markdown heading'],
        [/(^|\n)\s*[-*+]\s/, 'markdown bullet'],
        [/\\n|\\t/, 'escaped whitespace literal'],
      ];
      for (const [re, label] of patterns) {
        const m = String(text).match(re);
        if (m) out.push({ text: m[0].replace(/\n/g, '\\n'), detail: `stray ${label}` });
      }
      return out;
    },
  },
  {
    id: 'double-space',
    run(text) {
      const m = String(text).match(/\S( {2,})\S/);
      return m ? [{ text: m[0], detail: 'double space between words' }] : [];
    },
  },
  {
    id: 'sentence-starts-lowercase',
    run(text) {
      const out = [];
      for (const sentence of sentences(text)) {
        const first = sentence.replace(/^["'“‘(\[]+/, '');
        if (!/^[a-z]/.test(first)) continue;
        const firstWord = bare((first.match(/^[A-Za-z][A-Za-z'’-]*/) || [''])[0]);
        if (LOWERCASE_SENTENCE_OK.has(firstWord)) continue;
        out.push({ text: sentence.slice(0, 60), detail: 'sentence starts with a lowercase letter' });
      }
      return out;
    },
  },
  {
    id: 'all-caps-run',
    run(text) {
      const out = [];
      // Discovery puts its catalog IDs in articles. Treat a complete ID as a
      // separator so its prefix cannot trigger or extend a run of acronyms.
      const prose = String(text).replace(/(?<![\w-])VS-ANOM-\d{4,}(?![\w-])/g, ' record ')
        // A database accession code (PRJNA1214983, SRR12345678.1) is an identifier, not a word.
        .replace(/(?<![\w-])[A-Z]{2,6}\d{5,}(?:\.\d+)?(?![\w-])/g, ' record ');
      const tokens = prose.match(/[A-Za-z][A-Za-z'’-]*/g) || [];
      // A single shouted word.
      for (const token of tokens) {
        const t = token.replace(/['’-]/g, '');
        if (t.length >= 5 && t === t.toUpperCase() && !ACRONYMS.has(t)) {
          out.push({ text: token, detail: 'ALL-CAPS word (shouting, or an unknown acronym)' });
        }
      }
      // A run of caps tokens, even when each one is a known acronym.
      let run = [];
      for (const token of tokens.concat([''])) {
        const t = token.replace(/['’-]/g, '');
        if (t.length >= 2 && t === t.toUpperCase() && /[A-Z]/.test(t)) { run.push(token); continue; }
        if (run.length >= 4) out.push({ text: run.join(' '), detail: `${run.length} consecutive ALL-CAPS words` });
        run = [];
      }
      return out;
    },
  },
  {
    id: 'ellipsis-truncated-quote',
    run(text) {
      const out = [];
      const src = String(text);
      const spans = [...src.matchAll(/“([^”]{1,400})”/g), ...src.matchAll(/"([^"]{1,400})"/g)];
      for (const span of spans) {
        if (/…|\.\.\./.test(span[1])) {
          out.push({ text: span[0].slice(0, 80), detail: 'quoted claim is elided with an ellipsis — quote it whole or paraphrase' });
        }
      }
      return out;
    },
  },
  {
    id: 'placeholder-text',
    run(text) {
      const out = [];
      // "A placeholder" is also ordinary editorial language. Require an
      // explicit publishing marker for that word: uppercase, brackets, or a
      // standalone field/label. Other established stub markers stay unchanged.
      const patterns = [
        /\b(TBD|TODO|FIXME|XXX|LOREM IPSUM|LOREM|DUMMY TEXT|INSERT [A-Z]+ HERE)\b/gi,
        /\bPLACEHOLDER\b/g,
        /[\[<{]\s*placeholder\s*[\]}>]/gi,
        /^\s*(?:[A-Za-z][A-Za-z ]{0,40}:\s*)?placeholder(?:\s+(?:text|copy|headline|title|description))?[.!]?\s*$/gim,
      ];
      for (const re of patterns) {
        let m;
        while ((m = re.exec(String(text)))) out.push({ text: m[0], detail: 'placeholder text left in published copy' });
      }
      return out;
    },
  },
];

export const RULE_IDS = RULES.map((r) => r.id);

/** Every reader-facing string on a story, with the field path a human can find. */
export function readerFacingFields(story) {
  const out = [];
  const push = (field, value) => {
    if (typeof value === 'string' && value.trim()) out.push({ field, text: value });
  };
  push('headline', story?.headline);
  push('hook', story?.hook);
  push('tldr', story?.tldr);
  push('memeLine.text', story?.memeLine?.text);
  (story?.stances || []).forEach((s, i) => push(`stances[${i}].position (${s?.personaId || '?'})`, s?.position));
  (story?.body || []).forEach((p, i) => push(`body[${i}].text`, p?.text));
  (story?.transcript || []).forEach((p, i) => push(`transcript[${i}].text (${p?.personaId || '?'})`, p?.text));
  return out;
}

/** Pure: one text blob → findings. */
export function checkText(text) {
  return RULES.flatMap((rule) => rule.run(text).map((f) => ({ rule: rule.id, ...f })));
}

/** Publisher navigation and promotions are never evidence for an article claim. */
export function sourceChromeReason(text) {
  const value = String(text || '');
  if (/\b\d{1,2}\s+hours?\s+ago\b.{0,130}\b(?:In Brief|Latest in AI)\b/i.test(value)) return 'related-story navigation';
  if (/\b(?:Get 50% off a second pass|TechCrunch Events View Bio)\b/i.test(value)) return 'publisher event promotion';
  return null;
}

/* CANON-056 first-use rule (S398). "SI" alone collides with Swarm Intelligence,
 * SI units and System Integration, so a story must expand it before it uses it
 * bare. Unlike the rules above this needs story ORDER — the headline renders
 * first, and the page <title> is built from it — so it runs per story, not per
 * text. Patterns mirror studio-ops check-si-terminology.mjs. */
const SI_EXPANSION_RE = /(Synthetic|Super)[ -]?Intelligence\s*\(SI\)/gi;
const BARE_SI_RE = /\bSI\b(?!\s*(units?|prefix(es)?|system of units|base units?|derived units?)\b)/g;

/** Pure: the first reader-facing field that uses bare SI before any expansion, or null. */
export function bareSiBeforeExpansion(story) {
  for (const { field, text } of readerFacingFields(story)) {
    const expansions = [...text.matchAll(SI_EXPANSION_RE)];
    const firstExpansion = expansions.length ? expansions[0].index : Infinity;
    const bare = [...text.matchAll(BARE_SI_RE)]
      .find((m) => !expansions.some((e) => m.index >= e.index && m.index < e.index + e[0].length));
    if (bare && bare.index < firstExpansion) return { field, text };
    if (expansions.length) return null;
  }
  return null;
}

/** Pure: one story → every defect the release would refuse. The author step runs this before art. */
export function copyDefects(story) {
  return evaluateCorpus([{ date: story?.date || '', stories: [story || {}] }]);
}

/** Pure: days → findings, each located by file + story + field. */
export function evaluateCorpus(days) {
  const findings = [];
  for (const day of days || []) {
    if (day?.simulated === true) continue;
    for (const story of day.stories || []) {
      for (const [index, fact] of (story.facts || []).entries()) {
        const reason = sourceChromeReason(fact?.text);
        if (reason) findings.push({
          file: `data/news-desk/days/${day.date}.json`,
          date: day.date,
          story: story.slug || '?',
          field: `facts[${index}].text`,
          rule: 'source-page-chrome',
          detail: `${reason} cannot be a cited fact`,
          text: fact.text,
        });
      }
      for (const { field, text } of readerFacingFields(story)) {
        for (const f of checkText(text)) {
          findings.push({
            file: `data/news-desk/days/${day.date}.json`,
            date: day.date,
            story: story.slug || '?',
            field,
            ...f,
          });
        }
      }
      const bareSi = bareSiBeforeExpansion(story);
      if (bareSi) findings.push({
        file: `data/news-desk/days/${day.date}.json`,
        date: day.date,
        story: story.slug || '?',
        field: bareSi.field,
        rule: 'bare-si',
        detail: 'SI used before "Super Intelligence (SI)" or "Synthetic Intelligence (SI)" in this story (CANON-056)',
        text: bareSi.text,
      });
    }
  }
  return findings;
}

function loadDays() {
  return fs.readdirSync(DAYS)
    .filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort()
    .map((n) => JSON.parse(fs.readFileSync(path.join(DAYS, n), 'utf8')));
}

/* ── Self-test ───────────────────────────────────────────────────────────── */

function selfTest() {
  const fires = (id, text) => checkText(text).some((f) => f.rule === id);
  const clean = (text) => checkText(text).length === 0;

  const cases = [
    ['related-story metadata is refused as a cited fact', () =>
      sourceChromeReason('Anthony Ha 11 hours ago Latest in AI In Brief Anthropic meets Trump Anthony Ha 10 hours ago') === 'related-story navigation'],
    ['publisher event promotion is refused as a cited fact', () =>
      sourceChromeReason('TechCrunch Events View Bio October 13. Get 50% off a second pass.') === 'publisher event promotion'],
    ['legitimate sourced prose survives the chrome rule', () =>
      sourceChromeReason('Axios first reported the meeting, and TechCrunch confirmed it with a source familiar with the plans.') === null],
    ['the corpus gate locates a bad fact in its original story', () => {
      const found = evaluateCorpus([{ date: '2026-09-28', stories: [{ slug: 'test-story', facts: [{ text: 'Anthony Ha 11 hours ago In Brief Another story' }] }] }]);
      return found.some((f) => f.rule === 'source-page-chrome' && f.field === 'facts[0].text' && f.story === 'test-story');
    }],
    // ── Each rule fires ──
    ['THE LIVE CASE: "biowepon" in a story hook is caught',
      () => fires('misspelling', 'Moonshot routed 300k requests, revealing a scaled biowepon misuse vector.')],
    ['THE NEXT ONE: an unknown mangling no wrong→right list contains is caught as a near-miss',
      () => fires('near-miss-domain-term', 'It revealed a scaled bioweapn misuse vector.')
        && !MISSPELLINGS.has('bioweapn')],
    ['a model version identifier is not mistaken for a misspelling',
      () => clean('DeepSeek-V3 and a 200B-parameter checkpoint both shipped this week.')],
    ['a brand written in its own all-caps house style passes',
      () => clean('NVIDIA and AMD both announced accelerators at the show.')],
    ['the live case is located in the hook field of the real story shape',
      () => {
        const found = evaluateCorpus([{
          date: '2026-09-12',
          stories: [{ slug: 'a-story', hook: 'A scaled biowepon misuse vector.' }],
        }]);
        return found.length === 1 && found[0].field === 'hook' && found[0].story === 'a-story'
          && found[0].file === 'data/news-desk/days/2026-09-12.json' && /bioweapon/.test(found[0].detail);
      }],
    ['a curated misspelling fires', () => fires('misspelling', 'They recieve the report.')],
    ['a curated misspelling names the correction',
      () => checkText('Paramaters grew.').some((f) => /did you mean "parameters"/.test(f.detail))],
    ['a doubled word fires', () => fires('doubled-word', 'The the model shipped.')],
    ['a compound followed by its last segment is not a doubled word',
      () => clean('That is a non-denial denial.')],
    ['repeating an entire compound still fires',
      () => fires('doubled-word', 'That is a non-denial non-denial.')],
    ['a later standalone duplicate after a compound still fires',
      () => fires('doubled-word', 'That is a non-denial denial denial.')],
    ['ordinary standalone duplicates remain rejected',
      () => fires('doubled-word', 'The statement was a denial denial.')],
    ['straight single-quoted duplicates remain rejected',
      () => fires('doubled-word', "'the the'")],
    ['single-quoted duplicates inside a sentence remain rejected',
      () => fires('doubled-word', "He called it 'the the model'.")],
    ['curly single-quoted duplicates remain rejected',
      () => fires('doubled-word', 'It was ‘the the’.')],
    ['repeated straight and curly contractions remain rejected',
      () => fires('doubled-word', "It can't can't work.") && fires('doubled-word', 'It can’t can’t work.')],
    ['typographic hyphens keep the complete compound boundary',
      () => clean('That is a non‑denial denial.') && fires('doubled-word', 'That is a non‑denial non‑denial.')],
    ['quoting a legitimate compound phrase does not make it a duplicate',
      () => clean("The ‘non-denial denial’ remained evasive.")],
    ['an unbalanced bracket fires', () => fires('unbalanced-delimiter', 'The lab (formerly a startup said no.')],
    ['an odd straight quote count fires', () => fires('unbalanced-delimiter', 'He said "we will not ship it.')],
    ['an unbalanced curly quote fires', () => fires('unbalanced-delimiter', 'He said “we will not ship it.')],
    ['markdown bold fires', () => fires('markdown-artifact', 'This is **important** context.')],
    ['a markdown link fires', () => fires('markdown-artifact', 'See [the report](https://example.com) for detail.')],
    ['a markdown heading fires', () => fires('markdown-artifact', '## The stakes\nIt matters.')],
    ['a double space fires', () => fires('double-space', 'The model  shipped today.')],
    ['a lowercase sentence start fires', () => fires('sentence-starts-lowercase', 'The model shipped. it was late.')],
    ['a quoted question can continue through to',
      () => clean("They will move from 'what did I spend?' to 'why am I spending this?'")],
    ['a quoted question can continue through and',
      () => clean("You stop asking 'how much did I spend?' and start asking 'where can I redirect this?'")],
    ['curly quoted questions can continue a clause',
      () => clean('They move from “what did I spend?” to “why am I spending this?”')],
    ['a quoted exclamation can continue a clause',
      () => clean('He heard "Stop!" and left.')],
    ['a genuine lowercase new sentence after a quotation still fires',
      () => fires('sentence-starts-lowercase', "She asked 'Why?' it failed anyway.")],
    ['an unquoted question does not gain a continuation exemption',
      () => fires('sentence-starts-lowercase', 'Why? and nobody answered.')],
    ['a capitalized sentence after a quoted question still splits',
      () => sentences("She asked 'Why?' And nobody answered.").length === 2],
    ['a later lowercase new sentence after a continued quotation still fires',
      () => fires('sentence-starts-lowercase', "She asked 'Why?' and listened. it failed anyway.")],
    ['a quoted question never joins a new lowercase paragraph',
      () => fires('sentence-starts-lowercase', "She asked 'Why?'\n\nand nobody answered.")],
    ['a quoted question never joins a Windows paragraph break',
      () => fires('sentence-starts-lowercase', "She asked 'Why?'\r\n\r\nand nobody answered.")],
    ['a quoted question never joins a Unicode paragraph separator',
      () => fires('sentence-starts-lowercase', "She asked 'Why?'\u2029and nobody answered.")],
    ['a determined quoted question modifies a terminal noun',
      () => JSON.stringify(sentences("The agent handles the 'where are we?' part. You handle the rest."))
          === JSON.stringify(["The agent handles the 'where are we?' part.", 'You handle the rest.'])
        && !fires('sentence-starts-lowercase', "The agent handles the 'where are we?' part. You handle the rest.")],
    ['a curly determined quoted question modifies a terminal noun',
      () => JSON.stringify(sentences('We handle the “where are we?” part. You decide.'))
          === JSON.stringify(['We handle the “where are we?” part.', 'You decide.'])
        && !fires('sentence-starts-lowercase', 'We handle the “where are we?” part. You decide.')],
    ['an independent determined quoted modifier passes',
      () => JSON.stringify(sentences('We finished a "what happens next?" part. It reads well.'))
          === JSON.stringify(['We finished a "what happens next?" part.', 'It reads well.'])
        && !fires('sentence-starts-lowercase', 'We finished a "what happens next?" part. It reads well.')],
    ['part of a new lowercase sentence remains rejected',
      () => fires('sentence-starts-lowercase', "She asked 'Why?' part of the answer was missing.")],
    ['a terminal part without an attributive determiner remains rejected',
      () => fires('sentence-starts-lowercase', "She asked 'Why?' part. It ended.")],
    ['a later lowercase sentence after the nominal modifier remains rejected',
      () => fires('sentence-starts-lowercase', "We handle the 'where are we?' part. it failed.")],
    ['a nominal modifier cannot cross a blank LF paragraph',
      () => fires('sentence-starts-lowercase', "We handle the 'where are we?'\n\npart. It ended.")],
    ['a nominal modifier cannot cross a blank CRLF paragraph',
      () => fires('sentence-starts-lowercase', "We handle the 'where are we?'\r\n\r\npart. It ended.")],
    ['a nominal modifier cannot cross a Unicode paragraph separator',
      () => fires('sentence-starts-lowercase', "We handle the 'where are we?'\u2029part. It ended.")],
    ['a nominal modifier cannot cross a Unicode line separator',
      () => fires('sentence-starts-lowercase', "We handle the 'where are we?'\u2028part. It ended.")],
    ['mismatched nominal quotation still exposes a lowercase sentence',
      () => fires('sentence-starts-lowercase', 'We handle the “where are we?\' part. It ended.')],
    ['an earlier unrelated quote does not match a nominal orphan closer',
      () => fires('sentence-starts-lowercase', "We read the 'draft' and asked where are we?' part. It ended.")],
    ['a nominal part-of continuation is not exempted even with a determiner',
      () => fires('sentence-starts-lowercase', "We read the 'draft?' part of it was missing.")],
    // S363 — regression guards for the parenthetical-abbreviation split. The first
    // is the live 2026-09-20 corpus sentence that was wrongly reported; the second
    // and third pin that the fix did not blunt the rule it was narrowing.
    ['a parenthetical abbreviation does not fire a lowercase start',
      () => clean('Josh Hawley (R-Mo.) launched an investigation into OpenAI on Sept. 9.')],
    ['a parenthetical whole sentence is not itself reported',
      () => clean('The model shipped. (This was late.) It broke anyway.')],
    // THE ACCEPTED BLIND SPOT, stated rather than hidden: a lowercase sentence
    // opening IMMEDIATELY after a closing parenthesis is now unreachable, because
    // nothing distinguishes "(R-Mo.) launched" from "(This was late.) it broke"
    // without reading the parenthetical's meaning. The rule still fires one word
    // later, so the defect is delayed, not lost — and a false positive on every
    // parenthesised abbreviation in the corpus was the larger cost.
    ['a lowercase start elsewhere in the same paragraph still fires',
      () => fires('sentence-starts-lowercase', 'The model shipped (R-Mo.) late. it broke anyway.')],
    ['a genuine lowercase start after a normal period still fires',
      () => fires('sentence-starts-lowercase', 'The audit closed cleanly. everything passed.')],
    ['a shouted word fires', () => fires('all-caps-run', 'This is ENORMOUS for the field.')],
    ['a run of caps words fires', () => fires('all-caps-run', 'The AI API GPU LLM stack is fragile.')],
    ['an elided quote fires', () => fires('ellipsis-truncated-quote', 'He said “we blocked it … eventually” in the report.')],
    ['an elided straight-quoted claim fires', () => fires('ellipsis-truncated-quote', 'He said "we blocked it ... eventually" today.')],
    ['placeholder text fires', () => fires('placeholder-text', 'Impact: TBD before publication.')],
    ['lorem ipsum fires', () => fires('placeholder-text', 'Lorem ipsum dolor sit amet.')],
    ['placeholder as an ordinary editorial noun passes',
      () => clean('That is not a measurement. It is a placeholder until evidence arrives.')],
    ['an uppercase placeholder publishing token still fires',
      () => fires('placeholder-text', 'Summary: PLACEHOLDER before publication.')],
    ['a bracketed placeholder stub still fires',
      () => fires('placeholder-text', '[placeholder]')],
    ['a standalone lowercase placeholder field still fires',
      () => fires('placeholder-text', 'placeholder')],
    ['a labelled lowercase placeholder field still fires',
      () => fires('placeholder-text', 'Impact: placeholder')],
    ['standalone placeholder copy remains a publishing stub',
      () => fires('placeholder-text', 'Placeholder text')],
    ['the named publisher is accepted without accepting arbitrary shouting',
      () => clean('WIRED reported the agency response.') && fires('all-caps-run', 'The response was MISLEADING.')],
    ['the upstream editorial wording survives without changing its meaning',
      () => clean('The DOD spokesperson told WIRED that the department does not comment. This is standard non-denial denial. It is a placeholder until a confirmed report arrives.')],

    // ── Negative controls: legitimate tech vocabulary must pass ──
    ['real model and company names pass',
      () => clean('Anthropic, OpenAI, Nvidia, DeepSeek, Cloudflare, Supabase, Gemini, Claude Opus and Moonshot all shipped.')],
    ['Hugging Face and hyphenated products pass',
      () => clean('Hugging Face mirrored the weights, and GPT-5 class models followed.')],
    ['the official hyphenated K-EXAONE model brand passes',
      () => clean('LG opened K-EXAONE-2.5 API access.')],
    ['a near-name does not inherit the model-brand exception',
      () => fires('all-caps-run', 'LG opened K-EXAONEX-2.5 API access.')],
    ['a complete Discovery catalog ID passes in copy',
      () => clean('The catalog records the Serpens Anchor (VS-ANOM-0002).')],
    ['a Discovery catalog ID breaks a run of acronyms',
      () => !fires('all-caps-run', 'NASA MIT VS-ANOM-12345 IEEE ACM.')],
    ['the SIMBAD database name is not shouting; a shouted word beside it still fires',
      () => clean('The object has no match in SIMBAD within two arcseconds.') && fires('all-caps-run', 'SIMBAD shows NOTHING there.')],
    ['a database accession code is an identifier; the same letters alone still fire',
      () => clean('The runs were submitted by the university (PRJNA1214983, 2025-05-11).') && fires('all-caps-run', 'The runs were filed under PRJNA there.')],
    ['a shouted word with a year or a short number attached still fires',
      () => fires('all-caps-run', 'This is HUGELY2026 for the field.') && fires('all-caps-run', 'It is MASSIVE12345 news.')],
    ['named surveys and data services in the Discovery catalog pass; shouting beside them fires',
      () => clean('ATLAS and ASAS-SN saw nothing, and KAGRA was offline.') && fires('all-caps-run', 'ATLAS saw NOTHING.')],
    ['a short catalog-like prefix does not bypass the all-caps rule',
      () => fires('all-caps-run', 'An editor pasted VS-ANOM-22.')],
    ['a catalog-like compound does not bypass the all-caps rule',
      () => fires('all-caps-run', 'An editor pasted VS-ANOM-0002-UNKNOWN.')],
    ['dense jargon passes',
      () => clean('Inference throughput, latency, parameters, quantization and embeddings all improved on the benchmark.')],
    ['acronyms in normal prose pass',
      () => clean('The GPU cluster exposed an RDMA fabric through a private API.')],
    ['a short caps run of real acronyms passes',
      () => clean('The AI API layer held under load.')],
    ['possessives and curly apostrophes pass',
      () => clean('Anthropic’s Opus model answered Moonshot’s relayed requests.')],
    ['THE ABBREVIATION TRAP: "3 a.m. because" is not a lowercase sentence start',
      () => clean('I was paged at 3 a.m. because the logs were split across three dashboards.')],
    ['decimals and figures do not split sentences',
      () => clean('Revenue hit 1.5 billion dollars in the quarter and kept climbing.')],
    ['Inc./U.S. abbreviations do not split sentences',
      () => clean('The filing named Example Inc. and the U.S. regulator as parties to the dispute.')],
    ['"reference" is not mistaken for "inference"',
      () => clean('The paper included a reference to the original architecture.')],
    ['balanced quotes and parentheses pass',
      () => clean('He said “we blocked it” (after four hours) in a written statement.')],
    ['a whole quoted sentence with no elision passes',
      () => clean('She said “the model refused the request outright” in the report.')],
    ['an ellipsis outside a quote is left alone',
      () => clean('The pattern repeated again … and the team finally saw it.')],
    ['THE ELLIPSIS TRAP (live corpus): "It was just... there." is one sentence, not a lowercase start',
      () => clean('It wasn’t even a complex attack. It was just... there. We spent six months patching it.')],
    ['the real 2026-09-12 story shape passes once the typo is corrected',
      () => evaluateCorpus([{
        date: '2026-09-12',
        stories: [{
          slug: 'anthropic-says-it-blocked-potential-ai-bioweapon-misuse',
          headline: 'Anthropic Blocks AI Bioweapon Misuse via Moonshot Relay',
          hook: 'Moonshot routed 300k requests to Anthropic’s Opus in ten days, revealing a scaled bioweapon misuse vector.',
          memeLine: { text: 'We blocked the bioweapon; now we’re arguing about who paid for the server rack.' },
          stances: [{ personaId: 'vera', position: 'The scale of this abuse proves that defense is about infrastructure resilience.' }],
        }],
      }]).length === 0],
    // ── CANON-056 bare-si (S398): the live 2026-10-04 headline opened with bare SI ──
    ['THE LIVE CASE: a headline that opens with bare SI is caught in the headline field',
      () => {
        const found = evaluateCorpus([{ date: '2026-10-04', stories: [{
          slug: 'ai-vs-si',
          headline: 'AI vs. SI: What the Super Intelligence Rename Means for Businesses and Builders',
          hook: 'Federal paperwork now says Super Intelligence (SI).',
        }] }]);
        return found.length === 1 && found[0].rule === 'bare-si' && found[0].field === 'headline';
      }],
    ['an expanded headline passes, and later bare SI follows it',
      () => bareSiBeforeExpansion({
        headline: 'AI vs. Super Intelligence (SI): What the Rename Means',
        hook: 'Your contracts say AI; the agency form says SI.',
      }) === null],
    ['an expansion in the hook licenses SI in the tldr',
      () => bareSiBeforeExpansion({ headline: 'The Rename Arrives', hook: 'Agencies now say Synthetic Intelligence (SI).', tldr: 'SI is the new word.' }) === null],
    ['SI units are not the SI acronym', () => bareSiBeforeExpansion({ headline: 'Lab Reports Results in SI units' }) === null],
    ['lowercase "si" is not the acronym', () => bareSiBeforeExpansion({ headline: 'Sí, si, the band returns' }) === null],
    ['simulated days are exempt',
      () => evaluateCorpus([{ date: '2026-01-01', simulated: true, stories: [{ slug: 's', hook: 'A biowepon.' }] }]).length === 0],

    // ── Helper properties ──
    ['isOneEdit sees a deletion, substitution and insertion',
      () => isOneEdit('biowepon', 'bioweapon') && isOneEdit('nvidea', 'nvidia') && isOneEdit('bioweapons', 'bioweapon')],
    ['isOneEdit rejects identity and distance ≥2',
      () => !isOneEdit('bioweapon', 'bioweapon') && !isOneEdit('biowepn', 'bioweapon')],
    ['every rule is reachable from the rule table',
      () => RULE_IDS.length === 10 && new Set(RULE_IDS).size === 10],
  ];

  let failed = 0;
  for (const [name, fn] of cases) {
    let pass = false;
    try { pass = fn() === true; } catch { pass = false; }
    if (!pass) failed++;
    console.log(`  ${pass ? 'ok' : 'FAIL'} ${name}`);
  }
  console.log(`check-news-copy-quality --self-test: ${cases.length - failed}/${cases.length} passed`);
  process.exit(failed ? 1 : 0);
}

/* ── Entry ───────────────────────────────────────────────────────────────── */

function main() {
  if (process.argv.includes('--self-test')) return selfTest();
  const findings = evaluateCorpus(loadDays());
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ ok: findings.length === 0, findings }, null, 2));
    process.exit(findings.length ? 1 : 0);
  }
  if (!findings.length) {
    console.log('check-news-copy-quality: ok — no copy defects in reader-facing Desk prose');
    return;
  }
  console.error('✗ check-news-copy-quality: reader-facing copy defects in the published corpus:');
  for (const f of findings) {
    console.error(`    ${f.file} · ${f.story} · ${f.field}`);
    console.error(`      [${f.rule}] ${f.detail}`);
    console.error(`      → ${JSON.stringify(f.text)}`);
  }
  console.error('  Fix the corpus in data/news-desk/days/, then regenerate the derived surfaces.');
  process.exit(1);
}

// The author step and the Discovery record chooser import these rules, so only a direct run may
// scan the corpus. The file name is compared, not the whole path: Windows can start this script
// with a different spelling of the folder, and a missed match here would skip the gate silently.
if (path.basename(process.argv[1] || '') === 'check-news-copy-quality.mjs') main();
