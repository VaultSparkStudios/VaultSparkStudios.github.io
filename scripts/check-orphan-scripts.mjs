#!/usr/bin/env node
/**
 * check-orphan-scripts.mjs — S275 (audit #7).
 *
 * THE GAP IT CLOSES: check-orphan-libs (S219) guards scripts/lib/*.mjs, and the
 * asset/page/nav/shell orphan gates cover the site surface — but nothing guarded
 * TOP-LEVEL scripts/*.mjs. Result at S275: 7 scripts sat referenced-by-nothing,
 * two of them dormant QUALITY GATES the founder believed were live
 * (check-canon-044-waves — founder directive; validate-task-ids — board
 * integrity). This gate makes silently-stranded top-level scripts impossible.
 *
 * A script is a consumer-referenced citizen when its basename appears as a path
 * token in: package.json scripts, .github/workflows/*.yml, any code file
 * (.mjs/.js/.cjs — cross-script spawn/import), or prompts/docs protocol surfaces
 * (prompts/*.md, AGENTS.md, CLAUDE.md, docs/SESSION_PROTOCOL.md) — a script whose
 * only invoker is the session protocol is wired, not dead.
 *
 * .git/hooks is deliberately NOT scanned (absent on fresh clone/CI — a script
 * invoked only by a local hook must be ALLOWLISTed with that rationale so the
 * dependency is documented).
 *
 * Modes:
 *   --check       exit 1 on any non-allowlisted orphan (CI gate)
 *   --warn-only   advisory
 *   --json        machine-readable
 *   --self-test   pure-core fixtures, exit 0/1
 */

import childProcess from './lib/safe-spawn.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const warnOnly = args.includes('--warn-only');
const selfTest = args.includes('--self-test');

// ── Allowlist: scripts legitimately referenced-by-nothing-scannable ───────────
const ALLOWLIST = {
  // S420 portal presentation capture tools (S421 allowlist). Manual CANON-053
  // rendered-pixel producers: each launches Chromium over local presentation
  // fixtures across seven themes and seals a provenance-bound capture set for
  // direct review. They are browser-heavy, operator-run during portal UI work,
  // and never authentication evidence, so they are deliberately not build steps.
  'capture-investor-admin-qa.mjs':
    'Manual CANON-053 capture of investor admin presentation fixtures (seven themes); operator-run during portal UI changes.',
  'capture-membership-guide-qa.mjs':
    'Manual CANON-053 capture of membership guide presentation fixtures (seven themes); operator-run during membership UI changes.',
  'capture-portal-account-qa.mjs':
    'Manual CANON-053 capture of portal account-menu presentation fixtures; local fixtures only, never authentication evidence.',
  'capture-portal-components-qa.mjs':
    'Manual CANON-053 capture of portal component presentation fixtures (seven themes); operator-run during portal UI changes.',
  'check-premise-gate-timing.mjs':
    'Session audit timing diagnostic: invoked with the selected --audit sidecar before closeout. ' +
    'It measures session-specific gate chronology, including honest nonpassing results; it is not a repository build gate.',
  'check-news-visual-proof.mjs':
    'Manual CANON-053 News proof: launches Chromium across 3 changed News routes, 7 themes, and desktop/mobile viewports, ' +
    'then checks visible copy, overflow, and non-blank pixels. Run during News visual changes; the hash-bound release receipt ' +
    'lives in docs/visual-qa/LATEST.json, so this browser-heavy proof is intentionally not duplicated inside build:check.',
  // ── Session-protocol gates (S316). Delivered by studio-ops propagation. Their
  //    callers are the SKILL.md protocol files under ~/.claude/skills and
  //    ~/.agents/skills, which live OUTSIDE this repo and so are unscannable —
  //    the same real-but-invisible dependency class as pre-push-scan above.
  //    They are deliberately not wired into build:check: each measures SESSION
  //    lifecycle state (has this session closed out? does the protocol match the
  //    skill?), not repository code, so a build-time verdict would be meaningless
  //    mid-session. Removing them instead would delete gates the arc protocol
  //    actively calls. ─────────────────────────────────────────────────────────
  // check-protocol-skill-parity.mjs removed from the allowlist S363. The exemption
  // read "invoked by /start", but check-build-gate-reachability measured that NOTHING
  // invoked it — the claim had quietly become untrue, which is precisely the rot this
  // allowlist's own detector exists to catch. It is now wired into build:check:steps,
  // so the exemption is redundant rather than merely inaccurate. Keeping a redundant
  // entry is how an allowlist eventually excuses a real orphan by inheritance.
  'codemod-safe-spawn.mjs':
    'One-shot codemod (not a gate): rewrites child_process call sites onto lib/safe-spawn.mjs so every spawn ' +
    'carries windowsHide:true (the §0 Windows window-storm guard). Run by an agent when new spawn sites appear; ' +
    'the standing enforcement is check-windows-hide, which IS in the chain.',

  // ── Manual diagnostic probes / audit renderers (run on demand, need a browser
  //    or local preview server; never part of the unattended build). ────────────
  'probe-cls-bisect.mjs':
    'Manual CLS attribution harness — needs local-preview-server on :4173 + Playwright. Run on demand: ROUTE=/x/ node scripts/probe-cls-bisect.mjs.',
  'probe-press-email.mjs':
    'Manual press-email deliverability probe (Brevo). Run on demand when verifying the press inbox route.',
  'render-mobile-audit.mjs':
    'Manual mobile-audit renderer — captures per-page mobile screenshots to docs/. Run on demand during UX passes.',
  'vision-truth-audit.mjs':
    'Manual max-plan vision audit — screenshots + canonical-truth manifests per page. Run on demand; heavy, never in build.',
  // ── Operator actions / kill-switches / intake (privileged, human-initiated). ──
  'paste-credential.mjs':
    'Manual .txt→.env credential intake wrapper (secrets gateway). Human-initiated; never automated.',
  'ignis-pause.mjs':
    'Manual IGNIS global kill-switch (IGNIS_GLOBAL_PAUSE). Operator-only; invoked in an incident, never by CI.',
  'check-cloudflare-web-analytics.mjs':
    'Manual Cloudflare Web Analytics configuration probe. It requires live Account Settings Read authority, which the scheduled analytics token intentionally does not have; run on demand after that narrow capability is provisioned, never in the offline build.',
  // ── Periodic / event-driven ops (scheduled or triggered outside the build). ───
  'check-ignis-spend.mjs':
    'Reads today\'s IGNIS spend from Supabase (ignis_spend_today view). Periodic ops probe; needs live Supabase creds, not a build gate.',
  'prod-verify-wave.mjs':
    'Post-deploy production verification wave (S207). Run after a prod deploy; hits live URLs, not part of the offline build.',
  'sync-staging-headers.mjs':
    'Staging header-parity sync (S174) — run when _headers changes to mirror onto the Hetzner staging box.',
  'check-obelisk-posture.mjs':
    'CANON-021 Obelisk posture inventory. Periodic posture snapshot; strategic review cadence, not a per-build gate.',
  'watch-registry-changes.mjs':
    'CANON-022 passive registry-change watcher (per-repo shim). Event-driven; fires from the registry watcher, not the build.',
  'check-compliance-velocity.mjs':
    'Back-compat shim for the compliance-velocity check, invoked by ops tooling under its legacy name. Kept for callers that still use the old path.',

  'extract-visitor-signals.mjs':
    'S134 visitor-signal extractor — pulls per-project visitor-facing signals for the intelligence layer. Periodic data tool.',
  'synthesize-ignis-voices.mjs':
    'S134 IGNIS voice synthesizer — turns raw IGNIS output into public-safe voice lines. Periodic data tool, run on demand.',
  // update-footer.mjs deleted S368: a 2026-06 one-shot that pasted a hand-typed
  // <h4> Games column; superseded by propagate-nav's registry-derived footer.
};

