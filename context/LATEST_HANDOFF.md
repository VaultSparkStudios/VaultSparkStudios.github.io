# Latest Handoff — Session 421

## Where We Left Off (Session 421)
- Shipped: 6 items across 3 groups — release gates (retention-index evidence admission, private parity helper), deploy reliability (staging parity retry + settle, Worker-route probe retry, content-bound immutable staging root), release (candidate 45ff5b8 on staging and the production content lane)
- Tests: required CI green on tag release-s421-45ff5b8 (E2E compliance + e2e, Lighthouse, Accessibility) · mobile 215/215 · visual review 154 captures · publisher self-test 22/22, publisher suites 95/95, parity self-test 34/34, provenance self-test 21/21
- Deploy: deployed to staging (website-variant-S421-09008a2e46ed8a75f84c57fd, readback 45ff5b8) and to production via the content lane (run 48592599116, contentLaneHead 45ff5b8); identity-held paths and the Worker remain at the 69b4772b baseline

Session Intent: S421 /arc — get the current candidate through required CI, staging and production promotion with readback (founder-authorized main push and deploy).
Intent outcome: Achieved within the content-lane scope. Full application promotion stays blocked by the founder-reserved identity hold.

### What happened
- Required CI kept failing for release-mechanics reasons, not product defects. CI restamps the candidate to HEAD, so seals must be evidence-only and generated feeds must be committed fresh in the candidate. Bot commits on main every ~30 minutes outran capture cycles, so the release was pinned on tags and required checks were dispatched there.
- The production content lane refused the first green candidate: the production Worker route provenance was from Dec 3, older than its 72-hour bound. It was re-observed from this machine (9/9 production, 9/9 build vantage) after giving the route probe a dropped-connection retry.
- Staging could not install later candidates in the same session because immutable root names hashed the path list only. Root identity now digests path + bytes; E4 installed in a new root.
- Main received the release through a `[skip ci]` merge; the required checks ran on the tag, which is the release evidence.

### Open / next
- Founder: genuine Windows-passkey account journey (private access, account menu, account choice, logout) on staging; the identity hold in context/PRODUCTION_PROMOTION.json is founder-reserved.
- Portal grammar bug: "1 destinations" (vault-member/portal-dashboard.js) — queued, not fixed this session.
- Isolated staging backend lacks the public leaderboard / challenge read policy (carried forward; not re-verified this session).
- Host cleanup: failed S421 staging roots were moved aside, not deleted (`website-variant-S421-*.failed-s421-*`).
- Ark doorbell not drained: obelisk agent-handoff + repo-answer, studio-ops council-open + two council-positions.

<!-- S420-E6-staging-checkpoint-20261209 -->
## Continuation checkpoint — staging updated, release unfinished — December 9, 2026

The website changes are committed and pushed to main at eb63a6b87494c435929d537bca25343d30375b76. The new welcome/home, favorites/navigation and single-primary-sign-in presentation are installed on isolated staging. Native deployment byte parity and fresh installation/preservation checks passed. A post-install receipt counted prepared files rather than the actual upload; the original failure was preserved and a separately reviewed metadata completion used the verified uploaded/final inventory. No deployment retry or authentication proof was invented.

Final-source visual evidence covers 154 views across seven themes (13 newly inspected originals and 141 exact matches to prior direct reviews), plus separate homepage evidence. The 215-case mobile audit retains its actual measurement time and passed source/image identity checks for this candidate. Accessibility and Lighthouse workflows passed. Required E2E failed on two stale registration fixtures, three obsolete seal assertions and ten screenshot mismatches awaiting actual-image review. The two test-only repairs pass nine registration and three investor cases locally; they remain uncommitted.

The founder approved an isolated Windows-passkey test window. It opened, but the attempt ended without an observed callback or compatibility identity; browser closure was verified. Genuine account/private/menu/account-choice/logout acceptance is incomplete. A fresh attempt can proceed when the founder is present. Approval to retrieve the exact CI screenshot archive is pending the package-trust protocol's non-release-download decision. Production promotion, production readback and final closeout are not complete. No new spending or model inference was used for these checks.

