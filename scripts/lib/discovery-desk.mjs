/**
 * discovery-desk.mjs — S423. The Desk's "Science, Research and Discovery" section.
 *
 * VaultSpark Discovery publishes a public catalog with a claim level on every
 * entry. Late Night leads with material public updates and profiles strong
 * records when there is no update. The catalog establishes the facts. The Desk
 * explains what they mean and what would change its assessment.
 *
 * Nothing runs until `launched` is true in config/discovery-desk.json. The first
 * story after that is the launch story; the daily entries follow.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const DISCOVERY_ORIGIN = 'https://discovery.vaultsparkstudios.com';
export const DISCOVERY_PUBLIC_LINKS = Object.freeze({
  homepage: DISCOVERY_ORIGIN + '/',
  catalog: DISCOVERY_ORIGIN + '/catalog/',
  papers: DISCOVERY_ORIGIN + '/papers/',
  library: DISCOVERY_ORIGIN + '/library/',
  archive: DISCOVERY_ORIGIN + '/ruled-out/',
  data: DISCOVERY_ORIGIN + '/discoveries.json',
  activity: DISCOVERY_ORIGIN + '/api/activity.json',
});
/** The public address answers hosted runners with a bot check (HTTP 403), so the same deployment's Pages address is the fallback. Links always use the public one. */
const FEED_ORIGINS = [DISCOVERY_ORIGIN, 'https://vaultspark-discovery.pages.dev'];
export const DISCOVERY_FEEDS = FEED_ORIGINS.map((origin) => `${origin}/discoveries.json`);
const ACTIVITY_PATH = '/api/activity.json';
export const DISCOVERY_ACTIVITY_URL = DISCOVERY_PUBLIC_LINKS.activity;
export const DISCOVERY_SECTION = Object.freeze({ id: 'discovery', name: 'Science, Research and Discovery', motto: 'Open results, closed engine' });
export const DISCOVERY_LAUNCH_SLUG = 'vaultspark-discovery-opens-its-catalog';
const MAX_FEED_BYTES = 8 * 1024 * 1024;
const RECORD_ID = /^VS-ANOM-\d{4,}$/;
const recordPath = (id) => `/a/${id.toLowerCase()}/`;
const recordLink = (id, url) => RECORD_ID.test(id || '') && url === DISCOVERY_ORIGIN + recordPath(id);
const EARNED = new Set(['confirmed', 'recognized']);
const LEVELS = ['recognized', 'confirmed', 'checked', 'candidate'];
const EVENT_RANK = Object.freeze({ level: 0, evidence: 1, released: 2, updated: 3 });
const UPDATE_WINDOW_DAYS = 14;
const DAY_MS = 86_400_000;
const STUDIO_DISCLOSURE = 'VaultSpark Studios publishes both The Desk and VaultSpark Discovery.';
export const FIELD_NAMES = Object.freeze({
  space: 'Space', uap: 'Unexplained aerial reports', ocean: 'Ocean', land: 'Land', atmosphere: 'Atmosphere',
  life: 'Life', planetary: 'Planets and moons', other: 'Other records',
});

export const isDiscoveryStory = (story) => story?.section === DISCOVERY_SECTION.id;
export const readDiscoveryConfig = (file = path.join(ROOT, 'config/discovery-desk.json')) => JSON.parse(fs.readFileSync(file, 'utf8'));

function isDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

async function readPublicFeed(fetchImpl, url, schema, arrays) {
  const res = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'VaultSparkNewsDesk/1.0 (+https://vaultsparkstudios.com/news/)' } });
  if (!res.ok) throw Error(`HTTP ${res.status}`);
  if (Number(res.headers?.get('content-length')) > MAX_FEED_BYTES) throw Error('Discovery feed is over the size limit');
  const text = await res.text();
  if (Buffer.byteLength(text) > MAX_FEED_BYTES) throw Error('Discovery feed is over the size limit');
  let feed;
  try { feed = JSON.parse(text); } catch { throw Error('Discovery feed is not JSON'); }
  if (feed?.schema !== schema || !isDay(feed.asOf) || !arrays.every((name) => Array.isArray(feed[name]))) {
    throw Error('Discovery feed shape changed');
  }
  return feed;
}

