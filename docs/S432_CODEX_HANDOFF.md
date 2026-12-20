# Session 432 handoff

Final state: Production content release 50612165141 promoted 1369 public files from candidate 04bdbf005 (tag release-s432-website-04bdbf0). Application code, scripts, account pages and the Worker stay at 69b4772b1. Staging serves the same candidate. Main contains it through merge b13903582. The application promotion did not happen.

## Evidence

- Hosted checks on 04bdbf005: E2E 50610104412, Lighthouse 50610106367, Accessibility 50610108451.
- Local: 575 of 575 build checks, 215 mobile checks, 42 captures reviewed in seven themes, 62 header and game tests with Linux fonts.
- Production: After the release, 15 sampled production addresses answered 200, four public feeds and the main stylesheet matched the candidate byte for byte, 43 referenced scripts and stylesheets loaded, and the security policy blocked no inline script on the six pages checked.

## Application window

1. Agree the time with the Studio Owner first. The window must fit between two Desk publications (06:07, 12:07, 18:07 and 22:07 UTC) and takes about three hours. The staging role keys expire December 22 at 20:13 UTC.
2. Run `npm run check:staging-load`. Do not start while image builds run.
3. Build a fresh candidate on the main commit that carries the last Desk edition. Read the Studio Ops file pins again: they changed after Session 431.
4. Deploy the base commit to staging, then prepare a new search backend plan from that receipt. The plan made in Session 431 cannot be reused.
5. Install, verify, then both staging sign-ins, the production Worker and Pages releases, and the production sign-in.

The stage scripts are in `.cache/S431/` (stage1 to stage6) and the plan is `.cache/S429/WINDOW_PLAN.md`. Session 432 tools are in `.cache/S432/`: `rest.mjs` and `gates.mjs` run all 575 build checks in about five minutes, `evidence-run.sh` takes the captures and mobile audit, `lane.sh` runs the content release checks.

## Waiting for the Studio Owner

- A time for the two sign-ins.
- Whether Voidfall, The Exodus and VaultSpark Forge stay public, and which projects lead the homepage.
- Adding `stats.json` and `data/stats-surface.json` to the staging server’s Desk file list. The finished change is `.cache/S432/stats-feed-daily-lane.patch`.

## Lessons

- Run the whole browser suite locally before tagging. Tests can describe the old design.
- Look at captures at full size. Two faults on the paused project page passed every check.
- A test must not contain a project count or status. Read it from the registry.
