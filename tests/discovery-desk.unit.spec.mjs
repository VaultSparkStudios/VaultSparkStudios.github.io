import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeskContentPath } from '../scripts/lib/desk-content-paths.mjs';
import { extractFigures, runStandards, validateDay, EDITIONS, followUpVerdict } from '../scripts/lib/news-desk.mjs';
import { DISCOVERY_ACTIVITY_URL, DISCOVERY_LAUNCH_SLUG, DISCOVERY_ORIGIN, buildLaunchStory, chooseDiscoveryStory, fetchDiscoveryFeeds, selfTestDiscoveryDesk, storyDiscovery } from '../scripts/lib/discovery-desk.mjs';
import { authorDraft, buildPrompt } from '../scripts/author-news-edition.mjs';
import { DISCOVERY_SLOT_ALREADY_PUBLISHED, prepareDiscovery, blankFields, indexPublishedStories, isRepromotion, resolveFollowUps, verifyDiscoveryPromotion } from '../scripts/news-draft-edition.mjs';

const plain = { 'What we looked at': 'We read 120 public logs from a buoy network.', 'How we checked it': 'We compared them with storms and ships.', 'What we found': 'One steady tone stayed after every ordinary cause was removed.', 'What it could mean': 'A shifting ice shelf is the leading ordinary idea.', 'Why it matters': 'It shows how quiet signals hide in old data.' };
const entry = (n, over = {}) => ({ id: `VS-ANOM-000${n}`, nickname: `The Quiet Tone ${n}`, url: `${DISCOVERY_ORIGIN}/a/vs-anom-000${n}/`, field: 'ocean', claimLevel: 'candidate', release: 'full', updated: '2026-12-10', publicWording: 'Unexplained, natural explanations not ruled out.', plainLanguage: plain, ...over });
const feed = { schema: 'vaultspark-discovery/discoveries@1', asOf: '2026-12-11', claimLevels: [{ level: 'candidate', meaning: 'A real-data signal that is still under review.' }], entries: [entry(1), entry(2, { release: 'teaser' })], ruledOut: [{}, {}] };
const activity = (catalog, events = []) => ({ schema: 'vaultspark-discovery/activity@1', asOf: catalog.asOf, events });
const eventFor = (row, kind, date, fields = {}) => ({ id: row.id, url: new URL(row.url).pathname, kind, date, ...fields });
const feedsFrom = (catalog = feed, events = []) => async (url) => ({ ok: true, text: async () => JSON.stringify(url.endsWith('/api/activity.json') ? activity(catalog, events) : catalog) });
const fetchImpl = feedsFrom();
const launched = { launched: true };
const setup = (t) => { const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'discovery-desk-')); t.after(() => fs.rmSync(directory, { recursive: true, force: true })); return directory; };
const only = (directory) => JSON.parse(fs.readFileSync(path.join(directory, fs.readdirSync(directory)[0]), 'utf8'));

test('both Discovery picture formats exist on eligible Desk release paths', () => {
  const html = fs.readFileSync(new URL('../news/index.html', import.meta.url), 'utf8');
  const images = [...html.matchAll(/(?:src|srcset)="\/(.*?)"/g)]
    .map(match => match[1])
    .filter(file => file.includes('/science-research-discovery.'));
  assert.deepEqual(images.map(file => path.extname(file)), ['.avif', '.webp']);
  for (const file of images) {
    assert.ok(isDeskContentPath(file), `Outside the Desk release: ${file}`);
    assert.ok(fs.statSync(new URL('../' + file, import.meta.url)).isFile());
  }
});

test('claim wording, rotation and link rules hold', () => { assert.equal(selfTestDiscoveryDesk({ extractFigures }), 13); });

test('nothing is drafted or fetched before launch', async (t) => {
  const directory = setup(t);
  assert.equal(await prepareDiscovery({ date: '2026-12-12', edition: 'latenight', scoped: true, config: { launched: false }, stories: [], directory, fetchImpl: () => { throw Error('must not fetch'); } }), false);
  assert.equal(fs.readdirSync(directory).length, 0);
});

