import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from '../scripts/lib/safe-spawn.mjs';

test('immutable staging real-filesystem transactions preserve preimages and refuse unsafe inputs', () => {
  const result = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', 'tests/staging-immutable.unit.py'], {
    encoding: 'utf8', windowsHide: true, timeout: 30000,
  });
  assert.equal(result.status, 0, result.stderr || String(result.error || 'Python transaction tests failed'));
  const output = String(result.stdout || '') + String(result.stderr || '');
  const count = Number(/Ran (\d+) tests/.exec(output)?.[1] || 0);
  const skipped = Number(/skipped=(\d+)/.exec(output)?.[1] || 0);
  assert.ok(count >= 15 && count - skipped >= 11, 'real transaction coverage must execute; platform skips remain explicit');
});
