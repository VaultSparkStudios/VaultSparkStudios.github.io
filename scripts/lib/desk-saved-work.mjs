/**
 * desk-saved-work.mjs — keep what a Desk art run left behind without keeping the checkout.
 *
 * WHY (S435). An unfinished art run used to have its whole worktree moved aside. Each copy
 * was about 10 GB and held a few megabytes of work; fourteen of them took 133 GB.
 *
 * A saved bundle is a directory:
 *   files/<path>     exact bytes of every changed, untracked and ignored file
 *   commits.bundle   commits that are not on the base branch (only when there are any)
 *   status-before    raw git status
 *   manifest.json    head, deletions, and the size and sha256 of every file
 *
 * Nothing here deletes from the source checkout. `clearSavedDeskWork` does that, and only
 * for paths whose current bytes still match a bundle that has just been verified.
 * Anything this format cannot represent throws DeskWorkUnsupported, so the caller can keep
 * the whole checkout instead of losing something.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export class DeskWorkUnsupported extends Error {}

const GIT_STATUS = ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--ignored=matching'];
const hashFile = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const lstat = (file) => { try { return fs.lstatSync(file); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } };

function gitOut(run, cwd, ...args) {
  const result = run(cwd, ...args);
  if (!result || result.status !== 0) throw Error('Desk saved work: git ' + args[0] + ' failed');
  return result.out;
}

/** A repository path that stays inside its root and crosses no link. */
function inside(root, file) {
  if (typeof file !== 'string' || !file || file.includes('\\') || path.isAbsolute(file)
    || file.split('/').some((part) => !part || part === '.' || part === '..')) throw new DeskWorkUnsupported('Desk saved work: unsafe path');
  let current = root;
  const parts = file.split('/');
  for (const part of parts.slice(0, -1)) {
    current = path.join(current, part);
    const stat = lstat(current);
    if (stat && (stat.isSymbolicLink() || !stat.isDirectory())) throw new DeskWorkUnsupported('Desk saved work: linked parent for ' + file);
  }
  return path.join(root, ...parts);
}

/** Everything in the checkout that its commit does not hold. */
export function describeDeskWork({ worktree, run }) {
  const raw = gitOut(run, worktree, ...GIT_STATUS);
  const files = [], deleted = [], skippedLinks = [];
  const add = (file, state) => {
    const target = inside(worktree, file), stat = lstat(target);
    if (!stat) throw Error('Desk saved work: file vanished: ' + file);
    if (stat.isSymbolicLink()) {
      if (state !== 'ignored') throw new DeskWorkUnsupported('Desk saved work: link in ' + state + ' work: ' + file);
      skippedLinks.push(file); return;
    }
    if (stat.isDirectory()) {
      if (lstat(path.join(target, '.git'))) throw new DeskWorkUnsupported('Desk saved work: nested repository: ' + file);
      for (const name of fs.readdirSync(target).sort()) add(file + '/' + name, state);
      return;
    }
    if (!stat.isFile()) throw new DeskWorkUnsupported('Desk saved work: not a regular file: ' + file);
    files.push({ path: file, state, bytes: stat.size });
  };
  for (const entry of raw.split('\0').filter(Boolean)) {
    const code = entry.slice(0, 2), file = entry.slice(3).replace(/\/$/, '');
    if (code === '!!') add(file, 'ignored');
    else if (code === '??') add(file, 'untracked');
    else if (/[UC]/.test(code)) throw new DeskWorkUnsupported('Desk saved work: unresolved change: ' + file);
    else if (!lstat(inside(worktree, file))) deleted.push(file);
    else add(file, 'tracked');
  }
  return { raw, files, deleted, skippedLinks };
}

