# Latest handoff — Session 436

## Where We Left Off (Session 436)

- Shipped: 4 improvements: project cards match IGNIS readings by name with tests that run everywhere, the Feedback button steps aside from buttons and links, 37 owed messages answered, public content on production. Two more are partial: American spelling (558 down to 135) and the move to Claude Haiku 5.5 (Studio Hub on main and staging; Ask IGNIS in source only).
- Tests: E2E 51505218688, Lighthouse 51505234366 and Accessibility 51505247921 passed on the tag. Locally the unit suite passed (1,470 tests, 0 failed), the whole browser suite passed (792 passed, 47 skipped, 0 failed) and 215 mobile checks passed.
- Deploy: the application candidate 367ba54 (tag release-s436-website-367ba54) is installed on staging since 01:34 UTC on December 25 and passed the paired member and investor test there. Public content from 49f4a6329e is on production (run 51539769173, read back). Application promotion pending — deferred: two release-check defects that would fail after a production deployment need the Studio Owner's decision. Production application code is still 69b4772b1.

## Session 436 — December 23–24, 2026

Intent: a full arc at the highest quality, a direct push to main, and full deployment to staging and production. Outcome: partial. Main (d805638114), staging and production content are done. The production application is not.

**Next session:** get the Studio Owner's decision on the two open release-check defects below, fix them, and only then prepare a new application candidate with this session's release tools (ignored scratch on the release workstation; the order of work and a dated log are in its `RUN.md`). Do not start an application window before both are fixed: the run would deploy to production and then fail its last steps, and the Pages workflow has no rollback.

**The application window (December 24, 22:20 UTC to December 25, 03:06 UTC).** The Studio Owner verified the staging test account's email on December 24. Candidate 367ba54 was built, reviewed on 98 screenshots, tagged, and passed the three hosted checks. It was installed on staging at 01:34 UTC and passed the paired member and investor test with the staging test account (acceptance deployment 8834486505); the test rows were removed and read back. The landing merge 89d0174bff went to main at 01:14 UTC. No production step ran. What stopped it, in order:

1. The staging test account had never opened the website, so staging showed the first-time member profile form. It was completed once on staging (handle `StageTestAccount`, placeholder birth month, no newsletter). It will not recur.
2. The first hosted Worker run (51707113213) refused the staging observation because this computer's clock was 2.7 seconds ahead; the time rule allows none. The Studio Owner synced the clock. Measure the offset before every dispatch.
3. The second hosted Worker run (51709324649) was rejected at the release ceremony: `tests/staging-release.spec.js` still expected staging to send sign-ins to the production sign-in service. Staging has used its own since December 21, and the hosted ceremony had not run since. Fixed on main in d43d53bf1a. Because the test is inside the tagged candidate, 367ba54 can never pass; a new candidate is needed.
4. An independent audit of the steps that have never run found three defects that fail after "Deploy to Cloudflare Pages". Each was confirmed:
   - The file readback asked the Pages deployment for raw `.html` paths with redirects refused. Pages answers those with a redirect (measured: the seven HTML files redirect, all 84 files match at their clean addresses). Fixed on main in d805638114, with an independent review.
   - The postflight request re-checked the ten-minute staging evidence at the current time, long after it has expired (`captureProductionPreflight` reaches `assertAdmittedContext` through `runtimeArtifactPath`). Proposed: check it as of the observation's own completion time on that one path, as the line above it already does.
     Fixed on main in 6b2386d4e2, approved by the Studio Owner on December 25 (136 offline checks, 93 unit tests, independent review).
   - Noted by that review, not changed: the Worker workflow's step after its deployment ("Publish actual uploaded Worker association") also checks the staging evidence at the current time. Measured on the December 21 run, the only one to reach that step, it started about two minutes after the evidence arrived (04:20:41 to 04:22:48 UTC), so the ten minutes are not tight there. An earlier note in this handoff said seven to eight minutes; that estimate was wrong. That run failed at the step for a different reason, the source map comparison, whose fix is on main and has not run on a hosted runner since. The Pages workflow is where the time runs out: the steps between its deployment and the postflight request took 3 minutes 19 seconds on the December 24 content release, after the ceremony and the build.
   - The final step read the public domain from the hosted runner, which the edge answers with 403 (run 51539769173 shows it). Fixed on main in 44d849687f, approved by the Studio Owner on December 25 and reviewed twice. The step still requires exact bytes at the Pages deployment. If the public address is read, the record says so. If every read fails and every answer is a 403, the record says the public address was not read and not verified, and the run prints a warning. Anything else still stops the step. The first review found that the first draft could report a refusal while other requests were unanswered and that its record overclaimed; both are corrected. Accepted by the Studio Owner on December 25: with an unread public address the record still marks the release accepted. The hosted runner then reads none of the three metadata files at the public address for that release; the release operator reads them from the release workstation after the run and notes the result in the release record. The operator's postflight checks the public-domain headers and pages twice, but before the three metadata files are published.
