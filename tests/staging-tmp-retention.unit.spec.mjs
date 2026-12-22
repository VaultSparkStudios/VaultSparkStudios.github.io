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
    const preparedAt = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T00:00:00Z`;
    fs.writeFileSync(path.join(prep, 'preparation.json'), JSON.stringify({ sourceHead: letter.repeat(40), preparedAt }));
    if (receipt) {
      const rd = path.join(root, '.cache', 'S419', 'current-stage-install', letter.repeat(40));
      fs.mkdirSync(rd, { recursive: true });
      fs.writeFileSync(path.join(rd, 'NATIVE_INSTALL_RECEIPT.json'), JSON.stringify({ deploy: { id: stamp }, archive: { sha256: crypto.createHash('sha256').update(body).digest('hex'), bytes: body.length } }));
    }
  }
  return { root, dir };
}

test('keeps current staging, its rollback and the failed attempt since; removes older builds', t => {
  const { root, dir } = fixture(t);
  const plan = planRetention({ root });
  assert.deepEqual(plan.verified.sort(), ['20261203000000', '20261204000000']);
  assert.deepEqual([...new Set(plan.archives.filter(a => a.keep).map(a => a.stamp))].sort(), ['20261203000000', '20261204000000', '20261205000000']);
  assert.equal(applyArchives(plan).removed, 4);
  assert.equal(applyPrepared(plan).removed, 2);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['isolated-data-cccccc', 'isolated-data-dddddd', 'isolated-data-eeeeee',
    'vaultspark-staging-20261203000000.files', 'vaultspark-staging-20261203000000.tgz',
    'vaultspark-staging-20261204000000.files', 'vaultspark-staging-20261204000000.tgz',
    'vaultspark-staging-20261205000000.files', 'vaultspark-staging-20261205000000.tgz']);
});

test('a failed attempt older than the rollback build is removed', t => {
  const { root } = fixture(t);
  const plan = planRetention({ root, keep: [] });
  // Simulate two more installs: the failed attempt now predates the rollback build.
  for (const [stamp, letter] of [['20261206000000', 'g'], ['20261207000000', 'h']]) {
    const body = Buffer.from('archive ' + stamp);
    const dir = path.join(root, '.cache', 'staging-tmp');
    fs.writeFileSync(path.join(dir, `vaultspark-staging-${stamp}.tgz`), body);
    fs.writeFileSync(path.join(dir, `vaultspark-staging-${stamp}.files`), 'members');
    const rd = path.join(root, '.cache', 'S419', 'current-stage-install', letter.repeat(40));
    fs.mkdirSync(rd, { recursive: true });
    fs.writeFileSync(path.join(rd, 'NATIVE_INSTALL_RECEIPT.json'), JSON.stringify({ deploy: { id: stamp }, archive: { sha256: crypto.createHash('sha256').update(body).digest('hex'), bytes: body.length } }));
  }
  assert.ok(plan.archives.find(a => a.stamp === '20261205000000').keep);
  const later = planRetention({ root });
  assert.ok(!later.archives.find(a => a.stamp === '20261205000000').keep);
  assert.ok(!later.prepared.find(p => p.name === 'isolated-data-eeeeee').keep);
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

test('a rollback retains the sealed predecessor even when it is older than two installs', t => {
  const { root } = fixture(t);
  const dir = path.join(root, '.cache', 'S419', 'current-stage-install', 'd'.repeat(40));
  fs.writeFileSync(path.join(dir, 'PREDECESSOR_SEAL.json'), JSON.stringify({ observedPredecessorSourceCommit: 'a'.repeat(40) }));
  const plan = planRetention({ root });
  assert.ok(plan.verified.includes('20261201000000'));
  assert.ok(plan.prepared.find(p => p.name === 'isolated-data-aaaaaa').keep);
  assert.equal(plan.removeArchives.length, 2);
  assert.equal(plan.removePrepared[0].name, 'isolated-data-bbbbbb');
});

test('a sealed standalone predecessor keeps its own archive and tree', t => {
  const { root, dir } = fixture(t);
  const name = 'isolated-data-aaaaaa';
  const file = '.cache/staging-tmp/' + name + '/tree/api/staging-deploy-receipt.json';
  const payload = Buffer.from('standalone');
  const body = JSON.stringify({ source: { commitSha: 'f'.repeat(40) }, deploy: { id: '20261130000000' },
    archive: { sha256: crypto.createHash('sha256').update(payload).digest('hex'), bytes: payload.length } });
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), body);
  const archive = path.join(dir, 'vaultspark-staging-20261130000000.tgz');
  fs.writeFileSync(archive, payload);
  const seal = path.join(root, '.cache', 'S419', 'current-stage-install', 'd'.repeat(40), 'PREDECESSOR_SEAL.json');
  fs.writeFileSync(seal, JSON.stringify({ observedPredecessorSourceCommit: 'f'.repeat(40),
    nativeReceipt: { file, sha256: crypto.createHash('sha256').update(body).digest('hex') } }));
  const plan = planRetention({ root });
  assert.ok(plan.archives.find(a => a.stamp === '20261130000000').keep);
  assert.ok(plan.prepared.find(p => p.name === name).keep);
  assert.ok(plan.verified.includes('20261130000000'));
  fs.writeFileSync(archive, 'STANDALONE');
  assert.throws(() => planRetention({ root }), /no longer matches/);
  fs.writeFileSync(archive, payload);
  fs.appendFileSync(path.join(root, file), ' ');
  assert.throws(() => planRetention({ root }), /predecessor receipt/);
  fs.unlinkSync(path.join(root, file));
  const unresolved = planRetention({ root });
  assert.deepEqual(unresolved.missingPredecessors, ['20261204000000']);
  assert.ok(unresolved.archives.find(a => a.stamp === '20261130000000').keep);
});

test('a manifest cannot replace its archive and a payload alone is incomplete', t => {
  const { root, dir } = fixture(t);
  fs.unlinkSync(path.join(dir, 'vaultspark-staging-20261204000000.tgz'));
  fs.unlinkSync(path.join(dir, 'vaultspark-staging-20261203000000.files'));
  const plan = planRetention({ root });
  assert.deepEqual(plan.missingKeeps, ['20261204000000']);
  assert.deepEqual(plan.missingManifests, ['20261203000000']);
  assert.deepEqual(plan.verified, ['20261203000000']);
});
