#!/usr/bin/env node
/**
 * Is the shared staging server calm enough to start a release? Read-only: it never stops anything.
 *
 * Calm means no image build is running, disk wait stayed under 20% for three minutes, container listing
 * is quick, and ten staging requests in a row each finished in under two seconds.
 *
 *   node scripts/check-staging-load.mjs                     one reading
 *   node scripts/check-staging-load.mjs --until <ISO time>  wait until calm, or give up at that time
 *   node scripts/check-staging-load.mjs --self-test
 *
 * Exit 0 = calm, 1 = busy, 2 = the server could not be read, 3 = the time ran out.
 * One reading cannot prove three quiet minutes, so it uses the server's own 60 and 300 second averages.
 *
 * @check-mode dry-run: an operator command. The build check runs its self-test only, because it needs
 * access to the staging server, and a busy server is not a defect in the site.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STAGING = 'https://website.staging.vaultsparkstudios.com/api/build-sha.json';
const LIMITS = { diskWait: 20, listSeconds: 5, requestSeconds: 2, quietMinutes: 3 };
const PROBE = [
  'grep some /proc/pressure/io',
  'echo builds=$(( $(pgrep -cx buildctl) + $(pgrep -cx docker-buildx) ))',
  "free -m | awk '/Mem:/{print \"memory=\"$7}'",
  "df -BG / | awk 'NR==2{print \"disk=\"$4}'",
  "cut -d' ' -f1 /proc/loadavg | sed 's/^/load=/'",
  's=$(date +%s%N); docker ps -aq > /dev/null; e=$(date +%s%N); echo listms=$(( (e-s)/1000000 ))',
].join('; ');

export function readProbe(text) {
  const n = (re) => Number(text.match(re)?.[1] ?? NaN);
  return {
    wait10: n(/avg10=([\d.]+)/), wait60: n(/avg60=([\d.]+)/), wait300: n(/avg300=([\d.]+)/),
    builds: n(/^builds=(\d+)/m), memoryMb: n(/^memory=(\d+)/m), diskGb: n(/^disk=(\d+)/m),
    load: n(/^load=([\d.]+)/m), listSeconds: n(/^listms=(\d+)/m) / 1000,
  };
}

/** Anything unread counts as a reason to wait, never as calm. */
export function reasonsToWait(r, quietMinutes) {
  const reasons = [];
  const missing = Object.entries(r).filter(([, value]) => !Number.isFinite(value)).map(([key]) => key);
  if (missing.length) reasons.push(`unread: ${missing.join(', ')}`);
  if (r.builds > 0) reasons.push(`${r.builds} image build process(es) running`);
  if (r.wait10 >= LIMITS.diskWait || r.wait60 >= LIMITS.diskWait) reasons.push(`disk wait ${r.wait10}% now, ${r.wait60}% over a minute`);
  if (r.listSeconds >= LIMITS.listSeconds) reasons.push(`container listing took ${r.listSeconds} s`);
  if (quietMinutes < LIMITS.quietMinutes && !(r.wait300 < LIMITS.diskWait)) reasons.push(`disk quiet for ${quietMinutes.toFixed(1)} of ${LIMITS.quietMinutes} minutes`);
  return reasons;
}

async function slowestRequest() {
  let slowest = 0;
  for (let i = 0; i < 10; i += 1) {
    const started = performance.now();
    try {
      const response = await fetch(STAGING, { signal: AbortSignal.timeout(20000) });
      await response.arrayBuffer();
      if (!response.ok) return Infinity;
    } catch { return Infinity; }
    slowest = Math.max(slowest, (performance.now() - started) / 1000);
  }
  return slowest;
}

function selfTest() {
  const need = (ok, name) => { if (!ok) throw new Error(`self-test failed: ${name}`); };
  const text = (over = {}) => {
    const v = { a: 1, b: 2, c: 3, builds: 0, list: 300, ...over };
    return `some avg10=${v.a} avg60=${v.b} avg300=${v.c} total=9\nbuilds=${v.builds}\nmemory=9000\ndisk=26\nload=1.50\nlistms=${v.list}\n`;
  };
  const waits = (over, minutes = 3) => reasonsToWait(readProbe(text(over)), minutes).length;
  need(waits({}) === 0, 'a calm server is calm');
  need(waits({ builds: 1 }) === 1, 'a running build waits');
  need(waits({ a: 20 }) === 1 && waits({ b: 75 }) === 1, 'disk wait at the limit waits');
  need(waits({ c: 75 }, 1) === 1 && waits({ c: 75 }, 3) === 0, 'three quiet minutes are required');
  need(waits({ list: 5000 }) === 1, 'a slow container listing waits');
  need(reasonsToWait(readProbe(''), 3).some((r) => r.startsWith('unread')), 'an empty reading is never calm');
  console.log('check-staging-load self-test: 6/6 passed');
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) return selfTest();
  const at = args.indexOf('--until');
  const deadline = at < 0 ? null : Date.parse(args[at + 1]);
  if (deadline !== null && !Number.isFinite(deadline)) throw new Error('--until needs an ISO time');
  const { hetznerSsh } = await import(pathToFileURL(path.resolve('../vaultspark-studio-ops/scripts/lib/hetzner-ssh.mjs')).href);
  let quietSince = null;
  for (;;) {
    const result = hetznerSsh(PROBE, { timeoutMs: 45000 });
    const r = readProbe(result.ok ? result.out : '');
    if (!(r.wait10 < LIMITS.diskWait && r.wait60 < LIMITS.diskWait)) quietSince = null; else quietSince ??= Date.now();
    const reasons = reasonsToWait(r, quietSince ? (Date.now() - quietSince) / 60000 : 0);
    console.log(`${new Date().toISOString().slice(0, 19)}Z builds ${r.builds} · disk wait ${r.wait10}%/${r.wait60}%/${r.wait300}% · load ${r.load} · memory ${r.memoryMb} MB · disk ${r.diskGb} GB free · list ${r.listSeconds} s`);
    if (!reasons.length) {
      const slowest = await slowestRequest();
      if (slowest < LIMITS.requestSeconds) { console.log(`CALM · slowest of ten requests ${slowest.toFixed(2)} s`); return; }
      reasons.push(`slowest of ten requests ${slowest.toFixed(2)} s`);
    }
    if (deadline === null) { console.log(`BUSY · ${reasons.join(' · ')}`); process.exitCode = result.ok ? 1 : 2; return; }
    if (Date.now() > deadline) { console.log(`OUT OF TIME · ${reasons.join(' · ')}`); process.exitCode = 3; return; }
    await new Promise((resolve) => { setTimeout(resolve, 60000); });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
