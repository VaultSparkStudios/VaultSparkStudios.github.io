import test from 'node:test';
import assert from 'node:assert/strict';
import { backlogMayContinue } from '../scripts/desk-art-autopilot.mjs';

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
