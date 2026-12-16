# Latest handoff — Session 428

## Session 428 — December 15, 2026

The Desk article and both Discovery image formats reached staging and production. The generator now checks responsive image references against the release paths. The sign-in readiness check verifies the installed build, browser and live services before opening a login window. Staging access was renewed with unchanged permissions. Staging serves 66e2b656b from install 20261216010419. End-to-end, accessibility and Lighthouse checks passed. Production serves application 69b4772b1. Both roles completed sign-in, account selection and sign-out on a62ab112. All temporary staging records were removed. Three production functions were deployed and checked. The Worker stopped before upload because rollback capture expected the original manifest. The corrected build needs its own paired check.

Both standard suites now include all 140 tracked unit test files. The release tag is release-s428-website-66e2b65. Main includes the candidate at 1a6fbf299. The automated mobile suite passed 215 checks. Desktop and mobile reviews covered all seven themes. The first-visit consent banner partially covers the secondary homepage action on small screens.

Verify both portal journeys on staging, promote the reviewed application and repeat the checks on production.

Evidence is recorded in audits/2026-12-15-S428.json. The latest build still needs authenticated verification.

Discovery has 103 incomplete catalog references and 104 primary datasets without license links. The Discovery project has a queued request to review the generator and existing rights terms. A live fix remains unverified.
