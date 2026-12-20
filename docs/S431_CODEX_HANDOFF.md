# Session 431 handoff

Final state: Production content release 50579638919 promoted 1368 public files from candidate 3c3ef5093 (tag release-s431-website-3c3ef50). Application code, scripts, account pages and the Worker stay at 69b4772b1. The application promotion did not happen. Operation 57bf27d4 was never applied and belongs to this candidate only. The sections below describe the window that was prepared.

State at 2026-12-20 02:58 UTC. Goal: full arc, push to main, deploy to staging and production.

## Candidate

- Third candidate: `3c3ef50931fdd454d8fa06d92ba390ed38c61c7e`, tag `release-s431-website-3c3ef50`.
- Hosted checks: E2E 50561564730, Lighthouse 50561567174, Accessibility 50561569577. All passed on the first attempt.
- Superseded: `3d09094c` (no session label), `de66f4b4` (phone Oracle screenshot off by one row), `3e4b0a70` (desktop Oracle screenshot 278 pixels over the limit).
- Base commit deployed to staging: `ca3845c1`. Receipt: path in `.cache/s431/window/anchor-receipt.txt`.
- `main` was pushed with merge commit `f47078927e`, which contains the candidate. The full build passed on the merged tree. Staging still serves the base commit and production is unchanged.

## Staging search backend

- Live now: operation `acb7ad53` (made for `de66f4b4`).
- Waiting to be applied: operation `57bf27d4f783e9d32ee9478ffd8b39eb76fe56b8a6ce15fd82015612ad312776`, plan sha256 `5d166c4b004ee3a9bdf62aed71b427071f8ed13fcaf4aad6be31b08d55ea69f3`, tool folder `.cache/S419/portal-function-successor-three-s431b/`.
- Independent review: approved, with advice to wait until disk load on the host eases.
- Do not use operation `83f56e39`; its commit no longer matches.
- If the apply fails, do not retry. Read the host's RESULT.json, lock, gateway file and container list first.

## Why it is waiting

A StatVault build for release `e437d167`, started about 23:46 UTC, has outlived the client that started it. At 02:57 UTC it had run 3 h 11 min and used 51 min of processor time (next-build pid 2843854; parents 2843796 and 2843683). Its builder was last measured at its 4 GiB memory limit, rereading files. A newer build for release `dad97327` started on top of it about 01:25 UTC. Disk pressure has stayed at 70 to 79 percent.

The Studio Owner was asked whether the `e437d167` build may be stopped and has not answered. Do not stop it without that answer.

Start conditions: no build running, I/O pressure under about 20% for several minutes, ten staging requests in a row under 2 seconds, container listing quick, memory and disk read again. Latest sensible start: about 04:00 UTC. Hard deadline for the whole window: 06:07 UTC (next Desk publication).

## Remaining order

1. Done: hosted checks green, `main` pushed, tree returned to the candidate.
2. Host calm: restore `context/.session-lock` from `.cache/S431/keep/session-lock.bak` and revert the date change in `context/PROJECT_STATUS.json` (the Stop hook changes both whenever a turn ends). `git status --short` must then show exactly 7 stamped files. Then write the review with `write-root-review-b.mjs <plan sha> <headroom note> <reviewer note>`, then `stage5b-propose.sh`.
3. Independent review of the install package, saved with `extract-report.mjs`. Then `upload23.ps1`, `physical23.ps1`, `verify-deployed23.ps1`, the runtime wrapper, `check-signin-readiness.mjs --live`, the staging browser preflight.
4. Owner signs in on staging: `begin-paired23.ps1` with `prepare-fixture23.ps1` in a second shell. Then `remove-fixture23.ps1`, `accept-pair23.ps1`, `rebind-deployed23.ps1`.
5. `production23.ps1` modes in order. The owner signs in again on production.
6. Staging identity switch (separate change), Ark replies, full closeout.

All scripts are in `.cache/S431/` and `.cache/s431/window/` (the same folder on Windows).

## Owner approval

"I approve", 2026-12-19 22:01 UTC, for three steps tonight: opening the sign-in windows, temporary investor access for the staging account with a sample update (removed afterward), and starting the production Worker and Pages releases once the staging sign-ins pass.

## Found tonight, for the task board

- At desktop widths the header wraps the Discovery button onto a second row when a visitor's system uses a wide fallback font (Linux). Windows fonts fit from 1100 to 1536 px. The approved desktop screenshots predate the button, so about 7,000 of the 15,360 allowed pixels are already used by the header. Fix the header, then refresh those images.
- Hosted Linux screenshots can be reproduced exactly on this computer: `.cache/S431/linux-full.sh` in the local Playwright image with DejaVu fonts. Make this a supported command and run it before each tag.
- The games and membership phone screenshots still need a retry on some hosted runs; the rows are off by one.
- The CSP probe crashes on Windows. A clean checkout needs an `S<n>` commit label, and the full build check needs a stamped tree.
- The staging release adds one container per candidate and has no retirement step.
- StatVault image builds can keep running after their client ends, and new ones start on top of them. The shared staging host has been overloaded for over three hours with one present. Report to StatVault and Studio Ops.
- The merge script should run the full build on the merged tree. The merge left stale generated files that had to be rebuilt.
