import test from 'node:test';
import assert from 'node:assert/strict';
import { backlogMayContinue, generateWithSecondPass } from '../scripts/desk-art-autopilot.mjs';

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