test('the launch story is complete, passes the standards desk and runs in the next edition of any kind', async (t) => {
  for (const { id: edition } of EDITIONS) {
    const directory = setup(t);
    assert.equal(await prepareDiscovery({ date: '2026-12-12', edition, scoped: true, config: launched, stories: [], directory, fetchImpl }), true);
    const draft = only(directory);
    assert.equal(draft.story.slug, DISCOVERY_LAUNCH_SLUG);
    assert.equal(draft.story.edition, edition);
    assert.deepEqual(blankFields(draft), []);
    assert.deepEqual(runStandards(draft.story).filter((f) => f.severity === 'block'), []);
    const errors = validateDay({ date: '2026-12-12', simulated: false, stories: [draft.story] }).filter((e) => !/pixelInspection|reviewed|sha256|inspect/i.test(e));
    assert.deepEqual(errors, []);
  }
});

test('the launch story also passes with the size of the real catalog', () => {
  const big = { ...feed, entries: Array.from({ length: 103 }, (_, i) => entry(1, { release: i < 74 ? 'full' : 'teaser' })), ruledOut: Array(99).fill({}) };
  const story = buildLaunchStory(big, { date: '2026-12-12' });
  assert.match(story.hook, /^103 public records, 99 rejected signals/);
  assert.deepEqual(runStandards(story).filter((f) => f.severity === 'block'), []);
});

test('promotion binds the first launch to the live catalog and fixed editorial template', async () => {
  const date = '2026-12-12';
  const canonical = { ...buildLaunchStory(feed, { date }), edition: 'wire' };
  const artReviewed = { ...canonical, visual: { ...canonical.visual, generatedArt: false, pixelInspection: { sha256: 'a'.repeat(64) } } };
  const asked = [];
  const fetchCatalog = async (url) => { asked.push(url); return fetchImpl(url); };
  const verify = (story, fetcher = fetchCatalog) => verifyDiscoveryPromotion([story], new Map(), date, { fetchImpl: fetcher, scopedEdition: 'wire' });
  assert.deepEqual(await verify(artReviewed), []);
  assert.deepEqual(asked, [`${DISCOVERY_ORIGIN}/discoveries.json`]);
  for (const story of [
    { ...canonical, slug: 'a-second-launch' },
    { ...canonical, section: 'general' },
    { ...canonical, discovery: { ...canonical.discovery, launch: 'true' } },
    { ...canonical, headline: 'Unsupported announcement' },
    { ...canonical, body: [{ text: 'Unreviewed replacement copy.' }] },
    { ...canonical, facts: [{ text: 'Orphan claim', sourceUrl: `${DISCOVERY_ORIGIN}/catalog/` }] },
    { ...canonical, visual: { ...canonical.visual, scene: 'Unbound illustration.' } },
  ]) assert.match((await verify(story))[0], /did not match the fixed/);
  const changedCatalog = { ...feed, entries: [...feed.entries, entry(3, { release: 'teaser', claimLevel: 'confirmed' })] };
  assert.match((await verify(canonical, feedsFrom(changedCatalog)))[0], /did not match the fixed/);
  assert.match((await verify(canonical, async () => ({ ok: false, status: 503 })))[0], /catalog could not be verified/);
});

