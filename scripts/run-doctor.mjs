#!/usr/bin/env node
/**
 * run-doctor.mjs
 *
 * Full studio health check — runs all validators in sequence and
 * produces an aggregated dashboard. One command to verify everything
 * is green before starting or closing a session.
 *
 * Usage:
 *   node scripts/run-doctor.mjs
 *   node scripts/run-doctor.mjs --json
 *   node scripts/ops.mjs doctor
 */

import { spawnSync } from './lib/safe-spawn.mjs';
import { parseScheduledProbe } from './lib/scheduled-probe-result.mjs';
import { authoringAvailability, classify as classifyDeskModel, probeExitCode } from './lib/desk-model-servability-result.mjs';
import { printHelpIfRequested } from './lib/cli-contract.mjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

if (printHelpIfRequested(process.argv.slice(2), [
  'Usage: node scripts/run-doctor.mjs [--json] [--update-json] [--fix | --loop]',
  '       node scripts/run-doctor.mjs --self-test',
  '       node scripts/run-doctor.mjs --help | -h',
  '',
  'Runs project health checks; exits nonzero on blocking failures.',
  '--json         Print structured results (suppresses remediation).',
  '--update-json  Write doctorScore to context/PROJECT_STATUS.json.',
  '--fix          Attempt known remedies after checking.',
  '--loop         Check and attempt remedies up to five times.',
  '--self-test    Run parser self-tests without health probes.',
  'Help takes precedence over all other flags and performs no checks or writes.',
].join('\n'))) process.exit(0);

const __dirname  = path.dirname(fileURLToPath(import.meta.url));
const ROOT       = path.resolve(__dirname, '..');
const node       = process.execPath;
const json       = process.argv.includes('--json');
const updateJson = process.argv.includes('--update-json');
const fixMode    = process.argv.includes('--fix');
const loopMode   = process.argv.includes('--loop'); // retry --fix until clean, max 5 attempts
const selfTestMode = process.argv.includes('--self-test');
const today      = new Date().toISOString().slice(0, 10);

const DRIFT_META = {
  manifest:              { driftClass: 'local-broken', blocking: true },
  validate:              { driftClass: 'portfolio-outdated', blocking: false },
  canon:                 { driftClass: 'portfolio-outdated', blocking: false },
  'compliance-velocity': { driftClass: 'portfolio-outdated', blocking: false },
  sanitize:              { driftClass: 'portfolio-outdated', blocking: false },
  launch:                { driftClass: 'expected-external', blocking: false },
  'propagated-doc':      { driftClass: 'expected-external', blocking: false },
  feedback:              { driftClass: 'derived-stale', blocking: false },
  entropy:               { driftClass: 'local-broken', blocking: true },
  revenue:               { driftClass: 'derived-stale', blocking: false },
  'sibling-locks':       { driftClass: 'derived-stale', blocking: false },
  ignis:                 { driftClass: 'derived-stale', blocking: false },
  genome:                { driftClass: 'local-broken', blocking: true },
  'prompt-ver':          { driftClass: 'local-broken', blocking: true },
  'sched-staleness':     { driftClass: 'derived-stale', blocking: false },
  // S355: advisory. A dead Desk authoring model is hidden by chat()'s standby failover;
  // this surfaces it. Provider state is external, so it never blocks a session.
  'desk-model-servability': { driftClass: 'expected-external', blocking: false },
  // S300: blocking. The whole point of this probe is that a silently-stale
  // production must stop a session, not decorate it with a warning nobody reads.
  'deploy-currency-live': { driftClass: 'local-broken', blocking: true },
};

// ── Auto-remediation map ──────────────────────────────────────────────────────
const REMEDIES = {
  'validate':            { script: 'validate-compliance.mjs',       args: [],          label: 'validate-compliance' },
  'compliance-velocity': { script: 'track-compliance-velocity.mjs', args: [],          label: 'track-compliance-velocity' },
  'revenue':             { script: null,                             args: [],          label: 'revenue-update (human data required — run: ops.mjs revenue-update)' },
  'ignis':               { script: 'rescore-ignis.mjs',             args: ['--stale'], label: 'rescore-ignis --stale' },
  'prompt-ver':          { script: null,                             args: [],          label: 'prompt-version drift — run: bash scripts/propagate-templates.sh --apply' },
};

