#!/usr/bin/env node
/**
 * build-public-ecosystem — public-safe Oracle rich-layer feed.
 *
 * Founder decision (S193): the Oracle's rich panels may show ALL EXTERNAL
 * (public) projects, with NO proprietary internal-only data. This derives a
 * sanitized `api/ecosystem-state.json` from the local, gitignored
 * `ignis/output/ecosystem-state.json` (which aggregates every sibling repo,
 * sealed projects included) by:
 *   - keeping only public-audience projects (drops audience=internal + VAULTED/sealed)
 *   - dropping internal-only fields (blockers, blockerCount, stagingUrl, internal links)
 *   - running the voice firewall over currentFocus / nextMilestone / voice / studioVoice
 *     (the same Studio-OS-jargon scrub used for Ask IGNIS — [[feedback_voice_leak_patrol]])
 *
 * The Oracle (oracle/index.html + assets/oracle-extra.js) falls back to this
 * deployed feed so the cognition hero + ecosystem panels light up on prod,
 * where the local /ignis/output/* feed 404s.
 *
 * Modes:
 *   (default)     regenerate api/ecosystem-state.json from the local source.
 *                 If the local source is ABSENT (CI), warn + exit 0 — never
 *                 clobber the committed artifact from a missing input.
 *   --check       validate the COMMITTED artifact's structure + public-safety
 *                 (no internal/sealed projects, no jargon leak). Reads only the
 *                 committed file, so it is deterministic in CI where the volatile
 *                 source is absent ([[feedback_check_gate_volatile_input_drift]]).
 *   --self-test   unit-check the filter + sanitizer.
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { composeReading, readFreshSignals, normalizeHealth, checkReadings } from './lib/public-ignis-reading.mjs';
import { isExcludedProject } from './lib/storefront-contract.mjs';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LEGACY_SRC = path.join(ROOT, 'ignis', 'output', 'ecosystem-state.json');
// S422: Studio Ops stopped mirroring into this repo's ignis/output/ (owner boundary), so the
// legacy mirror froze on 2026-10-27 and every public IGNIS card went stale. The live source is
// Studio Ops' own portfolio/ECOSYSTEM_STATE.json, read here (never written). Newest wins.
const OPS_ROOT = path.resolve(ROOT, '..', 'vaultspark-studio-ops');
const OPS_SRC = path.join(OPS_ROOT, 'portfolio', 'ECOSYSTEM_STATE.json');
const REGISTRY = path.join(OPS_ROOT, 'portfolio', 'PROJECT_REGISTRY.json');
function pickSource() {
  const read = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
  const candidates = [OPS_SRC, LEGACY_SRC].map((p) => ({ p, j: read(p) })).filter((c) => c.j && Array.isArray(c.j.projects));
  candidates.sort((a, b) => String(b.j.generatedAt || '').localeCompare(String(a.j.generatedAt || '')));
  return candidates[0] || null;
}
const OUT = path.join(ROOT, 'api', 'ecosystem-state.json');

const CHECK = process.argv.includes('--check');
const SELFTEST = process.argv.includes('--self-test');

// ── Voice firewall (same class as build-ignis-search-index) ───────────────────
const FORBIDDEN = [
  [/\bS\d{2,3}\b/gi, ''],
  [/\bsession\s+\d+\b/gi, ''],
  [/\bgoal[\s-]*chain\b/gi, ''],
  [/\/(start|audit|implement|closeout|go)\b/gi, ''],
  [/\bbuild:check\b/gi, 'automated checks'],
  [/\bproof surface\b/gi, 'public proof pages'],
  [/\bharden(?:ed|ing)?\s+its\s+honesty\b/gi, ''],
  [/\b\d+\s+shipped\b/gi, ''],
  [/\bdeferred[\s-]*(?:with[\s-]*evidence)?\b/gi, ''],
  [/\bgates?\s+green\b/gi, ''],
  [/\bself[\s-]*tests?\b/gi, ''],
  [/\b[0-9a-f]{7,40}\b/g, ''],
  [/[#>]+/g, ' '],
];
function sanitize(s) {
  let out = String(s || '');
  for (const [re, rep] of FORBIDDEN) out = out.replace(re, rep);
  return out.replace(/\s+([.,;:])/g, '$1').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
}

const LEAK = /\bS\d{2,3}\b|goal[\s-]*chain|\/(start|audit|implement|closeout)\b|\bdeferred\b|\d+\s+shipped|proof surface|build:check/i;

// A project is public/external iff its audience starts with "public" and it is
// not sealed/VAULTED. Everything else is internal-only and is dropped.
function isPublic(p) {
  const aud = String(p.audience || '').toLowerCase();
  const status = String(p.vaultStatus || '').toLowerCase();
  if (status === 'vaulted' || p.sealed || isExcludedProject(p)) return false;
  return aud.startsWith('public');
}

// Public per-project COPY comes from the curated public catalog note (already
// public-voice), NOT the internal ecosystem-state currentFocus/voice (those are
// raw multi-paragraph sprint brain-dumps — proprietary internal-only per the S193
// founder decision). The ecosystem-state contributes scores/health/structure only.
// agent-geo-layer-v2 (L1): api/public-intelligence.json is the canonical facts
// source. For a project in the public catalog its name, vault status and
// deployed URL win over the aggregated sibling row, so every corpus derived from
// this artifact (llms-full shards, agents.json) agrees with it by construction —
// check-grounding-coherence fails if any of them drift. Registry slugs that
// differ from the catalog id are aliased.
export const PI_ALIAS = Object.freeze({ 'franchise-architect-football': 'football-gm' });
const isVoidfallCompanionStagingUrl = (url) => URL.parse(url)?.hostname === 'staging.voidfall-companion.pages.dev';

function sanitizeProject(p, publicNote, catalogEntry = null) {
  const c = catalogEntry || {};
  return {
    slug: p.slug,
    name: c.name || p.name,
    type: p.type,
    medium: p.medium,
    vaultStatus: c.status ? String(c.status).toLowerCase() : p.vaultStatus,
    // Enum only: upstream rows have carried free text here (a test-run log line), which this
    // file would otherwise have republished verbatim.
    health: normalizeHealth(p.health),
    liveUrl: [c.deployedUrl, p.liveUrl, p.runtimeUrl].find(url => url && !isVoidfallCompanionStagingUrl(url)) || null,
    // public curated copy only; truncated + jargon-scrubbed as a safety net.
    currentFocus: sanitize(publicNote).slice(0, 240),
    nextMilestone: '',
    ignisScore: p.ignisScore ?? null,
    ignisGrade: p.ignisGrade ?? null,
    voice: '',
    // internal-only fields intentionally dropped: blockers, blockerCount,
    // stagingUrl, internal links, raw currentFocus/voice. blockerCount zeroed.
    blockerCount: 0,
    // WORK-RECENCY FIELDS ARE DELIBERATELY NOT EMITTED (CANON-028 Founder
    // Identity Privacy). The upstream row carries `lastUpdated` (day precision)
    // and `staleDays`; both are derived from PROJECT_STATUS.lastUpdated, which is
    // stamped at closeout — so publishing either tells the whole internet which
    // days a private individual was at their desk, per project. That is the same
    // disclosure as the removed live founder-presence pill, rendered a day late.
    // Do NOT reintroduce them, and do NOT reintroduce a softened derivative
    // ("recently active", "freshness", a stale/dormant badge): the claim is the
    // leak, not the wording. `tests/founder-presence-absent.unit.spec.js` fails
    // if any row in the published artifact carries them again.
    //
    // KEPT, because none of these encode WHEN work happened: vaultStatus + health
    // (health is not time-derived — the published artifact holds green rows that
    // are 120 days stale and yellow rows stamped today), ignisScore/ignisGrade
    // (quality scores; `ignisLastComputed` is dropped), liveUrl, curated
    // currentFocus copy, and the studio-level counts.
  };
}
/* Row keys that republish founder work recency. Shared by the sanitizer's
   self-test and --check so the producer and the gate police one list. */