test('a held or previously published Discovery launch is refused before catalog access', async () => {
  const date = '2026-12-12';
  const story = buildLaunchStory(feed, { date });
  let requests = 0;
  const fetchCatalog = async (url) => { requests += 1; return fetchImpl(url); };
  const historic = { ...story, visual: { ...story.visual, satireCartoon: { kind: 'historical-art' } } };
  const historicalIndex = indexPublishedStories([{ date: '2026-12-11', day: { stories: [historic] } }]);
  const sameDayPublished = new Map([[story.slug, historic]]);
  assert.match((await verifyDiscoveryPromotion([story], new Map(), date, { fetchImpl: fetchCatalog, readConfig: () => ({ launched: false }) }))[0], /launch is not enabled/);
  assert.match((await verifyDiscoveryPromotion([story], historicalIndex, date, { fetchImpl: fetchCatalog }))[0], /already published/);
  assert.match((await verifyDiscoveryPromotion([story], new Map(), date, { fetchImpl: fetchCatalog, sameDayPublished }))[0], /already published/);
  assert.match((await verifyDiscoveryPromotion([story, story], new Map(), date, { fetchImpl: fetchCatalog }))[0], /more than once/);
  assert.deepEqual(await verifyDiscoveryPromotion([{ section: 'general', slug: 'ordinary' }], historicalIndex, date, { fetchImpl: fetchCatalog }), []);
  assert.equal(requests, 0);
});

test('after launch only Late Night carries a record, with its claim level; teasers and repeats never run', async (t) => {
  const launchStory = { slug: DISCOVERY_LAUNCH_SLUG, section: 'discovery', discovery: { launch: true } };
  const directory = setup(t), base = { date: '2026-12-13', scoped: true, config: launched, directory, fetchImpl };
  assert.equal(await prepareDiscovery({ ...base, edition: 'midday', stories: [launchStory] }), false);
  assert.equal(await prepareDiscovery({ ...base, edition: 'latenight', stories: [launchStory] }), true);
  const { story } = only(directory);
  assert.equal(story.discovery.id, 'VS-ANOM-0001');
  assert.equal(story.discovery.claimLevel, 'candidate');
  assert.ok(story.facts.some((f) => f.text.startsWith('Claim level: candidate.')));
  assert.equal(await prepareDiscovery({ ...base, edition: 'latenight', directory: setup(t), stories: [launchStory, { section: 'discovery', discovery: { id: 'VS-ANOM-0001', field: 'ocean' } }] }), false);
});

test('the record is quoted, the model only comments, and invented backing is refused', async (t) => {
  const directory = setup(t), launchStory = { slug: DISCOVERY_LAUNCH_SLUG, section: 'discovery', discovery: { launch: true } };
  await prepareDiscovery({ date: '2026-12-13', edition: 'latenight', scoped: true, config: launched, directory, fetchImpl, stories: [launchStory] });
  const draft = only(directory), ids = draft.story.stances.map((s) => s.personaId);
  const takes = [
    'The quiet tone is persuasive because it stayed put after the storms and the ships were taken out. The catalog has narrowed the question to a sound its initial checks could not account for.',
    'An explanation tied to shifting ice would make the tone a way to study the shelf. The current record gives readers a reason to look there while keeping other possible sources on the table.',
    'Look for the same tone near the ice and see whether it moves with the season. A repeat that follows the ice would give the catalog a sharper test of its leading idea.',
  ];
  const proposal = (extra) => ({
    headline: 'What Keeps Humming Under the Ice?', hook: 'A steady tone outlasted every ordinary cause', memeLine: 'The ocean has a hum and no manners.',
    tldr: 'A steady tone in public buoy logs stayed after storms and ships were removed from the list. The record calls it unexplained, with a shifting ice shelf as the leading ordinary idea. The Desk explains what was checked, what is still open, and which new discovery would settle the question one way or the other.',
    stances: ids.map((personaId) => ({ personaId, position: 'A patient search through old logs is worth reading closely.', verdict: 'fair', direction: 0, horizon: 1, confidence: 0.6 })),
    transcript: ids.map((personaId) => ({ personaId, text: 'Listen to the ice, then decide.' })), predictions: [],
    body: takes.map((take, i) => ({ voice: ids[i % ids.length], text: take + (extra && i === 0 ? extra : '') })),
    visual: { scene: 'x'.repeat(90), alt: 'y'.repeat(90), anchors: ['steady tone stayed', 'shifting ice shelf', 'compared them with storms'], relationships: [{ id: 'buoy-hears-tone', subject: ['buoy'], action: ['hears'], object: ['tone'], evidenceAnchorRefs: ['steady tone stayed'] }], satire: { target: 'A very serious ocean committee', setup: 'A committee listens to the sea for hours', payoff: 'The sea files a noise complaint about them', institutional: true } },
  });
  const run = (extra) => authorDraft(draft, { attempts: 1, dryRun: true, infer: async () => ({ ok: true, content: JSON.stringify(proposal(extra)), model: 'test' }) });
  const good = await run('');
  assert.equal(good.ok, true, good.reason);
  assert.ok(good.draft.story.body[0].text.includes(plain['What we looked at']) && !good.draft.story.body[0].voice);
  assert.match(good.draft.story.tldr, /new finding would settle/);
  assert.match(buildPrompt(draft)[1].content, /what observation could change the assessment/);
  const thin = await authorDraft(draft, { attempts: 1, dryRun: true, infer: async () => ({ ok: true, content: JSON.stringify({ ...proposal(''), tldr: 'Ice, probably.' }), model: 'test' }) });
  assert.equal(thin.ok, true, thin.reason);
  assert.match(thin.draft.story.tldr, /in the catalog's words: “One steady tone stayed/);
  const bad = await run(' Several institutions are funding it.');
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /institutions/); assert.match(bad.reason, /funding/);
  const fakeReporting = await run(' We independently verified the tone.');
  assert.equal(fakeReporting.ok, false);
  assert.match(fakeReporting.reason, /claims original research/);
});

