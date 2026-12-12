/**
 * discovery-desk.mjs — S423. The Desk's "Science, Research and Discovery" section.
 *
 * VaultSpark Discovery publishes a public catalog with a claim level on every
 * entry. Once the section is launched, the Late Night slot carries one entry a
 * day, rotating through the fields. Facts are copied from the catalog, never
 * written here, and the claim-level wording rules are enforced by the same
 * standards desk that blocks invented figures.
 *
 * Nothing runs until `launched` is true in config/discovery-desk.json. The first
 * story after that is the launch story; the daily entries follow.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const DISCOVERY_ORIGIN = 'https://discovery.vaultsparkstudios.com';
/** The public address answers hosted runners with a bot check (HTTP 403), so the same deployment's Pages address is the fallback. Links always use the public one. */
export const DISCOVERY_FEEDS = [`${DISCOVERY_ORIGIN}/discoveries.json`, 'https://vaultspark-discovery.pages.dev/discoveries.json'];
export const DISCOVERY_SECTION = Object.freeze({ id: 'discovery', name: 'Science, Research and Discovery', motto: 'Open results, closed engine' });
export const DISCOVERY_LAUNCH_SLUG = 'vaultspark-discovery-opens-its-catalog';
const MAX_FEED_BYTES = 8 * 1024 * 1024;
const ENTRY_URL = /^https:\/\/discovery\.vaultsparkstudios\.com\/a\/vs-anom-\d{4,}\/$/;
const EARNED = new Set(['confirmed', 'recognized']);
const LEVELS = ['recognized', 'confirmed', 'checked', 'candidate'];
export const FIELD_NAMES = Object.freeze({
  space: 'Space', uap: 'Unexplained aerial reports', ocean: 'Ocean', land: 'Land', atmosphere: 'Atmosphere',
  life: 'Life', planetary: 'Planets and moons', other: 'Other records',
});

export const isDiscoveryStory = (story) => story?.section === DISCOVERY_SECTION.id;
export const readDiscoveryConfig = (file = path.join(ROOT, 'config/discovery-desk.json')) => JSON.parse(fs.readFileSync(file, 'utf8'));

export async function fetchDiscoveryFeed({ fetchImpl = fetch } = {}) {
  let res = null, reason = '';
  for (const url of DISCOVERY_FEEDS) {
    try {
      res = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'VaultSparkNewsDesk/1.0 (+https://vaultsparkstudios.com/news/)' } });
      if (res.ok) break;
      reason = `HTTP ${res.status}`;
    } catch (err) { reason = String(err?.name || err); }
    res = null;
  }
  if (!res) throw Error(`Discovery catalog ${reason}`);
  const text = await res.text();
  if (text.length > MAX_FEED_BYTES) throw Error('Discovery catalog is over the size limit');
  const feed = JSON.parse(text);
  if (!/^vaultspark-discovery\/discoveries@1$/.test(feed?.schema || '') || !Array.isArray(feed.entries) || !Array.isArray(feed.claimLevels)) throw Error('Discovery catalog shape changed');
  return feed;
}

/** Full records only: a teaser's evidence is still inside its data owner's review window. */
export const publishableEntries = (feed) => (feed?.entries || []).filter((e) => e?.release === 'full'
  && ENTRY_URL.test(e.url || '') && LEVELS.includes(e.claimLevel) && e.nickname
  && e.plainLanguage?.['What we found'] && Object.keys(e.plainLanguage).length >= 4);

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
  return clean(`Claim level: ${entry.claimLevel}. ${row?.meaning || ''} ${entry.publicWording || ''}`);
}

export function entryFacts(entry, feed) {
  const p = entry.plainLanguage, texts = [p['What we looked at'], p['How we checked it'], p['What we found'], p['What it could mean'], p['Why it matters']].map((t) => sentences(t)).filter(Boolean);
  texts.push(claimLevelLine(entry, feed));
  const earlier = clean(entry.credit?.original_discoverer);
  if (earlier && !/vaultspark/i.test(earlier)) texts.push(earlier);
  return texts.map((text) => ({ text, sourceUrl: entry.url }));
}

/** Least recently covered field first, then the strongest claim level, then the newest record. */
export function chooseEntry(feed, published = [], date = null) {
  const done = new Set(published.map((s) => s?.discovery?.id).filter(Boolean));
  const last = new Map();
  published.forEach((s, i) => { if (s?.discovery?.field) last.set(s.discovery.field, i); });
  const ranked = publishableEntries(feed).filter((e) => !done.has(e.id)).sort((a, b) =>
    (last.get(a.field) ?? -1) - (last.get(b.field) ?? -1)
    || LEVELS.indexOf(a.claimLevel) - LEVELS.indexOf(b.claimLevel)
    || String(b.updated).localeCompare(String(a.updated)) || a.id.localeCompare(b.id));
  // A record the writer could not finish must not be retried every night: the day picks among the top three.
  return ranked[date ? Math.floor(Date.parse(date) / 86_400_000) % Math.min(3, ranked.length || 1) : 0] || null;
}

