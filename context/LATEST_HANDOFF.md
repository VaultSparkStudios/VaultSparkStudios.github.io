## Session 433 follow-up (December 22, 2026)

Rebuilt derived evidence (9fac4b97), corrected the Desk wait limit (cf778b11) and recorded the independent review (b557b270). The staging reinstall and production promotion are still open.

# Latest handoff — Session 433

## Where We Left Off (Session 433)

- Shipped: Worker source-map check fix, staging sign-in with a test account, Desk release hold, homepage focus list, Hub proxy origin, staging retention, tracked scripts lockfile, staging data key renewal and Worker ec643bf4.
- Tests: 219 staging admission and sign-in tests pass; the full local build check passed on clean checkouts apart from the four screenshot-receipt steps (178, 264, 410, 427) that the release recaptures and two Windows-only archive tests in step 572.
- Deploy: main is at 29130fd123. Production application stays at 69b4772b1 — deferred: the release needs the Studio Owner's one production sign-in, planned for 5–6 pm ET on December 22.

## Session 433 — December 20–22, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial. Main has every change; production does not.

The December 21 window reached the production Worker and stopped: our source-map check refused Wrangler's rewritten map paths, and the Worker rolled back to 1226cfc6. The check is fixed (df3592afc4).

Staging now signs in through `staging.obeliskgate.com` with the staging-only test account `website-staging-test` (capability `website.stage-test-account`, verified through the secrets gateway). The staging data keys were renewed at 05:45 UTC on December 22 (new expiry December 29, 05:47 UTC). The renewal recreated 18 staging-data containers and activated staging Worker ec643bf4 through the release operator; the re-pin is 5c6730d4ee on main. Tooling and run order: `.cache/s433/role-renewal/RUN_ORDER.md` (local).

Staging's static install still carries the previous public key, so data pages on staging fail until stage 0 reinstalls it. The reinstall attempted during the renewal stopped before any change because no session lock was present.

**Next session:** run `/start` (writes the session lock), then the release from `.cache/s433/WINDOW_PLAN_1222.md`: set `DESK_STAGING_HOLD_UNTIL`, stages 0–6 with staging sign-ins on the test account, the Owner's production sign-in, the production Worker, then clear the hold. Studio Ops holds 19 shared library files 17:30–23:59 UTC on December 22 (Ark 01KAE2PK4C0E28DDC4A765B460).

**Session 433 addendum: independent review.** A fresh-context review of the session's 11 commits found one fault, now fixed on main: a Desk run that waited the 330-minute maximum while the hold was still running would have published into the release. It now fails without publishing, which opens the alert. Impossible dates such as February 30 are refused. No secrets, local paths or private text were found, and the source-map, hero and retention changes hold. Four smaller points are on the task board: a cancelled art dispatch during a hold opens no alert; a relative redirect from Pages may double the /studio-hub/ prefix; after a staging rollback the build before it is deleted locally; and a retention comment is out of date. **For tonight: set DESK_STAGING_HOLD_UNTIL no more than 330 minutes ahead and extend it if the release runs late.**

## Human Action Required

- [ ] **Production sign-in** — be at this computer between 5 and 6 pm ET on December 22 for about 5 minutes; enter the authenticator code in the Chrome window the release opens.
- [ ] **This computer must be on** from about 1 pm ET on December 22 for the release to run.

## Where We Left Off (Session 432)

- Shipped: 8 improvements in 4 groups: storefront contract, header and Projects page, release commands, Desk text.
- Tests: hosted E2E 765 passed, 56 skipped, 3 passed on retry; Lighthouse and Accessibility passed; 575 local checks and 215 mobile checks passed.
- Deploy: public content is on production (run 50612165141) and the exact candidate is on staging. The application promotion is pending — deferred: two Studio Owner sign-ins are needed.

## Session 432 — December 20, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial.

Production content release 50612165141 promoted 1369 public files from candidate 04bdbf005 (tag release-s432-website-04bdbf0). Application code, scripts, account pages and the Worker stay at 69b4772b1. The application promotion did not happen. It needs the Studio Owner to sign in with an authenticator on staging and on production inside one window between two Desk publications, and no time was agreed. The staging server was calm for most of the session, so load was not the reason this time.

Staging serves candidate 04bdbf005. The next Desk publication writes new stories there, so the application window needs a fresh candidate and a new search backend plan. Steps and tool paths are in docs/S432_CODEX_HANDOFF.md.

## Human Action Required