function readJson(p, fb) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fb; } }
function readText(p)     { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } }
function firstLine(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean) ?? 'n/a';
}

export function unavailableResult(detail) {
  return { pass: false, warn: true, detail };
}

export function parseFeedbackProbe(out) {
  try {
    const d = JSON.parse(out);
    // S300: the ledger is PORTFOLIO-scoped (studio-ops). Absent sibling → an
    // honest skip, not a standing warning this repo can never clear. A warning
    // nobody can act on trains the reader to discount the warning count, which
    // is how a real one gets missed.
    if (d.skipped) return { pass: true, detail: `not applicable here (${d.scope ?? 'portfolio'}-scoped ledger absent)` };
    const rate = d.acceptanceRate ?? d.proposalAcceptanceRate ?? 0;
    return { pass: rate >= 50, detail: `acceptance ${rate}% · impl ${d.implementationRate ?? 0}%` };
  } catch {
    return unavailableResult('ledger unavailable — could not evaluate');
  }
}

export function parseEntropyProbe(out) {
  try {
    const d = JSON.parse(out);
    const score = d.entropyScore ?? 0;
    return { pass: score < 0.5, detail: `score: ${score.toFixed(3)} ${score < 0.3 ? '(healthy)' : score < 0.5 ? '(elevated)' : '(high)'}` };
  } catch {
    return unavailableResult('entropy unavailable — could not evaluate');
  }
}

export function parseDeskModelProbe(out, code, execution = {}) {
  if (execution.error || execution.signal) return unavailableResult('model servability not observed (probe timed out or failed to run)');
  try {
    const d = JSON.parse(String(out).trim());
    if (!Array.isArray(d.servable) || !Array.isArray(d.unservable) || !Array.isArray(d.unmeasured)
      || !Array.isArray(d.rows) || !Number.isInteger(d.declared) || d.declared <= 0
      || d.rows.length !== d.declared
      || d.servable.length + d.unservable.length + d.unmeasured.length !== d.declared
      || d.ok !== (d.servable.length === d.declared)
      || d.availability !== authoringAvailability(d.rows) || code !== probeExitCode(d)) throw new Error('invalid');
    if (new Set(d.rows.map((row) => row?.model)).size !== d.declared
      || d.rows.some((row) => !row || typeof row.model !== 'string' || !row.model
        || typeof row.state !== 'string' || !['servable', 'unservable', 'unmeasured'].includes(row.verdict)
        || classifyDeskModel({ ok: row.state === 'ok', state: row.state, reason: row.reason }) !== row.verdict)) throw new Error('invalid');
    for (const verdict of ['servable', 'unservable', 'unmeasured']) {
      const models = d.rows.filter((row) => row.verdict === verdict).map((row) => row.model);
      if (JSON.stringify(d[verdict]) !== JSON.stringify(models)) throw new Error('invalid');
    }
    const detail = `authoring ${d.availability}; ${d.servable.length}/${d.declared} servable`;
    if (d.unservable.length) return { pass: false, detail: `${detail}; unservable: ${d.unservable.join(', ')}` };
    if (d.unmeasured.length) return unavailableResult(`${detail}; model status unmeasured: ${d.unmeasured.join(', ')}`);
    return { pass: true, detail };
  } catch { return unavailableResult('model servability output invalid; not evaluated'); }
}

