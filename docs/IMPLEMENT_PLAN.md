<!-- source: docs/AUDIT_2026-12-31-S439.json · Session 439 -->
# Restore the dispatches and protect production data

1. **Bring the daily dispatches back** (restore-daily-dispatches, L3) Move both jobs to the free provider with bounded retries and reader checks. Link each card to its story, remove internal session wording, correct the page promise and carry new dispatches to production with the Desk. A real run writes a dispatch through the free provider. The page shows it with a link to its story. Refused or unavailable inference keeps the previous dispatch. The monthly draft job fails visibly when it writes nothing.

2. **Keep browser tests off the production database** (keep-tests-off-production-data, L3) Serve sample rows for every public table the pages read, refuse writes, restrict connections to the local host and enable the mode in every hosted browser job. Measure the same pages before and after. The same fourteen pages send no request to the production project under fixture mode. Fixture mode refuses to start away from the local machine. Hosted browser jobs enable it.

3. **Say when a Desk run publishes nothing** (name-quiet-desk-slots, L3) Derive one named outcome with its reason, annotate the run and correct the public receipt wording. Test each path, including skipped steps. Each run ends with one named outcome and its reason. The public receipt stops describing a green run as a published edition. Tests cover every outcome.

4. **Patch the WebSocket library** (patch-websocket-library, L3) Check package trust, update the locked version, then run a clean install, the supply-chain scan and the deployment tool. The lockfile holds a patched version that passed package trust. A clean install and the supply-chain scan pass.

5. **Renew the visual evidence for the current pages** (renew-visual-evidence, L3) Capture every stale page across themes and sizes, inspect the images, fix what they show and run the complete check. Reviewed captures match the committed pages. The full check runs to its last step with its result recorded.

Check staging first. Verify the exact candidate, rollback source, public files and receipt before reporting delivery. Account confirmation requires its own evidence.
