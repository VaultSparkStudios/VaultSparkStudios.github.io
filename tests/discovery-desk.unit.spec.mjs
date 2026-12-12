import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { extractFigures, runStandards, validateDay, EDITIONS } from '../scripts/lib/news-desk.mjs';
import { DISCOVERY_LAUNCH_SLUG, DISCOVERY_ORIGIN, buildLaunchStory, selfTestDiscoveryDesk } from '../scripts/lib/discovery-desk.mjs';
import { prepareDiscovery, blankFields } from '../scripts/news-draft-edition.mjs';

const plain = { 'What we looked at': 'We read 120 public logs from a buoy network.', 'How we checked it': 'We compared them with storms and ships.', 'What we found': 'One steady tone stayed after every ordinary cause was removed.', 'What it could mean': 'A shifting ice shelf is the leading ordinary idea.', 'Why it matters': 'It shows how quiet signals hide in old data.' };
const entry = (n, over = {}) => ({ id: `VS-ANOM-000${n}`, nickname: `The Quiet Tone ${n}`, url: `${DISCOVERY_ORIGIN}/a/vs-anom-000${n}/`, field: 'ocean', claimLevel: 'candidate', release: 'full', updated: '2026-12-10', publicWording: 'Unexplained, natural explanations not ruled out.', plainLanguage: plain, ...over });
const feed = { schema: 'vaultspark-discovery/discoveries@1', asOf: '2026-12-11', claimLevels: [{ level: 'candidate', meaning: 'A real-data signal that is still under review.' }], entries: [entry(1), entry(2, { release: 'teaser' })], ruledOut: [{}, {}] };
const fetchImpl = async () => ({ ok: true, text: async () => JSON.stringify(feed) });
const launched = { launched: true };
const setup = (t) => { const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'discovery-desk-')); t.after(() => fs.rmSync(directory, { recursive: true, force: true })); return directory; };
const only = (directory) => JSON.parse(fs.readFileSync(path.join(directory, fs.readdirSync(directory)[0]), 'utf8'));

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

test('a bot check on the public address falls back to the same deployment', async (t) => {
  const asked = [];
  const guarded = async (url) => { asked.push(url); return asked.length === 1 ? { ok: false, status: 403 } : fetchImpl(); };
  assert.equal(await prepareDiscovery({ date: '2026-12-13', edition: 'wire', scoped: true, config: launched, stories: [], directory: setup(t), fetchImpl: guarded }), true);
  assert.deepEqual(asked.map((u) => new URL(u).host), ['discovery.vaultsparkstudios.com', 'vaultspark-discovery.pages.dev']);
});

test('a catalog outage hands the slot back to the ordinary queue', async (t) => {
  assert.equal(await prepareDiscovery({ date: '2026-12-13', edition: 'latenight', scoped: true, config: launched, stories: [], directory: setup(t), fetchImpl: async () => ({ ok: false, status: 503 }) }), false);
});
