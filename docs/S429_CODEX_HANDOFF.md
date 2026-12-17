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

Results are recorded in `audits/2026-12-17-S429.json`.

Production application code stays at 69b4772b1. Promotion needs both account journeys on the exact candidate. Staging sign-in uses the production identity service with a staging return address. Separating it changes the sign-in flow and needs the Studio Owner's decision. Keep the paired sign-in rehearsal paused until then.

## Open work

1. Get the identity decision, verify both portal journeys on staging, then promote the application.
2. Publish the stats feed on its own daily schedule and fail the check when the served feed is overdue.
3. Review one live-model report each week for fair paraphrase.
4. Trace local staging archive growth. Nothing was deleted.
