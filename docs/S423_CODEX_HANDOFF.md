# S423 live handoff (Claude Code → Codex)

## LATEST — 2026-12-12 — Desk publishing and the Discovery section (read this block; the rest is history)
**Done, on main**
- Desk releases had failed since 2026-12-08. Four causes, all fixed; release 48941286852 went live at 06:33Z with 865
  paths, and the 247 other files from the S423 content release were kept: (1) staging's compiled shell list
  legitimately differs from Git, and the check demanded equality (`scripts/lib/desk-baseline-variant.mjs`,
  staging only, production stays exact); (2) a full staging pass diffed from staging's newer release, so it
  installed 529 of the 865 paths verified next (`scripts/deploy-staging-desk-content.mjs`); (3) the production gate
  ignored content already live, held the release and reported success (`liveRetainedPaths` in
  `scripts/check-content-hotfix-gate.mjs`); (4) the live receipt outgrew a 2 MB read limit
  (`scripts/retain-content-overlay.mjs`, now 16 MB).
- A requested content release that is held now FAILS in `pages-deploy.yml`.
- `gh run view --log` hides output from steps with a long LANE_PATHS. Read the raw log:
  `gh api repos/<repo>/actions/jobs/<job id>/logs`.
- Headlines, hooks and summaries can no longer start with punctuation; three stories repaired.
- A failed release opens one GitHub issue and closes it on the next good release.
- Discovery section: `scripts/lib/discovery-desk.mjs`, launch story `data/news-desk/discovery-launch.json`,
  tests `tests/discovery-desk.unit.spec.mjs`. DARK until `config/discovery-desk.json` has `launched: true`.
  Then the next edition publishes the launch story and Late Night carries one catalog record a day,
  rotating fields, full records only, claim level on every story. The facts are quoted from the catalog;
  the free model only writes short commentary (it invented funders and institutions when it wrote the body). Writer test without publishing:
  `gh workflow run desk-discovery-rehearsal.yml`.
- Ark: sign-in notes to Obelisk `01K9KBJ4IJE3546E8AEFD7EAEA`, copy to Studio Ops `01K9KBJ4UC083EAD63105E6D4A`.

**To do, in order**
1. DONE 2026-12-12, founder approved: staging receiver limits tripled (3,072 files, 150 MB compressed, 450 MB total,
   1,572,864-byte manifest) in the repo and on the host. Rollback on the host:
   `/root/vss-desk-content-receiver.S423-before`; revert both copies together.
   The release path list now travels between workflow steps in a file (`scripts/lib/path-list.mjs`, output
   `paths_file`), because one environment value stops at 128 KB (near 1,580 paths). Next ceiling: the receiver's
   3,072 files, about 2027-02-17 at 33 a day; the lasting fix is a new production baseline (identity hold).
2. DONE 2026-12-12, founder approved: Discovery launched (`launched: true`). The next scheduled edition (Midday, 12:07 UTC)
   publishes the announcement; Late Night (22:07 UTC) carries the first record. CHECK BOTH LIVE:
   /news/ shows the `#discovery` block. To stop it, set `launched` back to false and push.
3. Staging sign-in: cause unknown. Save a reason for every failed return (`finishLogin` in
   `cloudflare/obelisk-auth.js`), find why staging saves no receipts, retest with the founder.
4. AI-facing text rewrite in the founder's order, with the cinematic studios group.


**Last update: 2026-12-11 ~19:15Z. Claude usage exhausted. CODEX: START HERE.**

## Exact state now
- Branch `main`, local only, NOT pushed. HEAD = **G `4d19db313f`** (S422 source `97445addc5` + S423 candidate).
- Local uncommitted stamps (restamp after any G change): build-sha, candidate-artifact-manifest,
  release-proof, release-dependencies → 4d19db31.
- Mobile receipt: 215/215 at G 2119a27e, rebound to **4d19db31** (rebind-mobile-receipt, pixels unchanged). OK.
- Visual receipt docs/visual-qa/LATEST.json is still bound to OLD G 2119a27e → receipt-only refuses
  ("Capture-time source/candidate drift; recapture required"). **Must recapture at 4d19db31.**
- build:check steps 190–566 pass at 4d19db31; a full run (steps 1–189) was in progress; expect only
  step 174 (receipt ordering, visual candidate) to fail until recapture.
- Local preview server on :4173 was stopped. The visual capture runs its own server; only test:mobile needs `node scripts/local-preview-server.mjs`.

## Next commands (PowerShell for build:check; Git Bash needs MSYS_NO_PATHCONV=1 for --routes)
1. Recapture: `node scripts/capture-theme-matrix.mjs --out .cache/S423/theme-matrix --routes /,/contact/,/games/mindframe/,/devlog/,/journal/vault-opened/,/privacy/`
2. Inspect the images (rendered-pixel review), then publish:
   `node scripts/capture-theme-matrix.mjs --receipt-only --receipt --receipt-all --out <new run dir> --reviewed-files <only files you inspected> --reviewer "Codex S423"`
   (Delete the stale docs/visual-qa/2026-12-11T18-57-02-399Z-* pngs if the retention check flags them as unbound.)
