#!/usr/bin/env node
/**
 * staging-tmp-retention — keep the staging builds that still matter, remove the rest.
 *
 * Every isolated staging deploy leaves a prepared copy (`isolated-data-*`, a full
 * site tree) and an archive pair (`vaultspark-staging-<stamp>.tgz|.files`) in the
 * ignored `.cache/staging-tmp/`. Nothing removed them, and by 2026-12-22 there
 * were 80 archives and 92 prepared copies (about 91 GB).
 *
 * The keep set is derived from evidence, never from a hand-written list:
 *   - the archives of the two newest native install receipts
 *     (`.cache/S419/current-stage-install/<sourceCommit>/NATIVE_INSTALL_RECEIPT.json`):
 *     and their observed predecessors, including standalone staging installs;
 *   - the staging deploy named by the tracked `api/release-proof.json`;
 *   - prepared copies whose source commit is one of those builds, or the commit
 *     of one of the newest release tags (production content and its rollback);
 *   - attempts without a receipt that are newer than the rollback build (failed
 *     builds of the current release window, possibly under investigation);
 *   - anything named with --keep=<stamp|isolated-data-name>.
 * A kept archive with a receipt must still match the receipt's sha256 and size,
 * or the plan refuses to proceed.
 *
 * Default is a dry run that prints the plan. `--apply-archives` removes archive
 * pairs (single regular files). `--apply-prepared` removes prepared copies,
 * which are directory trees; the install producer also runs retention after a sealed install.
 *
 * Usage:
 *   node scripts/staging-tmp-retention.mjs [--json] [--keep=<id>]... [--release-tags=4]
 *   node scripts/staging-tmp-retention.mjs --apply-archives
 *   node scripts/staging-tmp-retention.mjs --apply-prepared
 *   node scripts/staging-tmp-retention.mjs --self-test
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from './lib/safe-spawn.mjs';
import { fileURLToPath } from 'node:url';

const ARCHIVE = /^vaultspark-staging-(\d{14})\.(tgz|files)$/;
const PREPARED = /^isolated-data-[A-Za-z0-9]{6}$/;
const RECEIPTS = path.join('.cache', 'S419', 'current-stage-install');

function sha256File(file) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
    let n;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) hash.update(buf.subarray(0, n));
  } finally { fs.closeSync(fd); }
  return hash.digest('hex');
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

/** Newest release tags' commits, newest first. Injected in tests. */
export function releaseTagCommits(root, count) {
  const run = spawnSync('git', ['for-each-ref', '--sort=-creatordate', `--count=${count}`, '--format=%(objectname) %(*objectname)', 'refs/tags/release-*'],
    { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  if (run.status !== 0) return [];
  return run.stdout.trim().split('\n').filter(Boolean).map(line => { const [obj, peeled] = line.split(' '); return peeled || obj; });
}

export function planRetention({ root, keep = [], releaseCommits = [], verifyHashes = true }) {
  const parent = path.join(root, '.cache', 'staging-tmp');
  const entries = fs.existsSync(parent) ? fs.readdirSync(parent) : [];
  const unknown = entries.filter(name => !ARCHIVE.test(name) && !PREPARED.test(name));

  // Native install receipts: deploy id -> source commit, archive hash and size.
  const receipts = [];
  const receiptDir = path.join(root, RECEIPTS);
  for (const commit of fs.existsSync(receiptDir) ? fs.readdirSync(receiptDir) : []) {
    const receipt = readJson(path.join(receiptDir, commit, 'NATIVE_INSTALL_RECEIPT.json'));
    const id = receipt?.deploy?.id;
    if (/^\d{14}$/.test(String(id))) receipts.push({ id: String(id), commit, sha256: receipt.archive?.sha256 ?? null, bytes: receipt.archive?.bytes ?? null });
  }
  receipts.sort((a, b) => b.id.localeCompare(a.id));

  const keepStamps = new Map();
  const reason = (map, key, why) => map.set(key, [...(map.get(key) || []), why]);
  const keepPrepared = new Map();
  const keptCommits = new Map();
  const missingPredecessors = [];
  const standalone = new Map();
  // Install order alone cannot identify a rollback target after a host rollback.
  for (const r of receipts.slice(0, 2)) {
    reason(keepStamps, r.id, 'recent install receipt');
    const file = path.join(receiptDir, r.commit, 'PREDECESSOR_SEAL.json');
    if (!fs.existsSync(file)) continue; // Older installs predate seals.
    const seal = readJson(file);
    const commit = seal?.observedPredecessorSourceCommit;
    if (!/^[a-f0-9]{40}$/.test(commit ?? '')) throw new Error('invalid predecessor seal for ' + r.id);
    const why = 'observed predecessor of ' + r.id;
    keptCommits.set(commit, why);
    for (const previous of receipts.filter(row => row.commit === commit)) reason(keepStamps, previous.id, why);

    // A standalone predecessor lives in the prepared tree, outside the native install index.
    const ref = seal.nativeReceipt;
    const match = /^\.cache\/staging-tmp\/(isolated-data-[A-Za-z0-9]{6})\/tree\/api\/staging-deploy-receipt\.json$/.exec(ref?.file ?? '');
    if (!match) continue;
    reason(keepPrepared, match[1], why);
    const receipt = path.join(root, ref.file);
    if (!fs.existsSync(receipt)) {
      // Earlier cleanup could remove the tree before its standalone archive.
      missingPredecessors.push(r.id);
      continue;
    }
    if (sha256File(receipt) !== ref.sha256) throw new Error('changed predecessor receipt for ' + r.id);
    const previous = readJson(receipt);
    if (previous?.source?.commitSha !== commit || !/^\d{14}$/.test(previous.deploy?.id ?? '')) throw new Error('invalid predecessor receipt for ' + r.id);
    const id = String(previous.deploy.id);
    reason(keepStamps, id, why);
    standalone.set(id, { id, sha256: previous.archive?.sha256, bytes: previous.archive?.bytes });
  }
  const proofId = readJson(path.join(root, 'api', 'release-proof.json'))?.staging?.deployReceipt?.deployId;
  if (/^\d{14}$/.test(String(proofId))) reason(keepStamps, String(proofId), 'named by api/release-proof.json');

  for (const id of keep) {
    if (/^\d{14}$/.test(id)) reason(keepStamps, id, 'kept on request');
    else if (PREPARED.test(id)) reason(keepPrepared, id, 'kept on request');
    else throw new Error(`--keep value is neither a stamp nor a prepared copy: ${id}`);
  }


  for (const r of receipts) if (keepStamps.has(r.id)) keptCommits.set(r.commit, 'source of kept build ' + r.id);
  releaseCommits.forEach((c, i) => { if (!keptCommits.has(c)) keptCommits.set(c, `release tag #${i + 1}`); });

  // Attempts without a receipt that are newer than the rollback build belong to the
  // current release window and may still be under investigation: keep them until a
  // later install moves the rollback build past them. With no receipts at all,
  // nothing is current, so everything is kept.
  const floor = receipts[1]?.id ?? receipts[0]?.id ?? '';
  const floorIso = floor ? `${floor.slice(0, 4)}-${floor.slice(4, 6)}-${floor.slice(6, 8)}T${floor.slice(8, 10)}:${floor.slice(10, 12)}:${floor.slice(12, 14)}Z` : '';
  const receiptIds = new Set(receipts.map(r => r.id));
  const recentAttempt = 'attempt since the rollback build (possible investigation)';

  const archives = [], prepared = [];
  for (const name of entries) {
    const full = path.join(parent, name);
    const st = fs.lstatSync(full);
    const m = ARCHIVE.exec(name);
    if (m) {
      if (!st.isFile() || st.isSymbolicLink() || st.nlink !== 1) throw new Error(`refusing non-regular archive entry: ${name}`);
      const recent = !receiptIds.has(m[1]) && (m[1] > floor || missingPredecessors.length)
        ? [m[1] > floor ? recentAttempt : 'unresolved standalone predecessor'] : null;
      archives.push({ name, stamp: m[1], bytes: st.size, keep: keepStamps.get(m[1]) || recent });
    } else if (PREPARED.test(name)) {
      if (!st.isDirectory() || st.isSymbolicLink()) throw new Error(`refusing non-directory prepared entry: ${name}`);
      const report = readJson(path.join(full, 'preparation.json'));
      const head = report?.sourceHead || null;
      const preparedAt = typeof report?.preparedAt === 'string' ? report.preparedAt : st.mtime.toISOString();
      const why = keepPrepared.get(name) || (head && [...keptCommits].filter(([c]) => c.startsWith(head) || head.startsWith(c)).map(([, w]) => w)) || [];
      if (!why.length && (!floorIso || preparedAt > floorIso)) why.push(recentAttempt);
      prepared.push({ name, sourceHead: head, preparedAt, keep: why.length ? why : null });
    }
  }

  // A kept build must still be the bytes its receipt recorded.
  const verified = [];
  if (verifyHashes) {
    for (const r of [...receipts, ...standalone.values()].filter(r => keepStamps.has(r.id))) {
      const file = path.join(parent, `vaultspark-staging-${r.id}.tgz`);
      if (!fs.existsSync(file)) continue;
      const ok = sha256File(file) === r.sha256 && fs.statSync(file).size === r.bytes;
      if (!ok) throw new Error(`kept archive ${r.id} no longer matches its install receipt; stop and investigate`);
      if (!verified.includes(r.id)) verified.push(r.id);
    }
  }
  const missing = suffix => [...keepStamps.keys()].filter(id => !entries.includes('vaultspark-staging-' + id + '.' + suffix));
  return { parent, unknown, receipts: receipts.length, keepStamps: Object.fromEntries(keepStamps), verified,
    missingKeeps: missing('tgz'), missingManifests: missing('files'), missingPredecessors,
    archives, prepared,
    removeArchives: archives.filter(a => !a.keep), removePrepared: prepared.filter(p => !p.keep) };
}

export function applyArchives(plan) {
  let removed = 0, bytes = 0;
  for (const a of plan.removeArchives) {
    const full = path.join(plan.parent, a.name);
    if (path.dirname(full) !== plan.parent || !ARCHIVE.test(path.basename(full))) throw new Error('archive outside the fixed namespace');
    const st = fs.lstatSync(full);
    if (!st.isFile() || st.isSymbolicLink() || st.nlink !== 1) throw new Error(`refusing non-regular archive: ${a.name}`);
    fs.unlinkSync(full); removed++; bytes += st.size;
  }
  return { removed, bytes };
}

export function applyPrepared(plan) {
  let removed = 0;
  for (const p of plan.removePrepared) {
    const full = path.join(plan.parent, p.name);
    if (path.dirname(full) !== plan.parent || !PREPARED.test(path.basename(full))) throw new Error('prepared copy outside the fixed namespace');
    const st = fs.lstatSync(full);
    if (!st.isDirectory() || st.isSymbolicLink()) throw new Error(`refusing non-directory prepared copy: ${p.name}`);
    fs.rmSync(full, { recursive: true, maxRetries: 3 }); removed++;
  }
  return { removed };
}

function selfTest() {
  const results = [];
  const check = (name, fn) => { try { fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name + ': ' + e.message]); } };
  const fixture = () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'staging-tmp-retention-'));
    const dir = path.join(root, '.cache', 'staging-tmp');
    fs.mkdirSync(dir, { recursive: true });
    const build = (stamp, commit, head, receipt = true) => {
      const body = Buffer.from('archive ' + stamp);
      fs.writeFileSync(path.join(dir, `vaultspark-staging-${stamp}.tgz`), body);
      fs.writeFileSync(path.join(dir, `vaultspark-staging-${stamp}.files`), 'list');
      const prep = path.join(dir, 'isolated-data-' + head.slice(0, 6));
      fs.mkdirSync(path.join(prep, 'tree'), { recursive: true });
      fs.writeFileSync(path.join(prep, 'tree', 'index.html'), 'x');
      const preparedAt = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}T${stamp.slice(8, 10)}:${stamp.slice(10, 12)}:${stamp.slice(12, 14)}Z`;
      fs.writeFileSync(path.join(prep, 'preparation.json'), JSON.stringify({ sourceHead: commit, preparedAt }));
      if (receipt) {
        const rd = path.join(root, RECEIPTS, commit);
        fs.mkdirSync(rd, { recursive: true });
        fs.writeFileSync(path.join(rd, 'NATIVE_INSTALL_RECEIPT.json'), JSON.stringify({ deploy: { id: stamp }, archive: { sha256: crypto.createHash('sha256').update(body).digest('hex'), bytes: body.length } }));
      }
    };
    build('20261201000000', 'a'.repeat(40), 'aaaaaa');
    build('20261202000000', 'b'.repeat(40), 'bbbbbb');
    build('20261202120000', 'f'.repeat(40), 'ffffff', false);
    build('20261203000000', 'c'.repeat(40), 'cccccc');
    build('20261204000000', 'd'.repeat(40), 'dddddd');
    build('20261205000000', 'e'.repeat(40), 'eeeeee', false);
    fs.mkdirSync(path.join(root, 'api'));
    fs.writeFileSync(path.join(root, 'api', 'release-proof.json'), JSON.stringify({ staging: { deployReceipt: { deployId: '20261201000000' } } }));
    return { root, dir };
  };
  check('keeps current staging, its rollback, the proof-named build and attempts since the rollback; removes the rest', () => {
    const { root } = fixture();
    const plan = planRetention({ root });
    const kept = plan.archives.filter(a => a.keep).map(a => a.stamp).sort();
    if (JSON.stringify([...new Set(kept)]) !== JSON.stringify(['20261201000000', '20261203000000', '20261204000000', '20261205000000'])) throw new Error('kept ' + kept);
    if (plan.removeArchives.length !== 4) throw new Error('remove count ' + plan.removeArchives.length);
    if (plan.verified.length !== 3) throw new Error('verified ' + plan.verified);
  });
  check('prepared copies follow their build, release tags and explicit keeps', () => {
    const { root } = fixture();
    const plan = planRetention({ root, releaseCommits: ['b'.repeat(40)], keep: ['isolated-data-eeeeee'] });
    const kept = plan.prepared.filter(p => p.keep).map(p => p.name).sort();
    if (JSON.stringify(kept) !== JSON.stringify(['isolated-data-aaaaaa', 'isolated-data-bbbbbb', 'isolated-data-cccccc', 'isolated-data-dddddd', 'isolated-data-eeeeee'])) throw new Error('kept ' + kept);
  });
  check('a kept archive that no longer matches its receipt stops the plan', () => {
    const { root, dir } = fixture();
    fs.writeFileSync(path.join(dir, 'vaultspark-staging-20261204000000.tgz'), 'tampered');
    let threw = false;
    try { planRetention({ root }); } catch (e) { threw = /no longer matches/.test(e.message); }
    if (!threw) throw new Error('tampered kept archive was accepted');
  });
  check('applying removes exactly the planned archives and prepared copies', () => {
    const { root, dir } = fixture();
    const plan = planRetention({ root });
    const a = applyArchives(plan), p = applyPrepared(plan);
    const left = fs.readdirSync(dir).sort();
    if (a.removed !== 4 || p.removed !== 2) throw new Error(`removed ${a.removed}/${p.removed}`);
    if (left.some(n => n.includes('20261202') || n === 'isolated-data-bbbbbb' || n === 'isolated-data-ffffff')) throw new Error('left ' + left);
    for (const keep of ['vaultspark-staging-20261204000000.tgz', 'isolated-data-dddddd', 'vaultspark-staging-20261205000000.tgz', 'isolated-data-eeeeee']) if (!left.includes(keep)) throw new Error('kept build removed: ' + keep);
  });
  check('entries outside the naming scheme are reported and never touched', () => {
    const { root, dir } = fixture();
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'keep me');
    const plan = planRetention({ root });
    applyArchives(plan); applyPrepared(plan);
    if (!plan.unknown.includes('notes.txt') || !fs.existsSync(path.join(dir, 'notes.txt'))) throw new Error('unknown entry touched');
  });
  check('a bad --keep value is refused', () => {
    const { root } = fixture();
    let threw = false;
    try { planRetention({ root, keep: ['../../etc'] }); } catch { threw = true; }
    if (!threw) throw new Error('accepted');
  });
  for (const [s, n] of results) console.log(`  ${s} ${n}`);
  const failed = results.filter(([s]) => s !== 'ok').length;
  console.log(`staging-tmp-retention --self-test: ${results.length - failed} passed, ${failed} failed`);
  return failed ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) process.exit(selfTest());
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const keep = args.filter(a => a.startsWith('--keep=')).map(a => a.slice(7));
  const tagCount = Number(args.find(a => a.startsWith('--release-tags='))?.slice(15) || 4);
  const plan = planRetention({ root, keep, releaseCommits: releaseTagCommits(root, tagCount) });
  const gb = n => (n / 1e9).toFixed(1) + ' GB';
  const summary = {
    missingPredecessors: plan.missingPredecessors,
    receipts: plan.receipts, keepStamps: plan.keepStamps, verifiedAgainstReceipt: plan.verified, missingKeeps: plan.missingKeeps, missingManifests: plan.missingManifests, unknownEntries: plan.unknown,
    keptArchives: plan.archives.filter(a => a.keep).map(a => a.name),
    keptPrepared: plan.prepared.filter(p => p.keep).map(p => `${p.name} (${p.sourceHead?.slice(0, 10)}: ${p.keep.join('; ')})`),
    removeArchives: { count: plan.removeArchives.length, bytes: plan.removeArchives.reduce((s, a) => s + a.bytes, 0) },
    removePrepared: { count: plan.removePrepared.length, names: plan.removePrepared.map(p => p.name) },
  };
  if (args.includes('--json')) console.log(JSON.stringify(summary, null, 2));
  else {
    console.log(`staging-tmp-retention: ${plan.archives.length} archive files, ${plan.prepared.length} prepared copies, ${plan.receipts} install receipts`);
    console.log(`  keep archives: ${summary.keptArchives.join(', ')}`);
    console.log(`  keep prepared: ${summary.keptPrepared.join(', ')}`);
    console.log('  verified against receipt: ' + (plan.verified.join(', ') || 'none'));
    if (plan.missingKeeps.length) console.log('  missing archives: ' + plan.missingKeeps.join(', '));
    if (plan.missingManifests.length) console.log('  missing manifests: ' + plan.missingManifests.join(', '));
    if (plan.missingPredecessors.length) console.log('  missing predecessor receipts for installs: ' + plan.missingPredecessors.join(', '));
    console.log(`  remove: ${summary.removeArchives.count} archive files (${gb(summary.removeArchives.bytes)}), ${summary.removePrepared.count} prepared copies`);
  }
  if (args.includes('--apply-archives')) { const r = applyArchives(plan); console.log(`removed ${r.removed} archive files (${gb(r.bytes)})`); }
  if (args.includes('--apply-prepared')) { const r = applyPrepared(plan); console.log(`removed ${r.removed} prepared copies`); }
}
