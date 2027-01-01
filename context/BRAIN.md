## Scripture and stable addresses · S439 — December 31, 2026

The Faith area serves the publisher's exact words, and the build enforces it. Verse addresses are public promises because films and other sites use them. A release can match Git exactly and still be wrong, so also check the files that must not change.

## Preserving the release through News updates · S438 — December 31, 2026

The original Pages inventory identifies the compiled reports. Preserve the reviewed reports and the current hold in later editions. Stop publication if a report changes. Confirm the previous content receipt, the application and the untouched paths at the next release.

## Interpreting release status · S437 — 2026-12-30

Run `node scripts/release-status.mjs --live` to read the recorded GitHub run and both public sites. It cannot dispatch a workflow or start an account session. A later News revision can coexist with the deployed application. Check the workflow step, both live build stamps and the source named by each report. A missing News field has a different meaning from the explicit empty fields on a full build.

## Account checks and public delivery · S436 — 2026-12-30

Session 436 supersedes the older release checkpoints below. Check CURRENT_STATE and LATEST_HANDOFF for the active version. Treat publication, public file verification, signed-in verification and final metadata as separate results.

Verify redirects on a proxied host as well as on the staging server. The latter serves the site directly.

Routine work does not need a person at a browser. When a release needs a live account test, verify the service and the sign-in page first. Explain the initial sign-in and account-choice steps for the member and investor pages. If a check fails after sign-in, preserve the failure and fix the cause before requesting a new run. Never request a code in chat.

A successful staging publication and a successful publisher exit are separate checks. Retain the receipt and require both. Keep membership status separate from billing, deletion and access-level changes.

Derive public listings only from the public inventory. Keep editorial text unchanged when a shared header refreshes article hashes. Check the initial view and the settled layout on desktop, phone and tablet with each theme.

<!-- S420-E6-staging-checkpoint-20261209 -->
## Continuation checkpoint — staging updated, release unfinished — December 9, 2026

Deployment preparation, upload and final installed content are distinct inventories. Final receipts must bind the actual uploaded subset and ordinary post-upload metadata changes. Missing-member test fixtures must follow the deployed SQL contract; unavailable responses must not be treated as permission to create a profile. Keep reviewed UI changes synchronized with the integration assertions and platform-specific visual baselines.

## Welcome and Vault home direction — December 9, 2026

Current continuation is durable419 / operational420. Prior release summaries below are historical. Keep provider identity, website membership/profile setup, authoritative paid access and genuine journey acceptance distinct. Latest passkey recognition reaches verified identity/setup; it does not establish completed private access/logout. Welcome/home should clearly guide users to important areas, preserve existing panels, sync favorites through owner-scoped preferences with honest failures, and offer one primary sign-in action with accurate provider attribution. Reserved names are privilege-sensitive; never solve missing staging membership by cloning production data or granting access. Current source/fixture tests are not deployment or authentication proof.

<!-- S406-explicit-closeout-production-2026-10-29 -->
## Current release recovery — S406 explicit closeout

Explicit S406 closeout: fresh native source548/548, full staging plus exact generated-status reconciliations, canonical ceremony11/11 and exact required hosted workflows3/3 passed. The optional E2E diagnostic lane retains34 failures and60 skips (622 passed); identical failure names also occur on the prior accepted release, with causes not independently re-diagnosed. No all-E2E-success or positive authenticated acceptance is claimed. Normal full production candidate 0242fc75dd0034f1922c35a37ad18c1f5a24e74a, workflow40957103998, provider and three build stamps verified. Complete all-served readback3669/3669: 3659 byte-identical, 10 configured redirects, zero differences/unread. All five held publishers restored. Six prior improvements and SIL939/1000 retained; zero new product changes. Closing Git records are published separately from the pinned production candidate.

Check activity-derived public status after closeout refreshes heartbeat data; a source fingerprint alone does not certify generated-feed coherence. Preserve execution and pixel timestamps when publishing closing records.

# Brain — VaultSparkStudios.github.io

## Mental model

This is a generated static site with serverless capabilities (Supabase edge functions and Cloudflare Workers). GitHub is the source; Cloudflare Pages serves production. `npm run build` generates the public pages and feeds, and the full build gate checks them. A push to `main` does not imply a full-site promotion: identity/provider gates can hold it while an allowlisted static-content lane publishes a reviewed subset.

## Key systems

| System | Location | Notes |
|---|---|---|
| Vault Member portal | `vault-member/` | Auth, ranks, achievements, challenges, Discord sync |
| VaultSparked membership | `vaultsparked/` | Stripe checkout, phase progress, gift checkout |
| Universe / lore | `universe/` | DreadSpike, Voidfall teaser |
| Investor portal | `investor-portal/` | Gated content |
| Studio Hub | `studio-hub/` | Synced from vaultspark-studio-hub repo |
| Service worker | `sw.js` | Versioned static shell and offline behavior |
| Nav JS | `assets/nav-toggle.js` | Browser navigation and mobile drawer |
| Cloudflare Worker | `cloudflare/security-headers-worker.js` | Edge security and route behavior; deploy via Wrangler |
| The Desk personas | `scripts/lib/news-desk.mjs`, `scripts/generate-news-pages.mjs`, `assets/desk-personas/` | Fictional profile voices, portraits, marks and generated feeds from the published record |

## Architecture constraints

- **Generated public tree** — run `npm run build`, the full build gate declared in package.json and rendered visual checks before a release; generated HTML, feeds and proof artifacts are committed. Closeout rebuilds Oracle answers before sealing candidate artifacts.
- **Public repo** — secrets never committed. All keys via Supabase secrets or Cloudflare env.
- **Cloudflare Pages** — static output uses directory routes; Worker and Supabase capabilities are deployed separately.
- **Edge functions stay cloud** — Supabase must remain cloud-hosted (per studio-ops Supabase migration guide). Edge functions cannot move to self-hosted Hetzner.
- **Hover dropdowns** — must use `@media (hover: hover)` guards; touch devices get tap behavior.
- **Scoped content release** — the Pages hotfix reconstructs a production baseline commit before overlaying named files. Include every still-live path from previous content overlays, or a new release can silently roll those paths back. The post-S366 persona release verified all 124 prior Desk paths inside its 147-path scope.

## Heuristics

- When propagating changes across many files (nav, footer, etc.) — always use a script or Bash glob loop, not manual edits
- Use the canonical shell-asset generator and content-addressed portal assets; verify current assets in a returning browser.
- CANON-007: staging before production. Use `website.staging.vaultsparkstudios.com` to test before pushing to main
- Test auth flows in private browsing — session state can mask bugs

## Key IDs / config (non-secret)

- Supabase URL: `https://fjnpzjjyhnpmunfoycrp.supabase.co`
- Cloudflare Worker: `vaultspark-security-headers-production`
- Sentry DSN (browser-safe, public): in `assets/sentry.js`
- SW cache name pattern: `vaultspark-YYYYMMDD-{short-hash}`


### Account-flow consistency lesson — S419 continuation

Authentication flow/session authority needs atomic one-use claims and immediately visible revocation. Shared eventually consistent telemetry KV cannot establish those properties. Keep callback completeness checks before consumption and browser authentication routes outside offline caches. A successful anonymous or mocked-handler check remains separate from a genuine existing-account return.
