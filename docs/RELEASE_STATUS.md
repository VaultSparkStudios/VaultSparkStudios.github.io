# Check a website release

## Verify a published application without signing in

Run `npm run release:verify` for the recorded application while its release report is on hold. The command checks the exact Pages run, staging and production revisions, address sets, deployed application reports and account files. It also checks that both public sites return a null anonymous identity and deny a session. It uses the configured read access to GitHub and Cloudflare. It never opens a browser, signs in or updates production.

Exit 0 means the public checks passed. Read `workflowConclusion` and `accountResult` alongside that result. An earlier private failure stays visible. A nonzero exit means the public check could not confirm all required evidence. Inspect the reported check before retrying. A challenge, an unavailable provider or mismatched evidence cannot establish delivery.

## Choose the check for a change

- Use the existing News or content workflow for eligible public updates. Verification-only changes do not need an application redeploy.
- Keep `attend_production_accounts` off for routine promotions. For an unchanged account integration the Pages workflow verifies staging evidence, the prior deployment, changed files and Worker code and settings. It compares the deployed account files at both immutable origins and tests current anonymous access on both sites. Unknown inputs, missing evidence and changes to the verifier itself cannot qualify for this comparison.
- A new account surface, changes to identity, sessions, permissions or trust, and final private acceptance require the relevant authenticated checks. The attended production path requires a deliberate selection for that release and a ready operator. A status warning or a published request alone never starts a personal sign-in. Keep personal credentials and sessions out of the automation.

The unattended result leaves the release on hold with `fullReleaseAccepted: false`. It cannot create a production sign-in receipt, finalize account metadata or retire the recovery site.

The hold does not keep a session open. A session is finished when its authorized work is deployed and the public checks pass. Record the open account check once and close. The owner chooses whether and when to run it.

## Inspect the full workflow

Run `npm run release:status:live` from the repository. For raw JSON output, use `node scripts/release-status.mjs --live`. The command reads the last recorded application release in `context/PROJECT_STATUS.json`, its GitHub Actions run through the GitHub CLI, and three public files from each environment. It has no deployment, browser or account actions.

Read `pages.steps.publish` first. A successful publish can precede a later workflow failure. Check `production.matchesCandidate` and `staging.matchesCandidate` for what each site serves now. The two News revisions can advance independently of the application. The sitemap comparison checks address sets, so it catches a substitution even when both counts match.

`pages.accountResult` describes the workflow receipt. A value of `deferred` means the separate automated comparison passed and the private check remains pending. An `incomplete` receipt can result from a timeout or a failed check after sign-in. A skipped check provides no sign-in evidence. Inspect `pages.metadataFinalized` separately. A report with `reportMatchesApplication` set to false describes a different build. Keep that report separate from the current release decision.

| Exit | Observation | Meaning |
| --- | --- | --- |
| 0 | consistent | The recorded workflow and sampled public evidence agree. |
| 1 | attention | A step is incomplete, a report is on hold, or versions or addresses differ. |
| 2 | unknown | Required data is missing, invalid, unsupported or unavailable. Check the run and source record. |

The command recognizes the tagged website release workflow and the site's generated sitemap format. Other workflows, changed step names, and unsupported formats require review. A summary cannot authorize promotion, retire a fallback, or replace a required account test. Do not start a sign-in run solely because this command returned a nonzero status.

The unit suite and build checks exercise the failure cases offline. Run `node --test scripts/test/release-status.mjs scripts/test/release-account-check.mjs` for the readback and scope cases. Run `node scripts/test/isolated-staging-evidence.mjs` for the simulated hosted workflow. These tests use no live accounts.

## Reports retained by News

The News publisher checks the application inventory against the recorded Pages deployment before it overlays stories. The release proof, candidate manifest, dependency report, status proof and both copies of the statistics must match the original published bytes. The build marker records the new edition separately. The two account and promotion receipts must remain unchanged.

The content receipt binds this evidence under `retainedContent.applicationReports`. The publisher checks the reports again at the provider before finalizing the edition. A change to the application, the protected receipts or the reviewed inventory requires a new review. The current record in `config/desk-compiled-reports.json` covers the held application only. It does not certify a sign-in.

Run `node --test tests/retained-content-overlay.unit.spec.mjs` for the offline checks. If an edition fails verification, preserve the last verified deployment and its receipt for rollback. Review the failed file and the application revision before publishing another edition.