5. The clock problem behind the first refused Worker run can come back: the release workstation's time service is stopped and its clock gains about 1.8 seconds a day (0.3 seconds fast again three hours after the owner corrected it). Since 9873805057 both observer commands publish only ten seconds after they stamp an observation, so a clock up to ten seconds fast is no longer read as a future time. No stamp and no receiving check changed.
6. Working arrangement from December 25, at the Studio Owner's request: the release agent decides release-check fixes, tests and staging operations itself, with an independent review where the change is risky, and asks the owner for one thing only, the production sign-ins. The owner names a time; the candidate is built and tested on staging before it.

For the next window: the Studio Owner has 15 minutes in total for four production sign-ins (member twice, investor twice) from the moment the hosted run publishes its request. The staging backend has free successor slots again: on December 25 at 05:37 UTC the 18 stopped copies with the `-s433-old-` suffix were removed with the Studio Owner's approval, after an independent review of the removal tool (26 containers remain, the same 25 run before and after, no data volume was touched, staging answered 200). Slots that need no Desk publishing pause: sign-ins after about 02:30 UTC, because the build must start after 00:00 UTC and takes about two and a half hours, and before the 06:07 UTC edition; or between about 16:30 and 17:45 UTC. The Desk publishing pause caps at 330 minutes and was removed at 03:06 UTC. The hosted compliance job on main is red at receipt ordering since d43d53bf1a, because a non-evidence file changed after the candidate's receipts; it turns green when the next candidate's receipts are captured. A draft release for tag release-s436-website-367ba54 is left on GitHub (433 MB archive); the agent cannot delete releases.

The application release carries three things production does not have yet: the Feedback button fix (`assets/micro-feedback.js`), the Studio Hub's Claude Haiku 5.5 callers, and the Membership page spelling. Two small misses found by the closeout review were fixed after the first candidate and released in a second one (49f4a6329e): the subscription confirmation page says "canceled" on staging and production, and the Hub footer reads "Powered by Claude Haiku 5.5" (Hub cache version 31) on staging; the Hub reaches production with the application release. The hosted browser run for the second candidate (51533003040) failed once on the games phone screenshot, at 1.6% against a 1.5% limit, and passed on a re-run. The approved image is stale: it shows 1 Sparked and 7 In the Forge, and the page shows 0 and 8. Replace it before the next candidate. Ask IGNIS is separate and is deployed nowhere yet. On December 24 its Haiku 5.5 change and price migration were taken out of main and kept on branch `s436-ask-ignis-haiku-5-5`, because an application release compares the function source with what production runs. To ship it later: bring the branch back, apply the price migration first, re-admit the two function files in `config/isolated-staging-admission.json` with its own tool, then deploy the function. None of that was run on any database.

The staging host was busy for an hour (other projects' image builds, then slow disk). The deploy script sends nothing while the host is busy, so a retry loop is safe: `.cache/s436/rel/stage-retry.sh`. Do not run a script that rewrites a tracked file while it waits; `scripts/lib/skill-profile.mjs` rewrites `.cache/project-profile.json` and stopped the loop until that file was restored.

The staging edge kept the old Feedback script after the deploy (seven-day cache on unversioned scripts, no purge step on staging). Read the origin with a query string. Production purges released addresses in its workflow.

The push guard caught one stale feed after the merge (`api/proof-aware-projects.json`). Rebuild it with `node scripts/build-proof-aware-projects.mjs`, reseal, then push.

The hosted run on main for the landing merge (51518616826) failed one compliance step, receipt ordering: the screenshot and phone receipts are bound to the tagged candidate, and the merge changed generated files after it. Its browser tests passed, the tagged candidate's runs passed, and production was not touched. The Session 435 landings failed the same way. End a landing push on a skip-CI commit until the check accepts generated-only merges.

The Stop hook deletes `context/.session-lock` whenever a turn ends. Keep a copy and restore it before a staging deploy.

## Human Action Required

- [x] **Staging test account email** — verified by the Studio Owner on December 24.
- [x] **Two release-check decisions** — approved by the Studio Owner on December 25. Both fixes are on main (6b2386d4e2, 44d849687f).
- [ ] **Production sign-in** — four sign-ins inside 15 minutes with your authenticator. This is the only step the release still needs from you. Name a time; the candidate is built and tested on staging beforehand, and a notification arrives when the sign-in is about 30 minutes away.
- [x] **Staging backend slots** — approved by the Studio Owner on December 25 and done at 05:37 UTC: the 18 stopped `-s433-old-` copies are removed. One other stopped successor was not part of the approval and is left in place.
- [ ] **Draft release** — delete the draft release for tag release-s436-website-367ba54 on GitHub, or leave it.
- [ ] **Staging data keys** — they expire on December 29 at 05:47 UTC; renew before then.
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