function runSelfTest() {
  const feedbackUnavailable = parseFeedbackProbe('not-json');
  const entropyUnavailable = parseEntropyProbe('');
  const cases = [
    ['feedback pass remains measured', parseFeedbackProbe('{"acceptanceRate":75,"implementationRate":50}').pass === true],
    ['feedback fail remains measured', parseFeedbackProbe('{"acceptanceRate":25}').pass === false],
    ['feedback unavailable is warning, never green', !feedbackUnavailable.pass && feedbackUnavailable.warn === true],
    ['entropy pass remains measured', parseEntropyProbe('{"entropyScore":0.2}').pass === true],
    ['entropy high remains measured', parseEntropyProbe('{"entropyScore":0.7}').pass === false],
    ['entropy unavailable is warning, never blocking green', !entropyUnavailable.pass && entropyUnavailable.warn === true],
  ];
  const deskSummary = (verdicts, states) => {
    const rows = verdicts.map((verdict, i) => ({ model: `model-${i}`, verdict, state: states?.[i] || (verdict === 'servable' ? 'ok' : 'timeout'),
      reason: verdict === 'unservable' ? 'HTTP 503: ServiceUnavailable' : null }));
    return { declared: rows.length, ok: rows.every((r) => r.verdict === 'servable'), availability: authoringAvailability(rows), rows,
      ...Object.fromEntries(['servable', 'unservable', 'unmeasured'].map((verdict) => [verdict, rows.filter((r) => r.verdict === verdict).map((r) => r.model)])) };
  };
  for (const [name, summary, expectedPass, expectedWarn, availability] of [
    ['all completions', deskSummary(['servable', 'servable']), true, false, 'available'],
    ['generic route 404', deskSummary(['unmeasured', 'unmeasured'], ['http-error', 'http-error']), false, true, 'unavailable'],
    ['missing credentials', deskSummary(['unmeasured'], ['credential-missing']), false, true, 'unmeasured'],
    ['timeout', deskSummary(['unmeasured']), false, true, 'unmeasured'],
    ['quota', deskSummary(['unmeasured'], ['rate-limited']), false, true, 'unavailable'],
    ['known retirement with a live standby', deskSummary(['unservable', 'servable'], ['http-error', 'ok']), false, false, 'degraded'],
    ['one completion with an unknown standby', deskSummary(['servable', 'unmeasured']), false, true, 'degraded'],
  ]) {
    const result = parseDeskModelProbe(JSON.stringify(summary), probeExitCode(summary));
    cases.push([`Desk ${name}: measured availability survives doctor parsing`, result.pass === expectedPass && Boolean(result.warn) === expectedWarn && result.detail.includes(`authoring ${availability}`)]);
  }
  const zero = deskSummary(['unmeasured'], ['http-error']);
  const falseGreen = parseDeskModelProbe(JSON.stringify({ ...zero, ok: true }), 0);
  cases.push(['Desk old zero-completion green is refused', !falseGreen.pass && falseGreen.warn && falseGreen.detail.includes('invalid')]);
  const inconsistentCode = parseDeskModelProbe(JSON.stringify(zero), 0);
  cases.push(['Desk inconsistent exit status is refused', !inconsistentCode.pass && inconsistentCode.warn && inconsistentCode.detail.includes('invalid')]);
  const answered = deskSummary(['servable']);
  const falseRows = parseDeskModelProbe(JSON.stringify({ ...answered, rows: zero.rows, availability: zero.availability }), 0);
  cases.push(['Desk row and count disagreement is refused', !falseRows.pass && falseRows.warn && falseRows.detail.includes('invalid')]);
  for (const state of ['http-error', 'timeout', 'credential-missing']) {
    const inconsistentRows = { ...answered, rows: answered.rows.map((row) => ({ ...row, state })) };
    const result = parseDeskModelProbe(JSON.stringify(inconsistentRows), 0);
    cases.push([`Desk ${state} cannot masquerade as a servable model`, !result.pass && result.warn && result.detail.includes('invalid')]);
  }
  let failed = 0;
  for (const [name, ok] of cases) {
    console.log(`  ${ok ? 'ok' : 'fail'} ${name}`);
    if (!ok) failed += 1;
  }
  console.log(`run-doctor --self-test: ${cases.length - failed}/${cases.length} passed`);
  process.exit(failed ? 1 : 0);
}

if (selfTestMode) runSelfTest();