const RECENCY_KEYS = ['lastUpdated', 'staleDays', 'ignisLastComputed', 'lastActivityAt', 'lastCommitAt', 'updatedAt'];

function build(srcJson, publicCatalog, readingCtx = {}) {
  const byId = new Map((publicCatalog || []).filter((c) => !isExcludedProject(c)).map((c) => [c.id, c]));
  const catalogFor = (slug) => byId.get(PI_ALIAS[slug] || slug) || null;
  const publicProjects = (srcJson.projects || []).filter(isPublic)
    .map((p) => sanitizeProject(p, (catalogFor(p.slug) || {}).note || '', catalogFor(p.slug)))
    .filter((p) => String(p.vaultStatus || '').toLowerCase() !== 'vaulted');
  // Public IGNIS reading per project (S422). Rank is among public projects with a score.
  const ranked = publicProjects.filter((p) => Number(p.ignisScore) > 0).sort((a, b) => b.ignisScore - a.ignisScore);
  const prev = readingCtx.prevScores || new Map();
  const prevRanked = publicProjects.map((p) => p.slug).filter((slug) => Number(prev.get(slug)) > 0)
    .sort((a, b) => prev.get(b) - prev.get(a));
  for (const p of publicProjects) {
    const rank = ranked.indexOf(p) + 1;
    // A repository name is not a public name: inside the reading the site is "The VaultSpark
    // Studios website". The row's own name is left alone (other corpora match on it).
    const spoken = /\.github\.io$/i.test(p.name || '') ? { ...p, name: 'The VaultSpark Studios website' } : p;
    p.voice = sanitize(composeReading(spoken, {
      prevScore: prev.get(p.slug),
      prevRank: prevRanked.indexOf(p.slug) + 1 || null,
      rank: rank || null,
      total: ranked.length,
      signals: readingCtx.signalsFor ? readingCtx.signalsFor(p.slug) : null,
    }));
  }
  const agg = srcJson.ignisAggregate || null;
  const publicAgg = agg ? {
    currentStudioScore: agg.currentStudioScore ?? null,
    previousScore: agg.previousScore ?? null,
    trend: agg.trend || 'flat',
    studioCognitionTier: agg.studioCognitionTier || 'forge',
    sessionsRecorded: agg.sessionsRecorded ?? 0,
    studioVoice: sanitize(agg.studioVoice).slice(0, 200),
  } : null;
  return {
    schemaVersion: '1.0',
    generatedAt: srcJson.generatedAt || null,   // deterministic: track the source, not wall-clock
    generatedBy: 'scripts/build-public-ecosystem.mjs',
    publicSafe: true,
    audience: 'public-only (external projects; internal + sealed excluded per S193 founder decision)',
    studioTotals: {
      publicProjects: publicProjects.length,
      green: publicProjects.filter((p) => p.health === 'green').length,
      yellow: publicProjects.filter((p) => p.health === 'yellow').length,
    },
    ignisAggregate: publicAgg,
    projects: publicProjects,
  };
}

