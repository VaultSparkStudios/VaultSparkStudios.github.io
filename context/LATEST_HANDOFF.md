# Latest handoff — Session 435

## Where We Left Off (Session 435)

- Shipped: 5 improvements: small desk-art bundles, phone text clearance on four pages, test-account check, leftover-checkout cleanup, public content on production.
- Tests: E2E 51431757102, Lighthouse 51431777013 and Accessibility 51431794308 passed on the tag. Locally 1,941 unit tests are accounted for (two needed Windows tar), 215 mobile checks passed, and 777 browser tests passed with five failures that read a stale git-ignored IGNIS file.
- Deploy: candidate 0594b70f1 is on staging and its public content is on production (run 51437499845). Application promotion pending — deferred: the staging test account needs its email verified by the Studio Owner.

## Session 435 — December 23, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial. Main, staging and production content are done. The production application is not.

**Next session:** run `node scripts/check-stage-test-account.mjs`. If it says ready, prepare a new application candidate with the tools in `.cache/s434/sixth` (port them to the new session lock and re-pin Node 26.15.1, which replaced 24.22.3 on this computer on December 23). Build and test it within one UTC day. If it still names the email, ship content only.

The Stop hook deletes `context/.session-lock` whenever a turn ends. Keep a copy and restore it before a staging deploy.

## Human Action Required

- [ ] **Staging test account email** — in your usual Chrome, open https://staging.obeliskgate.com/auth/email as `website-staging-test`, choose Send, and open the link that arrives. About 2 minutes. This is needed once.
- [ ] **Production sign-in** — about 5 minutes with your authenticator, once staging checks pass.
- [ ] **Desk-art copies** — approve removing 14 saved copies and three leftover checkouts. Their unique files are bundled and restore-tested in `.cache/desk-art-staging`.
- [ ] **Desk-art task** — approve turning "VaultSpark Desk Art (nightly)" back on.

## Previous handoff — Session 434

## Where We Left Off (Session 434)

- Shipped: 5 improvements: rollback retention, archive reporting, Signal Log phone spacing, staging readback progress, public content on production.
- Tests: E2E 51280933577 769 passed and 56 skipped; Lighthouse 51280933808 and Accessibility 51280933537 passed; 577 local compliance checks and 215 mobile checks passed.
- Deploy: public content is on production (run 51285042139) and candidate a7b888685 is on staging. Application promotion pending — deferred: the staging test account needs its email verified by the Studio Owner.

## Session 434 — December 22–23, 2026

Intent: a full arc, a direct push to main, and full deployment to staging and production. Outcome: partial. The Codex session ended without a closeout; Session 435 wrote this record from its commits and its local handoff (`.cache/s434/HANDOFF.md`).