// ── Checks to run ─────────────────────────────────────────────────────────────
const CHECKS = [
  {
    id:    'manifest',
    label: 'Studio manifest',
    cmd:   null,
    inline: () => {
      const manifest = readJson(path.join(ROOT, 'context', 'STUDIO_MANIFEST.json'), null);
      if (!manifest) return { pass: false, detail: 'missing or unreadable' };
      const required = ['identity', 'studioOs', 'listingMetadata', 'surfaces', 'capabilities', 'integrations', 'hosting', 'capacity', 'publicMetadata', 'automation', 'contracts'];
      const missing = required.filter(key => !(key in manifest));
      if (manifest.schemaVersion !== '1.0') missing.unshift(`schema ${manifest.schemaVersion ?? 'missing'}`);
      return { pass: missing.length === 0, detail: missing.length === 0 ? 'STUDIO_MANIFEST valid' : missing.join(' · ') };
    },
  },
  {
    id:    'validate',
    label: 'Compliance validation',
    cmd:   ['scripts/validate-compliance.mjs', '--ci', '--summary'],
    // S181 exit contract (ported S249) — exit 0 = clean · 1 = sibling-only (WARN,
    // not our debt — no-sibling-tree-edits) · 2 = self-owned violation (hard FAIL).
    // This repo no longer hard-fails its board on a sibling's missing TRUTH_AUDIT field.
    parse: (out, code) => ({ pass: code === 0 || code === 1, warn: code === 1, detail: firstLine(out) }),
  },
  {
    id:    'canon',
    label: 'Canon compliance',
    cmd:   ['scripts/check-canon-compliance.mjs'],
    parse: (out, code) => ({ pass: code === 0, detail: code === 0 ? 'all canons aligned' : firstLine(out) }),
  },
  {
    id:    'compliance-velocity',
    label: 'Compliance velocity',
    cmd:   ['scripts/track-compliance-velocity.mjs', '--json'],
    parse: (out, code) => {
      try {
        const d = JSON.parse(out);
        if (!d.total) {
          return {
            pass: true,
            detail: 'history not seeded yet',
          };
        }
        // S181/S249 — pass on a clean SELF (this repo's own compliance); sibling
        // debt drags the portfolio score but is a WARN, not our blocking debt.
        const selfClean = (d.selfViolations ?? 0) === 0;
        const selfScore = d.selfScore ?? (selfClean ? 100 : 0);
        const detail = selfScore >= 100 && d.score < 100
          ? `self 100% · portfolio ${d.score}% (${d.siblingViolations ?? 0} sibling) ${d.trend} ${d.sparkline}`
          : `${d.passed}/${d.total} (${d.score}%) ${d.trend} ${d.sparkline}`;
        return {
          pass: selfClean && selfScore >= 100,
          warn: (d.siblingViolations ?? 0) > 0,
          detail,
        };
      } catch {
        return { pass: false, detail: 'compliance history unavailable' };
      }
    },
  },
  {
    id:    'sanitize',
    label: 'Sanitization ratchet',
    cmd:   ['scripts/check-sanitization-ratchet.mjs'],
    parse: (out, code) => ({ pass: code === 0, detail: code === 0 ? 'baseline holding' : firstLine(out) }),
  },
  {
    id:    'launch',
    label: 'Launch readiness (SPARKED)',
    cmd:   ['scripts/check-launch-ready.mjs', '--sparked', '--json'],
    parse: (out, code) => {
      try {
        const d = JSON.parse(out);
        const projects = Array.isArray(d) ? d : (d.projects ?? []);
        // S181/S249 — a SPARKED SIBLING's launch blocker (e.g. veilos liveUrl/Stripe)
        // is not THIS repo's debt (no-sibling-tree-edits). Pass on a clean self;
        // sibling blockers are a WARN, not a board fail.
        const selfSlug = readJson(path.join(ROOT, 'context', 'PROJECT_STATUS.json'), {}).slug;
        const selfBlockers = projects.filter((p) => p.slug === selfSlug).flatMap((p) => p.blockers ?? []);
        const sibBlockers = projects.filter((p) => p.slug !== selfSlug).flatMap((p) => p.blockers ?? []);
        if (selfBlockers.length > 0) {
          return { pass: false, detail: `${selfBlockers.length} blocker(s) in this project: ${selfBlockers.join(' · ')}` };
        }
        return {
          pass: true,
          warn: sibBlockers.length > 0,
          detail: sibBlockers.length === 0
            ? 'all SPARKED projects clear'
            : `self clear · ${sibBlockers.length} blocker(s) in sibling SPARKED projects`,
        };
      } catch { return { pass: code === 0, detail: 'parse error' }; }
    },
  },
  {
    id:    'feedback',
    label: 'Feedback ledger score',
    cmd:   ['scripts/score-feedback-ledger.mjs', '--json'],
    parse: (out, _code) => parseFeedbackProbe(out),
  },
  {
    id:    'entropy',
    label: 'Protocol entropy',
    cmd:   ['scripts/compute-entropy.mjs', '--json'],
    parse: (out, _code) => parseEntropyProbe(out),
  },
  {
    id:    'revenue',
    label: 'Revenue signals freshness',
    cmd:   ['scripts/check-revenue-freshness.mjs', '--json'],
    parse: (out, code) => {
      try {
        const d = JSON.parse(out);
        return { pass: !d.stale, detail: `${d.ageDays}d old${d.stale ? ' ⚠ stale' : ' ✓'}` };
      } catch { return { pass: code === 0, detail: 'n/a' }; }
    },
  },
  {
    id:    'sibling-locks',
    label: 'Sibling session locks',
    cmd:   ['scripts/check-sibling-locks.mjs', '--json'],
    parse: (out, code) => {
      try {
        const start = String(out).indexOf('{');
        const jsonSlice = start >= 0 ? String(out).slice(start) : out;
        const d = JSON.parse(jsonSlice);
        if (!d.totalLocks) {
          return { pass: true, detail: 'no sibling locks detected' };
        }
        if (!d.staleCount) {
          return { pass: true, detail: `${d.totalLocks} active sibling lock(s), none stale` };
        }
        const oldest = Array.isArray(d.locks) ? d.locks[0] : null;
        const detail = oldest
          ? `${d.staleCount} stale / ${d.totalLocks} total · oldest ${oldest.repo} ${oldest.ageHours}h`
          : `${d.staleCount} stale sibling lock(s)`;
        return { pass: false, warn: true, detail };
      } catch {
        return { pass: code === 0, detail: 'lock scan unavailable' };
      }
    },
  },
  {
    id:    'ignis',
    label: 'IGNIS freshness',
    cmd:   null, // inline check
    parse: null,
    inline: () => {
      const s = readJson(path.join(ROOT, 'context', 'PROJECT_STATUS.json'), {});
      const last = s.ignisLastComputed;
      if (!last) return { pass: false, warn: false, detail: 'never computed — run: node scripts/ops.mjs rescore' };
      const days = Math.floor((new Date(today) - new Date(last)) / 86400000);
      const fresh = days < 7;
      const warn  = days < 14;
      const label = fresh ? '✓ fresh' : warn ? '⚠ stale — run: node scripts/ops.mjs rescore' : '⛔ overdue — REQUIRED: node scripts/ops.mjs rescore';
      return { pass: fresh, warn: warn && !fresh, detail: `${days}d ago (${label})` };
    },
  },
  {
    id:    'genome',
    label: 'Protocol genome',
    cmd:   null,
    inline: () => {
      const s = readJson(path.join(ROOT, 'context', 'PROJECT_STATUS.json'), {});
      const history = readJson(path.join(ROOT, 'context', 'GENOME_HISTORY.json'), {});
      const latest = Array.isArray(history.snapshots) ? history.snapshots.at(-1) : null;
      const g = s.truthGenome ?? (latest ? `${latest.total ?? '?'}/${latest.maxTotal ?? 25}` : '?/25');
      const [cur, max] = g.split('/').map(Number);
      // Older interrupted closeouts could put the descriptive project truth
      // (for example "yellow — promotion held") in the categorical genome
      // field. Genome health is its own 0..25 signal; normalize malformed legacy
      // values from the evidenced score while the canonical writer repairs them.
      const rawStatus = latest?.overallStatus ?? s.truthStatus;
      const status = ['green', 'review', 'degraded', 'unscored'].includes(rawStatus)
        ? rawStatus
        : Number.isFinite(cur)
          ? (cur >= 20 ? 'green' : cur >= 15 ? 'review' : 'degraded')
          : 'unscored';
      const pass = Number.isFinite(cur) && (status === 'green' || cur <= 5);
      return { pass, detail: `${g}${pass ? ' green' : cur <= max ? ' review' : ' degraded'}` };
    },
  },
  {
    id:    'prompt-ver',
    label: 'Prompt version alignment',
    cmd:   null,
    inline: () => {
      function ver(p) { return readText(path.join(ROOT, p)).match(/template-version: ([\d.]+)/)?.[1]; }
      const sv = ver('prompts/start.md'); const stv = ver('docs/templates/project-system/START_PROMPT.template.md');
      const cv = ver('prompts/closeout.md'); const ctv = ver('docs/templates/project-system/CLOSEOUT_PROMPT.template.md');
      const startOk = sv && (!stv || sv === stv);
      const closeOk = cv && (!ctv || cv === ctv);
      if (startOk && closeOk) return { pass: true, detail: `v${sv} ✓ start · v${cv} ✓ closeout` };
      const issues = [];
      if (!startOk) issues.push(`start ${sv} ≠ template ${stv}`);
      if (!closeOk) issues.push(`closeout ${cv} ≠ template ${ctv}`);
      return { pass: false, detail: issues.join(' · ') };
    },
  },
  {
    // S232: closes the propagation-drift class. Some docs here are propagated copies
    // of a studio-ops canonical source (SESSION_PROTOCOL.md) with no version gate —
    // S232 found it stranded at v1.3 while canonical was v1.5. Advisory (non-blocking):
    // the canonical sibling is absent on CI, so it degrades to a pass there and only
    // flags drift locally where the sibling is checked out.
    id:    'propagated-doc',
    label: 'Propagated doc currency',
    cmd:   ['scripts/check-propagated-doc-currency.mjs', '--json'],
    parse: (out, code) => {
      try {
        const d = JSON.parse(out);
        const results = d.results ?? [];
        const behind = results.filter((r) => r.status === 'behind');
        if (behind.length) {
          const names = behind.map((b) => `${b.local} ${b.localVersion}→${b.canonicalVersion}`).join(', ');
          return { pass: false, warn: true, detail: `behind canonical: ${names}` };
        }
        const compared = results.filter((r) => r.status === 'current' || r.status === 'ahead');
        if (!compared.length) return { pass: true, detail: 'canonical sibling absent (skipped)' };
        return { pass: true, detail: `${compared.length} propagated doc(s) current` };
      } catch { return { pass: code === 0, detail: 'currency scan unavailable' }; }
    },
  },
  {
    // S222: closes the CI-failure-blindness gap. Scheduled workflows fail with
    // no PR and no human watching — a dead cron (refresh-live-data, og-images)
    // can stay red for months. Advisory (non-blocking): surfaces a dead cron,
    // degrades to a pass when gh/network is unavailable so it never false-alarms.
    id:    'sched-staleness',
    label: 'Scheduled CI freshness',
    cmd:   ['scripts/check-scheduled-workflow-staleness.mjs', '--json'],
    stdoutOnly: true,
    parse: parseScheduledProbe,
  },
  {
    // S355: one tiny completion per declared Desk authoring model, no failover.
    id:    'desk-model-servability',
    label: 'Legacy Hetzner models (not scheduled)',
    cmd:   ['scripts/check-desk-model-servability.mjs', '--json'],
    stdoutOnly: true,
    parse: parseDeskModelProbe,
  },
  {
    // S300. CANON-036 says "production must not silently lag main". The matrix
    // marks it doctor-owned via studio-ops probe `deploy-currency` — but that
    // probe checks whether each project DECLARES a deploy-currency strategy
    // (registry metadata), not whether any project's production is actually
    // current. So the proxy was verified, the canon was not, and conformance
    // read 0 GAP / vector green through six days and 391 commits of silently
    // stale production. A probe that checks a proxy for a canon reads exactly
    // like a probe that checks the canon.
    //
    // This is the missing half: the LIVE measurement for this project. Named
    // `-live` so it is never mistaken for the studio-ops strategy-declaration
    // probe — two different questions must not share one id.
    //
    // Reads the committed receipt only — no network. The probe that TAKES the
    // reading is build-deploy-currency.mjs --probe; this one raises the alarm on
    // what that reading says, so a challenged vantage cannot also silence it.
    id:    'deploy-currency-live',
    label: 'Deploy currency · live (CANON-036)',
    cmd:   ['scripts/check-deploy-currency-gate.mjs', '--json'],
    parse: (out, code) => {
      try {
        const d = JSON.parse(firstLine(out));
        return { pass: d.pass, warn: d.warn === true, detail: d.detail };
      } catch {
        // Absent/unparseable receipt must never default green — that exact
        // default is what published the original confident lie (S293).
        return { pass: false, detail: 'deploy-currency receipt unreadable — UNVERIFIED' };
      }
    },
  },
];

