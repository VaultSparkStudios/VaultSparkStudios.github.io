#!/usr/bin/env node
/**
 * desk-release-hold.mjs — keep Desk releases off staging while an application release runs.
 *
 * An application release records what staging serves and compares against it until the
 * production sign-in. A Desk release that writes to staging in between breaks that record,
 * so the release had to fit between Desk editions. During a release window the operator sets
 * the repository variable DESK_STAGING_HOLD_UNTIL to a UTC instant; the Desk release workflow
 * then WAITS until that instant and delivers afterwards. Nothing is skipped: a held run still
 * publishes, later, so its green result keeps meaning "delivered". A hold longer than one job can
 * wait (330 minutes) makes that run fail without publishing, so a green run never writes into a hold.
 *
 *   gh variable set DESK_STAGING_HOLD_UNTIL --body 2026-12-22T18:00Z   start a hold
 *   gh variable delete DESK_STAGING_HOLD_UNTIL                         end it for later runs
 *
 * The workflow reads the variable when a run starts. A run already waiting keeps its instant:
 * to deliver sooner, cancel it and dispatch desk-content-release.yml again.
 *
 *   node scripts/desk-release-hold.mjs --wait        (workflow; reads HOLD_UNTIL)
 *   node scripts/desk-release-hold.mjs --self-test
 */
import fs from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

/** GitHub-hosted jobs stop at 360 minutes; the wait ends early enough to still deliver. */
export const MAX_WAIT_MS = 330 * 60 * 1000;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z$/;

/** Pure: what a run starting at `now` does with the hold value it was given. */
export function holdDecision({ holdUntil, now, maxWaitMs = MAX_WAIT_MS }) {
  const value = String(holdUntil ?? '').trim();
  if (!value) return { action: 'none' };
  const until = INSTANT.test(value) ? Date.parse(value) : NaN;
  if (!Number.isFinite(until)) return { action: 'invalid', value };
  // Date.parse rolls impossible dates over (Feb 30 becomes Mar 2); accept only an exact round trip.
  const exact = (value.length === 17 ? value.slice(0, 16) + ':00' : value.slice(0, 19)) + '.000Z';
  if (new Date(until).toISOString() !== exact) return { action: 'invalid', value };
  if (until <= now) return { action: 'none', ended: new Date(until).toISOString() };
  const waitMs = Math.min(until - now, maxWaitMs);
  return { action: 'wait', until: new Date(until).toISOString(), waitMs, clamped: waitMs < until - now };
}

function summary(line) {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
}

async function wait() {
  const d = holdDecision({ holdUntil: process.env.HOLD_UNTIL, now: Date.now() });
  if (d.action === 'invalid') {
    summary(`desk-release-hold: DESK_STAGING_HOLD_UNTIL is not a UTC instant like 2026-12-22T18:00Z (got "${d.value}"). Nothing was published; fix or delete the variable.`);
    process.exit(1);
  }
  if (d.action === 'none') { summary(d.ended ? `desk-release-hold: the hold ended at ${d.ended}; releasing now.` : 'desk-release-hold: no release window hold.'); return; }
  const end = Date.now() + d.waitMs;
  summary(`desk-release-hold: an application release holds staging until ${d.until}. This Desk release waits${d.clamped ? ` ${Math.round(d.waitMs / 60000)} minutes (the most one job can wait), and fails without publishing if the hold has not ended by then` : ''}, then delivers.`);
  let lastLog = 0;
  while (Date.now() < end) {
    await sleep(Math.min(60_000, end - Date.now()));
    if (Date.now() - lastLog >= 15 * 60_000) { lastLog = Date.now(); console.log(`desk-release-hold: ${Math.ceil((end - Date.now()) / 60000)} minutes left`); }
  }
  if (Date.now() < Date.parse(d.until)) {
    // The job cannot wait longer, and the release still holds staging: fail instead of writing into it.
    // The alert job opens an issue; the stories are on main and go out with the next Desk release.
    summary(`desk-release-hold: waited the most one job can, but the release still holds staging until ${d.until}. Nothing was published; the next Desk release after the hold delivers these stories.`);
    process.exit(1);
  }
  summary(`desk-release-hold: hold over at ${new Date().toISOString()}; releasing.`);
}

function selfTest() {
  const now = Date.parse('2026-12-22T12:00:00Z');
  const cases = [
    ['empty means no hold', holdDecision({ holdUntil: '', now }).action === 'none'],
    ['unset means no hold', holdDecision({ holdUntil: undefined, now }).action === 'none'],
    ['a past instant releases now', holdDecision({ holdUntil: '2026-12-22T11:59Z', now }).action === 'none'],
    ['a future instant waits exactly until then', (() => { const d = holdDecision({ holdUntil: '2026-12-22T13:30Z', now }); return d.action === 'wait' && d.waitMs === 90 * 60000 && !d.clamped; })()],
    ['seconds are accepted', holdDecision({ holdUntil: '2026-12-22T12:00:30Z', now }).waitMs === 30000],
    ['a long hold is clamped below the job limit', (() => { const d = holdDecision({ holdUntil: '2026-12-23T12:00Z', now }); return d.action === 'wait' && d.waitMs === MAX_WAIT_MS && d.clamped; })()],
    ['a local time is refused, not guessed', holdDecision({ holdUntil: '2026-12-22T13:00', now }).action === 'invalid'],
    ['an offset is refused', holdDecision({ holdUntil: '2026-12-22T13:00-05:00', now }).action === 'invalid'],
    ['words are refused', holdDecision({ holdUntil: 'tomorrow', now }).action === 'invalid'],
    ['an impossible date is refused', holdDecision({ holdUntil: '2026-13-40T99:99Z', now }).action === 'invalid'],
    ['a rolled-over date is refused', holdDecision({ holdUntil: '2026-02-30T12:00Z', now }).action === 'invalid'],
    ['hour 24 is refused', holdDecision({ holdUntil: '2026-12-22T24:00Z', now }).action === 'invalid'],
  ];
  let failed = 0;
  for (const [name, ok] of cases) { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); }
  console.log(`desk-release-hold --self-test: ${cases.length - failed}/${cases.length} passed`);
  if (failed) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  if (process.argv.includes('--self-test')) selfTest();
  else if (process.argv.includes('--wait')) await wait();
  else { console.error('usage: desk-release-hold.mjs --wait | --self-test'); process.exit(2); }
}
