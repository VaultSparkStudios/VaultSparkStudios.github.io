#!/usr/bin/env node
/**
 * Name what a scheduled Desk slot did (S439).
 *
 * The publisher tolerates a dropped slot, so a run that published nothing used
 * to look identical to one that did: both finished green. This prints one
 * outcome and its reason to the run page and never changes the run's result.
 * It runs once the editor has decided. An accepted edition still has to pass the
 * publication checks, and those fail the run themselves.
 * Input comes from the step statuses in SLOT_* variables. A skipped step has an
 * empty status, which is "did not run" and never "succeeded".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const passed = value => value === '0';
const ran = value => value !== undefined && value !== '';

export function slotOutcome({ radar, verdict, prepare, author, art, promote } = {}) {
  if (!passed(prepare)) {
    if (ran(radar) && !passed(radar)) return { outcome: 'topic-search-failed', accepted: false, reason: 'The topic search stopped with an error.' };
    if (verdict === 'sources-unreachable') return { outcome: 'sources-unreachable', accepted: false, reason: 'No news source could be reached.' };
    if (!ran(prepare)) return { outcome: 'stopped-early', accepted: false, reason: 'The run stopped before it chose a topic.' };
    return { outcome: 'no-topic', accepted: false, reason: 'No topic had enough sources to draft.' };
  }
  if (!passed(author)) return { outcome: 'not-written', accepted: false, reason: 'The writer was unavailable or every draft failed the standards check.' };
  if (!passed(art)) return { outcome: 'art-not-ready', accepted: false, reason: 'The article art failed its inspection.' };
  if (!passed(promote)) return { outcome: 'held-by-editor', accepted: false, reason: 'The editor held the finished story. The log names the rule.' };
  return { outcome: 'edition-accepted', accepted: true, reason: 'The editor accepted the edition. The publication checks run next.' };
}

export function renderOutcome(result, edition) {
  const lead = result.accepted ? 'Edition accepted' : 'Nothing published';
  return {
    annotation: `::${result.accepted ? 'notice' : 'warning'} title=Desk ${edition} slot: ${result.outcome}::${lead}. ${result.reason}`,
    summary: `### The Desk ${edition} slot\n\n**${lead}** (${result.outcome}). ${result.reason}\n`,
  };
}

function main(env = process.env) {
  const result = slotOutcome({
    radar: env.SLOT_RADAR, verdict: env.SLOT_VERDICT, prepare: env.SLOT_PREPARE, author: env.SLOT_AUTHOR,
    art: env.SLOT_ART, promote: env.SLOT_PROMOTE,
  });
  const edition = /^(wire|midday|close|latenight)$/.test(env.SLOT_EDITION || '') ? env.SLOT_EDITION : 'unknown';
  const text = renderOutcome(result, edition);
  console.log(text.annotation);
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, text.summary);
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `outcome=${result.outcome}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