export async function fetchDiscoveryFeeds({ fetchImpl = fetch, includeActivity = true } = {}) {
  let reason;
  for (const origin of FEED_ORIGINS) {
    try {
      const [catalog, activity] = await Promise.all([
        readPublicFeed(fetchImpl, `${origin}/discoveries.json`, 'vaultspark-discovery/discoveries@1', ['entries', 'claimLevels', 'ruledOut']),
        includeActivity ? readPublicFeed(fetchImpl, origin + ACTIVITY_PATH, 'vaultspark-discovery/activity@1', ['events']) : null,
      ]);
      if (activity && activity.asOf !== catalog.asOf) throw Error('Discovery feed dates do not match');
      return { catalog, activity };
    } catch (err) { reason = err?.message || err?.name; }
  }
  throw Error(`Discovery feeds unavailable (${reason || 'unknown'})`);
}

export async function fetchDiscoveryFeed(options = {}) {
  return (await fetchDiscoveryFeeds({ ...options, includeActivity: false })).catalog;
}

/** Full records only: a teaser's evidence is still inside its data owner's review window. */
export const publishableEntries = (feed) => (feed?.entries || []).filter((e) => e?.release === 'full'
  && recordLink(e.id, e.url) && LEVELS.includes(e.claimLevel) && Object.hasOwn(FIELD_NAMES, e.field)
  && typeof e.nickname === 'string' && e.nickname.trim() && isDay(e.updated)
  && typeof e.plainLanguage?.['What we found'] === 'string' && e.plainLanguage['What we found'].trim()
  && Object.keys(e.plainLanguage).length >= 4);

const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
/** Whole sentences only, so a quoted fact is never cut mid-claim. */
const sentences = (value, max = 420) => {
  const text = clean(value); if (text.length <= max) return text;
  let out = '';
  for (const s of text.match(/[^.!?]+[.!?]+(?:\s|$)/g) || []) { if ((out + s).length > max) break; out += s; }
  return out.trim();
};

export function claimLevelLine(entry, feed) {
  const row = (feed.claimLevels || []).find((l) => l.level === entry.claimLevel);
  const limit = EARNED.has(entry.claimLevel) ? '' : 'The claim level does not rule out natural explanations.';
  return clean(`Claim level: ${entry.claimLevel}. ${row?.meaning || ''} ${entry.publicWording || ''} ${limit}`);
}

export function entryFacts(entry, feed, event = null) {
  const p = entry.plainLanguage, texts = [p['What we looked at'], p['How we checked it'], p['What we found'], p['What it could mean'], p['Why it matters']].map((t) => sentences(t)).filter(Boolean);
  texts.push(claimLevelLine(entry, feed));
  const earlier = clean(entry.credit?.original_discoverer);
  if (earlier && !/vaultspark/i.test(earlier)) texts.push(earlier);
  const status = sentences(entry.status, 180);
  if (status) texts.push(`The record lists its current status as “${status}”.`);
  const open = publicNotes(entry.checksOpen)[0];
  if (open) texts.push(`An open check in the record is “${open}”.`);
  texts.push(...measurementFacts(entry));
  texts.push(`The catalog dates this version of the record to ${entry.updated}.`);
  texts.push(STUDIO_DISCLOSURE);
  const facts = texts.map((text) => ({ text, sourceUrl: entry.url }));
  if (event) facts.unshift({ text: activityFact(event), sourceUrl: DISCOVERY_ACTIVITY_URL });
  return facts;
}

function activityFact(event) {
  const description = {
    level: `a claim-level change from ${event.from} to ${event.to}`,
    evidence: 'a change to the public evidence',
    released: 'the full public release of this record',
    updated: 'an update to this record',
  }[event.kind];
  return `Discovery’s public activity log records ${description} on ${event.date}.`;
}

const publicNotes = (rows) => (Array.isArray(rows) ? rows : [])
  .filter((value) => typeof value === 'string').map((value) => sentences(value, 240)).filter(Boolean);

function measurementFacts(entry) {
  const facts = [];
  for (const measurement of Array.isArray(entry.measurements) ? entry.measurements : []) {
    const { quantity, value, unit } = measurement || {};
    if (typeof quantity !== 'string' || !(typeof value === 'string' || Number.isFinite(value))) continue;
    const label = clean(quantity), result = clean(String(value)), units = typeof unit === 'string' ? clean(unit) : '';
    if (label && label.length <= 160 && result && result.length <= 240 && units.length <= 30) facts.push(`For ${label}, the catalog records “${result}${units ? ` ${units}` : ''}”.`);
    if (facts.length === 2) break;
  }
  return facts;
}