// ── Self-test (also run at the top of --check so build:check needs one segment
//    only — the cmd.exe 8191 limit is near. [[feedback_buildcheck_cmdexe_length_limit]]) ──
function runSelfTest() {
  let pass = 0, fail = 0;
  const t = (name, cond) => { if (cond) { pass++; } else { fail++; console.error('  ✘ ' + name); } };
  t('drops VAULTED', !isPublic({ audience: 'public-live', vaultStatus: 'VAULTED' }));
  t('drops internal audience', !isPublic({ audience: 'internal', vaultStatus: 'sparked' }));
  t('keeps public-live', isPublic({ audience: 'public-live', vaultStatus: 'sparked' }));
  t('keeps public-forge', isPublic({ audience: 'public-forge', vaultStatus: 'forge' }));
  t('drops sealed flag', !isPublic({ audience: 'public-live', sealed: true }));
  t('sanitize strips session jargon', !LEAK.test(sanitize('S191 goal-chain (/start -> /audit): 4 shipped')));
  t('sanitize keeps real prose', sanitize('Playable now. Live multiplayer chaos.') === 'Playable now. Live multiplayer chaos.');
  const sample = build({ generatedAt: '2026-06-12T00:00:00Z', ignisAggregate: { currentStudioScore: 100, studioVoice: 'S191 shipped 4' }, projects: [
    { slug: 'a', name: 'A', audience: 'public-live', vaultStatus: 'sparked', currentFocus: 'S191 goal-chain work', blockerCount: 5 },
    { slug: 'b', name: 'B', audience: 'internal', vaultStatus: 'sparked' },
  ] }, [{ id: 'a', note: 'Playable now. Live multiplayer chaos.' }]);
  t('build uses public catalog note', sample.projects[0].currentFocus === 'Playable now. Live multiplayer chaos.');
  const canon = build({ projects: [
    { slug: 'franchise-architect-football', name: 'Franchise Architect: Football', audience: 'public-live', vaultStatus: 'forge', liveUrl: 'https://old.example' },
    { slug: 'gone', name: 'Gone', audience: 'public-live', vaultStatus: 'forge' },
  ] }, [
    { id: 'football-gm', name: 'Franchise Architect', status: 'SPARKED', deployedUrl: 'https://new.example/', note: 'Beta.' },
    { id: 'gone', name: 'Gone', status: 'VAULTED' },
  ]);
  t('catalog name/status/deployedUrl win over the sibling row (aliased slug)', canon.projects[0].name === 'Franchise Architect' && canon.projects[0].vaultStatus === 'sparked' && canon.projects[0].liveUrl === 'https://new.example/');
  const staging = 'https://STAGING.voidfall-companion.pages.dev/ping';
  const companion = { slug: 'voidfall-companion', vaultStatus: 'forge', liveUrl: staging, runtimeUrl: staging };
  t('a testing origin never advertises a live companion', sanitizeProject(companion, '', { deployedUrl: staging }).liveUrl === null);
  t('a real runtime URL remains eligible after a staging URL is withheld', sanitizeProject({ ...companion, runtimeUrl: 'https://companion.example/' }, '').liveUrl === 'https://companion.example/');
  t('a project the catalog vaults never leaks', !canon.projects.some((p) => p.slug === 'gone'));
  t('build replaces internal voice with a public reading', !!sample.projects[0].voice && !sample.projects[0].voice.includes('S191') && checkReadings(sample.projects).length === 0);
  t('build normalizes free-text health', build({ projects: [{ slug: 'h', name: 'H', audience: 'public-live', vaultStatus: 'forge', health: 'S356: 3,377 tests' }] }, []).projects[0].health === null);
  const two = build({ projects: [
    { slug: 'x', name: 'X', audience: 'public-live', vaultStatus: 'forge', health: 'green', ignisScore: 40000 },
    { slug: 'y', name: 'Y', audience: 'public-live', vaultStatus: 'forge', health: 'green', ignisScore: 41000 },
  ] }, []);
  t('readings differ between projects', two.projects[0].voice !== two.projects[1].voice);
  t('a forge project never reads as live', !/\blive\b/i.test(two.projects[0].voice));
  t('build keeps only public', sample.projects.length === 1 && sample.projects[0].slug === 'a');
  t('build zeroes blockerCount', sample.projects[0].blockerCount === 0);
  // CANON-028: the sanitizer must strip every work-recency field even when the
  // upstream row carries them (it does — the IGNIS aggregate stamps both).
  const recencySample = build({ projects: [{
    slug: 'r', name: 'R', audience: 'public-live', vaultStatus: 'sparked',
    lastUpdated: '2026-09-14', staleDays: 0, ignisLastComputed: '2026-09-14T00:00:00Z',
  }] }, []);
  for (const key of RECENCY_KEYS) {
    t(`build drops work-recency field ${key}`,
      !Object.prototype.hasOwnProperty.call(recencySample.projects[0], key));
  }
  t('build keeps non-timing structure alongside', recencySample.projects[0].vaultStatus === 'sparked');
  t('build sanitizes focus', !LEAK.test(sample.projects[0].currentFocus));
  t('build sanitizes studioVoice', !LEAK.test(sample.ignisAggregate.studioVoice));
  console.log(`build-public-ecosystem --self-test: ${pass} passed, ${fail} failed`);
  return fail;
}