// ── Run all checks ────────────────────────────────────────────────────────────
function runChecks() {
  const results = [];
  for (const check of CHECKS) {
    let result;
    if (check.inline) {
      result = { id: check.id, label: check.label, ...check.inline() };
    } else {
      const scriptPath = path.join(ROOT, check.cmd[0]);
      const args = check.cmd.slice(1);
      const res = spawnSync(node, [scriptPath, ...args], { encoding: 'utf8', timeout: 30000, cwd: ROOT });
      const output = [res.stdout ?? '', res.stderr ?? ''].filter(Boolean).join('\n').trim();
      result = {
        id: check.id,
        label: check.label,
        ...check.parse(check.stdoutOnly ? (res.stdout ?? '') : output, check.stdoutOnly ? res.status : (res.status ?? 1), { error: res.error, signal: res.signal }),
      };
    }
    const meta = DRIFT_META[check.id] ?? { driftClass: 'local-broken', blocking: true };
    result.driftClass = meta.driftClass;
    result.blocking = meta.blocking && !result.pass && !result.warn;
    results.push(result);
  }
  return results;
}

// ── Loop mode (--loop): retry --fix until clean, max 5 attempts ───────────────
if (loopMode && !json) {
  const MAX_ATTEMPTS = 5;
  let attempt = 0;
  let clean = false;

  while (attempt < MAX_ATTEMPTS && !clean) {
    attempt++;
    process.stderr.write(`\n── Doctor --loop: Attempt ${attempt}/${MAX_ATTEMPTS} ────────────────────────────\n`);
    const loopResults = runChecks();
    const loopBlocking = loopResults.filter(r => r.blocking);
    const loopAdvisory = loopResults.filter(r => !r.pass && !r.warn && !r.blocking);
    const loopPassing = loopResults.filter(r => r.pass).length;

    process.stderr.write(`   ${loopPassing}/${loopResults.length} passing · ${loopBlocking.length} blocking · ${loopAdvisory.length} advisory\n`);

    if (loopBlocking.length === 0) {
      clean = true;
      process.stderr.write(`\n✓ No blocking local failures after ${attempt} attempt(s). Advisory drift may remain.\n\n`);
      break;
    }

    // Attempt remediation
    process.stderr.write(`\n   Auto-remediating ${loopBlocking.length} blocking check(s)...\n`);
    for (const r of loopBlocking) {
      const remedy = REMEDIES[r.id];
      if (!remedy || !remedy.script) {
        process.stderr.write(`   ⚠  ${r.id}: no auto-remedy (${remedy?.label ?? 'manual fix required'})\n`);
        continue;
      }
      const scriptPath = path.join(ROOT, 'scripts', remedy.script);
      if (!fs.existsSync(scriptPath)) {
        process.stderr.write(`   ⚠  ${r.id}: remedy script missing: ${remedy.script}\n`);
        continue;
      }
      process.stderr.write(`   ⚡ ${r.id}: running ${remedy.label}...\n`);
      const res = spawnSync(node, [scriptPath, ...remedy.args], { stdio: 'inherit', cwd: ROOT });
      process.stderr.write(res.status === 0 ? `   ✓  ${r.id}: remediated\n` : `   ✗  ${r.id}: remedy failed (exit ${res.status})\n`);
    }
  }

  if (!clean) {
    process.stderr.write(`\n⚠ Still ${runChecks().filter(r => r.blocking).length} blocking check(s) after ${MAX_ATTEMPTS} attempts. Manual intervention required.\n\n`);
    process.exit(1);
  }
  process.exit(0);
}