export function publicDiscoveryReferences(entry) {
  const references = new Map();
  for (const row of Array.isArray(entry.references) ? entry.references : []) {
    if (typeof row?.label !== 'string' || typeof row.url !== 'string' || row.url.length > 1024) continue;
    let url;
    try { url = new URL(row.url); } catch { continue; }
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !/\.[a-z]{2,}$/i.test(url.hostname) || /\.(?:local|internal|test|invalid)$/i.test(url.hostname)) continue;
    const label = clean(row.label).slice(0, 160);
    if (label && !references.has(url.href)) references.set(url.href, { label, url: url.href });
  }
  return [...references.values()].sort((a, b) => a.url.localeCompare(b.url));
}

// Ignore feed generation times, reading order and whitespace. A record that
// merely renders differently is still the same evidence.
function canonicalEvidence(value) {
  if (Array.isArray(value)) return value.map(canonicalEvidence).sort((a, b) => {
    const left = JSON.stringify(a), right = JSON.stringify(b);
    return left < right ? -1 : Number(left > right);
  });
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalEvidence(value[key])]));
  return typeof value === 'string' ? clean(value) : value ?? null;
}

const digest = (value) => createHash('sha256').update(JSON.stringify(canonicalEvidence(value))).digest('hex');
const evidenceDigest = (entry) => digest({
  measurements: entry.measurements,
  checksPassed: entry.checksPassed,
  checksOpen: entry.checksOpen,
  explanationsTested: entry.explanationsTested,
  sources: publicDiscoveryReferences(entry).map(({ url }) => url),
});

const validHistory = (story) => isDiscoveryStory(story) && !story.supersededBy
  && isDay(story.date) && /^[a-z0-9-]+$/.test(story.slug || '') && recordLink(story.discovery?.id, story.discovery?.url)
  && LEVELS.includes(story.discovery.claimLevel) && isDay(story.discovery.asOf) && story.discovery.asOf <= story.date;

function selectEvent(entry, activity, prior, evidenceSha256, date) {
  const after = [prior?.discovery?.asOf, prior?.discovery?.revision?.event?.date, prior?.discovery?.revision?.recordUpdated].filter(isDay).sort().at(-1) || '';
  const rows = (activity?.events || []).filter((event) => {
    if (event?.id !== entry.id || ![recordPath(entry.id), entry.url].includes(event.url)
      || !Object.hasOwn(EVENT_RANK, event.kind) || !isDay(event.date)
      || event.date <= after || event.date > date || Date.parse(date) - Date.parse(event.date) > UPDATE_WINDOW_DAYS * DAY_MS) return false;
    if (event.kind === 'level') {
      return LEVELS.includes(event.from) && event.to === entry.claimLevel && event.from !== event.to
        && (!prior || prior.discovery.claimLevel !== event.to);
    }
    if (event.kind === 'released') return !prior;
    if (event.kind === 'evidence') return prior?.discovery?.revision?.evidenceSha256 !== evidenceSha256;
    if (event.kind === 'updated') {
      const previous = prior?.discovery?.revision?.evidenceSha256;
      return Boolean(/^[a-f0-9]{64}$/.test(previous || '') && previous !== evidenceSha256 && entry.updated === event.date);
    }
    return true;
  });
  // A claim change is reportable only when the public history establishes one
  // unambiguous transition to the level shown on the live record.
  const event = rows.sort((a, b) => EVENT_RANK[a.kind] - EVENT_RANK[b.kind] || b.date.localeCompare(a.date))[0];
  if (!event || (event.kind === 'level' && rows.some((row) => row.kind === 'level' && row.date === event.date && row.from !== event.from))) return null;
  const details = { kind: event.kind, date: event.date, sourceUrl: DISCOVERY_ACTIVITY_URL, ...(event.kind === 'level' ? { from: event.from, to: event.to } : {}) };
  return { ...details, sha256: digest({ id: entry.id, ...details }) };
}

function recordAssignment(entry, activity, prior, date) {
  const evidenceSha256 = evidenceDigest(entry);
  const event = selectEvent(entry, activity, prior, evidenceSha256, date);
  return { entry, prior, event, evidenceSha256 };
}

