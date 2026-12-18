import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  validateReport, validateBallot, validateCorrections, verifyExcerpts, reportDepth, reportWords,
  independentWords, copiedRun, ballotSummary, eligiblePersonaIds, MAX_COPIED_WORDS,
} from '../scripts/lib/desk-report.mjs';
import { evidencePack, writeReport, dateIsStated, passageProblems } from '../scripts/lib/desk-report-author.mjs';

const DAYS = new URL('../data/news-desk/days/', import.meta.url);
const published = fs.readdirSync(DAYS).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(new URL(f, DAYS), 'utf8')))
  .flatMap((day) => day.stories.map((story) => ({ date: day.date, story })));
const sample = published.find(({ story }) => reportDepth(story) === 'report');
const clone = (value) => JSON.parse(JSON.stringify(value));

test('every published report, vote and correction meets its contract', () => {
  const reported = published.filter(({ story }) => story.report);
  assert.ok(reported.length >= 15);
  for (const { date, story } of published) {
    assert.deepEqual([...validateReport(story, { date }), ...validateBallot(story), ...validateCorrections(story)], [], story.slug);
  }
});

test('a report with no personas at all is still a full article', () => {
  const { story, date } = clone(sample);
  for (const key of ['body', 'stances', 'transcript', 'predictions']) story[key] = [];
  assert.deepEqual(validateReport(story, { date }), []);
  assert.equal(reportDepth(story), 'report');
  assert.ok(independentWords(story) >= 600);
});

test('a missing section, an uncaptured source and an invented number are each rejected', () => {
  for (const damage of [
    (r) => { r.sections = r.sections.filter((s) => s.id !== 'unknown'); },
    (r) => { r.sections[0].paragraphs[0].sources = ['https://not-a-source.test/x']; },
    (r) => { r.sections[0].paragraphs[0].text += ' The total was 918,273,645 dollars.'; },
  ]) {
    const { story, date } = clone(sample);
    damage(story.report);
    assert.notDeepEqual(validateReport(story, { date }), []);
  }
});

test('an excerpt that is not in the captured page fails verification', () => {
  const evidence = [{ url: 'https://a.test/1', publisher: 'A', excerpt: 'The agency announced the order on Monday.' }];
  assert.equal(verifyExcerpts({ evidence }, new Map([['https://a.test/1', 'Intro. The agency announced the order on Monday. More.']])).length, 0);
  assert.equal(verifyExcerpts({ evidence }, new Map([['https://a.test/1', 'Something else entirely.']])).length, 1);
});

test('long copied runs are caught and short shared phrases are not', () => {
  const words = Array.from({ length: MAX_COPIED_WORDS + 5 }, (_, i) => `word${String.fromCharCode(97 + i)}`).join(' ');
  assert.ok(copiedRun(`Before ${words} after`, `Source ${words} end`));
  assert.equal(copiedRun('the company said on Monday', 'the company said on Monday that it would stop'), '');
});

const SENTENCES = [
  'The Harbor Agency approved the new ferry schedule on December 3, 2026.',
  'The schedule adds 12 crossings each weekday between the two main terminals.',
  'Riders had asked for later boats since the summer timetable was cut.',
  'The agency said ticket prices will stay at 4 dollars for adults.',
  'A riders group called the plan welcome but asked for weekend service.',
  'The operator has not said how many crew members it will hire.',
  'The agency will review passenger numbers again in March 2027.',
  'Local shops near the north terminal expect more evening customers.',
  'The union representing deckhands said it was still studying the plan.',
];
const sources = [{ ok: true, url: 'https://harbor.test/a', publisher: 'Harbor News', text: SENTENCES.join(' ') }];
// Distinct filler per paragraph: the contract rejects a sentence used twice.
const WORDS = ['amber', 'birch', 'cedar', 'delta', 'ember', 'fjord', 'grove', 'heath', 'islet', 'jetty'];
let turn = 0;
const pad = () => { turn += 1; return `People near the ${WORDS[turn % 10]} pier described how ${Array.from({ length: 34 }, (_, i) => WORDS[(i * turn + turn) % 10]).join(' ')} changed.`; };
const para = (text, ids) => ({ text: `${text} ${pad()}`, evidence: ids });
const event = { recap: 'The Harbor Agency has approved a new ferry schedule that adds crossings on weekdays. Adult fares do not change. Riders had pressed for later boats after an earlier cut, and the agency says it will look at passenger numbers again in the new year before deciding on more.', happened: { heading: 'More weekday boats', paragraphs: [para('The agency added 12 weekday crossings.', ['E1', 'E2']), para('Adult tickets remain 4 dollars.', ['E4'])] }, background: { heading: 'A summer cut', paragraphs: [] }, timeline: [{ date: '2026-12-03', text: 'The agency approves the schedule.', evidence: 'E1' }] };
const meaning = { people: { heading: 'Evening riders gain', paragraphs: [para('Later boats help evening riders.', ['E3', 'E8'])] }, readings: { heading: 'Support with a request', paragraphs: [para('A riders group welcomed it and wants weekends covered.', ['E5'])] }, unknown: { heading: 'Crew numbers are missing', paragraphs: [para('The operator has not given a hiring figure.', ['E6'])] }, next: { heading: 'A review in March', paragraphs: [para('The agency plans a review in March 2027.', ['E7'])] } };
const fakeModel = (over = {}) => async ({ schema }) => ({ ok: true, model: 'test-model', content: JSON.stringify(Object.hasOwn(schema.properties, 'recap') ? { ...event, ...over.event } : { ...meaning, ...over.meaning }) });
const story = { slug: 's', headline: 'Ferry schedule grows', facts: [], body: [] };
const evidence = evidencePack(sources);

