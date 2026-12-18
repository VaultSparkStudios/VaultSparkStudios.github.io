# Session 429 handoff

Session 429 began on December 17, 2026. Request: a full arc, a direct push to main, and deployment to staging and production.

## What changed

- Desk stories open with an independent Studio report. Contract: `scripts/lib/desk-report.mjs`. Author: `scripts/lib/desk-report-author.mjs`. Corpus check: `node scripts/desk-report-check.mjs --corpus`.
- Persona vote: `node scripts/hold-desk-ballot.mjs --story <date>/<slug> --question "...?" [--write]`.
- Report, vote and correction styles are embedded in story pages from `scripts/styles/`. The automated Desk release keeps the deployed stylesheet.
- Footer inventory comes from `sitemap.xml`. Check: `node scripts/check-footer-contract.mjs`.
- `assets/stats-surface.js` measures feed age when read.
- The phone consent sheet is shorter and the phone footer uses two columns.

## Live-model rehearsal

`gh workflow run desk-discovery-rehearsal.yml --ref <branch> -f story=<date>/<slug>` writes one report with the Desk's real model and prints it. It publishes nothing. Run it before changing the writing rules. Local tests did not catch the two failures it found.

## Release state

Full record: `audits/2026-12-17-S429.json`.

- Final candidate: 46866c834 (tag `release-s429-website-46866c8`), reviewed source at 8206d98b7.
- Local: full build check passed, 79 coherence checks passed, mobile audit 215 passed, 14 theme captures reviewed.
- Hosted on the tag: E2E 50206781716, Lighthouse 50206787060, Accessibility 50206792251, staging browser checks 50207110375. All passed.
- Staging: install 20261218020804, 4,748 files, serves 46866c834.
- Production: content release 50210434335 promoted 1,331 paths. The Pages origin serves the tagged bytes for the homepage, Desk index, archive, story pages, stylesheet and statistics data.
- Held at the production baseline 69b4772b1: every script (including `assets/stats-surface.js`), the membership and Vault Member pages, Studio Pulse and `llms.txt`. These ship with the application promotion.

Two earlier candidates did not release. 9ce8f7e failed 36 phone snapshot comparisons because the consent sheet is shorter; baselines were regenerated on Linux, reviewed and committed, and three Games references pinned by hash in `tests/helpers/games-raster.mjs` were replaced from the hosted run. 44dc486 passed every check, then the content release stopped because `api/worker-route-provenance.json` was older than 72 hours. A rebase onto the uptime commits had replaced the fresh receipt. Re-probe after every rebase: `node scripts/build-worker-route-provenance.mjs --probe`.

Promotion of the application needs both account journeys on the exact candidate. Staging sign-in uses the production identity service with a staging return address. Moving it to the separate staging identity service is a Studio Owner decision (D-S429.5).

## Open work

1. Get the identity decision, verify both portal journeys on staging, then promote the application.
2. Publish the stats feed on its own daily schedule and fail the check when the served feed is overdue.
3. Review one live-model report each week for fair paraphrase.
4. Trace local staging archive growth. Nothing was deleted.
