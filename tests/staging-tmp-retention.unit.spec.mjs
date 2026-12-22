import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { planRetention, applyArchives, applyPrepared } from '../scripts/staging-tmp-retention.mjs';
import { removePreparedCopy } from '../scripts/lib/staging-archive-retention.mjs';

// Five isolated staging builds; the newest has no install receipt (a failed attempt).
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'website-staging-tmp-retention-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, '.cache', 'staging-tmp');
  fs.mkdirSync(dir, { recursive: true });
  const builds = [['20261201000000', 'a'], ['20261202000000', 'b'], ['20261203000000', 'c'], ['20261204000000', 'd'], ['20261205000000', 'e', false]];
  for (const [stamp, letter, receipt = true] of builds) {
    const body = Buffer.from('archive ' + stamp);
    fs.writeFileSync(path.join(dir, `vaultspark-staging-${stamp}.tgz`), body);
    fs.writeFileSync(path.join(dir, `vaultspark-staging-${stamp}.files`), 'members');
    const prep = path.join(dir, 'isolated-data-' + letter.repeat(6));
    fs.mkdirSync(path.join(prep, 'tree'), { recursive: true });
    fs.writeFileSync(path.join(prep, 'preparation.json'), JSON.stringify({ sourceHead: letter.repeat(40) }));
    if (receipt) {
      const rd = path.join(root, '.cache', 'S419', 'current-stage-install', letter.repeat(40));
      fs.mkdirSync(rd, { recursive: true });
      fs.writeFileSync(path.join(rd, 'NATIVE_INSTALL_RECEIPT.json'), JSON.stringify({ deploy: { id: stamp }, archive: { sha256: crypto.createHash('sha256').update(body).digest('hex'), bytes: body.length } }));
    }
  }
  return { root, dir };
}

test('keeps current staging and its rollback build, removes older and failed builds', t => {
  const { root, dir } = fixture(t);
  const plan = planRetention({ root });
  assert.deepEqual(plan.verified.sort(), ['20261203000000', '20261204000000']);
  assert.deepEqual([...new Set(plan.archives.filter(a => a.keep).map(a => a.stamp))].sort(), ['20261203000000', '20261204000000']);
  assert.equal(applyArchives(plan).removed, 6);
  assert.equal(applyPrepared(plan).removed, 3);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['isolated-data-cccccc', 'isolated-data-dddddd',
    'vaultspark-staging-20261203000000.files', 'vaultspark-staging-20261203000000.tgz',
    'vaultspark-staging-20261204000000.files', 'vaultspark-staging-20261204000000.tgz']);
});

test('release-tag commits and explicit keeps protect their prepared copies and archives', t => {
  const { root } = fixture(t);
  const plan = planRetention({ root, releaseCommits: ['a'.repeat(40)], keep: ['20261205000000', 'isolated-data-eeeeee'] });
  assert.ok(plan.prepared.find(p => p.name === 'isolated-data-aaaaaa').keep);
  assert.ok(plan.prepared.find(p => p.name === 'isolated-data-eeeeee').keep);
  assert.ok(plan.archives.filter(a => a.stamp === '20261205000000').every(a => a.keep));
  assert.ok(!plan.archives.find(a => a.stamp === '20261201000000').keep);
});

test('a kept archive that no longer matches its receipt stops before anything is removed', t => {
  const { root, dir } = fixture(t);
  fs.writeFileSync(path.join(dir, 'vaultspark-staging-20261204000000.tgz'), 'tampered');
  assert.throws(() => planRetention({ root }), /no longer matches/);
  assert.equal(fs.readdirSync(dir).length, 15);
});

test('a verified standalone deploy removes only its own prepared copy', t => {
  const { root, dir } = fixture(t);
  const own = path.join(dir, 'isolated-data-aaaaaa');
  assert.deepEqual(removePreparedCopy({ root, directory: own }), { removed: '.cache/staging-tmp/isolated-data-aaaaaa' });
  assert.equal(fs.existsSync(own), false);
  assert.ok(fs.existsSync(path.join(dir, 'isolated-data-bbbbbb')));
  for (const directory of [path.join(root, '.cache'), path.join(dir, 'isolated-data-aaaaaa', '..', '..'), path.join(root, 'isolated-data-bbbbbb'), path.join(dir, 'vaultspark-staging-20261201000000.tgz')]) {
    assert.throws(() => removePreparedCopy({ root, directory }), /outside fixed namespace/);
  }
  assert.equal(fs.readdirSync(dir).length, 14);
});

test('entries outside the naming scheme and bad keep values are never acted on', t => {
  const { root, dir } = fixture(t);
  fs.writeFileSync(path.join(dir, 'notes.txt'), 'keep');
  const plan = planRetention({ root });
  applyArchives(plan); applyPrepared(plan);
  assert.ok(plan.unknown.includes('notes.txt'));
  assert.ok(fs.existsSync(path.join(dir, 'notes.txt')));
  assert.throws(() => planRetention({ root, keep: ['../../etc'] }), /neither a stamp/);
});
