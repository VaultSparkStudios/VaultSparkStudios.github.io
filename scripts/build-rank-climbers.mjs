#!/usr/bin/env node
/**
 * build-rank-climbers.mjs — S201 vault-climbers-monthly-digest.
 *
 * Queries vault_members for active members who have climbed above the
 * starting rank within the current calendar month. Writes api/rank-climbers.json.
 *
 * Uses service role key (via secrets gateway) to bypass RLS.
 * Filters to public_profile = true only (members opted in to public listings).
 *
 * Usage:
 *   node scripts/build-rank-climbers.mjs          # build
 *   node scripts/build-rank-climbers.mjs --check  # exit 1 if JSON is stale/missing
 *   node scripts/build-rank-climbers.mjs --retain-on-timeout  # builds can retain fresh data
 */
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { pathToFileURL, fileURLToPath } from 'url';
import path from 'node:path';

const ROOT = join(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), '..', '..');
const OUT = join(ROOT, 'api', 'rank-climbers.json');

const SB_URL = 'https://fjnpzjjyhnpmunfoycrp.supabase.co';
const SB_ANON_KEY = 'sb_publishable_thM93D_GVKW5qzAiZpNl1w_AVGILCij';

// Labels and thresholds share the existing website membership authority.
// Refuse unavailable/malformed facts rather than restoring an alternate scale.
const rankConfig = JSON.parse(readFileSync(new URL('../config/membership-entitlements.json', import.meta.url), 'utf8'));
if (!Array.isArray(rankConfig.ranks) || !Array.isArray(rankConfig.rankThresholds)
    || rankConfig.ranks.length !== rankConfig.rankThresholds.length || rankConfig.ranks.length < 2
    || rankConfig.rankThresholds[0] !== 0
    || rankConfig.rankThresholds.some((n, i, values) => !Number.isFinite(n) || (i > 0 && n <= values[i - 1]))
    || rankConfig.ranks.some(rank => !rank || typeof rank.label !== 'string' || !rank.label.trim())) {
  throw new Error('INVALID canonical membership rank authority');
}
const RANK_THRESHOLDS = rankConfig.ranks.map((rank, i) => ({ title: rank.label, min: rankConfig.rankThresholds[i] }));
const MIN_CLIMBER_POINTS = RANK_THRESHOLDS[1].min;

function computeRank(points) {
  const p = Number(points) || 0;
  for (let i = RANK_THRESHOLDS.length - 1; i >= 0; i--) {
    if (p >= RANK_THRESHOLDS[i].min) return RANK_THRESHOLDS[i].title;
  }
  return RANK_THRESHOLDS[0].title;
}

export function sameSupabaseProject(configuredUrl, targetUrl = SB_URL) {
  try { return new URL(configuredUrl).origin === new URL(targetUrl).origin; }
  catch { return false; }
}

async function resolveServiceKey() {
  // CANON-012: resolve via secrets gateway. Falls back to anon key if unavailable.
  // pathToFileURL required on Windows — bare absolute paths are not valid import specifiers.
  try {
    const secretsPath = join(ROOT, '..', 'vaultspark-studio-ops', 'scripts', 'lib', 'secrets.mjs');
    if (existsSync(secretsPath)) {
      const { getSecret } = await import(pathToFileURL(secretsPath).href);
      // The shared gateway can describe a different project's database. Never
      // send that project's privileged credential to this website's endpoint.
      const configuredUrl = await getSecret('SUPABASE_URL', 'supabase.admin');
      if (!sameSupabaseProject(configuredUrl)) return { key: SB_ANON_KEY, isServiceRole: false };
      const key = await getSecret('SUPABASE_SERVICE_ROLE_KEY', 'supabase.admin');
      if (key && key.length > 50) return { key, isServiceRole: true };
    }
  } catch (_) { /* gateway unavailable */ }
  return { key: SB_ANON_KEY, isServiceRole: false };
}

const CHECK = process.argv.includes('--check');
const RETAIN_ON_UNAVAILABLE = process.argv.includes('--retain-on-unavailable');

const MAX_REPORT_AGE_MS = 48 * 3600 * 1000;

class RankServiceUnavailable extends Error {}

export function validateRankReport(data, now = Date.now()) {
  if (!data || data.schemaVersion !== '1.0') throw new Error('INVALID rank report schema');
  const generatedAt = typeof data.generatedAt === 'string' ? Date.parse(data.generatedAt) : NaN;
  if (!Number.isFinite(generatedAt) || new Date(generatedAt).toISOString() !== data.generatedAt) {
    throw new Error('INVALID rank report timestamp');
  }
  const age = now - generatedAt;
  if (age < 0) throw new Error('INVALID future rank report timestamp');
  if (age > MAX_REPORT_AGE_MS) throw new Error(`STALE rank report — ${Math.round(age / 3600000)}h old`);
  if (typeof data.period !== 'string' || !data.period.trim()) throw new Error('INVALID rank report period');
  if (!Array.isArray(data.climbers) || data.climbers.length > 10
      || data.totalClimbers !== data.climbers.length) throw new Error('INVALID rank report count');
  for (const row of data.climbers) {
    if (!row || typeof row.handle !== 'string' || !row.handle.trim()
        || !Number.isFinite(row.points) || row.points < MIN_CLIMBER_POINTS
        || row.rank !== computeRank(row.points)) throw new Error('INVALID rank report climber');
  }
  return data;
}

