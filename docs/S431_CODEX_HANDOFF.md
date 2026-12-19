# Session 431 live handoff

Started December 19, 2026 at 21:01 UTC. Scope: full arc, push to main, release to staging and production.

## Done

- Session 430 ended without a record. It is recovered in the handoff, work log, current state, decisions and improvement log. It made no account sign-in and no production release.
- Audit: `docs/AUDIT_2026-12-19.md`, 8 items, 11 claims checked against the code. Four are selected: served-stats-alarm, application-promotion, recover-s430-record, ignis-status-projection.
- The daily monitor now fails when the public statistics feed is overdue (`scripts/check-served-stats-age.mjs`). The alarm was edited before the audit gate ran, so that gate reports "after-implementation" for it.
- The IGNIS status feed uses the projection IGNIS reviewed on December 15. Its hash is pinned in `scripts/build-ignis-platform-status.mjs`. Platform health is unknown in that projection and the page shows a dash.

## Open

- No full build check has passed yet. On 18a10e957 it stopped at step 174 of 571 because the desktop and mobile review receipts belong to the previous candidate. Steps 175 to 571 were then run separately on 69297b0ad. Step 423 failed for the same receipt reason. Step 566 failed only under the Git Bash archive tool and passed 154 of 154 tests with the Windows one. The 21 proof gates behind step 174 also ran; two failed. The public next step is fixed, and the build stamp is regenerated with the candidate.
- The new candidate needs its own captures and one complete passing build check.
- In Git Bash, put the Windows archive tool first before the build check: `export PATH="/c/Windows/System32:$PATH"`. Use `/usr/bin/sort` and `/usr/bin/find` afterward.
- Studio Ops agreed to leave the pinned helper files unchanged until 06:10 UTC on December 20 (message 01KA82T1FE5ADD68E913765439).
- `scripts/check-csp-violations.mjs` crashes on exit on Windows after printing its report. The build check runs only its self-test.
- The application promotion. Production application code is 69b4772b1.

## Promotion window

Every step from the staging anchor to the production check must fit between two Desk publications: after the evening one lands on December 19 (about 22:40 UTC) and before 06:07 UTC on December 20. The Studio Owner signs in twice with an authenticator.

Follow `.cache/S429/WINDOW_PLAN.md` with these replacements:

| Step | Tool |
|---|---|
| Staging search backend and anchor proposal | `node .cache/S431/make-window-tools.mjs <receipt-file> <receipt-commit>` |
| Install and sign-in scripts | `node .cache/S431/port-window.mjs <params.json> .cache/s431/window/` |

Both were tested without touching staging. They derive from the Session 430 versions and refuse to run if an expected value is missing.

## Not in this session

- Staging identity switch. Approved for staging only, and Obelisk asked for it after the production promotion.
- Returning-session recovery. It changes sign-in code and needs the Studio Owner's approval.
- Statistics feed in the Desk release. The server keeps its own copy of the file list, and changing it needs the Studio Owner's approval.
- Storefront contract. It changes public project status on many pages.
