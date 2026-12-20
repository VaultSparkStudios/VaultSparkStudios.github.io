#!/usr/bin/env node
// @verification-scope scheduled-assurance
// Fails when the statistics feed visitors receive is older than twice the refresh
// it promises. `build-stats-surface --check` compares files inside the repository,
// so it stays green while production keeps serving an old copy.
//
//   node scripts/check-served-stats-age.mjs [--url <feed url>] [--json]
//   node scripts/check-served-stats-age.mjs --self-test
//
// Exit: 0 current · 1 overdue or malformed · 3 not measured (network or HTTP failure, never a pass)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DEFAULT_URL = 'https://vaultsparkstudios.com/stats.json';
export const OVERDUE_FACTOR = 2;
const CLOCK_SKEW_MS = 5 * 60 * 1000;

/** Pure: judge one parsed feed against a clock. */
export function assessFeedAge(feed, now = Date.now()) {
  const generated = Date.parse(feed?.generatedAt);
  const refresh = feed?.refreshSeconds;
  if (!Number.isFinite(generated)) return { state: 'malformed', detail: 'generatedAt is missing or not a date' };
  if (!Number.isFinite(refresh) || refresh <= 0) return { state: 'malformed', detail: 'refreshSeconds is missing or not positive' };
  const ageMs = now - generated;
  if (ageMs < -CLOCK_SKEW_MS) return { state: 'malformed', detail: 'generatedAt is in the future' };
  const ageHours = Math.round(Math.max(0, ageMs) / 360_000) / 10;
  const limitHours = (refresh * OVERDUE_FACTOR) / 3600;
  const overdue = ageMs > refresh * OVERDUE_FACTOR * 1000;
  return { state: overdue ? 'overdue' : 'current', generatedAt: feed.generatedAt, ageHours, limitHours, detail: `${ageHours} h old, limit ${limitHours} h` };
}

export const exitCodeFor = (state) => (state === 'current' ? 0 : state === 'unmeasured' ? 3 : 1);

export async function measure(url, { fetchImpl = fetch, now = Date.now() } = {}) {
  let response;
  try {
    response = await fetchImpl(url, { headers: { accept: 'application/json', 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(20_000) });
  } catch (error) {
    return { state: 'unmeasured', detail: `request failed: ${error.name}` };
  }
  if (!response.ok) return { state: 'unmeasured', detail: `HTTP ${response.status}` };
  let feed;
  try { feed = await response.json(); } catch { return { state: 'malformed', detail: 'response is not JSON' }; }
  return assessFeedAge(feed, now);
}

async function selfTest() {
  const now = Date.parse('2026-12-19T21:00:00Z');
  const feed = (hours, refreshSeconds = 86400) => ({ generatedAt: new Date(now - hours * 3600_000).toISOString(), refreshSeconds });
  const reply = (body, ok = true, status = 200) => async () => ({ ok, status, json: async () => body });
  const state = async (fetchImpl) => (await measure('x', { fetchImpl, now })).state;
  const cases = [
    ['a feed inside its window is current', assessFeedAge(feed(12), now).state === 'current'],
    ['a feed at exactly twice its refresh is current', assessFeedAge(feed(48), now).state === 'current'],
    ['a feed past twice its refresh is overdue', assessFeedAge(feed(48.1), now).state === 'overdue'],
    ['the limit follows the refresh the feed declares', assessFeedAge(feed(3, 3600), now).state === 'overdue'],
    ['a missing date is malformed', assessFeedAge({ refreshSeconds: 86400 }, now).state === 'malformed'],
    ['a missing refresh is malformed', assessFeedAge({ generatedAt: feed(1).generatedAt }, now).state === 'malformed'],
    ['a future date is malformed', assessFeedAge(feed(-2), now).state === 'malformed'],
    ['an HTTP failure is unmeasured', await state(reply(null, false, 503)) === 'unmeasured'],
    ['a network failure is unmeasured', await state(async () => { throw new TypeError('offline'); }) === 'unmeasured'],
    ['a body that is not JSON is malformed', await state(async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } })) === 'malformed'],
    ['only a current feed exits zero', exitCodeFor('current') === 0 && ['overdue', 'malformed', 'unmeasured'].every((s) => exitCodeFor(s) !== 0)],
  ];
  const failed = cases.filter(([, ok]) => !ok);
  for (const [name, ok] of cases) console.log(`  ${ok ? '✓' : '✗'} ${name}`);
  console.log(`check-served-stats-age --self-test: ${cases.length - failed.length}/${cases.length} passed`);
  return failed.length ? 1 : 0;
}

async function main(argv) {
  if (argv.includes('--help')) {
    console.log('check-served-stats-age [--url <feed url>] [--json] | --self-test');
    return 0;
  }
  if (argv.includes('--self-test')) return selfTest();
  const at = argv.indexOf('--url');
  const url = at >= 0 ? argv[at + 1] : DEFAULT_URL;
  const result = await measure(url);
  console.log(argv.includes('--json') ? JSON.stringify({ url, ...result }) : `check-served-stats-age: ${result.state} · ${result.detail}`);
  return exitCodeFor(result.state);
}

let isMain = false;
try { isMain = fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { /* imported */ }
if (isMain) process.exitCode = await main(process.argv.slice(2));