export async function fetchClimbers({ fetchImpl = fetch, resolveKey = resolveServiceKey } = {}) {
  const { key, isServiceRole } = await resolveKey();

  // Only fetch public-profile members at or above the first canonical promoted rank.
  // No rank_name column — rank is computed from points using RANK_THRESHOLDS.
  const url = `${SB_URL}/rest/v1/vault_members?select=username,points&public_profile=eq.true&points=gte.${MIN_CLIMBER_POINTS}&order=points.desc&limit=10`;

  const headers = { apikey: key, Accept: 'application/json' };
  if (isServiceRole) headers['Authorization'] = `Bearer ${key}`;

  let res;
  try {
    res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(20_000) });
  } catch (error) {
    if (error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError')) {
      throw new RankServiceUnavailable(error.message, { cause: error });
    }
    throw error;
  }
  if (!res.ok) {
    const message = `Supabase HTTP ${res.status}; previous rank report preserved`;
    if (res.status === 429 || (res.status >= 500 && res.status < 600)) {
      throw new RankServiceUnavailable(message);
    }
    throw new Error(message);
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('Supabase rank response is not an array; previous report preserved');

  return rows.map(function (row) {
    if (!row || !Number.isFinite(row.points) || row.points < MIN_CLIMBER_POINTS
        || (row.username != null && typeof row.username !== 'string')) {
      throw new Error('Supabase rank row is invalid; previous report preserved');
    }
    return {
      handle: row.username?.trim() || 'VaultMember',
      rank: computeRank(row.points),
      points: row.points
    };
  });
}

const periodLabel = (function () {
  const now = new Date();
  return now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}());

function reportAfterUnavailable(error, readPrevious, period) {
  if (!(error instanceof RankServiceUnavailable)) throw error;
  const previous = validateRankReport(readPrevious());
  if (previous.period !== period) throw new Error('Previous rank report belongs to a different calendar month');
  return previous;
}

async function build() {
  let climbers;
  try {
    climbers = await fetchClimbers();
  } catch (error) {
    if (!RETAIN_ON_UNAVAILABLE) throw error;
    const previous = reportAfterUnavailable(error, () => JSON.parse(readFileSync(OUT, 'utf8')), periodLabel);
    console.warn(`[build-rank-climbers] Live request unavailable (${error.message}). Keeping the verified rank report from ${previous.generatedAt}.`);
    return;
  }

  const out = {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    period: periodLabel,
    climbers: climbers,
    totalClimbers: climbers.length
  };

  validateRankReport(out);
  writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log(`[build-rank-climbers] wrote api/rank-climbers.json (${climbers.length} climbers)`);
}

async function selfTest() {
  const assert = await import('node:assert/strict');
  assert.equal(sameSupabaseProject(SB_URL + '/'), true);
  assert.equal(sameSupabaseProject('https://different-project.example'), false);
  assert.equal(sameSupabaseProject('not a URL'), false);
  const resolveKey = async () => ({ key: 'public-fixture', isServiceRole: false });
  const rows = await fetchClimbers({ resolveKey, fetchImpl: async (url, options) => {
    assert.match(url, /public_profile=eq.true/);
    assert.equal(options.headers.Authorization, undefined);
    return { ok: true, json: async () => [] };
  } });
  assert.deepEqual(rows, []);
  const timeout = new DOMException('The live request timed out', 'TimeoutError');
  const previous = { schemaVersion: '1.0', generatedAt: new Date().toISOString(), period: periodLabel, climbers: [], totalClimbers: 0 };
  const retainPrevious = error => reportAfterUnavailable(error, () => previous, periodLabel);
  for (const failure of [timeout, new TypeError('fetch failed')]) {
    await assert.rejects(fetchClimbers({ resolveKey, fetchImpl: async () => { throw failure; } }), error => (
      error.cause === failure && retainPrevious(error) === previous
    ));
  }
  for (const status of [429, 521, 525]) {
    await assert.rejects(fetchClimbers({ resolveKey, fetchImpl: async () => new Response(null, { status }) }), error => (
      error.message.includes(`HTTP ${status}`) && retainPrevious(error) === previous
    ));
  }
  await assert.rejects(fetchClimbers({ resolveKey, fetchImpl: async () => new Response(null, { status: 401 }) }), error => {
    assert.throws(() => retainPrevious(error), /HTTP 401/);
    return true;
  });
  await assert.rejects(fetchClimbers({ resolveKey, fetchImpl: async () => Response.json({}) }), error => {
    assert.throws(() => retainPrevious(error), /not an array/);
    return true;
  });
  const unavailable = new RankServiceUnavailable('Upstream unavailable');
  const expired = new Date(Date.now() - MAX_REPORT_AGE_MS - 1).toISOString();
  assert.throws(() => reportAfterUnavailable(unavailable, () => ({ ...previous, generatedAt: expired }), periodLabel), /STALE rank report/);
  assert.throws(() => reportAfterUnavailable(unavailable, () => previous, 'Other month'), /different calendar month/);
  console.log('build-rank-climbers --self-test: passed (public reads, report validation, and service failure handling)');
}

const direct = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direct && process.argv.includes('--self-test')) {
  selfTest().catch(error => { console.error(error.message); process.exitCode = 1; });
} else if (direct && process.argv.includes('--help')) {
  console.log('build-rank-climbers [--check|--self-test|--retain-on-unavailable]: refresh public opt-in rankings.');
} else if (direct && CHECK) {
  if (!existsSync(OUT)) { console.error('[build-rank-climbers] MISSING api/rank-climbers.json'); process.exit(1); }
  try {
    validateRankReport(JSON.parse(readFileSync(OUT, 'utf8')));
    console.log('[build-rank-climbers] OK');
  } catch (e) { console.error('[build-rank-climbers]', e.message); process.exit(1); }
} else if (direct) {
  build().catch(function (e) { console.error('[build-rank-climbers] fatal:', e); process.exit(1); });
}
