# Latest handoff — Session 434 (recovered)

## Where We Left Off (Session 434)

- Shipped: 5 improvements: rollback retention, archive reporting, Signal Log phone spacing, staging readback progress, public content on production.
- Tests: E2E 51280933577 769 passed and 56 skipped; Lighthouse 51280933808 and Accessibility 51280933537 passed; 577 local compliance checks and 215 mobile checks passed.
- Deploy: public content is on production (run 51285042139) and candidate a7b888685 is on staging. Application promotion pending — deferred: the staging test account needs its email verified by the Studio Owner.

## Session 434 — December 22–23, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial. The Codex session ended without a closeout; Session 435 wrote this record from its commits and its local handoff (`.cache/s434/HANDOFF.md`).

## Human Action Required

- [ ] **Staging test account email** — in your usual Chrome, open https://staging.obeliskgate.com/auth/email as `website-staging-test`, choose Send, and open the link that arrives. About 2 minutes. This is needed once.
- [ ] **Production sign-in** — about 5 minutes with your authenticator, once staging checks pass.

## Session 433 follow-up (December 22, 2026)

Rebuilt derived evidence (9fac4b97), corrected the Desk wait limit (cf778b11) and recorded the independent review (b557b270). The staging reinstall and production promotion are still open.

## Previous handoff — Session 433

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

