// public-ignis-reading.mjs — S422. Builds the public IGNIS reading for each project card.
//
// Why this exists: the public feed blanked every `voice` (S193: the internal voice was raw
// sprint notes), so each card fell back to a client-side template that echoed the project's
// own focus line ("Deep in the forge — <focus>."), and the feed itself stopped refreshing on
// 2026-10-27. Readers saw no reading, a stale one, or the same sentence on every card.
//
// A reading is composed only from public-safe structured signals:
//   vault status · health (enum only) · IGNIS score, its movement since the previous public
//   reading, and its rank among public projects · optional per-project IGNIS signals, used
//   only when that project's own IGNIS output is fresh (<= FRESH_DAYS old).
// It never uses internal prose, never says when anyone worked (CANON-028), never claims a
// launch for a project that is not SPARKED, and avoids engine jargon (regime, per-cycle,
// evidence graph). Rank differs per project, so readings are distinct by construction.

import fs from 'node:fs';
import path from 'node:path';

export const FRESH_DAYS = 21;
export const HEALTH_VALUES = Object.freeze(['green', 'yellow', 'amber', 'red']);
export const JARGON = /\b(regime|per[- ]cycle|\/cycle|surprise score|evidence graph|authority|contradiction ledger|mind[- ]score)\b/i;
const LAUNCH_WORDS = /\b(live|launched|post-launch|shipping to players)\b/i;

export function normalizeHealth(h) {
  const v = String(h || '').toLowerCase().trim();
  return HEALTH_VALUES.includes(v) ? v : null;
}

function hash(s) {
  let h = 0;
  for (const ch of String(s)) h = ((h << 5) - h + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}
const pick = (key, list) => list[hash(key) % list.length];
const fmt = (n) => Math.round(Math.abs(n)).toLocaleString('en-US');
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

// Per-project IGNIS output, only when fresh. Returns null when absent or stale.
export function readFreshSignals(projectDir, now = Date.now()) {
  if (!projectDir) return null;
  const base = path.join(projectDir, 'ignis', 'output');
  const regimeFile = path.join(base, 'regime.json');
  let stat;
  try { stat = fs.statSync(regimeFile); } catch { return null; }
  if ((now - stat.mtimeMs) / 86400000 > FRESH_DAYS) return null;
  const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(base, f), 'utf8')); } catch { return null; } };
  const regime = read('regime.json');
  let trend = null;
  for (const cue of regime?.cues || []) {
    const m = /trend\s+(-?\d+)\/cycle/i.exec(cue);
    if (m) trend = parseInt(m[1], 10);
  }
  const preds = read('predictions.json');
  const latest = Array.isArray(preds?.entries) ? preds.entries[preds.entries.length - 1] : null;
  const contra = read('contradiction-ledger.json');
  return {
    regimeId: regime?.id || null,
    trend,
    forecastOnTarget: latest?.validatedAt ? !!latest.withinInterval : null,
    openQuestions: (contra?.records || []).filter((r) => !r.resolvedAt).length,
  };
}