- [ ] **Application promotion** — pick a window of about three hours that starts after a Desk release and ends before the next one. Two sign-ins with an authenticator are needed, one on staging and one on production. The staging role keys expire December 22 at 20:13 UTC.
- [ ] **Storefront questions** — decide whether Voidfall, The Exodus and VaultSpark Forge stay public, and which projects lead the homepage.
- [ ] **Statistics feed** — approve adding two statistics files to the staging server’s Desk file list.

## Where We Left Off (Session 431)

- Shipped: 4 improvements in 3 groups: statistics alarm, IGNIS status feed, release checks (Oracle screenshot comparison, Session 430 record).
- Tests: E2E 766 passed and 1 flaky, Lighthouse and Accessibility passed, mobile 215 passed.
- Deploy: public content is on production (run 50579638919). The application promotion is pending. Staging serves the base commit ca3845c1c.

## Session 431 — December 19, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial.

Production content release 50579638919 promoted 1368 public files from candidate 3c3ef5093 (tag release-s431-website-3c3ef50). Application code, scripts, account pages and the Worker stay at 69b4772b1. The application promotion did not happen. The shared staging server was overloaded by StatVault image builds from about 23:45 UTC until after 04:00 UTC on December 20, apart from a short gap near 03:50 UTC, so the candidate could not be installed on staging safely before the next Desk publication. No account sign-in was attempted.

The search backend plan 57bf27d4 was reviewed and never applied. It belongs to candidate 3c3ef5093; a new candidate needs a new one. A failed apply uses up the plan and a container slot, which is why it was not tried on a loaded server.

Next: plan the window with StatVault paused, confirm the Studio Owner’s time first, then prepare a fresh candidate. Full steps and tool paths are in docs/S431_CODEX_HANDOFF.md.

## Human Action Required

- [ ] **Application promotion** — choose an evening with about three free hours after the 22:40 UTC Desk release and approve the promotion steps for the new candidate. Two sign-ins with an authenticator are needed, one on staging and one on production.

## Session 430 — December 18, 2026 (recovered record)

Session 430 prepared the full application promotion and stopped before the account sign-ins. Candidate eedc8b05a (tag release-s430-website-eedc8b0) refreshed the staging admission pins and recorded desktop and mobile review. E2E 50410187577, Lighthouse 50410192838, Accessibility 50410198287 and the staging browser checks 50414206688 passed. The candidate was installed on staging at 23:54 UTC and merged to main as d2dea0583.

No account sign-in was attempted and nothing was promoted. Production application code stayed at 69b4772b1. The full build check never finished: it stopped at step 174 of 570 on the capture receipts, so the later steps did not run. The receipts were then recorded again, and the check was not repeated on the final commit.

Scheduled Desk publications have written to staging since, so that installation can no longer be promoted. The session ended without a record. This entry was written from its commits, hosted runs and local run notes.

Next: promote in a window between two Desk publications. Every step from the staging anchor to the production check must fit in one window, and the Studio Owner signs in twice.

## Session 429 — December 17, 2026

Desk stories now open with an independent Studio report: a short recap, then what happened, who it affects, how the sides read it, what is unknown and what comes next, each paragraph linked to the source passages behind it. Fifteen stories from December 11 to 17 carry full reports. Fourteen carry dated public corrections after a recheck against their sources. Two stories carry a persona vote taken with one separate model call per persona. Every footer now reaches every public page, and the phone consent sheet no longer covers the invite link.

New stories get their report from the Desk’s free model in several small calls: one draft per half, one repair of failed paragraphs, one call per section that is still empty, and a separate recap. Two live rehearsals passed every check. The writing is plain and sometimes thin, so the page labels reports under 600 words as briefs. Run `gh workflow run desk-discovery-rehearsal.yml -f story=<date>/<slug>` before changing the writing rules. It publishes nothing.

Story styles for reports, votes and corrections are embedded in each story page. The automated Desk release keeps the deployed stylesheet, so a rule added only to the stylesheet does not reach live stories.

One satire cartoon was removed because it showed children’s records being sold. A new brief is in place for the art schedule to draw a replacement.

Staging sign-in uses the production identity service. Separating it changes the sign-in flow and needs the Studio Owner’s decision. Keep the paired sign-in rehearsal paused until then. Production application code stays at 69b4772b1.

Release results for this session are recorded in audits/2026-12-17-S429.json and docs/S429_CODEX_HANDOFF.md.

Next: get the identity decision, verify both portal journeys on staging, then promote the application. Give the stats feed its own daily publication.