/**
 * The highest signal leads. Field rotation breaks ties among otherwise comparable records.
 * `accept` lets the caller pass over a record it could not publish, so the next one runs instead.
 */
export function chooseDiscoveryStory(catalog, activity, published, date, { accept = () => true } = {}) {
  if (!isDay(date) || catalog.asOf > date || (activity && activity.asOf !== catalog.asOf)) return null;
  const covered = new Set(published.map((story) => story?.discovery?.id).filter(Boolean));
  const ordered = published.filter(validHistory).sort((a, b) => a.date.localeCompare(b.date));
  const priors = new Map(ordered.map((story) => [story.discovery.id, story]));
  const last = new Map(published.map((story, index) => [story.discovery?.field, index]));
  const eligible = publishableEntries(catalog);
  const counts = new Map();
  for (const entry of catalog.entries) if (entry?.id) counts.set(entry.id, (counts.get(entry.id) || 0) + 1);
  const choices = eligible.filter((entry) => counts.get(entry.id) === 1 && entry.updated <= date)
    .map((entry) => recordAssignment(entry, activity, priors.get(entry.id), date))
    .filter(({ entry, prior, event }) => !covered.has(entry.id) || (prior && event))
    .filter(accept);
  const strength = (entry) => Math.min(3, Array.isArray(entry.measurements) ? entry.measurements.length : 0)
    + Math.min(3, publicNotes(entry.checksPassed).length) + Boolean(publicNotes(entry.checksOpen).length);
  return choices.sort((a, b) =>
    (a.event ? EVENT_RANK[a.event.kind] : 4) - (b.event ? EVENT_RANK[b.event.kind] : 4)
    || LEVELS.indexOf(a.entry.claimLevel) - LEVELS.indexOf(b.entry.claimLevel)
    || (b.event?.date || '').localeCompare(a.event?.date || '')
    || strength(b.entry) - strength(a.entry)
    || b.entry.updated.localeCompare(a.entry.updated)
    || (last.get(a.entry.field) ?? -1) - (last.get(b.entry.field) ?? -1)
    || a.entry.id.localeCompare(b.entry.id))[0] || null;
}

export function chooseEntry(feed, published = [], date = feed.asOf) {
  return chooseDiscoveryStory(feed, null, published, date)?.entry || null;
}