// project: { slug, name, vaultStatus, health, ignisScore }
// ctx: { prevScore, rank, total, signals }
export function composeReading(project, ctx = {}) {
  const name = project.name || project.slug;
  const status = String(project.vaultStatus || 'forge').toLowerCase();
  const health = normalizeHealth(project.health);
  const key = project.slug || name;
  const live = status === 'sparked';
  const parts = [];

  // 1 · State: status and health, in plain words. Every variant names the project.
  const N = name;
  const state = {
    'sparked:green': [`${N} is live and reading clean.`, `${N} is out in the world and holding its line.`, `${N} is live, and every check IGNIS runs on it comes back steady.`, `Live and healthy: ${N} is doing what it was built to do.`],
    'sparked:yellow': [`${N} is live, with a few signals IGNIS is watching.`, `${N} is live, though not every reading has settled.`, `Live, but ${N} still has loose threads IGNIS keeps an eye on.`],
    'sparked:amber': [`${N} is live and needs attention.`, `${N} is live, with signals IGNIS wants resolved soon.`],
    'forge:green': [`${N} is in the forge and on track.`, `${N} is still being built, and the build reads healthy.`, `Nothing is pulling ${N} off course in the forge.`, `${N} is taking shape cleanly in the forge.`, `The forge reads ${N} as sound so far.`],
    'forge:yellow': [`${N} is in the forge with a few open risks.`, `${N} is still being built; some signals are mixed.`, `${N} is steady in the forge, but not settled.`, `The forge has ${N} moving, with questions still open.`],
    'forge:amber': [`${N} is in the forge and asking for attention.`, `${N} is still being built, with risks IGNIS is flagging.`, `The forge reads ${N} as strained right now.`],
  };
  const stateKey = `${live ? 'sparked' : 'forge'}:${health || 'yellow'}`;
  parts.push(pick(key, state[stateKey] || state[`${live ? 'sparked' : 'forge'}:yellow`]));

  // 2 · Standing: rank among public projects and how it moved since the previous public
  // reading. Rank, not raw points: a studio-wide rescoring moves every score at once, and
  // "down 2,000" would then misread as decline.
  const score = Number(project.ignisScore);
  if (Number.isFinite(score) && score > 0 && ctx.rank && ctx.total) {
    const now = ordinal(ctx.rank);
    const was = ctx.prevRank ? ordinal(ctx.prevRank) : null;
    const of = `of ${ctx.total}`;
    if (ctx.rank === 1 && ctx.prevRank && ctx.prevRank !== 1) parts.push(pick(key + 'r', [`It has taken the top IGNIS spot in the studio, up from ${was}.`, `It now leads all ${ctx.total} public projects on IGNIS score, up from ${was}.`]));
    else if (ctx.rank === 1) parts.push(`It holds the top IGNIS score of all ${ctx.total} public projects.`);
    else if (ctx.prevRank && ctx.prevRank - ctx.rank >= 2) parts.push(pick(key + 'r', [`It climbed from ${was} to ${now} ${of} on IGNIS score.`, `On IGNIS score it has moved up to ${now} ${of}, from ${was}.`, `A strong climb: ${was} to ${now} ${of} on IGNIS score.`]));
    else if (ctx.prevRank && ctx.rank - ctx.prevRank >= 2) parts.push(pick(key + 'r', [`It slipped from ${was} to ${now} ${of} on IGNIS score.`, `On IGNIS score it has eased back to ${now} ${of}, from ${was}.`, `Others moved past it: ${was} to ${now} ${of} on IGNIS score.`]));
    else parts.push(pick(key + 'r', [`It ranks ${now} ${of} on IGNIS score.`, `It holds ${now} place ${of} on IGNIS score (${fmt(score)}).`, `IGNIS places it ${now} ${of} across the studio.`, `${now} ${of} on IGNIS score, about where it stood last reading.`]));
  }

  // 3 · One fresh, project-specific signal, when the project's own IGNIS output is current.
  const s = ctx.signals;
  if (s) {
    if (s.forecastOnTarget === true) parts.push(pick(key + 'f', ['IGNIS’s last forecast for it landed on target.', 'The last IGNIS forecast for it came in on the mark.']));
    else if (s.forecastOnTarget === false) parts.push('IGNIS’s last forecast for it missed, so the next reading matters.');
    else if (s.openQuestions > 0) parts.push(`IGNIS is still testing ${s.openQuestions} open question${s.openQuestions === 1 ? '' : 's'} about it.`);
    else if (typeof s.trend === 'number' && Math.abs(s.trend) >= 50) parts.push(s.trend > 0 ? pick(key + 'm', ['Momentum is building.', 'The trend line is pointing up.', 'It is gathering pace.']) : pick(key + 'm', ['Momentum has cooled for now.', 'The trend line has flattened out.', 'Its pace has eased lately.']));
  }

  let reading = parts.join(' ');
  if (!live) reading = reading.replace(LAUNCH_WORDS, 'in development');
  return reading;
}

export function checkReadings(projects) {
  const errs = [];
  const seen = new Map();
  for (const p of projects) {
    const v = typeof p.voice === 'string' ? p.voice : '';
    if (!v) { errs.push(`no IGNIS reading: ${p.slug}`); continue; }
    if (JARGON.test(v)) errs.push(`engine jargon in reading: ${p.slug}`);
    if (String(p.vaultStatus).toLowerCase() !== 'sparked' && LAUNCH_WORDS.test(v)) errs.push(`launch claim for a non-SPARKED project: ${p.slug}`);
    if (seen.has(v)) errs.push(`identical reading on ${seen.get(v)} and ${p.slug}`);
    seen.set(v, p.slug);
    if (p.health != null && !HEALTH_VALUES.includes(p.health)) errs.push(`health is not an enum value: ${p.slug}`);
  }
  return errs;
}
