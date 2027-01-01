// Daily dispatches: free provider, checked answers, linked stories, honest page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildReaderFeed, buildRss, readerEntries, readerSources, validateDispatch, writeDispatch } from '../scripts/generate-vault-narrative.mjs';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const now = Date.parse('2026-12-31T20:00:00Z');
const item = { id: 'story', title: 'A better way to follow The Desk', summary: 'Follow the newsroom feed.', content_text: 'Readers can open the source record behind each article.', date_published: '2026-12-31T12:00:00Z', url: 'https://vaultsparkstudios.com/news/2026-12-31/story/' };
const intel = { catalog: [], portfolio: {} };
const source = readerSources({}, { items: [item] }, now)[0];
const good = 'Read A better way to follow The Desk for a closer look at the newsroom feed and the source record behind each article. Explore the reporting at your own pace, and follow the stories that matter to you.';
const answer = dispatch => ({ ok: true, model: 'fixture', content: JSON.stringify({ dispatch }) });

test('a rejected draft is retried with its reason, then accepted', async () => {
  const seen = [];
  const drafts = ['Too short.', good];
  const result = await writeDispatch({ intel, source, infer: async messages => { seen.push(structuredClone(messages)); return answer(drafts.shift()); } });
  assert.equal(result.ok, true);
  assert.equal(result.attempts, 2);
  assert.match(seen[1].at(-1).content, /35–100 words/);
  assert.match(seen[1].at(-1).content, /A better way to follow The Desk/);
});

test('an unavailable provider stops at once and nothing is accepted', async () => {
  let calls = 0;
  const result = await writeDispatch({ intel, source, infer: async () => { calls++; return { ok: false, state: 'provider-refused', reason: 'refused' }; } });
  assert.deepEqual([result.ok, result.state, calls], [false, 'unavailable', 1]);
});

test('malformed, repeated and advisory answers never publish', async () => {
  const malformed = await writeDispatch({ intel, source, infer: async () => ({ ok: true, content: 'not json' }) });
  assert.deepEqual([malformed.ok, malformed.state, malformed.attempts], [false, 'rejected', 3]);
  const repeated = await writeDispatch({ intel, source, history: [{ dispatch: good }], infer: async () => answer(good) });
  assert.match(repeated.reason, /already published/);
  assert.match(validateDispatch(good + ' It offers timely context for your investment research.', intel, source).reason, /professional advice/);
});

const history = [
  { generatedAt: '2026-10-28T13:00:00Z', dispatch: 'Session 405 is sealed.', sourceSession: 405 },
  { generatedAt: '2026-12-30T13:00:00Z', dispatch: 'An off-site link.', readerSource: { title: 'Elsewhere', url: 'https://example.com/' } },
  { generatedAt: '2026-12-31T13:00:00Z', dispatch: good, sourceSession: 439, readerSource: { kind: 'desk', title: 'Follow <The Desk> & more', url: item.url, publishedAt: item.date_published } },
];

test('feeds hold reader entries only and link each one to its story', () => {
  assert.equal(readerEntries(history).length, 1);
  const feed = buildReaderFeed(history);
  assert.equal(feed.version, 'https://jsonfeed.org/version/1.1');
  assert.equal(feed.schemaVersion, '1.0');
  assert.equal(feed.generatedAt, '2026-12-31T13:00:00Z', 'dated by the newest note');
  assert.equal(buildReaderFeed([]).generatedAt, null);
  assert.equal(buildReaderFeed([]).state, 'unobserved');
  assert.equal(feed.items[0].url, item.url);
  assert.doesNotMatch(JSON.stringify(feed), /session/i);
  const rss = buildRss(history);
  assert.match(rss, /<title>Follow &lt;The Desk&gt; &amp; more<\/title>/);
  assert.match(rss, /<link>https:\/\/vaultsparkstudios\.com\/news\/2026-12-31\/story\/<\/link>/);
  assert.doesNotMatch(buildRss([]), /lastBuildDate|<item>/);
});

test('the committed feeds match the stored history and every story exists', () => {
  const stored = JSON.parse(read('api/vault-narrative-history.json')).entries;
  assert.equal(read('api/news-desk-dispatches.json'), JSON.stringify(buildReaderFeed(stored), null, 2) + '\n');
  assert.equal(read('journal/dispatches/feed.xml'), buildRss(stored));
  for (const entry of JSON.parse(read('api/news-desk-dispatches.json')).items) {
    const path = new URL(entry.url).pathname.slice(1);
    assert.ok(fs.existsSync(new URL('../' + path + 'index.html', import.meta.url)), path);
  }
});

test('the page and its jobs use the current feed and provider', () => {
  const page = read('journal/dispatches/index.html');
  assert.match(page, /<script src="\/assets\/dispatches-page\.shell-[a-f0-9]{10}\.js" defer><\/script>/);
  assert.doesNotMatch(page, /vault-narrative-history|signal a day|per day from the forge|S-numbers/);
  assert.match(page, /type="application\/feed\+json"[^>]*href="\/api\/news-desk-dispatches\.json"/);
  for (const file of ['.github/workflows/vault-narrative.yml', '.github/workflows/journal-revival.yml', 'scripts/generate-vault-narrative.mjs', 'scripts/draft-journal-revival.mjs']) {
    assert.doesNotMatch(read(file), /HETZNER_INFERENCE|desk-inference/, file);
  }
  for (const file of ['.github/workflows/vault-narrative.yml', '.github/workflows/journal-revival.yml']) {
    assert.match(read(file), /DESK_WORKERS_AI_FREE_CONFIRMED: Workers Free/, file);
  }
});

test('Desk releases deliver the reader feed', () => {
  const allow = JSON.parse(read('config/desk-content-paths.json'));
  assert.ok(allow.patterns.some(pattern => new RegExp(pattern).test('api/news-desk-dispatches.json')));
});

test('the monthly draft fails visibly when it writes nothing', () => {
  const script = read('scripts/draft-journal-revival.mjs');
  assert.match(script, /::error title=Signal Log draft missing::/);
  assert.match(script, /process\.exitCode = 1/);
});