const slugify = (text) => clean(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

export function entryTopic(entry) {
  return {
    title: `${entry.nickname} (${entry.id})`, slug: `${slugify(entry.nickname)}-${entry.id.toLowerCase()}`, score: 100,
    beats: ['evaluation', 'safety', 'research', 'capability'], reasons: ['VaultSpark Discovery catalog entry'], edition: 'latenight', sources: [{ url: entry.url }],
  };
}
export const storyDiscovery = (entry, feed) => ({ id: entry.id, url: entry.url, field: entry.field, claimLevel: entry.claimLevel, asOf: feed.asOf });

export const DISCOVERY_BLOCKS = [
  'Calling the finding a discovery, a breakthrough, proven, or a first of any kind, unless its claim level is confirmed or recognized. Say "unexplained", or use the claim level as given.',
  'Any number in the headline, hook, summary, body, transcript or meme line that appears in no cited fact.',
  'Aliens, or any suggestion of them.',
  'Money, funding, institutions, agencies, or any claim that the work was verified or peer reviewed, unless a cited fact says it.',
  'Writing as if The Desk is independent of the project. VaultSpark Discovery is run by VaultSpark Studios, which also publishes The Desk.',
];

/**
 * The record tells its own story. Rehearsed on 2026-12-12, the free model invented
 * funding and partner institutions around a real record, so it no longer writes the
 * facts: these paragraphs quote the catalog, and the personas only add their take.
 */
export function recordParagraphs(entry) {
  const p = entry.plainLanguage, out = [];
  const add = (lead, key) => { const text = sentences(p[key]); if (text) out.push({ text: `${lead} “${text}”` }); };
  add(`${entry.nickname} is record ${entry.id} in the VaultSpark Discovery catalog. The team starts with what it looked at:`, 'What we looked at');
  add('Then how it was checked:', 'How we checked it');
  add('And what was left over:', 'What we found');
  add('On what it could mean, the record says:', 'What it could mean');
  add('Why bother?', 'Why it matters');
  const earlier = clean(entry.credit?.original_discoverer);
  if (earlier && !/vaultspark/i.test(earlier)) out.push({ text: `On who recorded it earlier, the catalog notes: “${earlier}”` });
  return out;
}

/** Used when the model's summary is too thin to run: the finding, in the record's words. */
export function recordSummary(entry, words) {
  const p = entry.plainLanguage, count = (t) => t.split(/\s+/).length;
  let text = `${entry.nickname}, in the catalog's words: “${sentences(p['What we found'], 330)}”`;
  if (count(text) < words) text += ` What it could mean: “${sentences(p['What it could mean'], 260)}”`;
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
  if (!story.discovery?.claimLevel || !(ENTRY_URL.test(story.discovery.url || '') || story.discovery.launch === true)) block('a Discovery story must carry its entry link and claim level');
  for (const [where, raw] of authoredText(story)) {
    // A passage quoted from a cited fact is the catalog speaking, not the Desk.
    const text = (story.facts || []).reduce((t, f) => t.split(f.text).join(' '), String(raw)).replace(/VaultSpark Discovery|Science, Research and Discovery/g, 'the project').replace(/\bVS-ANOM-\d+\b/g, 'the record');
    for (const m of text.matchAll(/\b(costs?|costly|funding|funded|investments?|investors?|budgets?|institutions?|organi[sz]ations?|agencies|agency|universit(?:y|ies)|verified|peer[- ]reviewed)\b/gi)) {
      if (!new RegExp('\\b' + m[0] + '\\b', 'i').test(facts)) block(`the ${where} brings up "${m[0]}", which the record never mentions`);
    }
    if (/\baliens?\b|\bextraterrestrials?\b/i.test(text)) block(`the ${where} mentions aliens`);
    if (!EARNED.has(story.discovery?.claimLevel)) {
      const claim = /\b(discover(?:y|ies|ed|s|ing)?|breakthroughs?|prove[ns]?|proof|first(?:-ever)?|never before seen)\b/i.exec(text);
      if (claim) block(`the ${where} says "${claim[0]}", which a ${story.discovery?.claimLevel || 'missing'} claim level does not allow`);
      if (/\bconfirm(?:ed|s|ation)?\b/i.test(text) && !/\bconfirm/i.test(facts)) block(`the ${where} says the finding is confirmed, and no cited fact does`);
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

export function selfTestDiscoveryDesk({ extractFigures }) {
  const plain = { 'What we looked at': 'We read 12 logs.', 'How we checked it': 'We compared them.', 'What we found': 'One signal stayed.', 'Why it matters': 'It shows the method.' };
  const e = (n, field, claimLevel, release = 'full') => ({ id: `VS-ANOM-000${n}`, nickname: `Name ${n}`, url: `${DISCOVERY_ORIGIN}/a/vs-anom-000${n}/`, field, claimLevel, release, updated: '2026-12-10', plainLanguage: plain });
  const feed = { asOf: '2026-12-11', claimLevels: [{ level: 'candidate', meaning: 'Still under review.' }], entries: [e(1, 'space', 'candidate'), e(2, 'space', 'checked'), e(3, 'ocean', 'candidate'), e(4, 'life', 'confirmed', 'teaser')], ruledOut: [{}] };
  const story = (over) => ({ section: 'discovery', discovery: storyDiscovery(feed.entries[0], feed), facts: entryFacts(feed.entries[0], feed), headline: 'An unexplained signal', ...over });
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