const results = runChecks();

// ── Aggregate ─────────────────────────────────────────────────────────────────
const passing = results.filter(r => r.pass).length;
const warning = results.filter(r => !r.pass && r.warn).length;
const failing = results.filter(r => !r.pass && !r.warn).length;
const blockingFailing = results.filter(r => r.blocking).length;
const advisoryFailing = results.filter(r => !r.pass && !r.warn && !r.blocking).length;
const total   = results.length;
const overallPass = blockingFailing === 0;
const overallIcon = overallPass ? (warning > 0 || advisoryFailing > 0 ? '⚠' : '✓') : blockingFailing >= 3 ? '⛔' : '⚠';
const score = Math.round(passing / total * 100);

// ── Write-back to PROJECT_STATUS.json ─────────────────────────────────────────
if (updateJson) {
  const statusPath = path.join(ROOT, 'context', 'PROJECT_STATUS.json');
  try {
    const status = readJson(statusPath, {});
    status.doctorScore = {
      date:     today,
      passing,
      warning,
      failing,
      blockingFailing,
      advisoryFailing,
      total,
      score,
      checks: results.map(r => ({ id: r.id, pass: r.pass, warn: r.warn ?? false, driftClass: r.driftClass, blocking: r.blocking })),
    };
    fs.writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n');
    if (!json) process.stderr.write(`✓ doctorScore written to context/PROJECT_STATUS.json (${passing}/${total})\n`);
  } catch (e) {
    if (!json) process.stderr.write(`⚠ Could not write doctorScore: ${e.message}\n`);
  }
}