if (SELFTEST) {
  process.exit(runSelfTest() ? 1 : 0);
}

// ── Check (committed artifact only — deterministic in CI) ──────────────────────
if (CHECK) {
  if (runSelfTest()) process.exit(1);
  if (!fs.existsSync(OUT)) {
    console.error('build-public-ecosystem --check: api/ecosystem-state.json is missing');
    process.exit(1);
  }
  let art;
  try { art = JSON.parse(fs.readFileSync(OUT, 'utf8')); }
  catch { console.error('build-public-ecosystem --check: api/ecosystem-state.json is not valid JSON'); process.exit(1); }
  const errs = [];
  if (!art.publicSafe) errs.push('publicSafe flag missing/false');
  if (!Array.isArray(art.projects)) errs.push('projects[] missing');
  if (Object.keys(art.rankBaseline?.scores || {}).some(isExcludedProject)) errs.push('withheld project in historical scores');
  for (const p of art.projects || []) {
    if (isExcludedProject(p)) errs.push('withheld project in public feed');
    if (String(p.vaultStatus || '').toLowerCase() === 'vaulted') errs.push(`sealed/VAULTED project leaked: ${p.slug}`);
    if (p.blockerCount) errs.push(`internal blockerCount leaked: ${p.slug}`);
    if ('blockers' in p || 'stagingUrl' in p) errs.push(`internal field leaked: ${p.slug}`);
    if (isVoidfallCompanionStagingUrl(p.liveUrl)) errs.push(`staging origin used as live URL: ${p.slug}`);
    for (const key of RECENCY_KEYS) {
      if (Object.prototype.hasOwnProperty.call(p, key)) {
        errs.push(`founder work-recency field republished (CANON-028): ${p.slug}.${key}`);
      }
    }
    if (LEAK.test(p.currentFocus || '') || LEAK.test(p.voice || '') || LEAK.test(p.nextMilestone || '')) errs.push(`voice-leak in ${p.slug}`);
  }
  errs.push(...checkReadings(art.projects || []));
  const ageDays = art.generatedAt ? (Date.now() - Date.parse(art.generatedAt)) / 86400000 : Infinity;
  if (ageDays > 14) console.warn(`build-public-ecosystem --check: WARNING feed is ${Math.round(ageDays)} days old; run node scripts/build-public-ecosystem.mjs in a checkout beside vaultspark-studio-ops`);
  if (art.ignisAggregate && LEAK.test(art.ignisAggregate.studioVoice || '')) errs.push('voice-leak in studioVoice');
  if (errs.length) {
    console.error('build-public-ecosystem --check FAILED:');
    errs.forEach((e) => console.error('  - ' + e));
    process.exit(1);
  }
  console.log(`build-public-ecosystem --check: ok (${art.projects.length} public projects, no internal leak)`);
  process.exit(0);
}

