import test from 'node:test';
import assert from 'node:assert/strict';
import { backlogMayContinue, editionOrBacklog, generateWithSecondPass, runRequiredEditionCommands, subscriptionEditionPlan } from '../scripts/desk-art-autopilot.mjs';

test('S423: one weak image costs only itself; setup, scoped and new-edition failures still refuse', () => {
  const out = 'working\n\n3 staged · 1 failed · results: results.ndjson\n';
  assert.equal(backlogMayContinue({ status: 0 }), true);
  assert.equal(backlogMayContinue({ status: 1, out }), true);
  assert.equal(backlogMayContinue({ status: 1, out, scoped: true }), false);
  assert.equal(backlogMayContinue({ status: 1, out, newEdition: true }), false);
  assert.equal(backlogMayContinue({ status: 1, out: '0 staged · 2 failed · results: r' }), false);
  assert.equal(backlogMayContinue({ status: 1, out: 'timed out' }), false);
  assert.equal(backlogMayContinue({ status: 2, out }), false);
});

test('a failed image gets one second pass, and only then', () => {
  const passes = (results, options = {}) => { let n = 0; const notes = []; const r = generateWithSecondPass({ generate: () => results[n++], logger: (m) => notes.push(m), ...options }); return { ...r, calls: n, notes }; };
  const failedOnce = { status: 1, out: '1 staged · 1 failed · results: r' };
  const clean = { status: 0, out: '2 staged · 0 failed · results: r' };
  const recovered = passes([failedOnce, clean]);
  assert.equal(recovered.calls, 2);
  assert.equal(recovered.passes, 2);
  assert.equal(recovered.generation, clean);
  assert.equal(recovered.notes.length, 1);
  assert.equal(passes([clean, clean]).calls, 1);
  const stillFailing = passes([failedOnce, failedOnce, clean]);
  assert.equal(stillFailing.calls, 2);
  assert.equal(stillFailing.generation, failedOnce);
  assert.equal(backlogMayContinue({ status: stillFailing.generation.status, out: stillFailing.generation.out, newEdition: true }), false);
  assert.equal(passes([failedOnce, clean], { force: true }).calls, 1);
  assert.equal(passes([{ status: 2, out: 'preflight refused' }, clean]).calls, 1);
  assert.equal(passes([{ status: 1, out: 'timed out' }, clean]).calls, 1);
  assert.equal(passes([{ status: 1, out: '0 staged · 2 failed · results: r' }, clean]).calls, 2);
});

test('an edition without a sourced topic still lets the art backlog run, and nothing else does', () => {
  const plan = subscriptionEditionPlan('2026-12-26', 'midday');
  const refusal = '  ↷ skipped a-topic — no readable source:\n✗ no draftable topic yielded 2 distinct sourced facts after 3 attempt(s) — refusing an unauthorable draft\n';
  const attempt = (failing, out) => {
    const events = [];
    const run = (...command) => (command[0] === failing ? { status: 1, out } : { status: 0, out: '' });
    let error = null, result = null;
    try {
      result = editionOrBacklog({
        prepareEdition: () => { runRequiredEditionCommands(plan, run); return { date: '2026-12-26', edition: 'midday' }; },
        resetWorktree: () => events.push('reset'), logger: (m) => events.push(m),
      });
    } catch (e) { error = e.message; }
    return { events, result, error };
  };
  assert.deepEqual(attempt(null, '').result, { edition: { date: '2026-12-26', edition: 'midday' }, missed: false });
  const missed = attempt('scripts/news-draft-edition.mjs', refusal);
  assert.deepEqual(missed.result, { edition: null, missed: true });
  assert.equal(missed.events.at(-1), 'reset');
  assert.ok(missed.events.some((m) => m.startsWith('EDITION NOT WRITTEN')));
  for (const [step, out] of [
    ['scripts/news-draft-edition.mjs', '✗ no drafts for 2026-12-26'],
    ['scripts/author-news-edition.mjs', refusal],
    ['scripts/news-trend-radar.mjs', refusal],
  ]) {
    const refused = attempt(step, out);
    assert.match(refused.error, /^Desk edition step refused: /);
    assert.deepEqual(refused.events, []);
  }
  assert.throws(() => editionOrBacklog({
    prepareEdition: () => runRequiredEditionCommands(plan, (...c) => (c[0] === 'scripts/news-draft-edition.mjs' ? { status: 1, out: refusal } : { status: 0, out: '' })),
    resetWorktree: () => { throw Error('Desk clean worktree preparation incomplete'); },
  }), /worktree preparation incomplete/);
});