/** Write a bundle and prove every byte in it. The checkout is not changed. */
export function saveDeskWork({ worktree, destination, run, base = 'origin/main' }) {
  if (lstat(destination)) throw Error('Desk saved work: destination already exists');
  const head = gitOut(run, worktree, 'rev-parse', 'HEAD').trim();
  const work = describeDeskWork({ worktree, run });
  fs.mkdirSync(path.join(destination, 'files'), { recursive: true });
  fs.writeFileSync(path.join(destination, 'status-before'), work.raw, { flag: 'wx' });
  const files = [];
  for (const row of work.files) {
    const source = inside(worktree, row.path), target = path.join(destination, 'files', ...row.path.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
    const sha256 = hashFile(target);
    if (sha256 !== hashFile(source)) throw Error('Desk saved work: copy differs: ' + row.path);
    files.push({ ...row, sha256 });
  }
  const unpublished = Number(gitOut(run, worktree, 'rev-list', '--count', base + '..HEAD').trim());
  let commits = null;
  if (unpublished > 0) {
    const file = path.join(destination, 'commits.bundle');
    gitOut(run, worktree, 'bundle', 'create', file, 'HEAD', '--not', base);
    gitOut(run, worktree, 'bundle', 'verify', file);
    commits = { count: unpublished, sha256: hashFile(file) };
  }
  if (gitOut(run, worktree, ...GIT_STATUS) !== work.raw || gitOut(run, worktree, 'rev-parse', 'HEAD').trim() !== head) {
    throw Error('Desk saved work: checkout changed while saving');
  }
  const manifest = {
    kind: 'desk-saved-work-v1', savedAt: new Date().toISOString(), head, commits,
    deleted: work.deleted, skippedLinks: work.skippedLinks, files,
    totalBytes: files.reduce((sum, row) => sum + row.bytes, 0),
  };
  fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return verifySavedDeskWork(destination);
}

/** Read a bundle back from disk and compare it with its manifest. */
export function verifySavedDeskWork(directory) {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'));
  if (manifest.kind !== 'desk-saved-work-v1' || !/^[a-f0-9]{40}$/.test(manifest.head)) throw Error('Desk saved work: manifest invalid');
  for (const row of manifest.files) {
    const file = inside(path.join(directory, 'files'), row.path), stat = lstat(file);
    if (!stat?.isFile() || stat.size !== row.bytes || hashFile(file) !== row.sha256) throw Error('Desk saved work: bundle damaged: ' + row.path);
  }
  if (manifest.commits && hashFile(path.join(directory, 'commits.bundle')) !== manifest.commits.sha256) throw Error('Desk saved work: commits damaged');
  return manifest;
}

/** Put a bundle back into a clean checkout of its commit. */
export function restoreDeskWork({ directory, worktree, run }) {
  const manifest = verifySavedDeskWork(directory);
  if (manifest.commits) gitOut(run, worktree, 'fetch', '-q', path.join(directory, 'commits.bundle'), 'HEAD');
  if (gitOut(run, worktree, 'status', '--porcelain=v1', '-z', '--untracked-files=all')) throw Error('Desk saved work: restore target is not clean');
  gitOut(run, worktree, 'checkout', '-q', '--detach', '--no-overwrite-ignore', manifest.head);
  for (const row of manifest.files) {
    const target = inside(worktree, row.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(directory, 'files', ...row.path.split('/')), target);
    if (hashFile(target) !== row.sha256) throw Error('Desk saved work: restore differs: ' + row.path);
  }
  for (const file of manifest.deleted) fs.rmSync(inside(worktree, file), { force: true });
  return manifest;
}

/** Return a checkout to its commit, removing only work the verified bundle holds. */
export function clearSavedDeskWork({ directory, worktree, run }) {
  const manifest = verifySavedDeskWork(directory);
  if (gitOut(run, worktree, 'rev-parse', 'HEAD').trim() !== manifest.head) throw Error('Desk saved work: checkout moved after saving');
  const now = describeDeskWork({ worktree, run }), saved = new Map(manifest.files.map((row) => [row.path, row.sha256]));
  if (now.files.length !== saved.size || now.files.some((row) => saved.get(row.path) !== hashFile(inside(worktree, row.path)))
    || now.deleted.join('\0') !== manifest.deleted.join('\0')) throw Error('Desk saved work: checkout changed after saving');
  for (const row of manifest.files) if (row.state !== 'tracked') fs.unlinkSync(inside(worktree, row.path));
  gitOut(run, worktree, 'checkout', '-q', '--force', '--detach', manifest.head);
  // A staged new file is neither in the commit nor untracked, so checkout leaves nothing of it behind.
  if (gitOut(run, worktree, 'status', '--porcelain=v1', '-z', '--untracked-files=all')) throw Error('Desk saved work: checkout not clean after saving');
  return manifest;
}
