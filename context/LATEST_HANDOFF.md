# Latest handoff — Session 428

## Session 428 — December 15, 2026

The Desk article and both Discovery image formats reached staging and production. The generator now checks responsive image references against the release paths. The sign-in readiness check verifies the installed build, browser and live services before opening a login window. Staging access was renewed with unchanged permissions. The verifier excludes known display-only reads from account evidence. Profile ownership, identity, admin and logout checks remain required. Shared server configuration files were replaced with identical contents. The sign-in check now flags changed file identities before opening Chrome. Staging serves 5cae95e7a from install 20261216105036. End-to-end, accessibility and Lighthouse checks passed. Build 66e2b656 passed both staging account checks. Temporary records were removed. Its Worker upload stopped at sitemap comparison. The revised check verifies the production sitemap against the immutable deployment before accepting a signed fallback for a Cloudflare challenge. Access controls remain unchanged. Production serves application 69b4772b1. All three production functions match the reviewed code. Both roles passed on 37c7ccd. Temporary records were removed. The signed sitemap comparison passed, but staging browser errors stopped the Worker before upload. Run all six hosted staging browser checks before requesting sign-in. Staging now skips unavailable anonymous feeds. The homepage requests the current client and defers membership bar layout updates until the next frame. All six browser tests now pass. The new staging build needs fresh member and investor checks before production.

Both standard suites now include all 140 tracked unit test files. The release tag is release-s428-website-5cae95e. Main includes the candidate at 1ca6d79d3. The automated mobile suite passed 215 checks. Desktop and mobile reviews covered all seven themes. The first-visit consent banner partially covers the secondary homepage action on small screens.

Verify both portal journeys on staging, promote the reviewed application and repeat the checks on production.

Evidence is recorded in audits/2026-12-15-S428.json.

Discovery has 103 incomplete catalog references and 104 primary datasets without license links. The Discovery project has a queued request to review the generator and existing rights terms. A live fix remains unverified.

Refresh StatVault descriptions in the next planned release. Verify the current term against the project source and replace outdated ForgeRating references across the homepage and generated project summaries.