// ── Pure core (shared shape with check-orphan-libs) ────────────────────────────
export function scanOrphans(names, bodies) {
  const counts = new Map(names.map((n) => [n, 0]));
  for (const [, text] of bodies) {
    for (const name of names) {
      const re = new RegExp(`[\\/'"\` ]${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
      if (re.test(text)) counts.set(name, counts.get(name) + 1);
    }
  }
  return counts;
}

export function auditAllowlist(allowlistNames, onDiskNames, counts) {
  const onDisk = new Set(onDiskNames);
  const redundant = [];
  const stale = [];
  for (const name of allowlistNames) {
    if (!onDisk.has(name)) { stale.push(name); continue; }
    if ((counts.get(name) || 0) > 0) redundant.push(name);
  }
  return { redundant, stale };
}

// ── Self-test ──────────────────────────────────────────────────────────────────
if (selfTest) {
  let pass = 0, fail = 0;
  const ok = (c, l) => { if (c) pass++; else { fail++; console.error(`  ✗ ${l}`); } };

  const names = ['wired.mjs', 'dead.mjs', 'suffix-wired.mjs'];
  const bodies = new Map([
    ['package.json', `"check": "node scripts/wired.mjs --check"`],
    ['.github/workflows/x.yml', `run: node scripts/suffix-wired.mjs`],
    // note: 'wired.mjs' token must not credit 'suffix-wired.mjs'
  ]);
  const counts = scanOrphans(names, bodies);
  ok(counts.get('wired.mjs') === 1, 'package.json script credits a consumer');
  ok(counts.get('suffix-wired.mjs') === 1, 'workflow run line credits a consumer');
  ok(counts.get('dead.mjs') === 0, 'unreferenced script counts zero');

  const rot = auditAllowlist(['wired.mjs', 'dead.mjs', 'ghost.mjs'], names, counts);
  ok(rot.redundant.length === 1 && rot.redundant[0] === 'wired.mjs', 'redundant allowlist entry flagged');
  ok(rot.stale.length === 1 && rot.stale[0] === 'ghost.mjs', 'stale allowlist entry flagged');

  console.log(`check-orphan-scripts --self-test: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

// ── Live scan ──────────────────────────────────────────────────────────────────
// Enumerate git-TRACKED scripts, never a filesystem walk. CI only ever checks
// out tracked files, so an FS walk judges files CI cannot see — the gate then
// hard-fails locally while passing in CI, for a file that is not in the repo.
// (S281: a resurrected untracked `fetch-studio-feed.mjs` — deleted as dead in
// S275, re-killed in S279 — failed build:check on every local run while every
// CI run stayed green.) Tracked-only keeps local and CI verdicts identical and
// leaves work-in-progress scratch files alone until they are actually staged.
const scriptsDir = path.join(ROOT, 'scripts');
function listTrackedScripts() {
  try {
    const out = childProcess.execFileSync('git', ['ls-files', '--', 'scripts/*.mjs'], {
      cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    });
    // git pathspec globs cross directory boundaries, so `scripts/*.mjs` also
    // matches `scripts/lib/*.mjs`. This gate owns TOP-LEVEL scripts only —
    // nested libs belong to check-orphan-libs. Keep the subject set identical
    // to the previous readdir behaviour (352), minus untracked files.
    const tracked = out.split('\n')
      .filter(Boolean)
      .filter((p) => path.posix.dirname(p) === 'scripts')
      // A tracked script deleted in the working tree (pending commit) is not an
      // orphan — it no longer exists to strand. S368 hit this deleting update-footer.mjs.
      .filter((p) => fs.existsSync(path.join(ROOT, p)))
      .map((p) => path.basename(p));
    if (tracked.length) return tracked;
  } catch { /* no git (tarball/sandbox) → fall back below */ }
  // Degrade rather than crash where git is unavailable.
  return fs.readdirSync(scriptsDir).filter((f) => /\.mjs$/.test(f));
}
const scriptFiles = listTrackedScripts();

// Reference corpus: package.json + workflows + all code files + protocol surfaces.
const SELF = fileURLToPath(import.meta.url);
const bodies = new Map();
function addFile(rel) {
  const full = path.join(ROOT, rel);
  try { bodies.set(rel, fs.readFileSync(full, 'utf8')); } catch { /* skip */ }
}
addFile('package.json');
addFile('AGENTS.md');
addFile('CLAUDE.md');
addFile('docs/SESSION_PROTOCOL.md');
for (const dir of ['.github/workflows', 'prompts']) {
  try {
    for (const f of fs.readdirSync(path.join(ROOT, dir))) {
      if (/\.(yml|yaml|md)$/.test(f)) addFile(`${dir}/${f}`);
    }
  } catch { /* skip */ }
}
// All code files (cross-script references), excluding node_modules etc.
const skipDirs = new Set(['node_modules', '.git', '.cache', 'docs', 'context', 'logs', 'journal', 'feed', 'api', 'data', '.well-known']);
(function walk(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (e.name.startsWith('.') && !['.github'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!skipDirs.has(e.name)) walk(full); continue; }
    if (!/\.(mjs|js|cjs)$/.test(e.name)) continue;
    if (path.resolve(full) === path.resolve(SELF)) continue;
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    try {
      let text = fs.readFileSync(full, 'utf8');
      // A script's own header/usage comment must not self-credit.
      if (rel.startsWith('scripts/') && scriptFiles.includes(e.name)) {
        text = text.split('\n').filter((l) => !l.includes(e.name)).join('\n');
      }
      bodies.set(rel, text);
    } catch { /* skip */ }
  }
})(ROOT);

const counts = scanOrphans(scriptFiles, bodies);
const rot = auditAllowlist(Object.keys(ALLOWLIST), scriptFiles, counts);
const orphans = scriptFiles.filter((n) => (counts.get(n) || 0) === 0 && !ALLOWLIST[n]).map((n) => `scripts/${n}`);
const rotCount = rot.redundant.length + rot.stale.length;

if (asJson) {
  console.log(JSON.stringify({ scanned: scriptFiles.length, orphans, allowlisted: Object.keys(ALLOWLIST), allowlistRot: rot }, null, 2));
  process.exit((orphans.length || rotCount) && !warnOnly ? 1 : 0);
}

console.log(`check-orphan-scripts: scanned ${scriptFiles.length} top-level script(s)`);
if (rotCount) {
  console.error(`  ✗ allowlist rot: redundant=${rot.redundant.join(',') || '-'} stale=${rot.stale.join(',') || '-'}`);
}
if (!orphans.length && !rotCount) {
  console.log('  ✓ every top-level script has a consumer (package.json, workflow, code, or protocol surface)');
  process.exit(0);
}
if (orphans.length) {
  console.error(`  ✗ ${orphans.length} orphaned script(s) — referenced by nothing scannable:`);
  for (const o of orphans) console.error(`      ${o}`);
  console.error('  → wire it into a gate/chain, add an ALLOWLIST rationale, or remove it.');
}
process.exit(warnOnly ? 0 : 1);
