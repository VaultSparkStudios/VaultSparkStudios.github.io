# Latest handoff — Session 436 recovery

## Where We Left Off (Session 436)

Deploy: deployed to staging and production. Production account acceptance deferred.

Cloudflare serves 413b349d0a. Both staging journeys passed. Pages published the website, then the account step timed out. Production sign-ins, final release records and retirement of the old site remain open. The new header keeps The Desk and its Subscribe button in view. A single dismissible home update replaces the stack of announcements. The site retains the approved Feedback entry in its full changelog. The restored membership status service returned the expected results on staging. No tier, price or sign-in policy changed.

All six December 24 audit outcomes met their stated checks. The deployment check covers file delivery. The Studio Owner deferred the live account check. No final production account acceptance is claimed.

## Session Intent

Recover and deploy the previous work and close the session. Carry the live check to the next session. Record any additional work in its own audit.

The [earlier handoff](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/blob/71e2e67c7b6158b43532bc03c4c6c31e01a80f70/context/LATEST_HANDOFF.md) preserves the December 26 checkpoint. Keep the earlier draft and rollback assets intact. Staging access was renewed. Recheck expiry before any attended release. No owner action is needed for the new tooling session.

## What passed

- The application tag is release-s436-website-413b349. Main received it in 4048ab5099. [Worker run 52735503565](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/52735503565) and [Pages run 52741345965](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/52741345965) both deployed that tag. The Worker run passed. The Pages run timed out waiting for the production account check after deployment.
- Staging and production each passed 126 public checks. Six removed addresses on each site returned 404 or 410. Both staging account journeys passed. The two temporary staging profiles were restored or absent after cleanup.
- Production verification accounted for 5,219 matching files, 8 expected redirects and 2 deployment controls. The three original public records matched the published build. Their final updates depend on the production account check. [Evidence](../audits/2026-12-30-S436.json)
- Local checks reported 1,992 passes, five skips and one existing to-do. The first run exposed an outdated project count in the Press test. We kept the two passing groups, corrected that test and ran all 380 checks in its group successfully. The fix is in main and affects no deployed files. We also corrected the phone test for the permanent Desk strip. The next candidate exposed a stale public build report and two phone comparisons that failed intermittently. The two phone cases passed four times each with locally installed Chromium and matching fonts. We refreshed the report from 80 workflow runs and reviewed the resulting change to search before freezing the release. The final tag’s first browser job recorded 813 passes, 48 skips and one mismatch on the light iPhone SE membership page. That case passed four local checks with unchanged baselines and tolerances. The next browser job passed that case and recorded a Pixel 5 Games failure and one iPhone 13 membership retry. Each of those screens passed four focused Linux comparisons. We kept the failed records and repeated only the browser job. On the successful hosted attempt, 812 browser tests passed on the first try, two Games comparisons passed on retry and 48 tests were skipped. Both retried screens passed four additional Linux comparisons each with retries off. A separate GitHub run passed all 56 desktop header tests and 70 screenshot comparisons. The two Games screens matched on their first attempts with stable geometry. Accessibility passed 20 with three skips. Lighthouse covered nine addresses in 27 runs. The review covered 182 desktop and phone views across seven themes, plus 84 member menu views.
- At widths of 320, 360, 375, 390 and 428 pixels, all five taps reached the Invite sign-in button when it first came into view. At four phone heights its center started below the fold. We also checked those widths without scrolling in taller windows. All 67,594 visible button pixels tested in the initial views hit their target, including the visible strip at 390 by 844. Feedback reopened after scrolling in all nine layouts.
- Reviewed 144 images from Windows and Linux for the new header. Windows passed all 70 comparisons. Linux passed 68 on the first run and both timed-out tablet cases on a focused retry with the same settings. The responsive menu also passed 532 layout checks across 38 widths and seven themes.
- Two earlier member checks stopped when the request limiter was unavailable. The service now allows eight seconds for that check. One retry is available for the affected nonbillable probe. Unverified requests still fail. The earlier responses identify the failed check. Its underlying delay remains unexplained.
- Seven legal spellings changed across five pages. The remaining 136 matches came from previously published editorial material. The separate contact share image follows D-S436.3.
- The Ask IGNIS function and its usage meter match. Staging rollback checks passed. Recovery made no billable model request and did not measure live model quality or savings.

## Human Action Required

The owner deferred four production sign-ins. No attendance is needed now. Wait for an expressly scheduled check, verify the service and both sign-in pages first, then run once. Diagnose any failure before considering a retry.

## Next session

Preserve the tested build and rollback copies. Check staging freshness, current News and account service availability. Keep the four production callbacks together. Verify final release records before retiring GitHub Pages.

December 30 News run 52739620833 verified staging. Pages run 52748025523 published 616 content files. Both sites retained application 413b349d0a. We verified the new story and artwork on both sites and removed the temporary publishing hold.

Keep News publication separate from the editorial and illustration schedules. Distinguish an empty edition from a published story.

The December 28 morning publication lost a race with an update to main. The retry did not publish. Midday run 52293737405 published the same topic to main as 46db42479a. The release included that topic. Keep the earlier draft private.

An idle publisher process remained after staging had written its signed result. The release owner verified the result independently, checked fixture cleanup and ended that idle child. The new publisher closes its input after receiving the result. The next run returned a successful exit code and passed the independent readback.

A later scheduled News delivery passed in runs 52750446270 and 52752002670. We verified 622 entries and made 21 live checks. Both sites still reported application 413b349d0a.

## Main verification

The local closeout check on main stopped at step 179 of 578. The scheduled News edition changed the home and News pages. The local publisher regenerated the public intelligence report. Those files and the current main commit differ from the reviewed application. The original receipts remain bound to the deployed release. No full local main pass is claimed. See D-S436.36.

## Current release reports

After the News update, both sites still reported application 413b349d0a. The identity and promotion records matched the original delivery. Six generated reports on production reverted to the versions stored in the application commit. The release report still says hold and cites an earlier build. Use the live build marker and the dated deployment evidence to identify the application. The older report cannot certify the deferred account checks.

## Retired project URLs

The site and the current deployment return 404 on the removed paths. Two original pages and a share image remained cached upstream after a successful purge. A narrow URL rewrite now covers only the retired files and their directory variants. It passed 24 checks on staging and 24 in production, including unaffected pages. Three cached provider addresses now redirect to the Studio 404 page. The 87 checks covered staging, production, the provider and unaffected pages. Twelve additional requests followed the redirects to the 404 page. Keep the redirects and the site rewrite until cache expiry can be verified safely.

## Storage

As of December 30 at 11:47 UTC the release owner measured 20.75 GiB across selected local release folders, archives and checks. This is retained usage. The session did not reclaim that amount. Keep the tested application, rollback archives and the original evidence until their active references have been replaced and reviewed. Revisit temporary staging copies and comparison captures after the next verified deployment. Shared storage history cannot assign every byte to one project.