// ── Auto-remediation (--fix) ──────────────────────────────────────────────────
if (fixMode && !json) {
  const failingChecks = results.filter(r => r.blocking);
  if (failingChecks.length === 0) {
    process.stderr.write('✓ Nothing blocking to fix — local checks passing.\n');
  } else {
    process.stderr.write(`\nAuto-remediation: attempting fixes for ${failingChecks.length} blocking check(s)...\n`);
    for (const r of failingChecks) {
      const remedy = REMEDIES[r.id];
      if (!remedy) { process.stderr.write(`  ⚠  ${r.id}: no auto-remedy available\n`); continue; }
      if (!remedy.script) { process.stderr.write(`  ⚠  ${r.id}: ${remedy.label}\n`); continue; }
      const scriptPath = path.join(ROOT, 'scripts', remedy.script);
      if (!fs.existsSync(scriptPath)) { process.stderr.write(`  ⚠  ${r.id}: remedy script missing: ${remedy.script}\n`); continue; }
      process.stderr.write(`  ⚡ ${r.id}: running ${remedy.label}...\n`);
      const res = spawnSync(node, [scriptPath, ...remedy.args], { stdio: 'inherit', cwd: ROOT });
      process.stderr.write(res.status === 0 ? `  ✓  ${r.id}: fixed\n` : `  ✗  ${r.id}: fix failed (exit ${res.status})\n`);
    }
    process.stderr.write('\n');
  }
}