test('the author turns captured sentences into a cited report', async () => {
  assert.equal(evidence.length, SENTENCES.length);
  const result = await writeReport({ story, date: '2026-12-04', evidence, infer: fakeModel() });
  assert.equal(result.ok, true, result.reason);
  assert.equal(reportWords(result.report), result.words);
  assert.ok(result.report.evidence.every((e) => SENTENCES.includes(e.excerpt)));
});

test('an unsupported paragraph is removed, and an empty required section means no report', async () => {
  const bad = para('The plan cost 88 million dollars.', ['E2']);
  const trimmed = await writeReport({ story, date: '2026-12-04', evidence, infer: fakeModel({ event: { happened: { heading: 'x y z', paragraphs: [...event.happened.paragraphs, bad] } } }) });
  assert.equal(trimmed.ok, true, trimmed.reason);
  assert.ok(!JSON.stringify(trimmed.report).includes('88 million'));
  const none = await writeReport({ story, date: '2026-12-04', evidence, infer: fakeModel({ meaning: { next: { heading: 'x y z', paragraphs: [bad] } } }) });
  assert.equal(none.ok, false);
});

test('no model answer or too little source text means no report', async () => {
  assert.equal((await writeReport({ story, date: '2026-12-04', evidence, infer: async () => ({ ok: false, state: 'quota' }) })).ok, false);
  assert.equal((await writeReport({ story, date: '2026-12-04', evidence: evidence.slice(0, 5), infer: fakeModel() })).calls, 0);
});

test('timeline dates and figures must be printed in the cited sentence', () => {
  assert.equal(dateIsStated('2026-12-03', SENTENCES[0]), true);
  assert.equal(dateIsStated('2026-12-04', SENTENCES[0]), false);
  assert.ok(passageProblems('It adds 12 crossings.', ['E1'], evidence).length);
  assert.equal(passageProblems('It adds 12 crossings.', ['E2'], evidence).length, 0);
});

test('a vote must account for every persona, and silence is reported as silence', () => {
  const eligible = eligiblePersonaIds();
  const votes = eligible.slice(0, 5).map((personaId, i) => ({ personaId, choice: ['yes', 'yes', 'no', 'abstain', 'yes'][i], reason: 'The published terms support this view.', uncertainty: 'Whether the terms will last.', responseSha256: 'a'.repeat(64), model: 'm' }));
  const ballot = { question: 'Is the plan fair?', heldAt: '2026-12-17T00:00:00.000Z', eligible, votes, rebuttals: [] };
  assert.deepEqual(validateBallot({ ballot }), []);
  const summary = ballotSummary(ballot);
  assert.deepEqual([summary.yes, summary.no, summary.abstain], [3, 1, 1]);
  assert.equal(summary.noResponse.length, eligible.length - 5);
  assert.notDeepEqual(validateBallot({ ballot: { ...ballot, votes: [...votes, votes[0]] } }), []);
  assert.notDeepEqual(validateBallot({ ballot: { ...ballot, votes: [{ ...votes[0], responseSha256: undefined }, ...votes.slice(1)] } }), []);
});

test('a correction needs a date and a full sentence', () => {
  assert.deepEqual(validateCorrections({ corrections: [{ date: '2026-12-17', text: 'An earlier version gave the wrong date for the order.' }] }), []);
  assert.notDeepEqual(validateCorrections({ corrections: [{ date: 'today', text: 'Fixed.' }] }), []);
});
