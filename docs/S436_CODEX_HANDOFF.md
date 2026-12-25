# Session 436 handoff

State on December 25, 03:45 UTC: an application window ran and stopped before production. Candidate `367ba54` (tag `release-s436-website-367ba54`) is installed on staging since 01:34 UTC and passed the paired member and investor test with the staging test account. Main is `d805638114`: the landing merge `89d0174bff`, the staging browser test fix `d43d53bf1a` and the file readback fix. Production application code stays at `69b4772b1`; production public content is unchanged from run 51539769173.

Open before another application window, both waiting for the Studio Owner:

1. `captureProductionPreflight` in `scripts/lib/production-postflight.mjs` checks the staging evidence as of its own completion time, then `currentCeremonyHashes` reaches `runtimeArtifactPath` in `scripts/lib/isolated-staging-evidence.mjs`, which checks it again at the current time. By then the ten-minute evidence has expired. Proposed: pass the observation's completion time down that one path. A unit test pins that the guard is called; keep it called.
2. `verifyMetadataFinalization` reads three receipt files and three routes from the public domain. On a hosted runner the edge answers 403 (see the smoke output of run 51539769173). Proposed: compare exact bytes at the Pages deployment in that step; the operator's postflight already checks the public-domain headers and routes twice.

Both items are fixed on main since December 25, approved by the Studio Owner: 6b2386d4e2 (item 1) and 44d849687f (item 2). A third change, 9873805057, makes both observer commands publish ten seconds after they stamp an observation, because the release workstation's clock gains about 1.8 seconds a day and a fast clock got the first Worker run refused. The staging data host has free successor slots again (18 stopped copies removed on December 25 with the owner's approval). Item 1 in detail: a second locator, `historicalRuntimeArtifactPath`, limited to the three ceremony receipts and checked through `historicalStagePreflightAuthorization`, used only by `captureProductionPreflight`. Its review found the same class in the Worker workflow: `--publish-worker-upload` runs after the deployment and checks the observation at the current time (`loadRuntimeContext`, `assertAdmittedContext`, `stageNativeAuthorization`); a miss triggers the automatic rollback. Measured on run 50726041570 (December 21) that step started about two minutes after the observation arrived, so the margin is comfortable; that run failed there on the source map comparison, fixed on main in df3592afc4 and not yet exercised on a hosted runner. In the Pages workflow the steps from the deployment to the postflight request took 3 minutes 19 seconds on content run 51539769173, after the ceremony and build, which is why the Pages path needs the fix. For item 2: `readPublicDomainOrRefusal` wraps the two public-domain reads in `verifyMetadataFinalization`, waits for every started request, and reports `refused-http-403` only when every read failed and every answer was a 403; the final record gains `publicDomainRead` and `publicDomainReadbackVerified`, bound to each other in both validators. `fullReleaseAccepted` stays true on a refusal, which is the open owner decision. Known limits noted by review: a refusal rests on the three files and the first page only, because the page read stops at its first failure; no test executes `verifyMetadataFinalization` itself; the record gained required keys without a schema version change, and nothing in the repository reads the published record.

After any change to a pinned file, refresh its pin in the same commit with the pin refresh tool (`refresh-website-pins.mjs --reviewed <files> --write`, in the ignored release scratch on the release workstation). The release tools and a dated log (`RUN.md`) are in the same scratch area; the first cycle's generated step scripts are kept beside them. The hosted compliance job on main is red at receipt ordering until the next candidate's receipts are captured.

The paragraphs below describe the state before the window.

State on December 24, 08:10 UTC: released twice. The second candidate `49f4a6329e` (tag `release-s436-website-49f4a63`) is on staging since 07:18 UTC and its public content is on production (run 51539769173, 1,559 paths, read back from the production origin). The first candidate `63521a668` went out earlier (run 51515442037). Main holds the second candidate plus later automated data. Production application code stays at `69b4772b1`. The audit is `docs/AUDIT_2026-12-24.json`; the order of work is `docs/IMPLEMENT_PLAN.md`; the session record is `context/LATEST_HANDOFF.md`.

## Tested on the candidate

- Build: `npm run build` exit 0.
- Unit suite: 0 failures (1,470, 109 and 367 tests in its three groups; 5 skipped and 1 known to-do).
- Build checks: 574 of 578 pass. The four that fail are the screenshot and phone receipts, which are recaptured on the final candidate.
- Whole browser suite on the local preview: 792 passed, 47 skipped, 0 failed. The 31 new and repaired tests all ran.
- Independent review: project cards pass; Haiku 5.5 pass; feedback button four faults, all fixed, second round pass; spelling two faults, one fixed in full and one left in part (search page list).

## What each item does

1. Project voice card tests run everywhere (they were skipped on hosted runs). The card no longer shows a status it was not given.
2. The feedback button steps aside when it would cover a link, button or field, and returns afterwards.
3. American spelling in page sources, standing pages, the Desk author and the pages generated from them: 558 findings down to 135, of which 124 are published story text left on purpose.
4. Claude Haiku 5.5 in the Studio Hub callers. The Hub footer label was corrected in the second candidate and is on staging. The Ask IGNIS function change and its price migration were taken out of main on December 24 (18:55 UTC) and are kept on branch `s436-ask-ignis-haiku-5-5`. Reason: an application release compares the function source with what production runs, and the release records pin the earlier bytes of `supabase/functions/ask-ignis/index.ts` and `supabase/functions/_shared/modelPricing.ts`. The function was deployed nowhere and the migration was applied to no database. It needs its own function release, with Studio Owner approval for production.
5. Thirty-seven owed Ark threads answered and their states recorded.

## Next

- The staging test account reads ready since December 24, 18:38 UTC (the Studio Owner verified its email). Next is an application candidate: a clean base on staging, the backend preparation, the staging install and paired tests, then the production workflows with the Studio Owner signing in on production.
- A production content release carries pages, feeds and fingerprinted scripts. It does not carry the feedback button script, the Studio Hub, the Ask IGNIS function or the membership page; those wait for an application release.
- Hosted checks on the tag passed: E2E 51505218688, Lighthouse 51505234366, Accessibility 51505247921. 215 mobile checks passed locally.
- The staging edge kept the old feedback script after the deploy (seven-day cache on unversioned scripts). Read the origin with a query string.
- All 37 owed Ark threads are answered, including the Haiku 5.5 thread (reply 01KAJ8KJH1B561E240D7CF7B28).

## Waiting for the Studio Owner

- Four production sign-ins inside 15 minutes, at a time the owner names. It is the only step the application release still needs from the owner; everything before it is built and tested on staging by the release agent.
- Approve applying the Haiku 5.5 meter migration to the production database, then deploying the Ask IGNIS function. Apply the migration first: without it the meter prices Haiku 5.5 calls at the default rate and daily caps trip early.
- Removing 14 bundled desk-art copies and three leftover checkouts. (The desk-art task is on again since December 25 at the owner's instruction and must stay on; all Desk stories have art; see the handoff.)
- Seven British spellings on the legal pages (terms, privacy, cookies, DMCA, subscription terms).

## Follow-up tasks from the review (optional)

- Feedback button: clear its timer inside the animation-frame callback, so continuous scrolling runs one placement pass per cycle and not two.
- Feedback button: return focus to the button after a keyboard user saves an answer.
- Feedback button tests: assert that a sampled point lies inside the button's resting place at each phone size.
- Project card tests: compare the first sentence of a reading, not its first four words.
- Search page list, one investor message and the contact share image still use British spelling; change them with application code.