if (json) {
  console.log(JSON.stringify({ date: today, overallPass, passing, warning, failing, blockingFailing, advisoryFailing, total, score, checks: results }, null, 2));
  process.exit(overallPass ? 0 : 1);
}

// ── Pretty output ─────────────────────────────────────────────────────────────
const W = 60;
function pad(s, w) { const str = String(s); return str.length >= w ? str.slice(0, w) : str + ' '.repeat(w - str.length); }
const hr = '─'.repeat(W);

console.log(`\n╔${'═'.repeat(W)}╗`);
console.log(`║  ${pad(`STUDIO HEALTH CHECK  ·  ${today}`, W - 4)}  ║`);
console.log(`╠${'═'.repeat(W)}╣`);
for (const r of results) {
  const icon = r.pass ? '✓' : (r.warn ? '⚠' : '⛔');
  const drift = r.pass ? '' : ` [${r.driftClass}${r.blocking ? ':block' : ':advisory'}]`;
  const line = `  ${icon}  ${r.label.padEnd(30)}  ${r.detail}${drift}`;
  console.log(`║  ${pad(line, W - 4)}  ║`);
}
console.log(`╠${'═'.repeat(W)}╣`);
const warnStr   = warning > 0 ? `  ·  ${warning} warning(s)` : '';
const driftStr  = advisoryFailing > 0 ? `  ·  ${advisoryFailing} advisory drift` : '';
const summary   = `  ${overallIcon}  ${passing}/${results.length} passing${blockingFailing > 0 ? `  ·  ${blockingFailing} blocking issue(s)` : ''}${driftStr}${warnStr || (!blockingFailing && !advisoryFailing ? '  ·  Local clear' : '')}`;
console.log(`║  ${pad(summary, W - 4)}  ║`);
console.log(`╚${'═'.repeat(W)}╝\n`);

process.exit(overallPass ? 0 : 1);
