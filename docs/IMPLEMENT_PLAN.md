<!-- source: docs/AUDIT_2026-12-23.json · Session 435 -->
# Application release and disk storage

1. **Check the staging test account before a release window** Add a read-only command that signs in with the test account and names the page where it stops. The command reports the email stop today, exits nonzero, and prints no account name or code. A blocked account is known before anyone waits at a sign-in window.

2. **Keep introductions clear of the Studio Pulse link on phones** Reserve the link’s 44 pixels beside those lines, as Signal Log does, and extend the overlap test to all five pages. No text line crosses the link on the five pages at 320, 375, 390 and 428 pixels, checked in a browser. Phone readers can read the first sentence and tap the link.

3. **Clean up after an interrupted clean-checkout run** Report leftovers on every run and remove the ones with no unique work on request. Handle an interrupt signal. An unchanged leftover is removed through its link-safe teardown, and one with changed files is listed and kept. Interrupted checks stop filling the disk.

4. **Save only what changed when a desk-art run leaves work behind** Write a restorable bundle: base commit, binary diff, untracked files and ignored art with hashes. Restore it into a scratch checkout, compare, then reuse the worktree. A fixture with tracked, untracked, ignored and committed work restores byte for byte from the bundle, and a failed proof keeps the original. The studio computer keeps its disk space and desk art can run again.

5. **Release the current application to staging and production** Build one candidate from current main, pass the hosted checks, install it on staging, run the member and investor journeys, then promote the application and the Worker. Both hosts serve the candidate and both account journeys pass on both. Visitors get the current account pages, search and scripts.