// ── Default: regenerate from local source (skip gracefully if absent) ─────────
const source = pickSource();
if (!source) {
  console.log('build-public-ecosystem: no local ecosystem source (CI) — keeping committed artifact, skipping regen');
  process.exit(0);
}
const srcJson = { ...source.j };
// The newest project list can come from a source whose studio aggregate is empty (Studio Ops'
// portfolio copy carries projects only). Keep the public cognition score from whichever source has
// one, so the Oracle fallback never loses it (check-intelligence-hydration).
if (typeof srcJson.ignisAggregate?.currentStudioScore !== 'number') {
  for (const p of [OPS_SRC, LEGACY_SRC]) {
    try {
      const agg = JSON.parse(fs.readFileSync(p, 'utf8')).ignisAggregate;
      if (typeof agg?.currentStudioScore === 'number') { srcJson.ignisAggregate = agg; break; }
    } catch { /* source absent */ }
  }
}
// Rank movement compares against the PREVIOUS source generation. A rebuild from the same source keeps
// that baseline (stored in the artifact), so rerunning the build never resets every reading to 'held'.
let existing = null;
try { existing = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* first build */ }
const scoresOf = (art) => Object.fromEntries((art?.projects || []).map((p) => [p.slug, p.ignisScore]));
const rankBaseline = existing && existing.generatedAt === srcJson.generatedAt && existing.rankBaseline?.scores
  ? existing.rankBaseline
  : (existing ? { generatedAt: existing.generatedAt || null, scores: scoresOf(existing) } : null);
// A historical score key is a public listing, too, even on a same-generation rebuild.
const prevScores = new Map(Object.entries(rankBaseline?.scores || {}).filter(([slug]) => !isExcludedProject(slug)));
let dirs = new Map();
try { dirs = new Map((JSON.parse(fs.readFileSync(REGISTRY, 'utf8')).projects || []).map((p) => [p.slug, p.localPath ? path.resolve(OPS_ROOT, '..', path.basename(String(p.localPath).replace(/\\/g, '/'))) : null])); } catch { /* none */ }
let publicCatalog = [];
try { publicCatalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'api', 'public-intelligence.json'), 'utf8')).catalog || []; } catch { /* none */ }
const artifact = build(srcJson, publicCatalog, { prevScores, signalsFor: (slug) => readFreshSignals(dirs.get(slug)) });
if (rankBaseline) artifact.rankBaseline = { ...rankBaseline, scores: Object.fromEntries(prevScores) };
fs.writeFileSync(OUT, JSON.stringify(artifact, null, 2) + '\n');
console.log(`build-public-ecosystem -> api/ecosystem-state.json (${artifact.projects.length} public projects, sealed/internal excluded; source ${path.relative(ROOT, source.p)} @ ${srcJson.generatedAt})`);