Obelisk acknowledged the duplicated relying-party/provider wording and queued its correction; it has not reported application. The website uses plain provider attribution, not a verified framing seal. Reserved-handle and identity safeguards remain in place.

This is a continuation of durable session 419 / operational session 420, not a new arc or a completed closeout. Earlier dated checkpoints below are historical.

Resume the existing release work. Preserve the qualified staging installation, original failure, recovery evidence, unrelated local changes and session lock. Do not claim a successful genuine journey from the timed-out attempt.

## Welcome and Vault home direction — December 9, 2026

Continue durable419 / operational420; this is not a new arc or completed closeout. Latest genuine founder passkey evidence reaches verified identity and final website-profile setup. Earlier expired-flow failures remain historical; private/menu/choice/logout and closed-producer acceptance remain incomplete. Do not copy or publish the founder's private screenshot or personal data.

Current priority: finish the clear welcome/home, important-area navigation, account-synced favorites and one primary sign-in action with accurate Obelisk attribution. Seven portal sources have 42 focused portal checks plus 17 membership checks; 144 initial and 28 follow-up working images were inspected. Shared entry has 12 passing tests and 14 inspected investor layouts. No final compiled or deployed UI claim. Preserve reserved-handle safeguards and account ownership; do not clone production membership or grant privileges.

Repaired staging auth Worker is active; installed static remains the earlier G5 source. Exact failed-successor cleanup succeeded, preserving original services/source/static and Worker. The reviewed current-corpus backend successor is now active, independently read back and passed eight anonymous checks without model use. Earlier failed and held plans remain historical. Canonical generation, exact-source CI/review/install, genuine affected journeys, production code/readback and final closeout remain outstanding. Provider branding/owner-contract cargo is delivered only, not adopted. No new spending or model invocation; Ask remains paused and cost audit AUDIT-PENDING.

## Staging authentication repair — genuine acceptance pending — December 8, 2026

The repaired authentication Worker is now active on staging. Immutable provider code, existing bindings/runtime and unchanged production were verified before and after activation. Nine live boundary checks passed: speculative/HEAD requests do not start a flow, incomplete callbacks preserve it, terminal callbacks consume it once, and replay fails closed for member and investor destinations. These checks do not prove a genuine authenticated account journey.

The founder has been asked to retry the normal Windows-passkey flow in their own browser. Account menu, private access and logout acceptance remain pending. The new service-worker cache bypass is source-tested but awaits the current static release. Staging still serves the earlier static candidate; production website and handler promotion remain pending. No new spending, identity, desktop control or model call was used.

## Account sign-in repair — acceptance pending — December 8, 2026

The founder’s latest genuine Windows-passkey staging test still returned `flow_expired` and the guest sign-in surface. Earlier speculative-request exclusions were insufficient to establish a working account journey. No successful genuine account menu, private access or logout acceptance is claimed.

Source review and actual-handler diagnostics found that KV could miss a newly written sign-in record, incomplete callbacks consumed valid records, and read/delete did not provide atomic single use. The current repair uses the existing SQLite Durable Object binding for ten-minute atomic flow claims and versioned website sessions. Nonce, PKCE, signed browser context and provider code checks remain required. Legacy website sessions require one fresh Obelisk sign-in rather than importing potentially stale revoked KV records. No new resource, paid service or spending is introduced. This source repair is not yet deployed.

The service worker now leaves authentication routes to the browser/network and purges previously cached identity responses during activation. Eleven actual-handler checks and a fresh controlled headless-browser check passed; public offline pages still work. This does not prove the founder’s authenticated journey.

Current staging static source5433b758 is installed with independent byte readback, while the outer installation acceptance remains absent. The existing staging Worker still has the prior auth storage. Sourcecbcdfd passed hosted browser, accessibility and Lighthouse checks, but compliance rejected regenerated source bytes after visual review. Final canonical generation must converge before new source-bound review and release. Production website and handler promotion, genuine-account acceptance and final closeout remain pending. Historical evidence, zero-spend containment and the bound durable419 continuation are preserved.