const slugify = (text) => clean(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

export function entryTopic(entry) {
  return {
    title: `${entry.nickname} (${entry.id})`, slug: `${slugify(entry.nickname)}-${entry.id.toLowerCase()}`, score: 100,
    beats: ['evaluation', 'safety', 'research', 'capability'], reasons: ['VaultSpark Discovery catalog entry'], edition: 'latenight', sources: [{ url: entry.url }],
  };
}
export const storyDiscovery = (entry, feed, assignment = recordAssignment(entry, null, null, feed.asOf)) => ({
  id: entry.id,
  url: entry.url,
  field: entry.field,
  claimLevel: entry.claimLevel,
  asOf: feed.asOf,
  revision: { recordUpdated: entry.updated, evidenceSha256: assignment.evidenceSha256, ...(assignment.event ? { event: assignment.event } : {}) },
  references: publicDiscoveryReferences(entry).slice(0, 5),
});

const verifiedUpdates = new WeakMap();

/** Called at promotion with refreshed official feeds and the actual published prior. */
export function verifyDiscoveryEvidence(story, prior, { catalog, activity }, date) {
  verifiedUpdates.delete(story);
  if (!isDiscoveryStory(story) || story.discovery?.launch || !isDay(date) || catalog.asOf > date || activity?.asOf !== catalog.asOf) return false;
  if (catalog.entries.filter((entry) => entry?.id === story.discovery?.id).length !== 1) return false;
  const matches = publishableEntries(catalog).filter((entry) => entry.id === story.discovery?.id);
  if (matches.length !== 1 || matches[0].updated > date) return false;
  const [entry] = matches;
  const assignment = recordAssignment(entry, activity, prior, date);
  if (prior) {
    if (!validHistory(prior) || prior.discovery.id !== entry.id || prior.date > date || !assignment.event
      || story.followUpOf?.slug !== prior.slug || story.followUpOf.date !== prior.date) return false;
  } else if (story.followUpOf) return false;
  if (JSON.stringify(story.discovery) !== JSON.stringify(storyDiscovery(entry, catalog, assignment))
    || JSON.stringify(story.facts) !== JSON.stringify(entryFacts(entry, catalog, assignment.event))
    || JSON.stringify((story.body || []).filter((part) => !part.voice)) !== JSON.stringify(recordParagraphs(entry, assignment.event))) return false;
  if (prior) verifiedUpdates.set(story, { slug: prior.slug, date: prior.date, discovery: digest(prior.discovery), story: JSON.stringify(story) });
  return true;
}

export function hasVerifiedDiscoveryUpdate(story, prior) {
  const proof = verifiedUpdates.get(story);
  return Boolean(proof && proof.slug === prior?.slug && proof.date === prior.date
    && proof.discovery === digest(prior.discovery) && proof.story === JSON.stringify(story));
}

export const DISCOVERY_BLOCKS = [
  'Calling the finding a discovery, a breakthrough, proven, or a first of any kind, unless its claim level is confirmed or recognized. Say "unexplained", or use the claim level as given.',
  'Any number in the headline, hook, summary, body, transcript or meme line that appears in no cited fact.',
  'Aliens, or any suggestion of them.',
  'Money, funding, institutions, agencies, or any claim that the work was verified or peer reviewed, unless a cited fact says it.',
  'Writing as if The Desk is independent of the project. VaultSpark Discovery is run by VaultSpark Studios, which also publishes The Desk.',
  'Claiming The Desk ran an experiment, interviewed a source, checked a dataset or independently verified the science.',
  'Calling an older profile a new result. Only the dated change supported by the activity log is new.',
];

/**
 * The record tells its own story. Rehearsed on 2026-12-12, the free model invented
 * funding and partner institutions around a real record, so it no longer writes the
 * facts: these paragraphs quote the catalog, and the personas only add their take.
 */
export function recordParagraphs(entry, event = null) {
  const p = entry.plainLanguage, out = [];
  const add = (lead, key) => { const text = sentences(p[key]); if (text) out.push({ text: `${lead} “${text}”` }); };
  if (event) out.push({ text: activityFact(event) });
  add(`${entry.nickname} is record ${entry.id} in the VaultSpark Discovery catalog. The team starts with what it looked at:`, 'What we looked at');
  add('Then how it was checked:', 'How we checked it');
  add('And what was left over:', 'What we found');
  add('On what it could mean, the record says:', 'What it could mean');
  add('Why bother?', 'Why it matters');
  const earlier = clean(entry.credit?.original_discoverer);
  if (earlier && !/vaultspark/i.test(earlier)) out.push({ text: `On who recorded it earlier, the catalog notes: “${earlier}”` });
  const open = publicNotes(entry.checksOpen)[0];
  if (open) out.push({ text: `An open check in the record is “${open}”.` });
  return out;
}

/** Used when the model's summary is too thin to run: the finding, in the record's words. */
export function recordSummary(entry, words, event = null) {
  const p = entry.plainLanguage, count = (t) => t.split(/\s+/).length;
  let text = `${event ? `${activityFact(event)} ` : ''}${entry.nickname}, in the catalog's words: “${sentences(p['What we found'], 260)}”`;
  const meaning = sentences(p['What it could mean'], 260);
  if (count(text) < words && meaning) text += ` What it could mean: “${meaning}”`;
  return `${text} Its claim level is ${entry.claimLevel}.`;
}

const EVERYDAY = [[/\bdiscoveries\b/g, 'findings'], [/\bDiscoveries\b/g, 'Findings'], [/\b(a|A) discovery\b/g, '$1 finding'], [/\bdiscovery\b/g, 'finding'], [/\bdiscovered\b/g, 'found'], [/\bDiscovered\b/g, 'Found'], [/\bdiscovering\b/g, 'finding']];
const plainer = (text) => EVERYDAY.reduce((t, [from, to]) => t.replace(from, to), String(text || ''));

/** Put the quoted record in front of the model's commentary, in wording the claim level allows. */
export function composeDiscoveryStory(story, { paragraphs, summary, summaryWords }) {
  if (!isDiscoveryStory(story) || story.discovery?.launch) return story;
  const say = EARNED.has(story.discovery.claimLevel) ? (t) => t : plainer;
  const takes = (story.body || []).filter((b) => b.voice && clean(b.text)).slice(0, 3).map((b) => ({ ...b, text: say(b.text) }));
  return {
    ...story, headline: say(story.headline), hook: say(story.hook), tldr: clean(story.tldr).split(/\s+/).length < summaryWords ? summary : say(story.tldr),
    stances: (story.stances || []).map((s) => ({ ...s, position: say(s.position) })),
    transcript: (story.transcript || []).map((t) => ({ ...t, text: say(t.text) })),
    memeLine: { ...story.memeLine, text: say(story.memeLine?.text) },
    body: [...paragraphs, ...takes],
  };
}

const authoredText = (story) => [
  ['headline', story.headline], ['hook', story.hook], ['summary', story.tldr], ['meme line', story.memeLine?.text],
  ...(story.body || []).map((b) => ['body', b.text]), ...(story.stances || []).map((s) => ['position', s.position]),
  ...(story.transcript || []).map((t) => ['transcript', t.text]),
].filter(([, text]) => text);

/** Blocking findings for the standards desk. Facts are exempt: they quote the catalog. */
export function discoveryClaimFindings(story, { extractFigures }) {
  if (!isDiscoveryStory(story)) return [];
  const out = [], block = (detail) => out.push({ severity: 'block', role: 'standards', detail });
  const facts = (story.facts || []).map((f) => f.text).join(' '), figures = extractFigures(facts);
  const d = story.discovery;
  if (!(d?.launch === true ? d.url === `${DISCOVERY_ORIGIN}/` && d.claimLevel === 'launch' : recordLink(d?.id, d?.url) && LEVELS.includes(d.claimLevel))) {
    block('a Discovery story must carry its entry link and claim level');
  }
  if (d?.revision && !d.launch) {
    const comments = (story.body || []).filter((paragraph) => paragraph.voice && clean(paragraph.text)).map((paragraph) => clean(paragraph.text).toLowerCase());
    if (comments.length !== 3 || new Set(comments).size !== 3) block('the Desk owes three distinct evidence, significance and next-check paragraphs');
  }
  for (const [where, raw] of authoredText(story)) {
    // A passage quoted from a cited fact is the catalog speaking, not the Desk.
    const text = (story.facts || []).reduce((t, f) => t.split(f.text).join(' '), String(raw)).replace(/VaultSpark Discovery|Science, Research and Discovery/g, 'the project').replace(/\bVS-ANOM-\d+\b/g, 'the record');
    for (const m of text.matchAll(/\b(costs?|costly|funding|funded|investments?|investors?|budgets?|institutions?|organi[sz]ations?|agencies|agency|universit(?:y|ies)|verified|peer[- ]reviewed)\b/gi)) {
      if (!new RegExp('\\b' + m[0] + '\\b', 'i').test(facts)) block(`the ${where} brings up "${m[0]}", which the record never mentions`);
    }
    if (/\baliens?\b|\bextraterrestrials?\b/i.test(text)) block(`the ${where} mentions aliens`);
    if (/\b(?:The Desk|we|I)\s+(?:(?:independently|personally)\s+)?(?:interviewed|contacted|verified|confirmed|replicated|ran (?:the|our|an?)|checked (?:the|our) (?:data|dataset|measurements))\b/i.test(text)) block(`the ${where} claims original research or source contact by The Desk`);
    if (!EARNED.has(story.discovery?.claimLevel)) {
      const claim = /\b(discover(?:y|ies|ed|s|ing)?|breakthroughs?|prove[ns]?|proof|first(?:-ever)?|never before seen)\b/i.exec(text);
      if (claim) block(`the ${where} says "${claim[0]}", which a ${story.discovery?.claimLevel || 'missing'} claim level does not allow`);
      if (/\b(?:(?:is|was|now|independently|has been|had been)\s+confirmed|confirms? (?:that|the))\b/i.test(text)) block(`the ${where} presents a weak claim as confirmed`);
    }
    for (const fig of extractFigures(text)) if (!figures.has(fig)) block(`the ${where} asserts "${fig}", which appears in no cited fact`);
  }
  return out;
}

/** The launch story is written in advance; only the live counts are filled in on the day. */
export function buildLaunchStory(feed, { date, template = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/news-desk/discovery-launch.json'), 'utf8')) }) {
  const entries = feed.entries, full = publishableEntries(feed).length;
  if (!Array.isArray(feed.ruledOut) || !entries.length) throw Error('Discovery catalog has nothing to launch with');
  const values = { published: entries.length, full, review: entries.length - full, ruledOut: feed.ruledOut.length, fields: new Set(entries.map((e) => e.field)).size, date };
  const text = JSON.stringify(template).replace(/\{\{(\w+)\}\}/g, (_, key) => { if (!(key in values)) throw Error(`Launch story placeholder ${key}`); return String(values[key]); });
  const story = JSON.parse(text);
  story.discovery = { launch: true, url: `${DISCOVERY_ORIGIN}/`, claimLevel: 'launch', asOf: feed.asOf };
  return story;
}

/** Rebuild the one launch from today's public catalog. The art gate owns its raster receipt. */
export function verifyDiscoveryLaunch(story, catalog, date) {
  if (!isDiscoveryStory(story) || story.slug !== DISCOVERY_LAUNCH_SLUG || story.discovery?.launch !== true
    || !isDay(date) || !isDay(catalog.asOf) || catalog.asOf > date || !catalog.entries.length) return false;
  const canonical = { ...buildLaunchStory(catalog, { date }), edition: story.edition };
  const editorialContent = (value) => {
    const { visual, ...text } = value;
    const { pixelInspection, generatedArt, ...artDirection } = visual || {};
    return { ...text, visual: artDirection };
  };
  return isDeepStrictEqual(editorialContent(story), editorialContent(canonical));
}

export function selfTestDiscoveryDesk({ extractFigures }) {
  const plain = { 'What we looked at': 'We read 12 logs.', 'How we checked it': 'We compared them.', 'What we found': 'One signal stayed.', 'Why it matters': 'It shows the method.' };
  const e = (n, field, claimLevel, release = 'full') => ({ id: `VS-ANOM-000${n}`, nickname: `Name ${n}`, url: `${DISCOVERY_ORIGIN}/a/vs-anom-000${n}/`, field, claimLevel, release, updated: '2026-12-10', plainLanguage: plain });
  const feed = { asOf: '2026-12-11', claimLevels: [{ level: 'candidate', meaning: 'Still under review.' }], entries: [e(1, 'space', 'candidate'), e(2, 'space', 'checked'), e(3, 'ocean', 'candidate'), e(4, 'life', 'confirmed', 'teaser')], ruledOut: [{}] };
  const story = (over) => ({ section: 'discovery', discovery: storyDiscovery(feed.entries[0], feed), facts: entryFacts(feed.entries[0], feed), headline: 'An unexplained signal', body: [
    { voice: 'vera', text: 'The signal persisted after the stated checks.' },
    { voice: 'rex', text: 'It is worth knowing what these checks leave open.' },
    { voice: 'vera', text: 'A repeat observation could distinguish the alternatives.' },
  ], ...over });
  const blocked = (over) => discoveryClaimFindings(story(over), { extractFigures }).length > 0;
  const checks = {
    'teasers are never written up': !publishableEntries(feed).some((x) => x.release === 'teaser'),
    'the strongest record in an uncovered field leads': chooseEntry(feed)?.id === 'VS-ANOM-0002',
    'fields rotate and a covered entry never repeats': chooseEntry(feed, [{ discovery: { id: 'VS-ANOM-0002', field: 'space' } }])?.id === 'VS-ANOM-0003',
    'every story carries its claim level as a fact': entryFacts(feed.entries[0], feed).some((f) => f.text.startsWith('Claim level: candidate.')),
    'plain wording passes': !blocked({}),
    'the project name is not a claim': !blocked({ hook: 'A record from VaultSpark Discovery' }),
    'an unearned discovery claim is blocked': blocked({ headline: 'A new discovery' }),
    'an unearned first is blocked': blocked({ body: [{ text: 'It is the first of its kind.' }] }),
    'an earned claim is allowed': !blocked({ discovery: { ...storyDiscovery(feed.entries[0], feed), claimLevel: 'confirmed' }, headline: 'A confirmed discovery' }),
    'an invented body figure is blocked': blocked({ body: [{ text: 'They read 900 logs.' }] }),
    'a story with no claim level is blocked': blocked({ discovery: {} }),
    'other sections are untouched': !discoveryClaimFindings({ headline: 'A discovery' }, { extractFigures }).length,
    'a foreign link is refused': !publishableEntries({ entries: [{ ...feed.entries[0], url: 'https://example.com/a/vs-anom-0001/' }] }).length,
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
  if (failed.length) throw Error(`discovery-desk self-test failed: ${failed.join('; ')}`);
  return Object.keys(checks).length;
}
