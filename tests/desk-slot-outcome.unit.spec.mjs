// A green Desk run must say whether it published anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderOutcome, slotOutcome } from '../scripts/desk-slot-outcome.mjs';
import { deriveReceipt, SLOTS_UTC } from '../scripts/build-newsroom-run.mjs';

const done = { radar: '0', verdict: 'queued', prepare: '0', author: '0', art: '0', promote: '0' };

test('each stopping point has its own outcome', () => {
  assert.equal(slotOutcome(done).outcome, 'edition-accepted');
  const stopped = {
    'topic-search-failed': { radar: '1', prepare: '1', author: '', art: '', promote: '' },
    'sources-unreachable': { verdict: 'sources-unreachable', prepare: '1', author: '', art: '', promote: '' },
    'no-topic': { verdict: 'empty-queue', prepare: '1', author: '', art: '', promote: '' },
    'not-written': { author: '3', art: '', promote: '' },
    'art-not-ready': { art: '2', promote: '' },
    'held-by-editor': { promote: '1' },
  };
  for (const [expected, change] of Object.entries(stopped)) {
    const result = slotOutcome({ ...done, ...change });
    assert.equal(result.outcome, expected);
    assert.equal(result.accepted, false, expected);
  }
});

test('a skipped step never counts as a success', () => {
  assert.equal(slotOutcome({}).outcome, 'stopped-early');
  assert.equal(slotOutcome({ ...done, promote: '' }).accepted, false);
  assert.equal(slotOutcome({ ...done, promote: undefined }).accepted, false);
});

test('the run page separates a quiet slot from a delivery', () => {
  assert.match(renderOutcome(slotOutcome({ ...done, promote: '1' }), 'close').annotation, /^::warning title=Desk close slot: held-by-editor::Nothing published\./);
  assert.match(renderOutcome(slotOutcome(done), 'wire').annotation, /^::notice .*Edition accepted\./);
});

test('the publisher reports the outcome on every run', () => {
  const workflow = fs.readFileSync(new URL('../.github/workflows/news-publish.yml', import.meta.url), 'utf8');
  const step = workflow.slice(workflow.indexOf('- name: Name the slot outcome'));
  assert.ok(workflow.indexOf('- name: Name the slot outcome') < workflow.indexOf('- name: Desk gates'));
  assert.match(step, /^- name: Name the slot outcome\s+id: slot-outcome\s+if: always\(\)/);
  for (const name of ['RADAR', 'VERDICT', 'PREPARE', 'AUTHOR', 'ART', 'PROMOTE', 'EDITION']) assert.match(step, new RegExp(`SLOT_${name}: `));
});

test('the public receipt does not describe a quiet run as a published edition', () => {
  const workflowText = SLOTS_UTC.map(slot => { const [h, m] = slot.split(':'); return `${m} ${Number(h)} * * *`; }).join('\n');
  const at = (published, lastStartedAt) => deriveReceipt({
    workflowText,
    ci: { generatedAt: '2026-12-31T19:00:00Z', scheduledWorkflows: [{ name: 'The Desk — Scheduled Publish', lastConclusion: 'success', lastUpdatedAt: '2026-12-31T18:31:25Z', lastStartedAt }] },
    feed: { generatedAt: '2026-12-31T12:30:00Z', items: [{ date_published: published }] },
    days: [{ date: '2026-12-31', simulated: false, stories: [{ slug: 'x' }] }],
  });
  assert.equal(at('2026-12-31T12:25:43Z').lastRunOutcome, 'no-new-edition');
  assert.equal(at('2026-12-31T18:24:00Z').lastRunOutcome, 'edition-published');
  assert.equal(at('2026-12-31T18:40:00Z').lastRunOutcome, 'no-new-edition', 'a later story is not evidence for an earlier run');
  assert.equal(at('2026-12-31T17:55:00Z', '2026-12-31T18:07:40Z').lastRunOutcome, 'no-new-edition', 'a story filed before the run started belongs to another run');
  assert.equal(at('2026-12-31T18:24:00Z', '2026-12-31T18:07:40Z').lastRunOutcome, 'edition-published');
});