## Account and portal continuation — source repairs reviewed, release pending — December 8, 2026

The approved current verification path is implemented and reviewed. Sourceff74f7957d was pushed normally and its static website was installed on staging. The installation wrapper did not produce an accepted installation receipt, so this is not final staging acceptance or a production release.

The exact-source browser job, accessibility and Lighthouse passed. Compliance failed because the import validator did not recognize a valid generator export; the focused parser repair now passes its self-test and the full module scan. A new source commit and its required workflows remain necessary.

Actual browser diagnosis found speculative requests to the sign-in route before the user's navigation. Account and private routes are now excluded from static and adaptive speculation; the observer accepts only real main-frame document navigation as the start of sign-in. Seven browser cases produced no excluded requests while public control routes remained eligible. The rebuilt assets and final member/investor entry pages passed desktop, mobile and all-seven-theme visual review.

Staging preservation now pins the website's actual network dependencies while recording unrelated shared-server changes without claiming global workload preservation. The historical verification path is unchanged. Focused preservation tests and independent review passed; a fresh installation still requires its own evidence.

The ordinary provider authenticator form was reached in an isolated headless diagnostic; successful sign-in remains unproved. Genuine account/private/menu/account-choice/logout acceptance remains pending. This diagnostic does not satisfy the final visible-button journey. No new accounts, model calls, new spending or desktop control were used.

The revised three handlers remain qualified only for their recorded staging installation. Production handler code remains at its prior versions, Ask stays paused at cap0, and the broader cost audit remains AUDIT-PENDING. Durable session419, operational continuation420 and historical SIL799 are unchanged. No full release or closeout completion is claimed.

## Where We Left Off (Session 419)

Last updated: 2026-12-07
Session Intent: Fresh arc and Desk reliability recovery, with normal main push and staging/production deployment authorized.
Disposition: Three selected Desk outcomes delivered; original authenticated application scope remains partial.
Deploy: Desk content deployed to canonical staging and production; application baseline retained.
Next: Complete closeout publication, then resolve the separately recorded trusted-session dependency.

The Desk recovery is verified. The normal scheduled run47889306354 authored Meta Contributes Velox through the fixed Cloudflare Workers Free route on attempt3 at18:24:51UTC. Its immutable artifact16091658098 passed source/prose/date/image review. Native staging-first release47891086455 succeeded; production serves the exact article text and its prepared Pages bytes at content head0f18ad611df372b10cb22c22d833616934d411b9. Application baseline69b4772b and the existing Worker remain separate from this content release. No billing upgrade or paid fallback was enabled; routine operation is hosted and does not need a desktop session.

Earlier staging repair restored11 missing assets and verified69 baseline references. The typed receiver capacity now admits the reviewed657-path Desk package while preserving its other bounds and authority. Prior212 non-Desk content files were retained and verified after the first release. Exact source5c25ba071efba7d08582b17b42f84667abe7b48f passed all three required workflows:565 build checks,122 owning tests,149 drafter tests,773 browser cases with56 existing credential skips, accessibility and local/staging Lighthouse. The legacy availability diagnostic now distinguishes unknown, unavailable, degraded and healthy results without calling zero completions healthy.

Replacement-model research is not a shipped feature. Gemma protocol access worked, but its retained article failed factual review and was never promoted. The retry-feedback patch is preserved in a named stash and the isolated evaluation branch; the prospective semantic-review design remains unimplemented. Stop those experiments for this Delivery scope. Known limits remain: single-source reports and pending procedural illustrations are disclosed, AI commentary may be wrong, and one successful scheduled edition does not guarantee every future slot.

The three selected S419 Desk outcomes are achieved. The larger original arc is not complete: original S418 authenticated account/provider journeys remain unproved, and no full application/authentication promotion is claimed. Existing staging-only guard work remains unapplied; the owner/native-session question has no supported desktop-free reply in the refreshed Ark digest. Keep that dependency separate from the delivered Desk repair. All owned temporary workflow holds were restored and read back active; no owned timer remains running.

