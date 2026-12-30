# Check a website release

Run `node scripts/release-status.mjs --live` from the repository. The command reads the last recorded application release in `context/PROJECT_STATUS.json`, its GitHub Actions run through the GitHub CLI, and three public files from each environment. It writes a JSON summary to the terminal. It has no deployment, browser or account actions.

Read `pages.steps.publish` first. A successful publish can precede a later workflow failure. Check `production.matchesCandidate` and `staging.matchesCandidate` for what each site serves now. The two News revisions can advance independently of the application. The sitemap comparison checks address sets, so it catches a substitution even when both counts match.

`pages.accountResult` describes the workflow receipt. An incomplete receipt does not establish that anyone supplied incorrect credentials. A skipped check provides no sign-in evidence. Inspect `pages.metadataFinalized` separately. A report with `reportMatchesApplication` set to false describes a different build. Keep that report separate from the current release decision.

| Exit | Observation | Meaning |
| --- | --- | --- |
| 0 | consistent | The recorded workflow and sampled public evidence agree. |
| 1 | attention | A step is incomplete, a report is on hold, or versions or addresses differ. |
| 2 | unknown | Required data is missing, invalid, unsupported or unavailable. Check the run and source record. |

The command recognizes the tagged website release workflow and the site's generated sitemap format. Other workflows, changed step names, and unsupported formats require review. A summary cannot authorize promotion, retire a fallback, or replace a required account test. Do not start a sign-in run solely because this command returned a nonzero status.

Run `node --test scripts/test/release-status.mjs` to exercise the failure cases offline.
