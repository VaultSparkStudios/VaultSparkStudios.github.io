# S422 handoff for the next agent (Codex)

Written 2026-12-11 when Claude usage ran out. Everything below is committed locally on `main`
in one commit ("S422 source: page readiness, StatVault hero, IGNIS readings, contact addresses")
and **not pushed, not deployed**.

## State of the gate

- `npm run build`: exit 0.
- `npm run build:check`: passes steps 1–173; **fails at step 174 only on release receipts**
  (`mobile: <page>: changed after receipt`, candidate manifest mismatch). That is expected: the
  captures are taken after commit G. No source check is failing.

## Release (follow the normal recipe; nothing is special)

1. `node scripts/build-worker-route-provenance.mjs --probe` (provenance must be under 72h), commit with fresh
   `api/public-intelligence.json` + `api/intent-map.json` (commit G).
2. Local preview only (`node scripts/local-preview-server.mjs`, http://127.0.0.1:4173). **Never run a
   browser/theme matrix against a live origin**: on 2026-12-11 that exhausted the Worker quota and took
   production down (error 1027).
3. Captures: `BASE_URL=http://127.0.0.1:4173 npm run test:mobile`, visual receipt
   (`scripts/capture-theme-matrix.mjs --receipt --receipt-all --reviewed-files …`), `check-visual-qa-retention`;
   then `npm run build:check` green; evidence-only seal commit E.
4. Tag `release-s422-<short>`; dispatch `e2e.yml`, `lighthouse.yml`, `accessibility.yml` with `--ref <tag>`.
5. Staging: `node scripts/deploy-staging.mjs --immutable --isolated-data`, read back.
6. Production content lane: `gh workflow run pages-deploy.yml --ref <tag> -f confirm_content=true`, read back.
   Full promotion stays behind the founder-owned identity hold in `context/PRODUCTION_PROMOTION.json`.
7. Merge to `main` with `[skip ci]`. Confirm `/assets/vendor/public-mcp.LICENSE.txt` is 200 on production.

## What this commit contains

- **CSP-safe controls:** 27 pages + `assets/journal-feed.js` moved from inline `on*` handlers (blocked by the
  production CSP) to `assets/inline-actions.js` (`data-vs-click|input|change|submit`, `data-vs-toggle-next`,
  `data-vs-copy`, `data-vs-hover`, `data-vs-ignis-query`). `check-active-tt-sinks.mjs` now scans every served page.
- **Dead widgets removed:** GitHub "Recent Updates" on mindframe, project-unknown, canon, the-living-protocol
  (private or missing repos).
- **Contrast/overflow:** `.ai` sheets (wrap + footer color), Solara footer link, lore-gate CTA (light), contact
  report-help link (light). Desk duplicate titles fixed in `generate-news-pages.mjs`.
- **StatVault is the featured hero tile** (founder direction): public id `statvault` (registry `statsforge`),
  `HERO_SPOTLIGHT[0]`, cover `assets/covers/statvault.{png,webp,avif}`. Call of Doodie stays elsewhere.
- **IGNIS readings:** `scripts/lib/public-ignis-reading.mjs` writes a distinct, plain reading per project from
  status, rank movement and fresh signals (≤21 days). `build-public-ecosystem.mjs` prefers the newest of
  Studio Ops `portfolio/ECOSYSTEM_STATE.json` and the legacy IGNIS file, keeps the studio cognition score from
  whichever source has it, and stores `rankBaseline` so rebuilds never reset movement to "held".
- **Contact addresses (founder direction, aliases confirmed by the founder as Gmail send-as):**
  `hello@` on contact, accessibility, FAQ, trust, the error fallback and the site-wide footer;
  `privacy@` on privacy, cookies, data deletion; `legal@` on terms, subscription terms, DMCA, rights;
  `security@` unchanged. Inventory: `docs/CONTACT_ADDRESS_INVENTORY.md` (update its table to the new mapping).
  **Open founder decision:** `assets/admin-ignis-spend.js` still allowlists `founder@` for admin access; do not
  change it without the founder.
- **www → apex 301 Worker** (`cloudflare/www-redirect-worker.js`, already deployed) and the staging
  `--watch --origin` mode in `scripts/verify-provider-journey.mjs`.
- Two tests: forge count 17→18 (StatVault); native-controls test isolates the Windows `NODE_OPTIONS` shim.

## Discovery: website side (build on a branch, stage first)

Spec: `vaultspark-discovery/discovery-site/WEBSITE-FEED-HANDOFF.md` (copy at `.cache/S422/`). Discovery's own
site is owned by its agent; never edit that repo. Founder said production goes through the normal promote step.

- Nav: a "Discovery" item with its own dropdown (Catalog `/catalog/`, Library `/library/`, Ruled out
  `/ruled-out/`, How we verify `/how-we-verify/`, Follow `/feed.xml`, plus main-site Press and media and Contact),
  absolute links to `https://discovery.vaultsparkstudios.com/`, via `scripts/propagate-nav.mjs`; footer + sitemap.
- Publish the nav source as `/api/site-nav.json` (promised to Discovery over Ark) so their studio bar matches.
- Header title for the section: "Science, Research and Discovery"; motto "Open results, closed engine".
- Widget: `fetch('https://discovery.vaultsparkstudios.com/api/latest.json')`, schema
  `vaultspark-discovery/latest@1`; show `nickname`, `oneLiner`, `claimLevelLabel` badge, `field`, `updated`,
  link to `url`; hide on error or other schema; empty list = calm empty state. Library strip:
  `/api/library.json` (`library@1`). Add `https://discovery.vaultsparkstudios.com` to `BASE_CONNECT_SOURCES`
  in `config/csp-policy.mjs`. A draft widget (old field names; rename to latest@1) was in the session scratchpad.
- Wording: below "confirmed" never say "discovery" or "first"; use "unexplained" or the label as given.
  Never link or embed the private Discovery board. Never name the founder (CANON-028).
- Desk: stories about a finding link to the entry `url` and cite the ID.

## Owed replies and open items

- Ark `01K9HE9N2U65F745155972214B` (Studio Ops, due 12-17): integration-contract ack. Send `content-acked`
  only when a commit on `main` actually reads the Discovery fields (consumerCommit must be HEAD).
- Ark `01K9F1RTC53D2AF4CFDD48B25F` (Obelisk): www now 301s to the apex (Worker version a2dd93b7).
- Sent to Discovery: `01K9I0IG4C964C89B7205AE057` (llms.txt, Dataset markup, mobile menu, footer, press page,
  visual bar, shared nav). AI crawlers: founder decided to keep `ai_training=disallow` zone-wide.
- **Security (WEB-25), needs founder authorization for a production DB migration:** revoke anon EXECUTE on
  `add_reputation`, `get_investor_kpi_series`, `update_interest_embedding`, `consume_api_rate_limit`,
  `write_investor_kpi_snapshot`, `get_investor_request_count`, follow counters, `maybe_award_genesis_badge`,
  `promote_verification_tier`; review 12 anon views with `security_invoker=false`; replace the username-based
  admin guard with `is_vault_admin()`; enable leaked-password protection. No code callers found for the first five.
- **Identity hold (founder runs this):** re-enrol the authenticator at obeliskgate.com (or use the passkey in
  ordinary Chrome), run `node scripts/verify-provider-journey.mjs --watch --origin=https://website.staging.vaultsparkstudios.com`,
  then sign in at `https://website.staging.vaultsparkstudios.com/login?intent=signin&return=/vault-member/`
  and use the account menu, account choice and logout. The earlier timed-out attempt is not a pass.
- Closeout write-back for S422 (CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, WORK_LOG, DECISIONS, SIL,
  PROJECT_STATUS) has not been done.
