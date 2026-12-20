# Session 432 handoff

Final state: Production content release 50612165141 promoted 1369 public files from candidate 04bdbf005 (tag release-s432-website-04bdbf0). Application code, scripts, account pages and the Worker stay at 69b4772b1. Staging serves the same candidate. Main contains it through merge b13903582. The application promotion did not happen.

## Evidence

- Hosted checks on 04bdbf005: E2E 50610104412, Lighthouse 50610106367, Accessibility 50610108451.
- Local: 575 of 575 build checks, 215 mobile checks, 42 captures reviewed in seven themes, 62 header and game tests with Linux fonts.
- Production: After the release, 15 sampled production addresses answered 200, four public feeds and the main stylesheet matched the candidate byte for byte, 43 referenced scripts and stylesheets loaded, and the security policy blocked no inline script on the six pages checked.

## Application window

Rehearsed on December 20 at 11:11 UTC without writing to staging. The Studio Ops file pins have no drift, the approved browser is unchanged, the installed bindings match, and the search backend plan accepts the current staging receipt.

1. Agree the time with the Studio Owner first. The window must fit between two Desk publications (06:07, 12:07, 18:07 and 22:07 UTC). Preparation takes about two and a half hours and the sign-ins about one and a half. The staging role keys expire December 22 at 20:13 UTC.
2. Start the session and keep a copy of its lock in `.cache/s433/keep/session-lock.bak`. The Stop hook clears the lock when a turn ends.
3. Run the scripts in `.cache/s433/window/` in order, each with the log folder `.cache/s433/window`: stage0 (base on staging), stage1 (candidate), stage2 (captures, then look at them), stage3 (evidence, tag, hosted checks), stage4 (backend plan), an independent review and `write-root-review.mjs`, stage5 (apply and package), stage6 (main). Another session number needs `node .cache/S432/port-stages.mjs <session>`.
4. Then both staging sign-ins, the production Worker and Pages releases, and the production sign-in.

There is room for exactly one new search backend on the staging server, so a failed stage5 ends the window. The base deployment now comes first, because the plan must match what staging serves. Stage3 scans every tracked file for secrets. The earlier version scanned staged files only, which is nothing after a commit.

Session 432 tools are in `.cache/S432/`: `gates.mjs` and `rest.mjs` run all 575 build checks in about five minutes, and `lane.sh` runs the content release checks.

## Waiting for the Studio Owner

- A time for the two sign-ins.
- Whether Voidfall, The Exodus and VaultSpark Forge stay public, and which projects lead the homepage.
- Adding `stats.json` and `data/stats-surface.json` to the staging server’s Desk file list. The finished change is `.cache/S432/stats-feed-daily-lane.patch`.

## Lessons

- Run the whole browser suite locally before tagging. Tests can describe the old design.
- Look at captures at full size. Two faults on the paused project page passed every check.
- A test must not contain a project count or status. Read it from the registry.
