# Check a website release

Run `npm run release:status:live` from the repository. For raw JSON output, use `node scripts/release-status.mjs --live`. The command reads the last recorded application release in `context/PROJECT_STATUS.json`, its GitHub Actions run through the GitHub CLI, and three public files from each environment. It has no deployment, browser or account actions.

Read `pages.steps.publish` first. A successful publish can precede a later workflow failure. Check `production.matchesCandidate` and `staging.matchesCandidate` for what each site serves now. The two News revisions can advance independently of the application. The sitemap comparison checks address sets, so it catches a substitution even when both counts match.

`pages.accountResult` describes the workflow receipt. An incomplete receipt does not establish that anyone supplied incorrect credentials. A skipped check provides no sign-in evidence. Inspect `pages.metadataFinalized` separately. A report with `reportMatchesApplication` set to false describes a different build. Keep that report separate from the current release decision.

| Exit | Observation | Meaning |
| --- | --- | --- |
| 0 | consistent | The recorded workflow and sampled public evidence agree. |
| 1 | attention | A step is incomplete, a report is on hold, or versions or addresses differ. |
| 2 | unknown | Required data is missing, invalid, unsupported or unavailable. Check the run and source record. |

The command recognizes the tagged website release workflow and the site's generated sitemap format. Other workflows, changed step names, and unsupported formats require review. A summary cannot authorize promotion, retire a fallback, or replace a required account test. Do not start a sign-in run solely because this command returned a nonzero status.

The unit suite and the build checks run the failure cases offline. To run just those cases, use `node --test scripts/test/release-status.mjs`. Neither suite starts the live lookup.

## Reports retained by News

The News publisher checks the application inventory against the recorded Pages deployment before it overlays stories. The release proof, candidate manifest, dependency report, status proof and both copies of the statistics must match the original published bytes. The build marker records the new edition separately. The two account and promotion receipts must remain unchanged.

The content receipt binds this evidence under `retainedContent.applicationReports`. The publisher checks the reports again at the provider before finalizing the edition. A change to the application, the protected receipts or the reviewed inventory requires a new review. The current record in `config/desk-compiled-reports.json` covers the held application only. It does not certify a sign-in.

Run `node --test tests/retained-content-overlay.unit.spec.mjs` for the offline checks. If an edition fails verification, preserve the last verified deployment and its receipt for rollback. Review the failed file and the application revision before publishing another edition.
