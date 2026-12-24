# Latest handoff — Session 436

## Where We Left Off (Session 436)

- Shipped: 4 improvements: project cards match IGNIS readings by name with tests that run everywhere, the Feedback button steps aside from buttons and links, 37 owed messages answered, public content on production. Two more are partial: American spelling (558 down to 135) and the move to Claude Haiku 5.5 (Studio Hub on main and staging; Ask IGNIS in source only).
- Tests: E2E 51505218688, Lighthouse 51505234366 and Accessibility 51505247921 passed on the tag. Locally the unit suite passed (1,470 tests, 0 failed), the whole browser suite passed (792 passed, 47 skipped, 0 failed) and 215 mobile checks passed.
- Deploy: the second candidate 49f4a6329e (tag release-s436-website-49f4a63) is on staging and its public content is on production (run 51539769173, read back). The first candidate 63521a668 went out the same way earlier (run 51515442037). Application promotion pending — deferred: the staging test account needs its email verified by the Studio Owner.

## Session 436 — December 23–24, 2026

Intent: a full arc at the highest quality, a direct push to main, and full deployment to staging and production. Outcome: partial. Main (e8b8095af1), staging and production content are done. The production application is not.

**Next session:** run `node scripts/check-stage-test-account.mjs`. If it says ready, prepare a new application candidate with the tools in `.cache/s434/sixth` (port them to the new session lock and re-pin Node 26.15.1). Build and test it within one UTC day. If it still names the email, ship content only with the tools in `.cache/s436/rel` (prep, captures, evidence, tag and hosted checks, staging, lane rehearsal, readback, land).

The application release carries three things production does not have yet: the Feedback button fix (`assets/micro-feedback.js`), the Studio Hub's Claude Haiku 5.5 callers, and the Membership page spelling. Two small misses found by the closeout review were fixed after the first candidate and released in a second one (49f4a6329e): the subscription confirmation page says "canceled" on staging and production, and the Hub footer reads "Powered by Claude Haiku 5.5" (Hub cache version 31) on staging; the Hub reaches production with the application release. The hosted browser run for the second candidate (51533003040) failed once on the games phone screenshot, at 1.6% against a 1.5% limit, and passed on a re-run. The approved image is stale: it shows 1 Sparked and 7 In the Forge, and the page shows 0 and 8. Replace it before the next candidate. Ask IGNIS is separate and is deployed nowhere yet. On December 24 its Haiku 5.5 change and price migration were taken out of main and kept on branch `s436-ask-ignis-haiku-5-5`, because an application release compares the function source with what production runs. To ship it later: bring the branch back, apply the price migration first, re-admit the two function files in `config/isolated-staging-admission.json` with its own tool, then deploy the function. None of that was run on any database.

The staging host was busy for an hour (other projects' image builds, then slow disk). The deploy script sends nothing while the host is busy, so a retry loop is safe: `.cache/s436/rel/stage-retry.sh`. Do not run a script that rewrites a tracked file while it waits; `scripts/lib/skill-profile.mjs` rewrites `.cache/project-profile.json` and stopped the loop until that file was restored.

The staging edge kept the old Feedback script after the deploy (seven-day cache on unversioned scripts, no purge step on staging). Read the origin with a query string. Production purges released addresses in its workflow.

The push guard caught one stale feed after the merge (`api/proof-aware-projects.json`). Rebuild it with `node scripts/build-proof-aware-projects.mjs`, reseal, then push.

The hosted run on main for the landing merge (51518616826) failed one compliance step, receipt ordering: the screenshot and phone receipts are bound to the tagged candidate, and the merge changed generated files after it. Its browser tests passed, the tagged candidate's runs passed, and production was not touched. The Session 435 landings failed the same way. End a landing push on a skip-CI commit until the check accepts generated-only merges.

The Stop hook deletes `context/.session-lock` whenever a turn ends. Keep a copy and restore it before a staging deploy.

## Human Action Required

- [ ] **Staging test account email** — in your usual Chrome, open https://staging.obeliskgate.com/auth/email as `website-staging-test`, choose Send, and open the link that arrives. About 2 minutes. This is needed once.
- [ ] **Production sign-in** — about 5 minutes with your authenticator, once staging checks pass.
- [ ] **Claude Haiku 5.5 on production** — approve applying the price migration to the production database and then deploying Ask IGNIS.
- [ ] **Legal page spelling** — approve changing seven British spellings on the DMCA, subscription terms, cookies, privacy and terms pages.
- [ ] **Desk-art copies** — approve removing 14 saved copies and three leftover checkouts. Their unique files are bundled and restore-tested in `.cache/desk-art-staging`.
- [ ] **Desk-art task** — approve turning "VaultSpark Desk Art (nightly)" back on.

## Previous handoff — Session 435

## Where We Left Off (Session 435)

- Shipped: 5 improvements: small desk-art bundles, phone text clearance on four pages, test-account check, leftover-checkout cleanup, public content on production.
- Tests: E2E 51431757102, Lighthouse 51431777013 and Accessibility 51431794308 passed on the tag. Locally 1,941 unit tests are accounted for (two needed Windows tar), 215 mobile checks passed, and 777 browser tests passed with five failures that read a stale git-ignored IGNIS file.
- Deploy: candidate 0594b70f1 is on staging and its public content is on production (run 51437499845). Application promotion pending — deferred: the staging test account needs its email verified by the Studio Owner.

## Session 435 — December 23, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial. Main, staging and production content are done. The production application is not.

**Next session:** run `node scripts/check-stage-test-account.mjs`. If it says ready, prepare a new application candidate with the tools in `.cache/s434/sixth` (port them to the new session lock and re-pin Node 26.15.1, which replaced 24.22.3 on this computer on December 23). Build and test it within one UTC day. If it still names the email, ship content only.

The Stop hook deletes `context/.session-lock` whenever a turn ends. Keep a copy and restore it before a staging deploy.