3. `node scripts/check-visual-qa-retention.mjs`; `node scripts/build-lqip-map.mjs --check`; `npm run build:check` (PowerShell) → green.
4. Seal E: commit ONLY docs/visual-qa/**, docs/mobile-audit/**, docs/performance/visual-qa-retention.json.
5. Tag `release-s423-<short E>`, push tag, `gh workflow run e2e.yml|lighthouse.yml|accessibility.yml --ref <tag>`.
6. Staging `node scripts/deploy-staging.mjs --immutable --isolated-data`; content lane
   `gh workflow run pages-deploy.yml --ref <tag> -f confirm_content=true`; read back both.
7. `[skip ci]` merge to main + push; then closeout (see Remaining below). Founder authorized push + deploys.

## Do NOT commit this file before the seal commit E
Commits between G and E must be evidence-only (see memory "CI candidate is HEAD"). Commit this file
with the closeout, after E and the `[skip ci]` merge.

## Done
1. `/start` ran (canon sync ok, radar fresh, brief rendered). Canon propagation changed AGENTS.md,
   context/CANON_ADOPTION.md, scripts/lib/{doctor-remedies,test-file-timeout}.mjs (committed in G).
2. Rebased S422 source onto origin/main (41 bot commits). Only generated files conflicted; took
   upstream, then `npm run build`. Result `97445addc5` (S422 source).
3. Worker route provenance re-probed 9/9 both vantages at 2026-12-11T18:09Z (72h bound → valid until
   ~12-14 18:00Z).
4. **G = `2119a27ef9`** (was 679e5d8041) "S423 candidate: regenerate …" — fresh public-intelligence, intent map,
   release proof/deps, canonical destination receipt, missing S421 closeout brief
   (docs/CLOSEOUT_BRIEF_S421_2026-12-10.md — main had been carrying a step-240 failure).
   Propagated `scripts/check-model-router-adherence.mjs` withheld (Studio Ops-only check, false
   positives here; parked in ignored `.cache/S423/`). Tell studio-ops at closeout via Ark.
5. Local stamps (NOT committed): build-sha, candidate-artifact-manifest, release-proof, release-dependencies → 2119a27e (restamp after any G change).
6. build:check: all 566 steps pass except receipt checks 174/260/402/419 (expected before captures).
   **Run build:check from PowerShell**, not Git Bash: GNU tar in Git Bash fails step 561
   ("Cannot connect to C:"); Windows tar passes 148/148.
7. Mobile audit must be re-run at G 2119a27ef9 (PowerShell: $env:BASE_URL="http://127.0.0.1:4173"; npm run test:mobile).

## In progress
- Visual capture: `MSYS_NO_PATHCONV=1 node scripts/capture-theme-matrix.mjs --out .cache/S423/theme-matrix
  --routes /,/contact/,/games/mindframe/,/devlog/,/journal/vault-opened/,/privacy/` (84 captures, own
  local server, external requests blocked). Next: inspect images, then publish the receipt with
  `--receipt-only --receipt --receipt-all --out <run dir> --reviewed-files <files actually inspected>`.
- Local preview server running on :4173 (stop it when done).

## Remaining
1. `node scripts/check-visual-qa-retention.mjs` (no --check), `node scripts/build-lqip-map.mjs` if
   new pngs, then `npm run build:check` green (PowerShell).
2. Seal commit **E**: only docs/visual-qa/**, docs/mobile-audit/*.png, findings.jsonl, receipt.json,
   docs/performance/visual-qa-retention.json.
3. `git tag release-s423-<short E>`; push tag; `gh workflow run e2e.yml|lighthouse.yml|accessibility.yml --ref <tag>`.
4. Staging: `node scripts/deploy-staging.mjs --immutable --isolated-data`, read back build sha.
5. Content lane: `gh workflow run pages-deploy.yml --ref <tag> -f confirm_content=true`, read back.
   Identity hold (context/PRODUCTION_PROMOTION.json) stays founder-owned.
6. `[skip ci]` merge to main, push; confirm `/assets/vendor/public-mcp.LICENSE.txt` 200 on production.
7. Closeout S423 (covers S422 + S423): CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, WORK_LOG, DECISIONS,
   SIL, PROJECT_STATUS, closeout brief; update docs/CONTACT_ADDRESS_INVENTORY.md table (hello@/privacy@/legal@).
   Carry forward open items from docs/S422_CODEX_HANDOFF.md (WEB-25 DB migration needs founder
   authorization; founder@ in assets/admin-ignis-spend.js is a founder decision; Discovery website
   feed is not started; Ark replies owed).

## Rules that bit before
- Never run browser/theme matrices against a live origin (2026-12-11 quota outage, error 1027).
- Bots commit to main every ~30 min: release from the tag, not from main.
- 19:20Z full build:check at 4d19db31 first failure: ✗ [174/566] 22.7s node scripts/check-proof-surface.mjs (expected: visual receipt still bound to 2119a27e; recapture fixes it).
- Founder request 12-11 added at top of context/TASK_BOARD.md (uncommitted; commit with closeout, NOT between G and E): rewrite llms.txt/agents.json/.ai pages to fully describe studio, mission, value prop, branding, top projects/games.
- 23:20Z resumed; recapturing at 4d19db31 (log .cache/logs/s423-capture3.txt). Founder: do not conflict with the Discovery agent; leave Discovery nav/feed/widget work alone. Checked: no Discovery branch/worktree/commits in this repo.
- 23:39Z gate green (step 189 local-only: Studio Ops registry Discovery text moved; keep committed entity-graph, do NOT regenerate: new text is internal). Sealed E=2a1243a, pushed tag release-s423-2a1243a, dispatched e2e/lighthouse/accessibility on it. NEXT: if all green, staging then content lane (steps 6-7 above). Receipt is 84 automated-only. If checks fail only on homepage date values after 00:00Z, rebuild + recapture.
- 23:46Z STAGING DONE: website-variant-S424-527b4b7879787359fc15843b, readback 2a1243a0. Accessibility green. Waiting on Lighthouse 48899614171 + E2E 48899610421. If green: gh workflow run pages-deploy.yml --ref release-s423-2a1243a -f confirm_content=true
- 00:02Z CI on 2a1243a: Compliance+Lighthouse+A11y green, E2E 8 stale-test failures (project-stream spec pages without widget; 2 homepage baselines). Fixed in tests; making G2 -> needs rebuild, mobile, capture, gate, new seal+tag+CI+staging. Follow-up: Desk headline ': HomeView Update' truncated by writer (data/news-desk/days/2026-12-11.json, also 12-08), already live.
- G2 cycle script: .cache/S423/cycle.ps1 (stamps, mobile, capture, receipt, gate; log .cache/logs/s423-cycle.txt). After it is green: commit evidence-only E2, tag, push tag, dispatch the 3 checks, write-session-lock + deploy-staging, then content lane.
- 00:23Z first G2 cycle failed only on a date stamp (PROJECT_STATUS lastUpdated) + destination probe; committing G3 and re-running cycle.ps1. Step 189 fails locally only. 'concentration ratchet' after step 566 is a partial-run artifact.
- 01:02Z SEALED + pushed release-s423-93ea52a (replaces 2a1243a). Checks: e2e 48909035722, lighthouse 48909038587, a11y 48909041688. Staging deploy in progress (.cache/logs/s423-staging2.txt).
- 01:07Z SEALED release-s423-93ea52a, checks dispatched, staging deployed (see .cache/logs/s423-staging2.txt). If e2e+lighthouse+accessibility are green: gh workflow run pages-deploy.yml --ref release-s423-93ea52a -f confirm_content=true. Cinematic studio name (Unseen vs Untold) awaits founder; do not publish either name yet.
- 01:12Z staging=93ea52a7, all 3 checks green; production content lane dispatched from release-s423-93ea52a
- 01:23Z content lane run 48911234095 was GREEN BUT HELD (no deploy; production still 45ff5b8): 31 pages referenced unhashed inline-actions.js + 1 license txt. Fix: hashed shell assets in build-shell-assets.mjs, notices inlined on /agents/. Next: commit G4, run .cache/S423/lane-check.mjs (must print pages blocked 0), cycle.ps1, seal, tag, CI, staging, content lane, READ BACK live.
- 01:54Z SEALED + pushed release-s423-3031be7 (candidate f0c7957e; real content gate accepts all 1091 paths). 3 checks dispatched; staging next; then pages-deploy confirm_content=true and READ BACK contentLaneHead.
- 02:21Z staging=3031be70, 3 checks green on release-s423-3031be7; production content lane dispatched. Read back contentLaneHead before claiming live.
- 02:30Z PRODUCTION LIVE: content lane run 48918713620, readback contentLaneHead=3031be70, 1091 paths, key pages/assets 200. REMAINING: [skip ci] merge origin/main + push main, then closeout S422+S423, then AI-text rewrite (founder order + approved cinematic descriptions in TASK_BOARD).
- CLOSEOUT written 2026-12-12: S422 and S423 closed; origin/main merged. Earlier lines about a running preview server, pending candidates or an unconfirmed cinematic name are historical. Next: AI-facing text rewrite (TASK_BOARD top).
- 03:59Z WEB-25 function permissions applied to production and verified; rollback in local .cache/S423/web25-rollback.FROZEN.sql.
