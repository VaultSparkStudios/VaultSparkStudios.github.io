// Real local Git worktree fixtures only; no provider, model or publication operations.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from '../scripts/lib/safe-spawn.mjs';
import { DeskWorkUnsupported, clearSavedDeskWork, restoreDeskWork, saveDeskWork, verifySavedDeskWork } from '../scripts/lib/desk-saved-work.mjs';
import { prepareOwnedDeskWorktree } from '../scripts/desk-art-autopilot.mjs';

const run = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 16777216 });
  return { status: r.status, out: (r.stdout || '') + (r.stderr || '') };
};
const git = (cwd, ...args) => { const r = run(cwd, ...args); assert.equal(r.status, 0, args.join(' ') + ': ' + r.out); return r.out.trim(); };

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-desk-saved-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, '.cache/desk-art-staging'), worktree = path.join(home, '_wt');
  git(root, 'init', '-q');
  for (const [key, value] of [['user.name', 'Fixture'], ['user.email', 'fixture@example.invalid'], ['core.autocrlf', 'false'], ['core.hooksPath', path.join(root, '.nohooks')]]) git(root, 'config', key, value);
  fs.writeFileSync(path.join(root, 'file.txt'), 'base');
  fs.writeFileSync(path.join(root, 'gone.txt'), 'base');
  fs.writeFileSync(path.join(root, '.gitignore'), '.cache/\nignored/\nnode_modules\n');
  git(root, 'add', '.'); git(root, 'commit', '-qm', 'base'); git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(root, 'worktree', 'add', '--detach', worktree, 'origin/main');
  const write = (file, value) => { const f = path.join(worktree, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, value); };
  return { root, home, worktree, write, read: (file) => fs.readFileSync(path.join(worktree, file)) };
}
function dirty(f) {
  f.write('file.txt', 'changed');
  fs.rmSync(path.join(f.worktree, 'gone.txt'));
  f.write('new dir/draft é.txt', 'unpublished');
  f.write('ignored/art/deep.png', Buffer.from([0, 1, 255]));
  f.write('staged.txt', 'staged'); git(f.worktree, 'add', 'staged.txt');
}

test('every kind of leftover work comes back byte for byte', (t) => {
  const f = fixture(t); dirty(f);
  f.write('own.txt', 'private'); git(f.worktree, 'add', 'own.txt'); git(f.worktree, 'commit', '-qm', 'private', '--', 'own.txt');
  const destination = path.join(f.home, '_saved-a'), head = git(f.worktree, 'rev-parse', 'HEAD');
  const manifest = saveDeskWork({ worktree: f.worktree, destination, run });
  assert.equal(manifest.commits.count, 1);
  assert.deepEqual(manifest.deleted, ['gone.txt']);
  clearSavedDeskWork({ directory: destination, worktree: f.worktree, run });
  assert.equal(f.read('file.txt').toString(), 'base');
  assert.equal(f.read('gone.txt').toString(), 'base');
  for (const file of ['new dir/draft é.txt', 'ignored/art/deep.png', 'staged.txt']) assert.equal(fs.existsSync(path.join(f.worktree, file)), false, file);
  git(f.worktree, 'checkout', '-q', '--detach', 'origin/main');
  restoreDeskWork({ directory: destination, worktree: f.worktree, run });
  assert.equal(git(f.worktree, 'rev-parse', 'HEAD'), head);
  assert.equal(f.read('file.txt').toString(), 'changed');
  assert.equal(f.read('new dir/draft é.txt').toString(), 'unpublished');
  assert.deepEqual(f.read('ignored/art/deep.png'), Buffer.from([0, 1, 255]));
  assert.equal(f.read('staged.txt').toString(), 'staged');
  assert.equal(f.read('own.txt').toString(), 'private');
  assert.equal(fs.existsSync(path.join(f.worktree, 'gone.txt')), false);
});