test('a bot check on the public address falls back to the same deployment', async (t) => {
  const asked = [];
  const guarded = async (url) => { asked.push(url); return asked.length === 1 ? { ok: false, status: 403 } : fetchImpl(url); };
  assert.equal(await prepareDiscovery({ date: '2026-12-13', edition: 'wire', scoped: true, config: launched, stories: [], directory: setup(t), fetchImpl: guarded }), true);
  assert.deepEqual(asked.map((u) => new URL(u).host), ['discovery.vaultsparkstudios.com', 'vaultspark-discovery.pages.dev']);
});

test('a catalog outage hands the slot back to the ordinary queue', async (t) => {
  assert.equal(await prepareDiscovery({ date: '2026-12-13', edition: 'latenight', scoped: true, config: launched, stories: [], directory: setup(t), fetchImpl: async () => ({ ok: false, status: 503 }) }), false);
});

test('catalog and activity fall back as a pair and never mix differently dated sources', async () => {
  const asked = [];
  const fetchImpl = async (url) => {
    asked.push(url);
    if (url === DISCOVERY_ACTIVITY_URL) return { ok: true, text: async () => JSON.stringify({ ...activity(feed), asOf: '2026-12-10' }) };
    return feedsFrom()(url);
  };
  const { catalog, activity: changes } = await fetchDiscoveryFeeds({ fetchImpl });
  assert.equal(catalog.asOf, changes.asOf);
  assert.deepEqual(asked.map((url) => new URL(url).host), ['discovery.vaultsparkstudios.com', 'discovery.vaultsparkstudios.com', 'vaultspark-discovery.pages.dev', 'vaultspark-discovery.pages.dev']);
});

test('explicit public changes outrank evergreen records while evidence and level outrank field rotation', () => {
  const checked = entry(3, { field: 'space', claimLevel: 'checked' });
  const held = entry(4, { release: 'teaser', claimLevel: 'confirmed' });
  const catalog = { ...feed, entries: [entry(1), checked, held] };
  const date = '2026-12-12';
  const coveredField = { discovery: { id: 'VS-ANOM-0899', field: 'space' } };
  assert.equal(chooseDiscoveryStory(catalog, activity(catalog), [coveredField], date).entry.id, checked.id);
  const events = activity(catalog, [eventFor(entry(1), 'evidence', '2026-12-11'), eventFor(held, 'level', '2026-12-11', { from: 'checked', to: 'confirmed' })]);
  assert.equal(chooseDiscoveryStory(catalog, events, [], date).entry.id, entry(1).id);
  assert.equal(chooseDiscoveryStory(catalog, events, [], '2026-12-30').entry.id, checked.id);
  const falseEvents = activity(catalog, [eventFor(entry(1), 'evidence', '2026-12-15'), eventFor(entry(1), 'evidence', '2026-12-11', { url: '/a/vs-anom-0003/' }), eventFor(entry(1), 'level', '2026-12-11', { from: 'candidate', to: 'confirmed' })]);
  assert.equal(chooseDiscoveryStory(catalog, falseEvents, [], date).entry.id, checked.id);
  assert.equal(chooseDiscoveryStory({ ...catalog, entries: [checked, { ...checked, release: 'teaser' }] }, activity(catalog), [], date), null);
});

test('a documented revision links the latest committed article and admits same-URL reporting only after fresh validation', async (t) => {
  const launch = { slug: DISCOVERY_LAUNCH_SLUG, section: 'discovery', discovery: { launch: true } };
  const originalRecord = entry(1, { measurements: [{ quantity: 'Buoy signal', value: 'steady tone' }], references: [{ label: 'Buoy archive', url: 'https://example.org/observations' }, { label: 'Unsafe', url: 'javascript:alert(1)' }, { label: 'Credential', url: 'https://user@example.org/observations' }] });
  const original = { ...feed, entries: [originalRecord] };
  const firstDir = setup(t);
  await prepareDiscovery({ date: '2026-12-12', edition: 'latenight', scoped: true, config: launched, stories: [launch], directory: firstDir, fetchImpl: feedsFrom(original, [eventFor(originalRecord, 'evidence', '2026-12-11')]) });
  const first = { ...only(firstDir).story, date: '2026-12-12', headline: 'What the Ice Tone Can Tell Us' };
  assert.deepEqual(first.discovery.references, [{ label: 'Buoy archive', url: 'https://example.org/observations' }]);
  const next = entry(1, { ...originalRecord, updated: '2026-12-13', measurements: [{ quantity: 'Buoy signal', value: 'seasonal shift' }, { quantity: 'Buoy signal', value: 'steady tone' }] });
  const nextCatalog = { ...feed, asOf: '2026-12-13', entries: [next] };
  const currentEvent = eventFor(next, 'evidence', '2026-12-13');
  const secondDir = setup(t);
  const nextFetch = feedsFrom(nextCatalog, [currentEvent]);
  const args = { date: '2026-12-14', edition: 'latenight', scoped: true, config: launched, stories: [launch, first], directory: secondDir, fetchImpl: nextFetch };
  assert.equal(await prepareDiscovery(args), true);
  const draft = only(secondDir);
  const second = { ...draft.story, headline: 'A Seasonal Shift Reframes the Buoy Evidence', body: draft.record.paragraphs };
  assert.deepEqual(second.followUpOf, { slug: first.slug, date: first.date });
  assert.equal(second.discovery.revision.event.kind, 'evidence');
  assert.equal(second.discovery.revision.event.sourceUrl, DISCOVERY_ACTIVITY_URL);
  assert.ok(second.facts.some((fact) => fact.text.includes('seasonal shift') && fact.sourceUrl === next.url));
  assert.match(buildPrompt(draft)[1].content, /previouslyReported/);
  const index = indexPublishedStories([{ date: first.date, day: { stories: [first] } }]);
  assert.equal(followUpVerdict(second, first).ok, false);
  assert.deepEqual(await verifyDiscoveryPromotion([second], index, args.date, { fetchImpl: nextFetch }), []);
  assert.equal(resolveFollowUps([second], index, args.date).errors.length, 0);
  assert.equal(followUpVerdict({ ...second }, first).ok, false);
  assert.equal(isRepromotion(second, { ...second, discovery: first.discovery }), false);
  const edited = { ...second, facts: [{ text: 'Invented result', sourceUrl: next.url }, ...second.facts] };
  assert.match((await verifyDiscoveryPromotion([edited], index, args.date, { fetchImpl: nextFetch }))[0], /did not match/);
  const changedQuotation = { ...second, body: [...second.body, { text: 'Misquoted record.' }] };
  assert.match((await verifyDiscoveryPromotion([changedQuotation], index, args.date, { fetchImpl: nextFetch }))[0], /did not match/);
  await verifyDiscoveryPromotion([second], index, args.date, { fetchImpl: feedsFrom(nextCatalog) });
  assert.equal(followUpVerdict(second, first).ok, false);
  const rerendered = { ...nextCatalog, generated: '2026-12-15T00:00:00.000Z', entries: [{ ...next, measurements: [...next.measurements].reverse() }] };
  assert.equal(await prepareDiscovery({ ...args, date: '2026-12-15', stories: [launch, first, { ...second, date: args.date }], directory: setup(t), fetchImpl: feedsFrom(rerendered, [currentEvent]) }), false);
  assert.equal(storyDiscovery(rerendered.entries[0], rerendered).revision.evidenceSha256, second.discovery.revision.evidenceSha256);
});