test('a linked node_modules is noted and its target is left alone', (t) => {
  const f = fixture(t), target = path.join(f.root, '.cache/real-modules');
  fs.mkdirSync(target, { recursive: true }); fs.writeFileSync(path.join(target, 'keep.txt'), 'keep');
  fs.symlinkSync(target, path.join(f.worktree, 'node_modules'), 'junction');
  dirty(f);
  const destination = path.join(f.home, '_saved-b'), manifest = saveDeskWork({ worktree: f.worktree, destination, run });
  assert.deepEqual(manifest.skippedLinks, ['node_modules']);
  clearSavedDeskWork({ directory: destination, worktree: f.worktree, run });
  assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep');
  assert.ok(fs.lstatSync(path.join(f.worktree, 'node_modules')).isSymbolicLink());
});

test('nothing is cleared when the bundle is damaged or the checkout has moved on', (t) => {
  const f = fixture(t); dirty(f);
  const destination = path.join(f.home, '_saved-c');
  saveDeskWork({ worktree: f.worktree, destination, run });
  f.write('late.txt', 'written after saving');
  assert.throws(() => clearSavedDeskWork({ directory: destination, worktree: f.worktree, run }), /changed after saving/);
  fs.rmSync(path.join(f.worktree, 'late.txt'));
  fs.writeFileSync(path.join(destination, 'files/file.txt'), 'CHANGED');
  assert.throws(() => verifySavedDeskWork(destination), /damaged/);
  assert.throws(() => clearSavedDeskWork({ directory: destination, worktree: f.worktree, run }), /damaged/);
  assert.equal(f.read('file.txt').toString(), 'changed');
  assert.equal(f.read('new dir/draft é.txt').toString(), 'unpublished');
});

test('a manifest path cannot leave the bundle', (t) => {
  const f = fixture(t); dirty(f);
  const destination = path.join(f.home, '_saved-d'), file = path.join(destination, 'manifest.json');
  saveDeskWork({ worktree: f.worktree, destination, run });
  const manifest = JSON.parse(fs.readFileSync(file)); manifest.files[0].path = '../../outside.txt';
  fs.writeFileSync(file, JSON.stringify(manifest));
  assert.throws(() => restoreDeskWork({ directory: destination, worktree: f.worktree, run }), DeskWorkUnsupported);
});

test('the art job reuses its checkout and keeps a small bundle', (t) => {
  const f = fixture(t); dirty(f);
  const result = prepareOwnedDeskWorktree({ root: f.root, worktree: f.worktree, run });
  assert.match(path.basename(result.preserved), /^_saved-/);
  assert.equal(verifySavedDeskWork(result.preserved).files.length, 4);
  assert.equal(fs.existsSync(path.join(result.preserved, '.git')), false);
  assert.equal(f.read('file.txt').toString(), 'base');
  assert.deepEqual(fs.readdirSync(f.home).filter((name) => name.startsWith('_wt-preserved-')), []);
});

test('a nested repository keeps the whole checkout', (t) => {
  const f = fixture(t);
  fs.mkdirSync(path.join(f.worktree, 'nested')); git(path.join(f.worktree, 'nested'), 'init', '-q');
  f.write('nested/x.txt', 'x');
  const result = prepareOwnedDeskWorktree({ root: f.root, worktree: f.worktree, run });
  assert.match(path.basename(result.preserved), /^_wt-preserved-/);
  assert.equal(fs.readFileSync(path.join(result.preserved, 'nested/x.txt'), 'utf8'), 'x');
});

test('a failed save stops the job with the checkout untouched', (t) => {
  const f = fixture(t); dirty(f);
  const failing = (cwd, ...args) => (args[0] === 'rev-list' ? { status: 1, out: '' } : run(cwd, ...args));
  assert.throws(() => prepareOwnedDeskWorktree({ root: f.root, worktree: f.worktree, run: failing }), /inspect before retry/);
  assert.equal(f.read('file.txt').toString(), 'changed');
  assert.equal(f.read('staged.txt').toString(), 'staged');
});