test('a generic update is news only when the revision contains changed public evidence', () => {
  const previous = entry(1, { measurements: [{ observed: 'steady tone' }] });
  const first = { slug: 'first-record', section: 'discovery', date: '2026-12-12', discovery: storyDiscovery(previous, feed) };
  const current = { ...previous, updated: '2026-12-13' };
  const next = { ...feed, asOf: '2026-12-13', entries: [current] };
  const changes = activity(next, [eventFor(current, 'updated', current.updated)]);
  assert.equal(chooseDiscoveryStory(next, changes, [first], '2026-12-14'), null);
  next.entries[0] = { ...current, measurements: [{ observed: 'seasonal shift' }] };
  assert.equal(chooseDiscoveryStory(next, changes, [first], '2026-12-14').event.kind, 'updated');
});

test('a published Discovery slot stops scoped preparation before fetch, while other dates and manually prepared stories remain possible', async (t) => {
  const launch = { slug: DISCOVERY_LAUNCH_SLUG, section: 'discovery', discovery: { launch: true } };
  const catalog = { ...feed, entries: [entry(1), entry(2)] };
  const date = '2026-12-13';
  const first = { slug: 'existing-discovery', date, edition: 'latenight', section: 'discovery', discovery: storyDiscovery(entry(1), catalog) };
  const directory = setup(t);
  const args = { date, edition: 'latenight', scoped: true, config: launched, stories: [launch, first], directory };
  let requests = 0;
  const countedFetch = async (url) => { requests += 1; return feedsFrom(catalog)(url); };
  assert.equal(await prepareDiscovery({ ...args, fetchImpl: countedFetch }), DISCOVERY_SLOT_ALREADY_PUBLISHED);
  assert.equal(requests, 0);
  assert.deepEqual(fs.readdirSync(directory), []);
  const index = indexPublishedStories([{ date, day: { stories: [first] } }]);
  const incoming = { ...first, slug: 'other-discovery', discovery: storyDiscovery(entry(2), catalog) };
  assert.deepEqual(await verifyDiscoveryPromotion([incoming], index, date, { scopedEdition: 'latenight', fetchImpl: countedFetch }), ['this scoped edition already has a published Discovery story']);
  assert.equal(requests, 0);
  assert.deepEqual(await verifyDiscoveryPromotion([{ ...incoming, section: 'general' }], index, date, { scopedEdition: 'latenight', fetchImpl: countedFetch }), []);
  assert.equal(await prepareDiscovery({ ...args, date: '2026-12-14', fetchImpl: countedFetch, directory: setup(t) }), true);
  assert.equal(await prepareDiscovery({ ...args, scoped: false, fetchImpl: countedFetch, directory: setup(t) }), true);
  assert.equal(await prepareDiscovery({ ...args, stories: [launch, { ...first, edition: 'close' }], fetchImpl: countedFetch, directory: setup(t) }), true);
});
