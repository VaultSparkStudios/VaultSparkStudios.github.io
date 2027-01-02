## Faith releases on January 2, 2027 — Session 439

The first reading tag, **release-s439-reading-75621ed**, reached staging but failed [accessibility run 53279584943](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53279584943). It never reached production. Seven verse links in the film guide had accessible names that differed from their visible wording. Removing the redundant labels lets screen readers use the visible verse ranges. The same tag’s [E2E run](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53279571848) also caught a missing studio identifier in the series metadata. The page now references the shared organization, and the browser test checks each verse link against its visible text. The next candidate, **release-s439-reading-820bc6b**, passed browser, accessibility, screenshot and Lighthouse tests. Its [compliance job](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53285325654) stopped at step 268 because the Revelation still lacked its AVIF copy. It was never deployed. The final candidate includes the image. **release-s439-reading-478a6c8** passed [accessibility](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53288910931).

All 623 checked Faith files match Git on both sites (main text for pages, bytes for data and assets). The WEB Classic has 31,103 verses. The King James, American Standard, Young's Literal and Webster texts have 31,102 each, Darby 31,099 and Geneva 31,090. Each count matches its signed source, and the page says where a version leaves out a verse.

The translations release went live from a tag before its commit was on main. The News release refuses to run when the live content is missing from main's history, so one edition's artwork release stopped at 08:27 UTC on January 2. Pushing main fixed the cause. The next [News release](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53277328702) published successfully at 09:17 UTC on January 2.

The separate public verifier stopped at `isolated-staging:unsupported-prior-overlay` because this content release lacks the News receipt it expects. Direct checks confirmed 534 matching sitemap addresses, a null anonymous identity and HTTP 401 for anonymous sessions on both sites. All six application reports matched their respective originals. The application workflow’s earlier account failure remains separate from this successful content deployment. `node scripts/release-status.mjs --live` at 11:48 UTC showed content 478a6c8f89 and application bf81f8159b on both sites. The release stays on hold for the account check.

## Faith release on December 31, 2026 — Session 439

The Faith area matches Git on both sites: 141 files read, none different. The first release also replaced six reports that describe the deployed application. The next News edition would have stopped. The second release restored the originals, and general content releases now leave them alone.

One statement made during the session was wrong. The public release check was first reported as passed, and it had exited 1.

The public release check passed at 08:22 UTC on January 1, with 524 addresses. It had failed after the general content releases because it reads only News editions. It also needs a current copy of main, or it refuses a new story. The attended account check is still incomplete.

[Session 439 record](../audits/2026-12-31-S439.json)

## Website and News on December 31, 2026 — Session 438

The first News publication restored six compiled reports and preserved the two account records. All eight matched the expected files on staging, Pages and the public site. The new edition preserved 657 of 658 files byte for byte. The freshness record advanced one day. Both sitemaps still listed the same 447 addresses. Application bf81f8159b is live on staging and production. Both account journeys passed on staging. Production passed the member check. The investor check failed during the second response header check after sign-in. The next News release, ac583a9336, kept the new evidence intact across 624 News paths. The public and staging sitemaps agree on all 448 addresses.

The production workflow failed after publication. The second investor page returned HTTP 200. The failed header was not identified. No account metadata was finalized. Keep the hold and the recovery site. Routine checks now run without personal sign-ins. Staging retains the reports for its own build. Both account records remained unchanged on production.

[Session 438 verification](../audits/2026-12-31-S438.json) · [Worker 52914861815](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/52914861815) and [Pages 52916273848](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/52916273848)

## Release evidence on December 30, 2026 — Session 437

Staging and production serve application 413b349d0a and News f3f3ccab8d. Both sitemaps list the same 445 addresses. The Pages publish step succeeded. The account result was incomplete and the three final record steps were skipped. The production release report names 6434bc8d90 and remains on hold. The staging report names the current application and is also on hold. The News update restored older generated reports. Preserve the original release evidence.

The [diagnostic record](../audits/2026-12-30-S437.json) is an observation. Only the production workflow can supply the missing account result and final records. The comparison checks sitemap membership rather than page content. The complete earlier file delivery review belongs to Session 436.

## Public deployment on 2026-12-30 — Session 436 recovery

Cloudflare serves 413b349d0a. Both staging journeys passed. Pages published the website, then the account step timed out. Production sign-ins, final release records and retirement of the old site remain open. Pages run 52741345965 published the site before the account check timed out. We verified 5,229 inventory entries. [Delivery evidence](../audits/2026-12-30-S436.json)

A delayed update could interrupt the old account menu. Two subsequent attempts advanced beyond the menu and stopped when the request limiter was unavailable. The browser closed at that step before the next sign-in could start. The status service, model selection and internal meter have independent deployment records. No live model output was measured in recovery.

## Session 436 truth refresh — December 24, 2026

Production application is 69b4772b1. Production public content comes from 49f4a6329e (content release 51539769173, 1,559 paths, read back from Cloudflare Pages on December 24 at about 08:05 UTC) plus later Desk editions. Staging runs the whole of 49f4a6329e since 07:18 UTC on December 24. Main holds that candidate plus later automated data. The staging test account stops at email verification, observed on December 24 at 01:39 and 06:10 UTC. The Feedback button fix, the Studio Hub's Claude Haiku 5.5 callers and the Membership page spelling are on main and staging only. The Haiku 5.5 price migration is applied to no database, and the deployed Ask IGNIS function is unchanged.

## Session 434 truth refresh (recovered, December 23, 2026)

Production application is 69b4772b1. Public content comes from a7b888685 plus later Desk editions. Staging runs a7b888685 plus the same Desk editions. The staging test account passes its authenticator step and stops at email verification, observed again on December 23 at 19:25 UTC. The S434 record was written in Session 435.

## Session 428 — December 15, 2026

Staging serves d23d3d5fc from install 20261216233928. End-to-end, accessibility and Lighthouse checks passed. Build 66e2b656 passed both staging account checks. Temporary records were removed. Its Worker upload stopped at sitemap comparison. The revised check verifies the production sitemap against the immutable deployment before accepting a signed fallback for a Cloudflare challenge. Access controls remain unchanged. Production serves application 69b4772b1. All three production functions match the reviewed code. Both roles passed on 37c7ccd. Temporary records were removed. The signed sitemap comparison passed, but staging browser errors stopped the Worker before upload. Run all six hosted staging browser checks before requesting sign-in. Staging now skips unavailable anonymous feeds. The homepage requests the current client and defers membership bar layout updates until the next frame. All six browser tests now pass. Scheduled Desk publications changed the previous staging installation. The search index and staging site now include the published articles. All six public browser checks and 90 local identity and recovery tests passed. The task board archive and project score now pass release checks. Separate signup testing awaits confirmation from the identity provider. No new sign-ins were attempted. Production promotion remains pending. The Desk article and both Discovery image formats reached staging and production. The generator now checks responsive image references against the release paths.

## Session 427 truth refresh — December 15, 2026

Staging served 2c8b24dbc after immutable install 20261215084526. All three hosted release checks passed for 2c8b24dbc in runs 49499287774, 49499280278, 49499272997. Public stage readback confirms Discovery placement, footer, six illustrated Desk stories and agent corpus aliases. Production served 69b4772b1 on independent readback. The latest staging authenticator window expired before completing the member sign-in. Complete the member and investor journeys and verify production.

## Session 426 truth refresh — December 14, 2026

Immutable staging installed 4579 files. The served receipt facbe75d9315cac3c8783b1a, ledger depth 220, and continuity summary 2dd2bdb8c037f2fffd0e9eb0 agree for source f7b2ee2d1. Cloudflare Pages run 49241409668 restored the Desk edition. The feed matched on both origins, and the article matched after accounting for the public domain's Cloudflare response additions. Final receipt 76bc3de2254d7e2c719f7cc6514c7f728e6545c49b1cd6a2d4b902a1d854804b retained 249 previous content paths and all original deployment history bytes.

The required checks execute on the pinned release commit. The landing merge preserves later automated public analytics updates. The written content receipt and independent readback establish actual production publication. Full application promotion requires current-source native staging qualification and genuine Windows Hello member and investor sign-in and sign-out.

## Session 425 truth refresh — 2026-12-13

Source bb424dede was read back on staging. Release 155490640 passed required E2E, Lighthouse and Accessibility before the verified production content release in run 49068057333. Seven discovery artifacts matched their expected bytes in both environments, including the isolated staging copy of the agent manifest. The recovered Discovery edition remained available.

The publisher workflow is current on main. A new scheduled edition through it is a separate observation. Full application promotion still needs the current staging installer qualified, followed by genuine Windows Hello sign-in and sign-out for both member and investor accounts and separate production verification.

## Session 424 truth refresh — 2026-12-13

Candidate fab42406e passed required E2E, Lighthouse and Accessibility. The Desk release was staged and verified before production run 49056216920. Both environments returned the Serpens Anchor article, the launch announcement, the dated cadence report, and a feed entry for the article. The full application identity hold is still active.

The dated cadence report proves the corpus observation date. The build receipts and page readbacks prove publication. No account journey, Worker rollout, or production identity policy change was verified.

## Session 421 truth refresh — December 10, 2026

Production content-lane head is 45ff5b8 (run 48592599116), byte-verified against the Pages origin: 1238/1394 identical, 0 content-lane differences. Identity-held paths and the Worker remain at the 69b4772b baseline; production is not a full application promotion. Staging serves 45ff5b8. Production Worker route provenance was re-observed 9/9 on 2026-12-10T14:31Z. Main's newest release commit has no CI run of its own: the required checks ran on tag release-s421-45ff5b8 (same tree minus the landing merge and closeout write-back). Engagement and conversion were not measured this session.

<!-- S420-E6-staging-checkpoint-20261209 -->
## Continuation checkpoint — staging updated, release unfinished — December 9, 2026

The website changes are committed and pushed to main at eb63a6b87494c435929d537bca25343d30375b76. The new welcome/home, favorites/navigation and single-primary-sign-in presentation are installed on isolated staging. Native deployment byte parity and fresh installation/preservation checks passed. A post-install receipt counted prepared files rather than the actual upload; the original failure was preserved and a separately reviewed metadata completion used the verified uploaded/final inventory. No deployment retry or authentication proof was invented.

Final-source visual evidence covers 154 views across seven themes (13 newly inspected originals and 141 exact matches to prior direct reviews), plus separate homepage evidence. The 215-case mobile audit retains its actual measurement time and passed source/image identity checks for this candidate. Accessibility and Lighthouse workflows passed. Required E2E failed on two stale registration fixtures, three obsolete seal assertions and ten screenshot mismatches awaiting actual-image review. The two test-only repairs pass nine registration and three investor cases locally; they remain uncommitted.

The founder approved an isolated Windows-passkey test window. It opened, but the attempt ended without an observed callback or compatibility identity; browser closure was verified. Genuine account/private/menu/account-choice/logout acceptance is incomplete. A fresh attempt can proceed when the founder is present. Approval to retrieve the exact CI screenshot archive is pending the package-trust protocol's non-release-download decision. Production promotion, production readback and final closeout are not complete. No new spending or model inference was used for these checks.

Obelisk acknowledged the duplicated relying-party/provider wording and queued its correction; it has not reported application. The website uses plain provider attribution, not a verified framing seal. Reserved-handle and identity safeguards remain in place.

This is a continuation of durable session 419 / operational session 420, not a new arc or a completed closeout. Earlier dated checkpoints below are historical.

## Welcome and Vault home direction — December 9, 2026

Current truth is yellow. The latest ordinary passkey return shows verified identity and website-profile setup; it does not show the earlier expired-flow result. This is partial genuine evidence, not a complete private/menu/choice/logout journey or closed native proof. Missing isolated-stage membership does not authorize copying production rows or bypassing reserved-name privilege checks.

Welcome/home/favorites/navigation changes passed focused tests and working fixture pixel review. Both independent review findings were corrected: require a matching saved member row and preserve safe retry context. Shared one-primary-action/investor working review passed; final compiled/candidate review and live persistence remain unverified. Authentication Worker is active on staging, but current UI/static and production promotion remain pending. Failed-successor container cleanup succeeded under preservation checks; the current-corpus backend successor is installed and independently read back, with eight anonymous checks passing without model use. New portal static installation and final qualification remain pending. Provider cargo delivery is not application. No final release, closeout, new SIL score, authentication acceptance or inference availability is claimed.

## Staging authentication repair — genuine acceptance pending — December 8, 2026

The repaired authentication Worker is now active on staging. Immutable provider code, existing bindings/runtime and unchanged production were verified before and after activation. Nine live boundary checks passed: speculative/HEAD requests do not start a flow, incomplete callbacks preserve it, terminal callbacks consume it once, and replay fails closed for member and investor destinations. These checks do not prove a genuine authenticated account journey.

The founder has been asked to retry the normal Windows-passkey flow in their own browser. Account menu, private access and logout acceptance remain pending. The new service-worker cache bypass is source-tested but awaits the current static release. Staging still serves the earlier static candidate; production website and handler promotion remain pending. No new spending, identity, desktop control or model call was used.

## Genuine account return remains unverified — December 8, 2026

The founder’s latest real staging Windows-passkey journey returned `flow_expired`. Reaching Obelisk, passing anonymous checks or excluding prefetch requests does not prove a website session. Confirmed source defects concern KV flow visibility, premature callback consumption and non-atomic claim; their durable repair is in progress and not deployed. The separate service-worker identity bypass passed eleven actual-handler tests and a real controlled headless-browser offline/online check. Production account/handler promotion and final closeout remain pending. No new account, desktop control, model call or spending was used.

## Account and portal continuation — source repairs reviewed, release pending — December 8, 2026

The approved current verification path is implemented and reviewed. Sourceff74f7957d was pushed normally and its static website was installed on staging. The installation wrapper did not produce an accepted installation receipt, so this is not final staging acceptance or a production release.

The exact-source browser job, accessibility and Lighthouse passed. Compliance failed because the import validator did not recognize a valid generator export; the focused parser repair now passes its self-test and the full module scan. A new source commit and its required workflows remain necessary.

Actual browser diagnosis found speculative requests to the sign-in route before the user's navigation. Account and private routes are now excluded from static and adaptive speculation; the observer accepts only real main-frame document navigation as the start of sign-in. Seven browser cases produced no excluded requests while public control routes remained eligible. The rebuilt assets and final member/investor entry pages passed desktop, mobile and all-seven-theme visual review.

Staging preservation now pins the website's actual network dependencies while recording unrelated shared-server changes without claiming global workload preservation. The historical verification path is unchanged. Focused preservation tests and independent review passed; a fresh installation still requires its own evidence.

The ordinary provider authenticator form was reached in an isolated headless diagnostic; successful sign-in remains unproved. Genuine account/private/menu/account-choice/logout acceptance remains pending. This diagnostic does not satisfy the final visible-button journey. No new accounts, model calls, new spending or desktop control were used.

The revised three handlers remain qualified only for their recorded staging installation. Production handler code remains at its prior versions, Ask stays paused at cap0, and the broader cost audit remains AUDIT-PENDING. Durable session419, operational continuation420 and historical SIL799 are unchanged. No full release or closeout completion is claimed.

## S418 closeout truth — 2026-12-03

Last reviewed: 2026-12-03
Overall status: yellow — catalog content verified; original account/provider and native-arc acceptance remain partial.

Catalog-content acceptance is verified at62b04b592f. The original arc remains partial, and the new native full arc is unstarted. Source checks, rendered review, staging, content deployment, authenticated journeys and provider acceptance are separate claims. Closeout metadata publication is not a new authentication or lifecycle approval.

## Catalog card delivery — 2026-12-03

All22 public catalog identities are verified on staging and production at content candidate62b04b592f; workflow47017416939 and final deployment20e2455f passed. All308 fresh panel originals were inspected,215 mobile cases passed, and the three exact-candidate hosted workflows succeeded. Immutable production bytes and canonical browser names passed separately; canonical HTML includes an observed edge browser-check injection. This scoped delivery does not establish protected account/provider acceptance or completion of the new native arc. Earlier failed proofs below remain historical.

## S418 approval handoff — 2026-12-02

S418 remains open. The archive producer now uses an explicit compatible format with the same pinned runtime and unchanged extractor;12 focused cases and the real4101-file inventory passed. G35/R36 produced105 freshly inspected core originals with zero carry and215 passing mobile cases. E9 was pushed normally, but both full565 and hosted compliance failed at step173 because regenerated public-intelligence data changed after the visual receipt. E2E, accessibility and local Lighthouse passed; Pages remained held. The cause was a missing pre-capture commit of derived public data after the project-status update. The four canonical outputs are corrected; public-intelligence bytes stayed unchanged through two generator runs and the clean R38 build at c813dd6b. That is a scoped stability result, not fresh release acceptance. Old failed operations and receipts remain preserved. No staging or production activation is claimed. All three paused metadata workflows were restored and confirmed active; the owned recovery timer was stopped. The private staging-only existing-user guard and its verification harness passed110 offline cases and independent code-readiness review. They remain unapplied because AGENTS requires escalation before auth/security-flow changes. The founder can sign in when ready; this offer is not approval for the new guard. Kit access is still unavailable and the latest Desk inference probe still returns404 without an applied owner repair. Keep Brevo; Envolt newsletter consent/delivery remains unproved.

## S418 E8 qualification and installer refusal — 2026-12-02

E8 b6494b84 passed the normal build, all565 checks and all four observed hosted workflows, and was pushed normally to main. The Pages job succeeded in held mode and did not deploy. Rendered evidence retains its original capture identity:105 core originals and84 Desk originals were inspected;215 mobile cases passed. The staging installer refused the archive before activation because its long-filename metadata was incompatible with the strict extractor. Fresh readback verified the unchanged website root and all checked preservation fields. The packaging repair and existing-account verification integration are being qualified separately; no staging or production deployment is claimed. All three temporarily paused maintenance workflows were restored and read back active. Kit access remains unavailable. The Desk authoring gateway repair was requested from its owner but is not verified; keep Brevo pending proven Envolt newsletter consent and delivery. CLOSED checkout410 and the neutral18+ screen remain the authorized production scope, with the real-provider hold retained.

## S418 release continuation checkpoint — 2026-12-02

Last reviewed: 2026-12-02
Overall status: yellow — bounded repairs and fresh predecessor facts verified; new exact-source and hosted release acceptance pending.

The founder resumed S418 with “fix all of that and deploy”. Fresh read-only facts verified the unchanged website root,11706 files,13 owned workloads and82 protected database relations; peer timestamps/workloads were retained exactly in the reviewed predecessor refresh. The CSP audit now excludes only the non-served root cache and passed426 public HTML files in about6 seconds; five boundary regressions passed. Runtime handler and age-screen checks passed for CLOSED checkout410 and the neutral18+ screen. Production authorization covers that exact behavior; it does not reopen checkout or change authentication, pricing or membership tiers. The provider hold remains. New exact-source capture/CI/staging and production acceptance are pending and must be reported by actual immutable operational metadata, not inferred from these preparatory records. Kit credentials remain absent and Desk cloud authoring still returns404 through its owner-controlled gateway; the updated repair request was delivered, not applied. Keep Brevo; newer Envolt release evidence does not establish newsletter consent/delivery readiness.

## S418 E7 current truth checkpoint — 2026-12-02T04:46:29+00:00

Last reviewed: 2026-12-02 (S418 partial closeout)
Overall status: yellow — E7 source/full/CI verified; shared-host staging refused before mutation; native/provider/production acceptance remains open.

E7 `e6662544f96f662da45516e3fe855bedb963561d` passed normal R33 build, all565 checks and exact-source primary E2E/compliance/local accessibility/local Lighthouse on attempt1. Current manual evidence is105 source-matching originals;315 retained E6 supplemental views keep their E6 identity with unchanged affected input closure. The215 mobile cases and131 rasters are automated, not manually reviewed. E7 staging correctly refused before candidate materialization or activation because concurrent peer workloads and file timestamps changed the shared-host predecessor. Website roots, configuration, inventory, owned services and data remained unchanged. Do not override the predecessor contract or alter peers. Shared-host owner coordination and a reviewed factual refresh are required before a new staging attempt; no installed E7, hosted smoke, native/provider or production acceptance is claimed.

## S418 partial truth checkpoint — 2026-12-01T22:51:08.148Z

Verified E4 `1197811b33dd4a72f898679ca0b0c2bb8af60539`:normal build,full565,normal main push and compliance/accessibility/Lighthouse. Primary E2E failed the Membership comparison; no image-based cause is inferred. Static seal passed, current predecessor capture refused before mutation, and frontend activation did not occur. Scheduled Desk staging changed inventory; the guarded factual refresh is prepared but unapplied. Original failures and G4 capture identity remain intact. A newer documentation/main tip is not presumed deployed. Agent work, holds and detailed evidence are recorded in the [handoff](LATEST_HANDOFF.md) and [canonical brief](../docs/CLOSEOUT_BRIEF_S418_2026-12-01.md). Full arc/native/production acceptance remains open; SIL740/velocity1 unchanged.

## S418 latest as-of checkpoint — 2026-12-01T11:38:31.678Z

The original M4 operation failed its outer verifier and remains unaccepted. A separate current-state qualification passed: The isolated staging backend and Worker credential currency are verified in a later read-only qualification. All thirteen selected function boots, both role-token API checks and the closed gift route passed; source, data volumes and unrelated services were preserved. The new Worker version has the same code and twenty-three binding definitions; its only settings difference is the provider-generated trigger annotation. The earlier outer operation failure is retained. Frontend activation and full release acceptance remain pending. Observed raw HostConfig equality after start was true. This observed equality is distinct from the earlier pre-start default normalization and does not rewrite the failed operation.

The earlier rendered review covered 350 originals (329 public and 21 private comparisons); the mobile owner passed 215 cases. Those proofs retain their historical candidate identities. Current source integration requires a new final source, normal build and fresh required captures. The last recovery proof and intervening M3 rollback-unknown failure remain separate historical records. No Worker code change is inferred from this credential operation.

Native/provider, full exact-source/hosted verification, production and full closeout acceptance remain open. Existing production holds and account-creation restrictions remain in force. The previously verified Desk content publication is distinct from the full application release.

## S418 scoped backend boundary verification — 2026-12-01

Scoped isolated backend acceptance now passed: thirteen source-bound worker boots, both direct/public checkout closures, twelve missing/malformed authorization denials and four signature/algorithm/expiry probes. Existing resources and temporary-file cleanup were verified. This does not establish native-user, provider or production-executable equivalence; stored staging role credentials remain expired and require a bounded currency refresh.

Last reviewed: 2026-12-01 (S418 partial record)
Overall status: yellow — E4 source/main verified; hosted visual comparison and current staging remain unaccepted.

## S418 partial delivery record — 2026-12-01

Source 3a9660c55294 has a successful normal build, preserved mobile evidence and current rendered reviews. At 3a9660c55294, the primary browser E2E job passed; the required E2E workflow failed compliance step239. Lighthouse candidate and staging checks both passed, as did both accessibility checks. This does not establish a complete current source or release pass: local full565 failed on private-gallery discovery; the galleries were preserved outside the product tree and focused CSP checks then passed. Hosted compliance failed the missing S418 closeout boundary; its public-intelligence check passed.

The current stage gateway separately passed qualification, while its earlier failed transition remains preserved and full old-configuration equality remains false. The latest selected13 diagnostic reached all thirteen direct function probes and confirmed ordinary checkout is closed. The gift-checkout request was rejected before reaching its function, so selected13 acceptance remains pending. This attempt stopped before route activation and closed its owned runtime and temporary resources. Earlier failed attempts and their exact routing restoration remain historical evidence, not a claim that the latest attempt activated or rolled back routes. Authentication remains enforced. Final verification after this record is unmeasured. No native/provider, production release or full closeout success is claimed. The admitted new-profile pair remains subject to the no-new-accounts instruction. Marketing access, Desk cloud inference repair and the recorded production-scope hold remain open. The Desk keeps Brevo; Envolt remains design-only.

Last reviewed: 2026-11-22 (S417 recovered partial closeout)
Overall status: yellow — S417 partial record recovered; full release acceptance pending.

## S417 recovered truth boundary

Recovered S417 record from committed main and its authoritative handoff. Security/compliance and legal changes are committed; the handoff records consent scripts and served-folder pruning live, while the Worker untrusted-content rule and profile age screen remain unpromoted. Historical source and hosted checks cover their named candidates only. Real affected account journeys, full current staging parity and production promotion remain unfinished. This recovery closes the record as partial; it does not declare the prior beta plan or this new arc complete. Fresh recovery doctor exits 0 with blockingFailing 0. No current full-suite or production acceptance is inferred.

<!-- S412-full-local-source-verified -->
## S412 QA checkpoint — local proof verified, release incomplete

Full local source passed549/549 from step1 with native exit0, fingerprint 9278188650a7456e212ea769, plan 42a65dc546d8a359e4d6f17f; docs/S412_current-source-verified.json. The earlier step24 failure and unchanged-budget repair remain recorded. All14 fresh homepage originals across7themes and desktop/mobile were directly reviewed; scoped checks and receipt ordering pass. Prior112-frame receipt bytes remain archived. Static staging4090-file deployment and public/critical code readback pass at core f90c160227935caaf359828091e3749a17487c80e975aeb89d4455f749ffe87c, receipt a14409ff96ae324a679755f3, chronology215.

This is a QA checkpoint, not a full closeout or production release. Reference-image trust/review and real isolated member/approved-investor acceptance remain pending. Existing push/deployment authorization persists. Continue the bound S412 audit; never start a new arc merely on continuation. Prior939 remains historical. See Git history for the publication commit; no main/production promotion is claimed.

<!-- S412-verified-code-checkpoint -->
## S412 — verified code; release acceptance pending

Recorded 2026-11-08T16:21:51.638Z. The fresh S412 audit and implementation are bound to the current native invocation. Capture provenance repairs passed20 focused tests and independent round-two review; the neutral Oracle catalog context passed8 offline actual-payload checks and independent review. Test wiring includes both regular unit and549-step build-check commands. Details and limitations: docs/S412_implementation-verification.json. These are local code results; full current source, refreshed visual evidence and release acceptance are not inferred.

The exact image-artifact decision and three Linux reference reviews/comparisons remain pending. Isolated account staging still needs actual registered target/intake and artifact trust; no member or approved-investor journey is claimed. Existing push/deployment authorization persists. Main, production, full closeout and native completion remain pending. Prior939 is historical; no new score or release credit is awarded.

<!-- S411-partial-recovery-boundary-2026-11-08 -->
## S411 partial recovery boundary — release remains pending

Recorded 2026-11-08T15:35:56.285Z. This is an honest partial recovery checkpoint at the existing isolated-account dependency, not a successful release or full closeout. Local verification receipts retain their actual timestamps, source fingerprints and scopes; this note does not rebind them. The failed closeout autopilot, executed CI failures, flaky observations and unresolved visual cause remain preserved. Diagnostic observations: comparison: 42494681623, completed, failure; provisional-generation: 42494683475, completed, success. Generation output remains provisional and is not accepted baseline evidence.

Follow context/DECISIONS.md:1215 and1251 and SESSION_PROTOCOL §3.0: checkpoint the recovered S411 record, then run this native invocation's genuine full startup and fresh audit; carry pending visual repair, exact candidate checks, isolated member/approved-investor journeys and authorized production acceptance into that arc. Successful production promotion is not a prerequisite for fresh startup. Existing push/deployment authorization persists; isolation and affected authenticated acceptance remain required before promotion.

Native invocation 01a1b213-67c9-7af0-9148-611b5d9cbc66, created 1793988988, still requires its own full start/audit/implementation/closeout. Inspect native identity and run the binding helper before triage; start-new-arc requires a new monotonic startup lock before --apply. Do not use --restart for an unbound invocation. This record neither changes the lock nor binds/completes the goal. Prior939/1000 and its categories remain historical and unchanged; no new score, release velocity or full-closeout credit is awarded.

<!-- S411-diagnostic-checkpoint-2026-11-08 -->
## S411 diagnostic checkpoint — visual failures unresolved

Recorded 2026-11-08T15:11:49.230Z. Local full source passed549/549 fromstep1 with exit0 and fingerprint 4b4ba001f08ef6e4cd867ca0; docs/S411_scene-diagnostics-source-1108.json. This checkpoint adds optional, default-off, loopback-only scene/native-screenshot diagnostics. Existing candidate selection, readiness, screenshot options and1.5% tolerance remain unchanged; all75 bound UI source bytes and runtime root 87fd6f57753cd81ec6d1e842c937889ee3ed9ffc0b4596ae611f8925e149d499 remain unchanged. No baseline or application change is claimed.

At prior QA304b7af4a4, required E2E42485293279 failed:725passed,56guardedskips,1flaky,3visual failures. Compliance passed. Isolated visual control42488235027 also failed:65passed,2flaky,3failed; its42geometry checks passed. The isolation hypothesis was not adopted. Lighthouse42485293272 passed27local audits. Candidate accessibility passed20 with3authenticated skips; its supplementary production audit actually exited1 for6meta-refresh violations, with WAF involvement unconfirmed. These observations are preserved, not waived.

Next: collect paired diagnostic comparison/provisional-generation evidence at one exact source before selecting a correction. Generated images stay provisional. Main, production, positive isolated member/investor journeys, recovery closeout and this native invocation's fresh full arc remain pending. Existing deployment authorization persists. S411 lock and prior939score remain; no native completion or new session binding. Raw admission receipts remain private; public selector normalization is explicit, and Git history was not rewritten.

<!-- S411-current-verified-checkpoint-2026-11-08 -->
## S411 QA checkpoint — release acceptance pending

Recorded 2026-11-08T13:20:56.311Z. The complete native source run passed549/549 from step1, exit0, source fingerprint 57f82337699976d08f358e56; see docs/S411_current-source-verified-1108.json. Frozen runtime root 87fd6f57753cd81ec6d1e842c937889ee3ed9ffc0b4596ae611f8925e149d499 has build identity a5c44a6a03b14ff4bedea24269dc2e3a064b2bd3; a source publication commit is a separate identity. Static staging receipt e87922e1b168c9d19f7a3a08 verifies4090 regular files and chronology depth214; public manifest/receipt readback plus all20 reachability checks passed. Anonymous staging browser checks passed6/6 with0held/skipped/failed/flaky. Two non-core status feeds were regenerated after deployment; the critical artifact root stayed unchanged.

Current local header proof is112 newly captured and directly reviewed originals across7themes, zero scoped findings; source/candidate stayed stable. Native mobile215/215 passed,0P0/P1,133P2 diagnostics retained, automated-only. Reviewed reference baselines comprise70Windows and70Linux originals; Linux preserves an inherited P2 decorative capsule edge issue. The parser-only determined quoted-question repair passes96self-tests, the actual corpus and14independent boundary probes; UI and article bytes were unchanged. Failed runs and old532/112/215 receipts retain their actual historical scope.

QA publication and all3 exact-commit required workflows follow this checkpoint; no main promotion or production deployment is claimed. Isolated staging provisioning/artifact prerequisites and affected positive member/approved-investor journeys remain pending. The founder is available for both native journeys once isolation is verified. Existing push/deployment authorization persists. No new permission for the same promotion is needed.

Native goal01a1b213-67c9-7af0-9148-611b5d9cbc66, created1793988988, still requires its full fresh startup/audit/implementation/closeout after S411 recovery. No new session has been bound, lock cleared, score awarded or goal completion claimed. Current939/1000 is the prior score.

<!-- S411-release-recovery-progress-2026-11-08 -->
## S411 release recovery — 2026-11-08, acceptance in progress

Founder renewed push and deployment authorization. QA source dfb3a4f2345f1928c227c61d39a966b4155f97c3 is remotely verified; no main promotion or production deployment is claimed. Current runtime root fc3ad58b984f3b4171269555d903096d726547358de0f0cd2d7b3792a9243551 was built with candidate identity a5c44a6a03b14ff4bedea24269dc2e3a064b2bd3; source commit and artifact build identity are distinct.

The current static staging deployment passed public artifact readback and all20 reachability checks:12 private-path denials and8 public successes. Verified receipt f58a466345c546f964153690 covers4090 regular files; chronology depth213. Archive packaging uses the positive public served-surface inventory. This proves static staging, not isolated backend or authenticated behavior.

Current local UI acceptance:43 header/contrast checks,112 directly reviewed header/picker originals across all7 themes, and70 native Windows snapshots all directly reviewed with0 concrete findings. The70 reviewed Windows originals were accepted;67 differ from prior baselines. Linux run42476258466 passed42 geometry checks and68 snapshots, with2 member-portal test-contract failures before capture; no complete70-frame acceptance was inferred. The portal absence assertion is corrected; exact-QA Linux run42477531084 is pending. The full549-step source attempt stopped at170 because prior visual/mobile receipts no longer matched the changed header. Earlier549/532/215 proofs remain historical, not current-candidate acceptance.

Remaining release work: fresh mobile/desktop audit, current full-source proof, reviewed complete Linux baselines, all3 exact-candidate required workflows, isolated staging account configuration and real affected member/approved-investor journeys, authorized main/production/readback, then full recovery closeout. The founder can perform both native journeys when isolation is verified. Required staging provisioning/artifact prerequisites remain unresolved; generic deployment authorization does not silently change artifact trust policy. No sign-in invitation is issued while staging uses production data defaults.

The native invocation01a1b213-67c9-7af0-9148-611b5d9cbc66 created1793988988 still requires its full new startup/audit/implementation/closeout after S411 recovery. No new session has been bound, no lock cleared and no native completion claimed. SIL939 remains the prior score; this progress checkpoint awards no new score or release credit.

<!-- S411-local-recovery-closeout -->
## S411 current recovery truth — 2026-11-06

S411 local recovery is verified: complete native source549/549 from step1, canonical runtime build26/26, mobile215/215 with zeroP0/P1, and532 reviewed public captures (372 direct current inspections;160 exact prior-pixel carries). The current artifact root is 9393bf84460da06a72b1b81df2af5ed1ea4bdb2aab60b67a8a4dea09dfb3023d. Earlier failed attempts and historical742 captures remain preserved; older Windows70 comparisons are historical. See docs/RELEASE_S411.json.

Overall status: yellow — S411 local recovery verified; release pending.

Source receipt 530a10d5d5ed80a02b9db5ee is complete from step1 and validates against current source; separate partial attempts are not combined. Current visual evidence is532 declared public captures, not historical742 or full private/provider acceptance. The prior Windows70 subject remains historical. Old release flags are preserved under an explicit historical envelope.

CANON-019 discovery was repeated: dedicated website data-admin slot missing; management credential present and actual read/SQL/function probes succeeded. Existing-branch GET returned200 with no branches. These observations do not establish an isolated account runtime and do not prove all agent paths exhausted. The staging vhost is reachable; current deployment/account acceptance remains pending. Founder can perform both real journeys after readiness. No publication, production, trust bypass or live business-role mutation is claimed. The full new native arc is still required after recovery.

<!-- S411-recovery-records -->
## S411 recovery — 2026-11-06

S411 recovery preserves the session-boundary repair, drawer visibility fix and explicit discussion initialization. Focused recovery regressions passed19/19 with no skips. Canonical integration and release acceptance remain in progress; historical source549/mobile215/visual742 evidence does not prove the integrated candidate. See docs/S411_recovery-2026-11-06.json and docs/S411_recovery-focused-tests.json.

Fetched divergence was137 published-only versus17 local-only commits. Supabase probe is partial: configured data-admin key project mismatch, management/SQL/function authority ready. Dedicated website data-admin capability missing. No completed provider journey observed in previous24-hour receipts. These are observed limitations, not proof that all agent-side recovery paths are exhausted.

<!-- S410-closeout-writeback -->
## S410 current truth — combined release pending

Overall status: yellow — S410 local implementation verified; combined release pending.

Three selected verification repairs are locally accepted: deterministic early-reaction ordering, bounded guarded Windows fixture cleanup, and startup source/release evidence. Browser17/17,31 evidence-kernel cases and independent review pass. Combined release acceptance remains pending; historical source548/mobile215/visual406 do not prove the merged candidate.

Failed source129/549 is preserved exactly in docs/S409_source-recovery-attempt4.json. Current full build/postbuild passed. Fresh mobile215 passed with its owned preview closed; visual406 has392 retained unchanged primary frames plus14 freshly inspected full-Desk primary frames and14 historical before frames. Exact scoped continuity and native source/candidate/PNG validation are recorded in docs/S410_mobile-acceptance.json and docs/visual-qa/S410-postbuild-source-continuity.json. Complete source549 and the release remain pending. Latest actual published Desk edition is November3, preserved from origin. Native timing/lifecycle limitations are recorded without green overrides in docs/S410_implementation.json. The new native goal01a1a424-fcbc-7f91-9461-d697bb287c76 owns fresh S410, begun2026-11-04T04:15:49.861Z. S409 partial recovery checkpoint e6535f0b76 is distinct. New audit: docs/AUDIT_2026-11-04.json; implementation: docs/S410_implementation.json; combined release: docs/RELEASE_S410.json. Current main integration c5799e9513 preserves upstream November3 Desk content; stash3997c53d82a07dec0441caaf1c5254aafcd83dec remains retained. Real member/investor journeys remain unverified, and existing authorization does not substitute for functional proof.

<!-- S409-partial-recovery-2026-11-04 -->
## S409 recovery truth — 2026-11-04

Session409 is already spent in SIL/history; release completion is unproven. The current complete-source attempt failed129 after128passes, with original evidence in docs/S409_source-recovery-attempt4.json. Local mobile215 and aggregate reviewed visual406 are verified; positive account journeys and final staging/main/production/readback are pending. New native goal01a1a424-fcbc-7f91-9461-d697bb287c76 still requires a fresh arc. No old completion or fingerprint is borrowed.

<!-- S409-writeback -->
## S409 — two live journey defects reproduced

A real share-to-contact draft was discarded; three immediate real reaction clicks produced three inserts. Both now have browser regressions and independent review. Full release evidence remains separately pending in docs/RELEASE_S409.json. Context usage is unmeasured. Startup Canon suggestion timed out once then completed explicitly; zero ABSOLUTE conformance gaps. The IGNIS delegation shim resolved the foreign control-plane subject; its attempted process was stopped and no local refresh is claimed from it. Existing identity/provider, private-fixture and field-outcome limits remain.

<!-- S408-release-acceptance -->
## Verified truth posture — S408

Five S408 outcomes are verified: safe build-check help, merge-closeout observation, complete privacy inventory, readable archive sharing/live previews, and bounded complete Git capture. Candidate 0105e4646789 passed two complete548-step native runs, mobile215/215,84 inspected before/after page-component images across seven themes, staging11/11 and exact hosted workflows3/3. Normal full Pages production run41572219005 is verified by provider identity and three build stamps. Complete Pages-origin readback checked3824: 3814 identical,10 configured redirects,0 differences/unread. Live OG Workere4b3070a-1090-49aa-b99d-d7ef44f6c192 passed16exact GET/8HEAD reads. All five publishers are restored; uptime stayed active. SIL939/1000 (product1/protocol4).

Complete raw resource parity is against the Pages origin. Apex HTML adds the documented Cloudflare JSD bootstrap; a pinned source template, actual response Ray/CSP nonce and fresh timestamp are verified separately before requiring exact authored bytes. No security policy was changed. Existing identity/provider gaps, historical optional visual limitations and unmeasured field-vitals/user outcomes remain separate. Anonymous guards do not prove positive private-data authentication. No further product work is selected; CDR is unchanged.

<!-- S407-release-acceptance -->
## Current truth posture — S407 — 2026-10-30

Overall status: yellow — requested release verified; existing identity/provider and field-vitals limitations remain separate.

S407 is complete. The browser-contract and editorial-checker outcomes are released. Full application e4234a241941 passed native source548/548, staging11/11, exact hosted workflows3/3, normal full production and complete served readback. Final content overlay 81654c0ae423 carries 31 explicitly staged paths, including launch-age240→241 and the Desk caption today→yesterday required by the new observation date. Fresh source548/548, mobile215/215, four launch-age checks and28 inspected desktop/mobile theme captures across both generated date displays passed for that closing snapshot. Final complete Pages-origin served readback checked3714: 3704 byte-identical, 10 configured redirects, zero differences/unread. Both selected L2 outcomes remain the only shipped outcomes: one product and one protocol improvement. SIL remains939/1000.

Seven existing private-fixture browser cases remain skipped; historical optional visual failures are unclassified. Anonymous access-wall checks do not prove positive authenticated private-data access. Individual lab Performance92 production/82 staging is not field-vitals or growth evidence. No further product work is selected. CDR unchanged: no new founder creative direction.

---

<!-- S406-explicit-closeout-current-truth -->
# Current truth posture

Last reviewed: 2026-10-29 (S406 explicit closeout)
Overall status: yellow — explicit S406 full application plus closing metadata and complete served parity verified; main publication independently checked in docs/CLOSEOUT_S406_2026-10-29.json. Optional E2E diagnostics, identity/provider and field-vitals limitations remain separate.

Earlier observations below retain their original dates and scope.

---

<!-- S406-final-release-acceptance -->
## S406 final release acceptance — 2026-10-29

S406 released six selected outcomes at 94fe9ea36566d4ba63fb78fb9b61ae3dda5e6c74: diagnostic-help safety, canonical Open Graph inventory freshness, current member return/release information, decision-ready investor workspace, purpose-led developer feeds/contracts, and factual reader updates. Returning-browser cache delivery is covered by five content-addressed portal assets and the real persistent-browser proof. Current behavior20/20 plus message46/46, mobile215/215 and392 reviewed desktop/mobile captures across seven themes passed. Two complete548-command native passes are preserved at source execution HEAD 542905dfea3ac7ce7a644429c161beabd0e18092, fingerprint 390c624684008bd329af693a; those historical source measurements are never rebound to closing metadata. Staging11/11, exact hosted3/3, normal full production run40840096846, provider/three stamps,64 exact asset reads, 16 served HTML checks with 26 portal references, six existing apex access guards, and two configured journal redirects passed. These anonymous checks do not prove positive private-data access. Complete all-served readback3668/3668: 3658 byte-identical and10 verified redirects,0 differences/0 unread. Both passive factual briefing rows were published and all5 held GitHub publishers restored to their original states. No email, notification, financial forecast, price, entitlement or authentication change is claimed. No measured growth, conversion, field-performance or token-cost uplift is claimed. Existing identity/provider and field-vitals limits remain separate.

Closing records were published at b0e4d7f2082461a82a1d8638b455690e85f9c83b. The final deployed artifact is the accepted full application baseline plus the explicit 25-file staged metadata overlay. Complete final served comparison passed 3,668 resources with zero differences or unread files; docs/S406_metadata-overlay.json and docs/S406_final-served-parity.json preserve its exact scope. Native goal completion follows the final push reachability check.

Evidence: docs/RELEASE_S406.json; docs/S406_full-source-acceptance.json; docs/S406_hosted-candidate.json; docs/S406_production-identity.json; docs/S406_served-parity.json; docs/S406_publisher-window.json. Private database row identifiers/readback stay in ignored storage.

---

Earlier audit entries below retain their original observation scope.

<!-- S405-closeout-writeback -->
## S405 — 2026-10-27 — known-text manifest scope

Legacy text proof is not manifest-complete: public portfolio/audits JSON is omitted by historical exclusions. New served-text explicitly uses committed manifest membership and known-text types; all-served remains required for complete static production readback. Focused HTTP/CLI cases4/4 and native self-tests19/19 passed; independent review approved with zero findings. Full source, current staging, exact hosted checks and full production readback remain pending in docs/RELEASE_S405.json.

<!-- S404-closeout-writeback -->
## S404 — 2026-10-26 — explicit readback scope

Text parity remains explicitly text-scoped. The new all-served CLI covers the candidate positive deployment manifest including binary assets and kept proof resources, excluding only Pages configuration and deployed-SHA stamp. Exact HTTP comparisons must establish release parity; successful publisher workflows alone do not. Native release acceptance is unproven until docs/RELEASE_S404.json is complete. Existing identity/provider and field-vitals gaps remain separate.

<!-- S402-closeout-writeback -->
## Session 402 — 2026-10-24 — current route status accuracy

Recovered and unobserved route states now have null current onset bounds and zero degradation duration. Coarse evidence cannot backdate a recurrence across recovery. RUM POST samples remain labelled corroboration and do not establish the OPTIONS route contract. Historical incidents and recovery records are preserved. Focused 55/55; full implementation source 547/547; hosted 3/3; staging ceremony 11/11; normal full production 1f5e24f9029bd0c9b5e4973cf4148cc1474455ad; complete canonical served-text readback 1150 paths (1140 identical, 10 verified redirects, zero differences/unread). Evidence: docs/RELEASE_S402.json.

Decision archive is raw byte-exact to 99852b7c6d:context/DECISIONS.md (257073 bytes; SHA-256 13f61e652175a1f41f1eb1044527f62fb238d2d8b3cb1ffd1bf01a0cfa968271). The historical working-tree preimage was 257080 bytes with seven CRLF differences; that preimage is text-equivalent after newline normalization and is not claimed as raw-equal to the archive. All complete decision sections remain preserved.

SIL archive context/archive/SIL_S1-S401.md is raw byte-exact to the original committed ledger (306672 bytes; SHA-256 0ca6d0f65fc88c706ba3e4fcc5132dbfc94b29e94e3abcb3bf6e2b21407ff33c). The complete Rolling Status and recent complete sections remain in the hot file; the SIL cap is 300 KiB. Evidence: docs/S402_sil-rotation.json.

Waves1–3 complete. Wave4: all ten writeback surfaces, independent review round2, recipient-owned intelligence refresh and two complete547/547 closeout runs are verified. Ark impact cargo01K5O3SKF8ED13B997EA4D6FE0 was sent (recipient application is not claimed). Normal closing publication preserves scheduled uptime updates; native completion requires final remote reachability of this record. Evidence: docs/S402_closeout-acceptance.json. Accepted production1f5e24f902 remains distinct from later closing snapshots.

Limitations:
- Strict premises preceded behavior edits; planning-artifact timing classifier remains nonpassing.
- Existing identity/provider, field-vitals and account-capacity holds remain separate.
- No measured field-performance, conversion or availability gain is claimed.
- Served parity measures complete tracked served text at the canonical origin, not all binary assets or raw edge-transformed apex bytes.
- S402 original failed source attempts and prior failed staging observations remain retained.
- Lighthouse attempt1 failed the article0.90 floor at0.88; unchanged-candidate attempt2 passed at0.92. Both actual attempts are retained; no performance improvement or threshold change is claimed.
- Staging proof source remains2e1e075b; final tag1f5e24f902 has unchanged deployed runtime code, all68 critical leaves match staging with existing nonce normalisation for6HTML responses, and one disclosed validation-only house-style exception.
- Raw apex byte parity is outside the edge-transformed HTML model; canonical-origin served-text parity has its stated scope.
- Strict premises preceded behavior edits; the planning-artifact timing classifier remains nonpassing.
- Final remote reachability is checked after normal closing publication; earlier pending checkpoints remain historical.

CDR reviewed — no new creative direction. SIL939/1000 unchanged; velocity1.


## Session 401 — 2026-10-24 source and release evidence

S401 archive admission is implemented in both staging producers: exact unique regular-member inventory, source path/type checks and complete gzip CRC validation before upload. Focused actual-tar fixtures10/10; full/content deployer self-tests18/18 and27/27. Real staging13934files, inventory digest and SSH byte readback verified; ceremony11/11. Complete implementation source547/547, mobile215/215 and14 reviewed homepage captures across seven themes/two viewports. Exact hosted3/3 and normal full production 7348fc96f556d3223988eee1aa0b27a8678db483 (Pages run40066222368) accepted through actual deploy-step success, provider identity, canonical-origin whole-text parity and apex live behavior. Evidence: docs/RELEASE_S401.json.

Inventory proof does not establish frozen per-member source-byte equality. Strict premises passed before behavior edits; planning-artifact timing classifier remains nonpassing. Existing identity/provider, field-vitals and account-capacity holds remain separate. Post-deploy Sparked QA entitlement and simulated origin-outage browser cases fail identically on the prior immutable deployment with unchanged code; neither is counted as a passing journey. Homepage, service-worker install/precache and Eternal positive-path cases passed. No measured field-performance, conversion or availability gain is claimed. Raw apex byte parity remains outside the edge-transformed HTML model.

Current closeout metadata is a separate publication scope from implementation-source receipt f32f576d182820ff6102247b. Never rebind that547-check fingerprint across metadata edits.


## S400 addendum — 2026-10-24: recovered closing observation updates through 35e5d5f181. Five post-closeout commits reconcile heartbeat/status projections, cadence wording and UTC day counters. Production remains the independently accepted 06d632056f candidate; later main observations were not redeployed. No new behavior, score or acceptance claim is introduced. Recovery is separate from the fresh S401 arc.

## S400 — selected outcomes fully deployed andverified

Both selected outcomes are fully deployed at 06d632056f (tag release-s400-06d632056f), normal Pages run40043209707, production deployment9226ae4d-c13a-467e-85f1-02924336f352. Exact hosted3/3 passed; Lighthouse neededone unchanged-candidate retry,retaining the first failure. Staging13911files and11/11ceremony passed. Current complete source547/547,receipt23971be3a92d66332bea44e6,fingerprintd559e6eea96360ef32fe1aa0 is accepted. Canonical producer readback covers1143files:1133byte-identical and10verified redirects,zero differences/unread. Both public build stamps match. Live production23/23browser checks andfourviewed light/dark desktop/mobile captures pass.

Reference49self-tests and16actual Chromium differential cases pass; current340pages/31806references resolve. Original238public browser checks,112persona and28disclosure manual images remain separately scoped. Current16contrast cases meetAA; original6.04:1minimum sample is historical. Linux archivalfixtures12/12zero skips andbothdeploy self-tests18/18,27/27 pass.

Raw apex byte audit remains explicitly unverified becauseedge-transformed HTML andruntime redirects exceed the static artifact model; no raw apex parity claim is made. The producer-origin comparison andlive apex behavior are independently passing. Premise timing classifier remains nonpassing; strict premise checks passed before behavior edits. Existing identity,field-vitals andcapacity holds remain separate. No measured conversion,field-performance oravailability gain is claimed. Evidence:docs/RELEASE_S400.json.

## S399 — 2026-10-23 — selected outcomes and full release verified

Closing release 59f1f49d36 (full Pages run39930730781) is verified: exact required3/3, production5/5, both producer stamps,1137 served files with0 differ/unread. Canonical closeout and four session waves are complete. Evidence: docs/RELEASE_S399.json.

Spark now yields around reading text while preserving header recall, preferences and control clearance. The local reference gate checks every responsive HTML image candidate, all supported href/src/srcset/imagesrcset attributes on each tag and encoded attribute values.

Full production 066a768716 (run 39907784576); exact-candidate required checks 3/3; historical implementation build:check 547/547 plus two fresh closeout-tree 547/547 passes after the Spark test repair, mobile 215/215, clearance 5/5 and full Spark contract 24/24 on local and staging, 28 reviewed theme/viewport/state captures, staging ceremony 11/11 and whole served-text tree-current readback. Evidence: docs/RELEASE_S399.json.

Original premise timing classification is not relabelled passing. Baseline replay, archive preservation and actual acceptance are separate records. Existing identity, field-evidence and account-capacity holds remain distinct. No measured conversion, field performance or availability gain is claimed.

## S397 — selected outcomes and full production verified

S397 repairs origin-confirmed offline recovery and failed public navigation through the current declared precache. The fallback uses cached recovery handlers and the existing saved-theme controller. Both selected L2 outcomes are verified and fully deployed in normal production release 63641742e50c6b61a8e041663966f9852748bfbf.

Evidence: complete local547/547 and hosted547/547; fresh mobile215/215;56 reviewed captures across seven themes/two viewports/four states; fresh staging ceremony11/11; provider and both build stamps; full1133-path served sweep (1123 identical,10 redirects,0 differ/unread);34 focused comparisons (33 raw exact,1 narrowly normalized apex HTML);153 news pages/1675 assets exact; edge2/2 andfeeds101/101. docs/RELEASE_S397.json records the local normal-lane transport and retained hosted failures/cancellation.

Overall status remains yellow for existing identity/field-evidence holds. Original timing verifier remains nonpassing; passing strict2/2 premises and admission preceded behavior edits. Context usage remains unmeasured.

## S395 — complete scoped release and closing publication verified

Overall status: yellow — S406 implementation verified; full release pending in docs/RELEASE_S406.json; independent identity/field-vitals holds retained.

S395 complete: one selected served-text coverage outcome is verified and released. Productc931cc736f70b524509378c1e35e1a69e8b3927d (run39650067973) and closing14466ce38c0c0e6e1b33c6c6816a086e7b6e9085 (run39678958995) each passed their own complete nonempty served-text sweep, exact hosted checks/provider identity/full-normal steps/both build stamps,65 product critical leaves and66 closing critical leaves on Pages/apex,12 incoming image variants per origin and source-bound shell readback. Closing source passed actual545/545 and current staging11/11. This is fresh whole-text closing evidence, not a baseline-plus-delta substitute. Binary scope remains12 incoming variants, and apex critical transport normalization remains narrowly declared. Original timing failure, absent original instrumentation, retired failed candidates and actual performance-attempt history remain retained. SIL935/1000 and velocity1 are unchanged; two future SIL rows remain unselected.

No measured conversion/performance gain or all-binary coverage is claimed. Final requirement audit and native acknowledgment remain separate from this release receipt.

## S394 — verified scoped product release

Overall status: yellow — public product release verified; existing identity and field-vitals holds unchanged.

S394 shell parity requires HTTP success and a nonempty expected shell, with complete CLI admission before IO. CLI 2/2, self-test 14/14 and independent review pass. Two complete 545/545 runs, mobile 215/215 and staging ceremony 11/11 pass. Normal full Pages release a6752c927e4566240763f040b6bfc75b9b75f592 (run 39535687085) is verified by provider identity, both public build stamps and tree-current served-byte comparison. Original premise timing remains nonpassing; existing identity and field-vitals holds remain unchanged. No measured conversion or performance gain is claimed.

No prior-session acceptance is borrowed. Closing status publication is tracked in docs/RELEASE_S394.json.

## S393 — verified full product release, 2026-10-20

Overall status: yellow — scoped public product release verified; existing identity holds unchanged.

S393 validates canonical rank-report timestamps, schema/counts and provider rows before publication, preserving the prior report on invalid provider data. Generated leaderboard shells load the actual shared theme controller after the body exists; capture contexts isolate all seven themes and reject false observed-theme receipts. Normal full Pages release c0488e184ff5839a09aabe11447e6c8ab28d90e3 (run39501117343) is verified: 1108/1118 served-text candidates identical,10 configured redirects, zero differences/missing/unread;65 nonstamp critical leaves and6 origin artifacts match. All6 S147 canonical301 redirects remain. Local545/545 passed twice; required exact-candidate E2E, Lighthouse and accessibility pass; mobile215/215 and84 inspected captures pass. Original premise timing remains nonpassing,7 REST deferrals and the disjoint identity holds remain unchanged. No provider restart or measured performance gain is claimed.

The provider recovered without a restart. The complete site build and actual26-step postbuild passed;125 live REST queries passed with7 explicit existing deferrals. See docs/RELEASE_S393.json for exact source, deployment and closing-publication evidence.

## S392 — partial release record (2026-10-20)

Overall status: yellow — source outcomes verified, release unaccepted.

Two operator-input boundaries are implemented and independently reviewed. Both complete545-step validation runs passed; the second verifies regenerated test-signal outputs. The real local mobile audit passed215/215 with zero P0/P1. Local checkpoint commits c6c9d8ff9a and a4a0a4520d are recorded. The full site build failed at Supabase rank-climbers; provider database/REST/auth remain UNHEALTHY. One guarded restart awaits explicit approval; none performed. No S392 push, current staging acceptance or production deployment is claimed.

Original failed receipts remain in ignored verification logs. Historical S391 full545/545 and S390 production evidence cannot satisfy this goal. IGNIS touched-score shim resolves the control plane; only a dry-run was used and no foreign score is borrowed. CDR unchanged; no new creative direction.

## S391 — current acceptance evidence (2026-10-20)

Overall status: yellow — local acceptance complete, live release held.

Six operational CLI guards and the weekly read-only REST canary are implemented. The canary previously passed hosted125/7. The bounded Spark collision repair removes offscreen forced layouts;42 browser tests,215 mobile probes,28 reviewed visual captures and the complete545/545 suite pass. Full staging payload12183 files is verified at source ca9cba1d10ba7a057f94491e. Current Supabase database/REST/auth are UNHEALTHY; all125 live queries fail and staging ceremony rejects10/11 on504/CORS. One restart awaits approval; none performed. Production remains ceeeb2de9f. Premise timing remains nonpassing; existing identity holds remain unaccepted. Evidence: docs/RELEASE_S391.json.

Earlier healthy provider observations are historical; they do not describe the current outage. Receipt 0b8668eb3491ff08b5f522b3 proves the full local suite; diagnostics beginning after step1 never substitute for it. Native goal01a157cd-72fc-7c72-88e1-90d3e0c93ba9 remains bound to S391. Resume this arc and its release verification; do not start another arc or mark native completion.

## S387 — 2026-10-18 — report storage and release truth

TT intake no longer depends on auth KV. Staging R2 report round trip and unchanged Obelisk redirect are observed. Both buckets are private with 30-day prefix retention. Independent review passed after fixing malformed HTTP-200 XML being treated as complete evidence. Source implementation is distinct from full deployment; acceptance is exclusively docs/RELEASE_S387.json. Other KV writers, existing identity holds, the unit TODO and unmeasured field-vitals remain visible.


### S378 production acceptance — 2026-10-13T22:52:51.834Z

Own-invocation release accepted; docs/RELEASE_S378.json binds exact source, actual deploy steps and served proofs. Staging receipt intent6633 differs from actual candidate57ca: independent Git/served hashes establish the relationship. Primary raw HTML differs due to narrowly verified provider transport; no raw-primary tree-current or positive held-identity acceptance is claimed. Canonical closeout/closing publication still pending.

### S378 — 2026-10-13

Fresh goal bound to S378; native completion unproven until new release evidence. Initial startup brief used a stale previous-session context estimate; live meter is UNMEASURED, not 98% used. CANON checks: no absolute gaps; existing identity hold and two terminology findings remain explicit. Local feature proofs pass; production rollout remains pending. Existing external maintenance warnings are not website failures.

### S377 truth reconciliation — 2026-10-13

Homepage Recent Ships previously remained empty because its listener was registered after DOMContentLoaded; the repaired initializer now renders three cards in six production browser/width cases. Local and remote receipts distinguish prior candidate evidence, explicit identity holds and current production byte parity. Candidate 6633fe0d22; required E2E 38352394138, Lighthouse 38352394170, accessibility 38352394172; production run 38355129571, served 6633fe0d22. Production feature probe 6/6; immutable production deployment parity 1052/1062 identical, zero differing, 10 declared redirects; primary-domain HTML: 280 exact site bodies after declared Cloudflare transport, 14 declared redirects and nine held identity routes. Exact receipts: docs/RELEASE_S377.json. Conversion/field performance improvements remain unmeasured; no identity acceptance claim.

### S376 truth reconciliation — 2026-10-12

One published definition was wrong and is corrected. The reader-signal feed said it counted reactions on a story "or on its generated illustration"; reactions sent from an image panel were never read. They are now read and listed under `panels`, apart from the story total, and the definition says which reactions are stored where. All 248 panels are below the five-signal floor, so the feed publishes no image total yet. One recorded cause was wrong: S375 attributed seven WebKit test failures to a tap arriving before a parked script. Measured this session, the cause was a late-rendered section changing height in a browser without scroll anchoring.

### S375 truth reconciliation — 2026-10-12

No source of truth changed. One public contract gained a field: Desk feed stories with a cartoon now carry `_vaultspark.satire_reaction_key`. Cartoon reactions are collected from this release on, and no public summary reports them yet, so no surface claims a cartoon reaction total.

### S374 truth reconciliation — 2026-10-11

Two generated statements disagreed with their sources. `context/CANON_ADOPTION.md` says the CANON-054 and CANON-055 checkers passed; both exit 1 (reported upstream, D-S374.4). The CANON-054 checker says the site has no stats page; the page was moved to `/evidence/#numbers` on purpose (D-S374.2). Session identity agreed on every surface: S373 closed, this is S374. The pushed commit be218812c8 passed Lighthouse first time (homepage 0.81 to 0.98, article 0.98 to 0.99); the next commit failed once on the article (0.88 against 0.90) and passed on re-run, so the check is improved and not stable; the task is reopened. "Deployed" is stated from served bytes: tree-current at 8b29b2f6c1, 0 differing files.

### S373 truth reconciliation — 2026-10-10

Whether production serves a commit is now a measurement (`scripts/check-served-parity.mjs`): `tree-current` against the deployed commit when taken, with ten retired-route redirects and no differing file. The S372 statement "fully deployed" had been made from lane exit status and was wrong by six files; that class of claim is no longer inferred. Staging now answers retired routes as production does (16 of 16 probed), so a route consolidation can be verified before release. Production itself was not changed in S373. Two limits stand: the visual receipt is still invalidated by routine Desk publishing, and the Lighthouse flake has a hypothesis, not a proven cause.
### S372 truth reconciliation — 2026-10-09

The daily public-surface assurance was reporting red for a reason that had stopped being true. The route it required had been retired, so for eight days it said nothing about the routes it never reached. It now measures again: 247 sitemap routes with 0 failures, and a missing required route is reported instead of aborting. Production edge redirects for `/signal-log` and `/vaultspark-football-gm` were verified as one hop after Worker 9c7c29f1 deployed. The visual-QA receipt is bound to committed bytes (400/400 git-blob matches) rather than to CRLF working copies. The retention report is byte-identical across platforms. Hetzner staging cannot attest `_redirects` behavior; production readback is the acceptance for route merges. No new identity, conversion or field-performance claim.

### Current bounded acceptance — 2026-10-08

Production content ee8db4f7fcb72857f3ba7401efd2bb19cca7658c; confirmed Pages run 37807641227. Exact-source E2E/compliance 37805030392, Lighthouse 37805029771 attempt 2 and accessibility 37805029706 passed. Hosted full suite 530/530 and mobile 215/215. Canonical staging verified 514 overlays and three safe removals; focused staging checks 14/14. Production browser checks passed in four dark/light desktop/mobile contexts: animated nonmodal Spark, correct title, 483-character overview before art and complete unclipped reactions. Sixteen production images captured; four representative images inspected. Existing seven-theme implementation receipts retain their original hashes and review dates.

Main publication of the closing records is in progress. No new full-portfolio or authenticated-provider readiness claim. Mail inbox placement and unrelated identity holds remain outside this verified outcome.

## S370 requested follow-through truth reconciliation (2026-10-08)

Title, corner Spark, expanded top overview and reaction labels are verified production behavior, not merely source changes. Source and deployment receipts remain distinct: released content 6f6fe8388339674d331422c5033c8a95c8f9e55a; Pages 37714546973; main integration f743346f9. Daily digest rejection was caused by the optional campaign tag; compatibility tests pass and provider sent/delivered status confirms recovery. No inbox-placement, email-client-rendering, field-vitals or conversion claim is inferred. Earlier checkpoints below remain historical.

## S368 Membership, Season and Project Truth Now Come From One Source Each (2026-10-02)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | api/membership-tiers.json is the single tier source (names, monthly prices, enforced perks, annual comingLater); the live seasons table now matches data/seasons.json. |
| Prompt/template alignment | 4 | Ask IGNIS and Ask the Vault prompts carry the ruled tiers; the repo closeout template still describes the retired /500 rubric. |
| Public claim accuracy | 5 | Unbuilt perks, the $24.99 portal price, free-signup promises, stale project descriptions and GitHub Pages hosting claims removed; statuses render from the registry. |
| Internal consistency | 5 | Registry-surface, grounding-coherence, entity-graph and content-coherence gates tie pages, llms files, the entity graph and Oracle answers to public-intelligence. |
| Evidence freshness | 4 | Live probes verified seasons, caller checks and the cache privacy fix; site-wide receipts must be re-bound after the final build. |

## S367 Public Statuses Now Match Canon, and the Signup Door Was Found Closed (2026-10-01)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No feed fields changed; catalog status now comes from the registry value alone. |
| Prompt/template alignment | 5 | Changelog generators print "Update" instead of session numbers. |
| Public claim accuracy | 4 | Three projects stopped claiming SPARKED; the register panel stopped claiming open enrolment. Live production still serves the old claims until deploy. |
| Internal consistency | 5 | Homepage tiers, hero, nav, /games/, project pages, press and sitemap page agree with canon; coherence gates pass. |
| Evidence freshness | 4 | Visual review is fresh for touched surfaces; the mobile and visual receipts must be re-bound after the final build. |

## S363 A Public Receipt Contradicted Itself, and a Probe Could Be Made to Cry Wolf by a Pull (2026-09-20)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | `supabase-control-plane.json` gained no fields; its `overall` now aggregates the four planes it already published. `check-writeback-currency` reads `%ae` and carries `authorEmail` per commit. `check-windows-hide` splits its root list into owned/portable and reports both. |
| Prompt/template alignment | 5 | The newsletter workflow's held annotation still matches the marker `check-scheduled-workflow-staleness` looks for, now stating the mode and event that produced the hold. |
| Public claim accuracy | 5 | `/status/`, `agents.json` and `api/release-proof.json` were serving `overall: "blocked"` for Supabase while `managementApi`, `sqlMigration` and `edgeFunctions` were all `ready` — and `api/identity-migration-receipt.json` published `readyPlanes: 3, totalPlanes: 4` next to that same word. Deploy authority was live throughout (HTTP 200, 30 functions enumerated). Now `partial`, with the mismatch blocker still named. |
| Internal consistency | 5 | The startup brief printed `Revenue sig. not found` from a path that cannot exist in this repo while the doctor resolved it as 9d old; both now read the shared resolver. The promotion gate's held-path disclosure reason `supabase-control-plane-partial` is accurate rather than contradicted by the receipt it describes. |
| Evidence freshness | 5 | Both proof receipts re-bound to the final tree after the last generator pass: visual matrix 84 hash-bound captures (5 manually inspected), mobile audit 215/215 re-run against the local preview because the rebind correctly refused a real content change. |

**What was true and is no longer:** the staleness probe's "Monthly Member Newsletter: 6 consecutive failures" described a dead cron. Both causes are fixed — the edge function is deployed ACTIVE v1, and the unarmed schedule holds — so the same six failures are now reported as `repaired-untested`, with the streak, the fixing commit and an expiry instant all named. If the 2026-10-02 run does not appear, the verdict returns to red on its own.

**What was never true:** `check-writeback-currency` reporting "cut off — 57 substantive commits remain unrecorded". All 57 were authored by `github-actions[bot]` and pulled at `/start`; the session lock written afterwards tripped the cut-off heuristic. A routine `git pull` could manufacture the alarm the probe exists to raise. A false WRITE-BACK DEBT is worse than a missed one, because the arc's triage trusts that signal to decide whether to run a whole recovery branch.

**What is NOT resolved:** the Supabase service-role slot still points at the sibling project (`supabase-credential-project-mismatch`) — reported by name, not worked around, and it gates row-data admin only. The staging 503s remain unsourced pending Worker observability. `api/founder-presence.json` still carries 30 revisions in public history; the purge needs a force-push and stays a founder action. Four compliance failures and one stale session lock are sibling-owned and were not touched.

**Honesty note on this session's own work:** the visual receipt claims 5 of 84 captures manually reviewed, not 84. The other 79 prove rendering and hash binding only. The copy-gate fix trades away one narrow detection — a lowercase sentence opening immediately after a closing parenthesis — and that blind spot is written into the test file rather than left for a later session to rediscover.

## S356 The Public Surfaces Were Overstating, and the Flagship Was Shipping Placeholders (2026-09-15)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Art receipts gained an honest `kind`; fallback art no longer claims it was reviewed or generated; published days unaffected (none carries the field). |
| Prompt/template alignment | 5 | Authoring prompt now forbids ellipsis anchors and states the stance bounds the gate enforces. |
| Public claim accuracy | 5 | "Right now in the forge: Solara" (93 days idle), "27 initiatives" (no 27th project), "Production deployment is stranded" (deploy verified), a strip that would say "Live" over a 2-day-old edition, and a typo on the homepage and two feeds — all closed. |
| Internal consistency | 5 | The timeline reports partial coverage rather than a false total; promotion receipts need matched, fresh shell parity. |
| Evidence freshness | 5 | Every fix measured before and after from rendered pixels or live runs; 25 illustrations reviewed individually, not sampled. |

**What was true and is no longer:** the Desk's "AI-generated editorial art · source-bound to this article" caption sat on a procedural diagram for 25 stories.

**What is NOT resolved:** the staging 503s stay unsourced until the staging Worker logs; the leaderboard embed still fails contrast; six live game pages still promise content that does not exist.

## S355 Gates That Measured the Wrong Thing, and a Deploy a No-Op Could Cancel (2026-09-14)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | `api/founder-presence.json` gains `sourceDigest` (no consumer pins its keys); sched-staleness JSON gains optional `held`/`heldUnmeasured`, validated by the parser and pinned out of ok/exit. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 5 | A Desk edition that was on the page was refused as "fact absent"; renderer and verifier now escape identically. |
| Internal consistency | 5 | Founder presence gates on this repo's sources, not another repo's sessions; the mobile audit cannot bind a local receipt to production measurements. |
| Evidence freshness | 5 | Every change was proven against the real failure: HEAD workflows for resync, the old payload for presence, a quoted fixture for claim parity, live runs for held and servability. |

**What was true and is no longer:** "founder-presence drift" named a real mismatch that was not this repo's; "fact text absent" named a fact that was present.

**What is NOT resolved:** the staging 503s from S354 stay unsourced until Worker observability is enabled.

## S354 A Dashboard Setting Recorded as the Fix, and a Diagnosis That Was Wrong Twice (2026-09-14)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No feed schema changed. One evidence-graph node and one source edge added; coverage baseline 19 of 92. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 5 | `/privacy/` did not mention Cloudflare Web Analytics, which has run on every page since March; it now does. `data/stats-surface.json` still says Web Analytics has not observed the hostname, and that remains literally true. |
| Internal consistency | 5 | The task board's "enable Web Analytics" founder action described a setting that had been on since March; the row now records what is proven and what is not. |
| Evidence freshness | 5 | Enablement, served HTML with a browser Accept header, the beacon's own source, a real-browser report round trip, and GraphQL with a control query were all read live. |

**What was true and is no longer:** the board's founder action and this session's own first diagnosis (no beacon; CSP blocks reports). Both were disproved by direct observation and the related code was reverted unshipped.

**Resolved in-session:** four headless test visits were ingested within minutes (bot=1), so the seven-day zero reflected no reported browser visits, not a broken pipeline. `data/stats-surface.json` saying human page loads are unavailable was literally true.

## S353 Green Runs That Published Nothing, and Gates That Measured a Subset (2026-09-14)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No feed schema changed. `api/vault-narrative.json` keeps its fields; `config/evidence-graph-coverage.json` keeps its shape with a truthful `unmodeled: 20` of 92. |
| Prompt/template alignment | 5 | The narrative prompt and its validator now share one anchor list, asserted by a self-test that every accepted anchor appears in the prompt. |
| Public claim accuracy | 5 | `/journal/dispatches/` and its RSS had stopped at 2026-08-26 with no signal. Dispatches must now name a real anchor and state correct counts; a wrong count is rejected, not published. |
| Internal consistency | 5 | A workflow conclusion now agrees with its outcome: a held narrative fails `--check-fresh`, a missing package fails a gate before the runner does. |
| Evidence freshness | 5 | Every claim came from run logs of the last 20 runs and a live model rerun during the session, not from board prose. |

**What was true and is no longer:** "evidence-graph coverage: 67/67 modeled" was printed and true only of the steps string; the executed universe was 72/92. "Generate Vault Narrative: success" was printed on 13 runs that published nothing.

**What is NOT resolved:** the 20 unmodeled generators are visible debt, not modeled nodes. No dispatch has yet been published by the fixed workflow; that is next session's first read.

## S352 A Gate That Reported Closed Over an Edge It Could Not See (2026-09-13)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Additive only. One evidence-graph node (`sitemap`), no field changes. `check-writeback-currency` keeps every export and exit code; `isGeneratedPath` gains an optional second argument. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 5 | `sitemap.xml`, the file machines read to find pages, left out a published story until a human session rebuilt it. Now every publisher that stages `news/` rebuilds it in the same commit. |
| Internal consistency | 5 | The write-back check and the cascade gate now read the same evidence graph, so what counts as generated has one source. |
| Evidence freshness | 5 | Both defects were found by running probes on a freshly pulled tree this session, not by reading prior prose. |

**What was true and is no longer:** "check-publish-cascade-coverage: all publish cascades closed" was literally printed and was false for `sitemap.xml`, which the graph did not model. S351's "write-back debt" for `c29a1b0f` was likewise a real probe output describing no skipped work.

**What is NOT resolved:** the general class. A `--check`-gated output that a publisher stages but the graph does not model can still strand unseen. It is committed as a `[SIL]` gate, not claimed closed.

## S349 A Public Availability Number That Only Ever Reported One Answer (2026-09-10)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Additive only. `api/uptime.json` gains `shape`/`observable` per API leg and `fullStackObservedChecks`/`unobservableChecks`/`unresolvedLegacyChecks` in the rollup; every existing key keeps its meaning. `ok` deliberately still means "the expected status was returned", so no existing caller changes behaviour. History rows gain `livenessObservable`/`workerIngestObservable`/`cv`; rows without them are read as observed, which is what they were understood to be when written. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 5 | This is the session's subject. `/status/` published `edge-degraded` on 604 consecutive samples — 100% of the retained non-`up` rows, every one with `contentOk: true` and `down: 0` — from 2026-07-13 to 2026-09-10, while the site served every visitor. The claim is now correct in both directions: a challenge is not reported as an outage, and it is equally not reported as a pass. |
| Internal consistency | 5 | The new state was carried to every consumer in the same session rather than left for a reader to discover: `check-uptime-contract`'s `STATES`, the `/status/` tile, the rollup denominators, the alert path, and the history row shape. The producer-only version of this change would have failed the contract gate immediately, and did — the gate caught the rollup drift before anything was committed. |
| Evidence freshness | 5 | The root cause was established by probing the live network during the session (200 residential vs 403 CI at 127ms), not by reading the 59-day-old code comment that asserted the opposite. |

**What was true and is no longer:** the file header stating "JSON/API paths are not bot-challenged, so a 200 proves the DNS + Cloudflare + Worker chain is alive", and the `probeWorkerIngest` comment stating "OPTIONS is not bot-challenged, so this reads truthfully from CI". Both were correct when written in S177/S275 and were falsified by a Cloudflare policy change outside this repo. Both are now corrected in place with the measurement that disproved them, rather than carried.

**What is NOT resolved, and is not claimed to be:** the edge is now honestly reported as unmeasured, which is not the same as measured. No sample has ever been written by the Worker sampler — it ships behind a flag that is off, with no KV namespace and no cron trigger. Any future reader should treat `edge-unobservable` as a genuine gap in the record, not as a soft green.

**What cannot now be recovered:** the 604 legacy rows carry the challenge footprint but not the challenge shape, so they cannot be told apart from a real edge outage after the fact. They are published as `unresolvedLegacyChecks` and left alone. Re-scoring them would improve a public availability figure using a judgement the data does not support.

**Second-order finding:** `edgeHtmlBroken` guarded on `!liveness.ok`, which was permanently true for the whole challenged window. The one apex-HTML failure shape the probe exists to page on therefore could not have fired once since Cloudflare widened challenges — an alarm that was structurally incapable of firing, discovered only because the liveness leg was being repaired.

## S346 recovery boundary (2026-09-08)

The S345 implementation, SIL, closeout and later deployment receipts are committed. S346 left startup metadata only. The initial current suite was red on freshness, despite historical 390/390 evidence. Doctor blockingFailing 0 is real, but does not imply all advisory probes passed. No corrupted JSON was found. See the recovery ledger for final verification. The startup queue showing zero tasks is also untrusted: its table-only parser does not read this board's bullet tasks.

## S345 A Repair Tool That Reported Clean Over a Subset It Could Not See (2026-09-07)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Additive only. `check-scheduled-workflow-staleness --json` gains `liveCorroboration` and `fixtureOnlyVerdicts`; every existing key, including the historically-named `noData`, is preserved. `resync-derived` gains flags (`--no-sweep`, `--sweep-repair`) and changes no output contract. `config/evidence-graph-coverage.json` moved 39 → 38 along its existing monotonic ratchet. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 5 | No public surface changed this session, and the write-back says so plainly rather than dressing infrastructure repair as visitor-facing progress. |
| Internal consistency | 5 | The sweep's generator set is read from `check-evidence-graph-coverage`'s own enumeration rather than a second private list, so the repairer and the ratchet cannot drift apart about what is covered — the precise failure mode (two readers, one truth) that this session's headline defect belongs to. |
| Evidence integrity | 5 | The central claim was proven by **reproducing the original incident**, not by a green on the fixed tree: `api/intelligence-budget.json` was deliberately staled, the pre-fix path exits 0 reporting work done, the post-fix path exits 1 naming the drifter. Exit codes were read directly rather than through a pipe — the first reading was wrong for exactly that reason and is recorded in the SIL rather than quietly corrected. |
| Credential status honesty | 3 | **Unchanged from S344 and still the worst reading here.** `check-secrets` reports `supabase.admin ✓ READY 2/2` for a key scoped to `ckwtolofoqzrqouqkmvs` while this site ships `fjnpzjjyhnpmunfoycrp`. Not fixed — the fix is a sibling repo's, carried by the S344 Ark cargo (CANON-018). This session did re-probe the *newsletter* credential independently rather than trusting the audit, which is how it confirmed the block is a permission and not a missing secret. |
| Audience voice integrity | 4 | Unchanged from S344: the leak class is closed structurally, but surviving public sentences are still authored from commit subjects, so the register remains engineer-voice in places. No new public copy shipped this session. |
| Completion-claim discipline | 5 | The newsletter is recorded everywhere as **not sending**, with the denial named as a permissions gap rather than a credential one. The Desk escalation is **kept open** despite the symptom clearing, because the cause is unmeasured. The 38 unmodeled generators are recorded as *made safe, not closed*, and the sweep is stated as unproven against a live publisher-race rebase — the situation it was built for. A `[S345][BUILD/P3]` row carries the remaining debt rather than leaving the item to read as finished. |

**Net:** the standing truth risk is unchanged — the credential audit still reports READY for a key that cannot authenticate. What this session removed is a subtler one on the same theme: a tool whose true statements had an unstated scope. `0 derived artifact(s) affected` and `N artifact(s) rebuilt` were both accurate about the graph and silent about the 38 generators outside it, and that silence cost two sessions of hand-fixing. The class is now self-declaring in two places — the repairer names what it could not see, and the cron checker names which verdicts it never exercised.

## S344 A Guard That Could Not Tell Success From Silence, and a Filter That Had Never Fired (2026-09-07)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | One additive field: `api/commit-map.json` entries gain `visitorFacing` (boolean). Every existing consumer keeps parsing. The narrative feed's shape is unchanged — only its membership shrank. `news-publish.yml` steps gain an `ok` output alongside the existing `status`, which is preserved for the slot summary. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 4 | **A live public surface was publishing internal subject matter and now is not.** The homepage returning-visitor strip carried *"Refined resync after publisher race (attempt 1)."* — one of 13 chore-derived sentences out of 24 on the feed. Deduction rather than a 5: the surface was wrong for months, the filter written to prevent exactly this was dead code the whole time, and no gate noticed — it was found by reading the producer against the reader. |
| Internal consistency | 4 | Producer and reader now share one contract (`visitorFacing`) shipped in a single change, with an absent field treated as not-publishable rather than defaulting open — the failure mode where a reader keys on a field its producer never writes. Unchanged and still boarded: the three rank ladders and three intent taxonomies from S343. |
| Evidence integrity | 5 | The session's central claim was verified against a live run log (`34063581495`), not inferred from reading YAML — the log shows which steps actually executed. The new gate was replayed against the **pre-fix** file as a negative control and caught all 7 historical guards, so its green on the fixed tree means something. An audit candidate was **disproved** by reading the implementation before it could ship. |
| Credential status honesty | 3 | **Unchanged from S343 and still the worst reading here.** `check-secrets` reports `supabase.admin ✓ READY 2/2` for a key scoped to `ckwtolofoqzrqouqkmvs` while this site ships `fjnpzjjyhnpmunfoycrp`. This session did not fix it — it routed around it: `deploy-member-newsletter.mjs` pins the project ref rather than deriving it from that slot, precisely because the obvious derivation would have deployed this site's member newsletter into a sibling tenant. The gateway fix remains studio-ops' via the S344 Ark cargo. |
| Audience voice integrity | 4 | The S343 finding is closed structurally rather than by a word blocklist: a commit that touched no visitor-facing path earns no public sentence whatever its type. Deduction, honestly: surviving sentences are still authored from commit subjects, so phrasing like *"repair the intelligence-budget artifact resync-derived does not cover"* remains engineer-voice on a public surface. The leak class is closed; the register is not. |
| Completion-claim discipline | 5 | The newsletter is recorded everywhere as **not sending** — the tooling shipped, the execution blocked on a permission, and the cron will fail again on 2026-10-02. The Desk is recorded as **still stale**, an escalation rather than a fix. Both headline fixes are stated as verified by self-test, negative control and local regeneration and **not** by a live scheduled run, because none has fired yet. `--verify` deliberately stops at the 404→401 boundary rather than proving a 200 by mailing every member. |

**Net:** the standing truth risk is unchanged — the credential audit still reports READY for a key that cannot authenticate, and this session worked around it rather than fixing it, because the fix is a sibling repo's. What the session removed is subtler: a guard that reported a step's success when that step had never run. Nothing false was ever published through it, but that was luck rather than design, and the two things that stopped it were both bugs a maintainer would have removed.

## S343 A Claimed Bot Filter, a Sold Cancel Path, and a READY Credential That 401s (2026-09-04)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No public schema broke. The funnel beacon row gains a `bot` boolean; every existing consumer keeps parsing, and the field is additive. `/login`'s JSON failure contract is unchanged byte-for-byte for non-browser clients — only the `Accept: text/html` branch is new. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Public claim accuracy | 4 | **Two standing public claims were false and are now true.** `/stats/ecosystem/` has advertised "bots separated from people" for months while the funnel applied no such filter — the claim now matches the code. The membership copy promises "Cancel anytime" while `customer-portal-session` had **zero callers** and the button was `typeof`-guarded into silence; the path now exists. Deduction, not a 5: both claims were live and wrong for an unknown period, and neither was caught by a gate — they were found by reading the code against the copy. |
| Internal consistency | 4 | `vs_visit_count` had two writers with incompatible meanings (per-path in `intent-state.js`, per-session in `returning-visitor-digest.js`) while every trust and cadence threshold on the site reads it; the session-scoped writer now owns it outright. Still inconsistent and boarded: **three rank ladders** (`membership-entitlements.json` / `rank-economy.json` / `build-rank-climbers.mjs`) disagree, so a member at 60 points has a different rank depending on which surface they read; and **three intent taxonomies** disagree across `intent-state.js`, `membership-journey.js` and `pathways-router.js`. |
| Evidence integrity | 4 | Production was verified by fetching the **served** `portal-auth.js` and confirming the only surviving `kitSubscribe` is the comment explaining its removal — not by trusting the deploy's exit code. Both hash-bound receipts were re-checked after each of two rebases so the CANON-053 evidence binds to the tree that shipped. Deduction: the visual review covers **2 of 84** captures, and the `vault-member` portal — this session's largest change — is absent from the theme matrix entirely; the receipt states both limits in those words rather than implying full coverage. |
| Credential status honesty | 3 | **The worst reading on this table, and it is a live defect.** `check-secrets --audit` reports `supabase.admin ✓ READY 2/2` for a key that returns **401 Invalid API key** against this site. It is valid and unexpired — and scoped to a different project (`ref: ckwtolofoqzrqouqkmvs` vs the shipped `fjnpzjjyhnpmunfoycrp`). Presence is being reported as validity, on the surface an agent consults before declaring work blocked. It also means the Obelisk ceremony would fail at its truth reads *after* a human completes the passkey flow. Boarded `[S343][SEC/P0]`; the fix belongs in studio-ops and needs Ark cargo. (D-S343.4) |
| Audience voice integrity | 3 | The homepage IGNIS chip published *"The studio keeps resync after publisher race"* — a chore commit about a rebase collision — as the first sentence under the studio name. A surface fed by commit history is a publishing surface and has no editor in its path; the `publicNote`/`publicNextStep` overrides that fixed the sibling surfaces are not consulted here. Found in the pixel review, deliberately not fixed under a frozen tree. (D-S343.5) |
| Completion-claim discipline | 4 | The registration fix is described everywhere as verified by the gate, three suites and the served asset — and **not** as user-proven, because the plan's own Phase 0 gate is a human signup in a clean profile and nobody has run it. Phases 3–7 are stated as untouched in the commit message, the handoff and the SIL rather than allowed to read as finished. Deduction: I twice captured receipts against a tree that had not converged, which would have bound evidence to something other than what shipped had `check-receipt-ordering` not caught it. |

**Net:** the session removed two false public claims and added one honest blocker to the record. The standing truth risk is no longer the site's copy — it is the **credential audit**, which reports READY for a key that cannot authenticate, on exactly the surface an agent trusts when deciding whether it is blocked.

---

## S342 Phantom-Blocker Correction on a Public Trust Surface (2026-09-03)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No public schema broke. `api/release-dependencies.json` dependencies gain `liveVerification` (verdict · ageDays · maxAgeDays · stale · settles · per-check booleans) and `completedBy` where a live probe settled them; statuses stay within the existing whitelist so every consumer keeps parsing. |
| Prompt/template alignment | 5 | No prompt or template surface changed. |
| Derived-view freshness | 5 | Every claim re-probed live this session: relying-party registration read from the Obelisk registry, authorize acceptance and control denial observed at the IdP, revocation read from OIDC discovery, `recordJourney` call sites read from the **deployed** Worker rather than the repo copy, KV namespace listed directly. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S342.1..4), CDR, SIL, WORK_LOG, PROJECT_STATUS and this file all reference S342. |
| Contradiction density | 4 | One long-standing false public claim retired; two of my own false claims retracted in-session; one honest staleness newly disclosed. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — the release surface is now truthful and the identity hold is correctly preserved, but the provider journey remains unobserved and one receipt is knowingly stale.

- **Truth corrected: a public trust surface published a phantom blocker for months.** `api/release-dependencies.json` reported `obelisk-staging-registration: missing` and `state: rejected`, and `api/release-proof.json` carried it as a release blocker, because the tracker keyed on an Ark cargo that had aged out of retention. The registration was live and active the whole time with both callbacks. Now verified by observation, fail-closed five ways, with a 14-day clock so the fix cannot itself go stale silently.
- **Truth corrected (mine): I reported four blockers that were already satisfied.** The registration, the revocation route, the journey producer's deployment, and three "MISSING" Obelisk credentials that nothing in this repo consumes. All four were retracted in-session against live evidence after the founder disputed the summary (D-S342.2).
- **Truth corrected (mine): I nearly published "the journey producer was never deployed."** It was a grep of this repo's stale worker source. The live Worker calls `recordJourney` at all three legs. Retracted before it reached any surface (D-S342.4).
- **Truth corrected (mine, retracted): the identity receipt was never stale.** I disclosed it as an eight-day-old copy I had failed to rebuild. `api/identity-migration-receipt.json` is NOT stale and never was — I said otherwise four times this session and was wrong. `generatedAt: evidence.updatedAt` by construction, so the receipt carries the timestamp of the EVIDENCE, not of the build; a rebuild cannot and must not advance it. It reads 2026-08-26 because that is genuinely when the identity evidence was last observed, and it will move when the journey runs. Re-ran the builder to confirm: exit 0, `honest-dark (1 blocker)`, timestamp unchanged. What I called a personal failure was the system being correct.
- **Truth disclosed: the registration probe has no re-probe cadence.** The 14-day clock will expire and the dependency will fall back to `missing` with no automation to refresh it. That is the fail-closed direction and therefore safe, but it will read as a regression to whoever sees it first; boarded as `[S342][OBS/P2]`.
- **Truth preserved deliberately: the identity hold was not cleared.** `releaseState: hold` with both `real-provider-e2e-pending` blockers intact and `auth/**`, `surface:identity`, `worker:identity` still held. A phantom was removed; the real gate was left exactly where it was.

## S341 Publisher-Landing and Cron-Visibility Correction (2026-09-03)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No public schema changed. `check-scheduled-workflow-staleness --json` gains `silent[]`, `unreachable`, and per-verdict `intervalHours`/`ageHours`; `noData` is retained under its historical key for existing readers but is no longer a synonym for healthy. `check-protocol-scripts --json` gains a `propagationGap[]` bucket and a `totals.propagationGap` count. |
| Prompt/template alignment | 5 | No prompt or template surface changed this session. |
| Derived-view freshness | 5 | Every claim re-probed live: the uptime failure read from run `33707261102`'s own log and re-probed at closeout, which is how the self-recovery at 03:45Z was caught before it was published as an ongoing outage, the twelve-publisher blast radius enumerated from the workflow directory, the 4.6-hour window computed from the actual 120 runs `gh` returns, and the six newsletter failures read from that workflow's own run list. Both new gate contracts reproduced in the failing direction before being accepted. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S341.1..5), SIL, WORK_LOG, PROJECT_STATUS and this file all reference S341. |
| Contradiction density | 4 | Three green-but-blind surfaces corrected (two gates plus the visual receipt); one new failure disclosed (the newsletter) and left open with its reason. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — the publisher landing path is fixed and gated, but a member-facing cron is now known to have never worked and is deliberately left unarmed pending a founder decision.

- **Truth corrected: a gate named for publisher resilience measured only half of it.** `check-ci-publisher-resilience` was green for the entire outage because its subject was the script's transient-network handling, not the git transaction that failed. It now carries both contracts, and the landing half is deliberately scoped to *every* workflow that lands a commit rather than only the unattended ones — the narrower scope is exactly what let the first negative control pass.
- **Truth corrected: a probe reported 14 scheduled workflows checked while it could see 3.** The window was 4.6 hours and "not observed" was counted as "not broken". `unmeasured` is now reported as unmeasured, which is why a six-month-dead cron became visible in the first live run.
- **Truth disclosed: the Monthly Member Newsletter has never sent.** Six scheduled runs since 2026-04-02, six failures, zero successes. Recorded on the board with both root causes and the reason it was not armed this session, rather than silently repaired next to a production deploy.
- **Truth corrected: the CANON-053 visual receipt certified 14 blank screenshots as manually reviewed.** `/proof/` was retired in S335; `capture-theme-matrix.mjs` still targeted it and serves files without `_redirects`, so every request 404'd to a blank PNG that entered the manifest and was certified by `record-visual-review --all`. Six sessions of receipts asserted a rendered-pixel review of fourteen renders of nothing. Route corrected, a blank-capture guard added and proven in the failing direction, and the receipt now records 8/84 manually reviewed with 76 explicitly automated-only.
- **Truth disclosed: 76 of 84 captures are automated-only.** The previous receipt claimed complete review. This one does not, and the smaller number is the accurate one.
- **Truth disclosed: the `silent` cron verdict is fixture-proven only.** No live cron is currently silent, so the path has never fired in anger. Boarded as `[S341][OBS/P3]` rather than implied by the passing self-test.

## S340 CI-Blackout and Preview-Fidelity Correction (2026-09-02)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | No public schema changed. `smoke-http.mjs` gained a `location` assertion field and derives its consolidated-route entries from `config/route-consolidation.json`; `check-postbuild-ordering` writes `.cache/postbuild-ordering.json` with an explicit `schemaVersion`. |
| Prompt/template alignment | 5 | No prompt or template surface changed this session. |
| Derived-view freshness | 5 | Every claim re-probed live: the E2E failure read from run `33692360413`'s own log, the smoke and all eight stranded specs re-run against a real preview, the nav tug-of-war reproduced by running `propagate-nav` and `generate-evidence-hub` in sequence and counting the link, and the widened gate re-run against a restored defect. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S340.1..7), SIL, WORK_LOG, PROJECT_STATUS and this file all reference S340. |
| Contradiction density | 4 | Three closed, one newly disclosed and one phantom retired. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — the site's surfaces are coherent and the CI blackout is closed at its root, but the proof of the fix is a GitHub run that had not occurred at closeout.

- **Truth corrected: a gate reported clean for 17 hours while the workflow it protects was entirely dead.** `check-workflow-audit-targets` was built in S338 for the exact class that killed E2E in S340 and stayed green throughout, because its subject was workflow YAML and the defect was one invocation hop away. It now follows the edge, and the reproduction is pinned in its self-test.
- **Truth corrected: the local preview was never a faithful stand-in for the edge, and two sessions of CI failures were attributed to their consumers.** S338 recorded the Lighthouse outage as three stale target lists; the durable cause was that the preview applies `_headers` and not `_redirects`. Fixing the consumers left the class intact, which is why it recurred in `smoke-http.mjs`.
- **Truth corrected: two tests had been asserting things that do not exist.** `s103-surfaces` demanded four marketing strings absent from the whole tree since S335; `pages.spec` demanded a password form on a surface that delegates identity to Obelisk. Both had been red behind a pre-gate rather than proving anything, and neither failure had ever been read.
- **Truth disclosed, not fixed: 125 pages are rewritten twice per build to a net-zero result.** `propagate-nav` removes the `/evidence/` nav and footer link and `generate-evidence-hub` restores it, so every existing coherence gate sees a settled tree. The output is correct; the derivation is not. Reproduction is recorded in D-S340.5 and boarded as `[S340][BUILD/P1]`.
- **Phantom retired: `check-build-gate-reachability` "counts only `--check`-flagged gates".** Ranked 90 on the genius list and false against live code — `isDefaultCheck` admits every `check-*` script, and the live count is 252/252, exactly the claimed 249 plus the three S339 gates. Recorded rather than silently dropped, because a hit list that carries phantoms costs the next session the same minutes.
- **Honesty hold: the headline fix is proven locally only.** The smoke reads 26/26 and the eight stranded specs pass against a real preview, but the E2E workflow had not run green on GitHub at closeout. Stated as a limit in the handoff and boarded as `[S340][VERIFY/P1]` rather than reported as verified in CI.

## S339 Publisher-Absence and Home-Surface Correction (2026-09-02)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | `api/staging-health.json` carries `surfaceParity` with `gating: true`, `gatingSince: S339` and a `remedy` command — a gate that blocks a release now names what unblocks it. New declaration surface `config/verification-origins.json` binds each verification origin to a publisher and an invocation mode. |
| Prompt/template alignment | 5 | No prompt or template surface changed this session. |
| Derived-view freshness | 5 | Every claim re-probed live: staging `build-sha.json` and both sitemaps fetched directly, the overlay's 340 promotions and 25 removals exact-byte verified through the edge, `worker-route-provenance --probe` run from a residential vantage returning `matched (7/7)`, and all three new gates run against the live tree in BOTH directions. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S339.1..5), SIL, WORK_LOG, PROJECT_STATUS and this file all reference S339. |
| Contradiction density | 4 | Two closed, one newly disclosed. Closed: staging is no longer behind production (135/135 advertised routes) and the gate that depends on it now enforces rather than reports; the home page no longer contradicts the nav, the catalog and three destination pages about which products are live. Open and now named: this repo's feeds and studio-ops' `PROJECT_REGISTRY.json` disagree about the status of four projects. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — the site's own surfaces are coherent, but the portfolio registry a sibling repo owns disagrees with them, and that is reported rather than edited (CANON-018).

- **Truth corrected: an origin five workflows verified against had no publisher, and the drift was invisible to every probe.** Staging had fallen five days and 23 advertised routes behind production not because a publisher broke but because none had ever existed. Every surface-vs-surface check stayed green throughout, because the surfaces agreed with each other and were all equally stale. Refreshed, and the class gated by `check-verification-origin-publisher.mjs`. (D-S339.1, D-S339.2)
- **Truth corrected: the home page advertised three shipped products as unfinished.** PromoGrind carried a Forge badge beneath a Sparked heading; Velaxis and Vorn were filed in the Forge tier while the catalog, the nav and their own destination pages all said SPARKED. Bound to the canonical feeds and gated. (D-S339.4)
- **Truth corrected: a prior session's recorded mechanism was wrong.** S338 logged the doubled status badge as client-side rendered and absent from `index.html`; it was static markup, missed by a case-sensitive search for `SPARKED`. Corrected in the record rather than quietly superseded.
- **Truth disclosed, not fixed: the portfolio registry disagrees with the site.** `data/game-registry.json` and `api/public-intelligence.json` say `call-of-doodie` is SPARKED; studio-ops' `PROJECT_REGISTRY.json` says `forge`. The same divergence covers PromoGrind, Velaxis and Vorn. The site's feeds are authoritative for the site and the site is internally coherent, so nothing here is wrong — but portfolio-level rollups read the sibling, so the portfolio surface is. On the board as Ark cargo.
- **Truth disclosed: staging's publisher is operator-run and the artifact says so.** It is declared `operator`, not `automated`, in `config/verification-origins.json` with the reason recorded — CI holds no Hetzner SSH credential and is deliberately not given one. The gate refuses to accept an `operator` claim unless the npm script it names actually exists and actually runs the publisher, so the declaration cannot decay into a fiction.
- **Truth disclosed: `surfaceParity` compares advertised sitemaps.** It proves both origins claim the same 135 routes. It is not a per-route HTTP probe of each one, and does not say so only here — the artifact carries the same framing.

## S338 Silent-Gate and Audit-Target Correction (2026-09-02)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | `api/deploy-currency.json` round-trips every field it emits, proven by a fixed-point self-test rather than a list of remembered field names. `api/staging-health.json` gains an additive `surfaceParity` block carrying its own `gating` flag and the reason gating is withheld. |
| Prompt/template alignment | 5 | No prompt or template surface changed this session. |
| Derived-view freshness | 5 | Every claim here was re-probed live: the CI sequence reproduced locally in both directions, the Lighthouse failure read from the run log, staging's sitemap and `build-sha.json` fetched directly. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S338.1..3), SIL, WORK_LOG, PROJECT_STATUS and this file all reference S338. |
| Contradiction density | 4 | Two silent contradictions closed: a gate whose verdict could not fire, and a performance gate reporting nothing while appearing configured. One remains open and is now quantified rather than described: staging is 23 advertised routes and five days behind production. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — staging is measurably behind production and the CANON-007 gate that depends on it is therefore running backwards.

- **Truth corrected: a gate that could not fire had been reading as a gate that passes.** The S336 content ceiling consumed `contentLagHours`, which every non-probe re-derive silently set to null. Between S336 and S338 the alarm built to catch a stranded release could not have caught one. Fixed at the round trip, and closed as a class with a fixed-point property test. (D-S338.1)
- **Truth corrected: the site's performance gate had produced no verdict for over a day.** Fifteen consecutive Lighthouse CI runs failed on a route retired behind an edge redirect that the local preview cannot apply. Nothing surfaced the silence; the gate looked configured. (D-S338.2)
- **Truth quantified: staging is behind production by a measured amount.** S337 recorded one 404. S338 measures 23 advertised routes missing and a staging build five days old. The anecdote is replaced by a number that can be watched. (D-S338.3)
- **Truth preserved: a measurement is not an enforcement, and says so.** `surfaceParity` publishes `gating: false` with its reason on the artifact rather than being wired into the release verdict, because gating on a known-open blocker would convert an honest observation into a self-inflicted release outage.
- **Not verified, stated as such:** the 23-route figure compares advertised sitemaps. It proves staging does not claim those routes; it does not prove each one was individually requested and refused.
- **Not verified, stated as such:** the `uptime-probe` fix is proven locally against the exact failing CI sequence, but the scheduled run that confirms it had not occurred at closeout. The same applies to the first green Lighthouse CI run.
- **Not verified, stated as such:** the new fixed-point self-test is wider than the S300 one it supersedes, but it inherits the same hazard — a fixed-point test is only as wide as its fixture's field coverage. That risk is recorded on the board rather than assumed away.

## S337 Promotion-Authority and Cross-Engine Assertion Correction (2026-09-02)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Stories gain an `authoredBy` receipt (`model`, `requested`, `fellBack`, `attempt`, `at`) separating what the desk asked for from what answered; the trend-radar scan emits `verdict` plus items/topics/queued/rejected to `GITHUB_OUTPUT`. Both are additive and self-tested. |
| Prompt/template alignment | 5 | The Trusted Types Report-Only classifier is now conjunctive and pinned against each engine's verbatim console string, so the assertion says what it means in all three engines rather than in one. |
| Derived-view freshness | 4 | The promotion gate was re-probed live rather than read from the board; staging was probed live and found BEHIND production (`/how-we-build/` 404 vs 200 at the apex), which is recorded as an open yellow rather than smoothed over. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S337.1..5), SIL, WORK_LOG, PROJECT_STATUS and this file all reference S337. |
| Contradiction density | 5 | Closed a contradiction that had stood for eighteen sessions — three surfaces asserting a production blocker the gate itself disagreed with. Open and named: the 31-asset Trusted Types load-order exposure, staging parity, and the four silent-zero tables. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — for staging parity and the measured-but-unrepaired Trusted Types load order, both stated with numbers rather than deferred quietly.

- **Truth corrected: a blocker sentence outlived its blocker.** The S336 board item and two `PROJECT_STATUS.json` blockers recorded the full production deploy as gated on the Obelisk identity hold. `check-promotion-scope --check` returns `promotable=true · scoped-disjoint` and the gate returns `allowed=true; mode=scoped`, and has since S319's blast-radius resolver. All three surfaces are corrected to say what is actually held — the identity radius — and what is not. (D-S337.1)
- **Truth corrected: a green suppressor was engine-specific.** The release ceremony's browser gate classified Trusted Types Report-Only notices as observations using Chromium's wording alone, so Firefox's report-only notices were counted as hard console errors. It rejected correct releases intermittently and blamed the site. Now conjunctive, engine-agnostic, and pinned by regression. (D-S337.2)
- **Truth preserved: an ENFORCED violation must still fail.** Widening the suppressor until Firefox went quiet would have passed the ceremony and destroyed the only signal the enforce flip depends on. Matching requires a report-only marker AND a Trusted Types marker, and a test asserts explicitly that an enforced violation is NOT suppressed.
- **Truth corrected: an advertisement was published as a sourced fact.** The 2026-08-31 edition's first fact was a syndicated vacuum-cleaner promo block under a real publisher URL, because fact scoring measured register and never subject.
- **Truth corrected: the newsroom did not record who wrote it.** `chat()` sets `fellBackFrom` for disclosure and `authorDraft` discarded it, so with the preferred model depooled the `/news/` disclosure stated an assumption. Stories now carry the receipt.
- **Not verified, stated as such:** the 31-asset Trusted Types exposure is a static load-order measurement across 137 built pages. It proves those assets are ordered before the policy they depend on; it does not prove each one's sink fires on every page. The repair is unshipped.
- **Not verified, stated as such:** staging is behind production and the cause is undiagnosed. The release ceremony's browser matrix therefore measures a tree that does not match what is being promoted.
- **Not verified, stated as such:** the release-ceremony receipt truncates a failure message at 500 characters, so the blocking run named one of its six violations. The other five were never enumerated; the fix was validated by a clean local three-engine run rather than by exhausting that list.

## S336 Deploy-Truth and Evidence-Age Correction (2026-09-02)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | `api/deploy-currency.json` gains `undeployedContentCommits`/`oldestUndeployedContentAt`/`contentLagHours` and a published `contentBlockHours` ceiling; `api/tt-readiness.json` goes to schema 1.1 with `manifestGeneratedAt`/`manifestAgeDays`/`soakWindowDays`/`evidenceStale`. Both receipts now publish the inputs their verdicts depend on rather than implying them. |
| Prompt/template alignment | 5 | The founder's standing S335 approval to flip Trusted Types is recorded as still standing and deliberately not acted on, because the evidence it depends on is stale — approval and evidence are kept as separate facts. |
| Derived-view freshness | 4 | Production now serves the S335 release (`contentLaneHead 88393a29`, `/how-we-build/` 200) and `deploy-currency` reads `content-current`. Held at 4: four public member tables still render a silent zero to anonymous visitors, so `/community/` and `/leaderboards/*` show numbers that are not the truth about the underlying data. Named, escalated, not concealed. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S336.1..6), SIL, WORK_LOG, PROJECT_STATUS and this file all record S336. |
| Contradiction density | 5 | Closed three surfaces that reported a property they did not measure. Open and named: the four silent-zero tables (founder decision), and the Trusted Types soak input. |

**Genome total: 24/25 — green with one named yellow.** Overall status: yellow — not for the identity leg alone this time, but because four public surfaces render zeros that anonymous visitors cannot distinguish from an honest empty state.

- **Truth corrected: "deployed" was never checked against a reader.** Production had been serving a build that predated the entire S335 release by eight hours, and `/how-we-build/` returned 404 to the public while the repo, the handoff and every gate reported the session shipped. The claim "content lane deploys on push" in the S335 handoff was false — `pages-deploy.yml` states that pushes and schedules cannot deploy at all. Corrected at the source: the deploy path was repaired, the lane promoted, and the result verified by fetching the URL rather than by reading a workflow conclusion.
- **Truth corrected: a green gate was measuring a clock automation rewinds.** `deploy-currency` escalated only on `deployedCommit → repo tip` against a 48h ceiling. Because hourly `[skip ci]` publishers commit constantly and promotions land on those commits, the span never grows — so 34 cron commits and one stranded release produced the identical verdict `behind` · PASS. A second clock now ages from the oldest undeployed hand-authored commit, and the gate names which ceiling fired.
- **Truth corrected: a public receipt wore a fresh date over two-month-old evidence.** `api/tt-readiness.json` is `publicSafe` and re-stamped `generatedAt` on every build while its only input had not been regenerated since 2026-07-07 — against its own declared 30-day window. It now discloses `manifestAgeDays` so a fresh generation timestamp can never again imply a fresh reading.
- **Truth preserved: a stale manifest does not become readiness.** All 17 warm Trusted Types rows report their sinks already gone and would age out under the new logic, which would have produced `enforce-candidate` from a fossil and unlocked a live security-header change. The new `stale-evidence` status refuses that explicitly and keeps `enforceEligible:false`. Manufacturing readiness from absence was available, cheap, and declined.
- **Truth preserved: the identity hold was not touched.** Only the scoped content partition was promoted; `confirm_production` remained false and `check-production-promotion-gate` still reports `hold (real-provider-e2e-pending)`.
- **Not verified, stated as such:** how many rows the four silent-zero tables actually hide is unmeasured — the credentialed probe was blocked by the sandbox classifier and was not worked around. The policy reading proves anonymous visitors can never see a row; it does not quantify what they are missing.
- **Not verified, stated as such:** the surfaces that began serving this session have no manual CANON-053 rendered-pixel review. S335's captures were taken while production still served the previous build, so they are not evidence about the live pages.

## S329 Sitewide Truth-Currency Sweep (2026-08-24)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The footer count, hero total, and press-kit counts all derive from one authority (portfolio.total); the Desk day-JSON gained a supersededBy field with emitter (generate-news-pages) and reader (check-news-slug-uniqueness) both wired. |
| Prompt/template alignment | 5 | The founder's four S329 decisions (journal revival, analysis-gated merges, single approved cost cut, /ask-founders/) are captured in CDR and D-S329.7 and encoded as phase tasks. |
| Derived-view freshness | 5 | llms.txt/agents.json/game-registry/nav/catalog agree after the ROUTE_ALIAS + registry completion; ignis-roi is evidence-dated and ceilinged (7d/21d); the ai-spine parity gate proved the two shard resolvers identical. |
| Handoff continuity | 5 | CURRENT_STATE, TASK_BOARD, LATEST_HANDOFF, DECISIONS (D-S329.1..8), CDR, SIL, WORK_LOG, audit JSON, and PROJECT_STATUS all record S329. |
| Contradiction density | 5 | Closed: 27-vs-14-vs-11 count contradictions, forge-vs-sparked labels (Scriptorium; Call of Doodie shipped upstream via Ark), the 3-day duplicate story, the never-existed check-visual-qa.mjs citation, and the frozen ignis-roi timestamp. Open and named: propagate-nav stale arrays (task-guarded), sitemap EXCLUDE substring bug (Phase 4a). |

**Genome total: 25/25 — green.** Last reviewed 2026-08-24 (S329). Overall status: green — public surfaces derive from single authorities; remaining yellow is the founder-reserved identity leg only.

## S327 Desk Satire Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Article scene/alt/caption fields have one visible-text path; complete derivative families are preserved and partial families fail closed. |
| Prompt/template alignment | 5 | The founder’s clarity/no-overlap direction is captured in CDR and enforced in authoring, composition, rendering, workflow, and release verification. |
| Derived-view freshness | 5 | The News index, 12 articles, 36 exact art assets, newest August 23 claims, newsroom receipt, and live status tile agree in staging and production. |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, CDR, SIL, work log, project status, truth audit, and release receipts record S327. |
| Contradiction density | 5 | Source-embedded labels, duplicate pull quotes, meta-composition captions, scheduled art mutation, and the post-deploy propagation false red were all removed at their owning boundaries. |

**Genome total: 25/25 — green.** The Desk content lane is current and verified; project health stays yellow only for the separate founder-passkey and immutable warm-origin decisions.

- **Truth corrected: “one image” had three competing text authorities.** Model-rendered source labels, the compositor caption, and a repeated page pull quote could all describe the same joke. Source art is now text-free, the compositor owns visible copy, and the page retains only an accessible non-duplicating figure label.
- **Truth corrected: a rebuild flag meant “rewrite every reviewed image.”** Scheduled Linux rendering changed 46 tracked art blobs without an editorial decision. Normal rebuilds now preserve complete art families, partial families fail, and explicit refresh authority is required to overwrite.
- **Truth corrected: a deployment failure did not mean stale production.** The first content run deployed and purged successfully, then checked one `pages.dev` edge before propagation completed. Exact verification passed seconds later; bounded retry now preserves strict equality without creating a false release red.
- **Truth preserved: the production content lane does not clear the identity hold.** Only the scoped News partition was promoted; full-site `confirm_production` remained false.
- **Not yet verified, stated as such:** no article has crossed the five-pageload reader privacy floor. The public qualification receipt correctly abstains at zero.

## S326 Desk Release Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The canonical claim ledger joins the existing exact-path public-artifact allowlist; positive and negative NDJSON cases are asserted in both release gates. |
| Prompt/template alignment | 5 | The founder-authorized arc completed commit, staging, production, independent live verification, and closeout without weakening the identity hold or reader privacy floor. |
| Derived-view freshness | 5 | News pages, feed, freshness, claims, metrics UI, staging receipt, and production content receipt agree through August 22. |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, SIL, work log, project status, and truth audit record S326 and the live release proof. |
| Contradiction density | 5 | The one remaining contradiction—claims current in Git but frozen at August 11 in production—was found independently, fixed at the release boundary, staged, and re-promoted. |

**Genome total: 25/25 — green.** Project health remains yellow because the separate founder passkey ceremony and immutable warm-origin decision remain open; The Desk release itself is current and verified.

- **Truth corrected: a green content deployment did not mean every public News artifact moved.** The first S326 promotion passed exact freshness, feed, description, icon, and artwork checks while `api/news-desk-claims.ndjson` still ended at August 11. The endpoint was current in Git but not classified as promotable.
- **Truth corrected: staging and production now carry the evidentiary artifact, not only the visible article.** Both origins serve five August 22 claim rows; production deployment run 32605433768 records a 137-path overlay.
- **Truth preserved: arbitrary NDJSON remains non-promotable.** Only `api/news-desk-claims.ndjson` is allowlisted by exact path. `api/private.ndjson`, `data/rum-history.ndjson`, and unrecognized formats remain blocked.
- **Truth preserved: “Collecting” is not zero.** Reader views and measured engaged time still require five real browser pageloads. No synthetic traffic or reduced threshold was used to make the metric look populated.
- **Not yet verified, stated as such:** no Desk article has crossed the five-pageload privacy floor, and the deployment workflow does not yet assert the claims ledger inside its own post-purge exact-live step; both are on TASK_BOARD.

## S324 Gate-Reachability Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Six generators joined `config/evidence-graph.json` with sources read out of each generator rather than inferred; the graph schema was extended (declared `sharedOutput`) to represent a real multi-writer surface instead of hiding one writer to fit the old shape. |
| Prompt/template alignment | 5 | The founder-authorized arc ran start → audit → implement → closeout in one terminal. The carried item's own prediction was contradicted by the evidence and the contradiction is recorded (D-S324.1) rather than smoothed to match. |
| Derived-view freshness | 5 | Three stale public feeds regenerated AND the seven publisher crons that stranded them cascade-closed, so the repair does not depend on a human session running `npm run build`. All 29 workflows report closed cascades. |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, SIL, work log, project status, truth audit, and agent memory all record S324. |
| Contradiction density | 5 | Three public feeds that published a build-behind answer are current; two gates that reported a failure state as success now exit non-zero on it. |

**Genome total: 25/25 — green.** Project health remains yellow because production promotion is still correctly held on a founder passkey ceremony, not because any surface is ambiguous.

- **Truth corrected: `build:check` 319/319 green was not evidence that the public feeds were current.** Twelve `--check` gates were reachable by no runner; three were failing, and the three public artifacts they guard — the plain-English changelog, the CANON-048 agent intent map, and the CANON-054 stats surface — were stale on the live site for an unknown number of sessions. A gate nothing invokes is indistinguishable from a gate that passed.
- **Truth corrected: a printed rejection was reported as a pass.** `build-release-dependencies --check` printed `state: rejected · obelisk-staging-registration:missing` and exited 0. The handshake that exists to hold a release when a declared cross-repo dependency is missing could not hold anything. It now exits 1 on `rejected` and the rejection is surfaced by name on every build.
- **Truth corrected: a `--check` that compared nothing.** `build-tt-summary --check` derived the fresh payload and asserted only that the committed file parsed as JSON, so a summary that had drifted from its source export was a pass.
- **Truth corrected: a failure that reported the Node version as its reason.** `build-stats-surface --check` threw at module top level; the operator-visible tail was `Node.js v24.14.0` while the real message scrolled off.
- **Truth preserved: coverage was not manufactured where it cannot honestly exist.** `api/ecosystem-velocity.json` derives from a moving 60-day `git log` window, so any byte or count gate would go red on every new commit rather than on a defect. It is declared `@check-mode dry-run` with the reason written in its own source and the design work booked on TASK_BOARD — not given a gate that a future session would have to mute.
- **Truth preserved: a sibling-owned blocker was made visible, not absorbed.** The standing `obelisk-staging-registration:missing` rejection was placed in the advisory lane rather than the blocking suite, because CANON-018 forbids resolving it from here and a permanently-red build would pressure a future session into weakening the gate.

## S321 Inherited-Premise Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The new provider-chain receipt derives every field from a live response and publishes no identifier; `deriveReceipt` records an unprobed leg as `unverified`, never `ok`. |
| Prompt/template alignment | 5 | The founder-authorized arc reached a full production Worker deploy through the ceremony (8/8) with the promotion hold respected, never waived. |
| Derived-view freshness | 5 | `public-intelligence` and the contract feeds were cascade-resynced after the status rewrite; route provenance was re-probed AFTER the deploy so source and deployment agree (7/7). |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, SIL, work log, audit, project status, and truth audit all record S321. |
| Contradiction density | 5 | Three public claims that contradicted live behavior were retracted, and the gate that allowed the contradiction now measures it. |

**Genome total: 25/25 — green.** Project health remains yellow because production promotion is still correctly held on a founder ceremony, not because any surface is ambiguous.

- **Truth corrected: three blockers were false.** Discovery serves JSON (recorded as HTML), `/login` answers 302 with PKCE (recorded as 503), and `/auth/revoke` is implemented (recorded since D-S302.5 as unshipped). All three were hand-maintained prose about a service this repo does not control. They are now probed by `scripts/verify-provider-chain.mjs` and receipted.
- **Truth corrected: the public status surface published an outage that had ended.** `publicNote` and `api/nervous-system.json` told visitors sign-in was unavailable while `/login` returned 302. Honest-dark discipline is symmetric — an admission of degradation must be retracted when the degradation ends.
- **Truth corrected: a gate named for freshness measured none.** `check-public-note-freshness` asserted only voice regexes for fifteen sessions and exited 0 throughout the false claim above. It now requires a degradation claim to be corroborated by a fresh, actually-degraded receipt.
- **Truth corrected: a red gate was not evidence of a broken site.** The release ceremony's staging browser gate reported three engine timeouts while staging served the homepage in 425ms; the test passes in 35.7s against a 30s budget. The instrument was measuring elapsed time, not the contract it names.
- **Truth preserved: provider readiness is not journey evidence.** `chainReady: true` ships alongside an explicit `remaining` entry naming the outstanding founder ceremony, and no `providerJourney` leg was written.
## S318 Release-Safe Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Capability slices bind callers to routes; claim parity binds 21 page facts to 21 fact rows; status fields derive from current receipts without legacy aliases. |
| Prompt/template alignment | 5 | The founder-authorized arc reached staging and the direct-push boundary, while CANON-007/045 correctly prevented an ineligible production promotion. |
| Derived-view freshness | 5 | Canonical build passed 309/309; News pages 10/10 current to their periodic source state; staging candidate SHA/root/5,004-file receipt and 6/6 browser proof agree. |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, SIL, work log, audit, implementation plan, release parity, project status, and truth audit record S318. |
| Contradiction density | 5 | The ceremony now distinguishes trustworthy pre-deploy staleness from unverified production and exposes the sole remaining Obelisk hold instead of collapsing the two. |

**Genome total: 25/25 — green.** Project health remains yellow because production promotion is correctly held, not because staging or the candidate is ambiguous.

- **Truth corrected: `npm run deploy` was not a release gate.** It accepted a confirmation flag and could bypass the production-promotion receipt. Every Worker production entrypoint now consumes the same gate and ceremony.
- **Truth corrected: a content-safe file list did not imply a runnable capability.** Hash-named callers could ship while their `/v/*` callees were blocked. Capability-slice proof now closes that class.
- **Truth corrected: mobile findings were reports, not gates.** The old Playwright audit had no assertions and touch checking was non-strict. The runtime matrix now blocks at 235/235 required checks with zero P0/P1.
- **Truth corrected: the public crawler policy contradicted the advertised agent corpus.** Training opt-out is preserved, while search/user retrieval is explicitly classified and checked.
- **Truth corrected: “daily” described an overdue five-day-old Desk edition.** The public cadence is evidence-derived and honest-dark recovery stays review-held.
- **Truth corrected: the agent claims stream omitted all 21 sourced facts.** It now contains one stable, anchored receipt per fact.
- **Truth preserved: production is not ready.** Canonical staging is exact to pushed candidate commit `29be0bd8d` (receipt `8aa1f9f42262b96d5e8ea5b4`, 5,007 files, browser 6/6), but the passkey-backed Obelisk real-provider journey is not verified. The ceremony is 7/8 and production remains on `9527f227`, freshly measured 651 commits / 12.3 days stale.
- **Not verified, stated as such:** the immutable GitHub Pages rollback origin still follows mutable `main`; Chrome DevTools performance auditing was unavailable (auxiliary LCP/CLS measurements were good but are not substituted); production post-deploy currency/Doctor recovery cannot be proven until a legitimate promotion occurs.

## S317 Desk Reader-Loop Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Engagement feed bumped to 1.1 with reach/attention/idle; every new number declares on the artifact what it is NOT; the reactions feed declares its reset semantics and its truncation. |
| Prompt/template alignment | 5 | Founder direction recorded in CDR; both explicit rulings implemented as chosen, with the one privacy tension resolved in form rather than refused. |
| Derived-view freshness | 5 | build:check 302/302 from a clean tree; three new feeds modeled in the evidence graph and staged by the nightly publisher. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, CDR, truth audit, status JSON and agent memory all record S317. |
| Contradiction density | 5 | The two read-time numbers are now explicitly named as estimate vs measurement with a labelled bridge between them, rather than left for the reader to reconcile. |

**Genome total: 25/25 — green.** Project health remains yellow only because of the unchanged full-site Obelisk identity/deploy hold.

- **Truth corrected: the reaction failure was never the visitor's connection.** For six days every reader who clicked was told to check their connection while the endpoint simply was not deployed. The client now names site-side failures as site-side.
- **Truth corrected: `worker-route-provenance` was reporting an outage as an observer problem.** One challenge-shaped route relabelled the whole receipt `vantage-challenged` while `/_health` returned 200 JSON from the same probe. `missing` is now a first-class state that names the absent routes.
- **Truth corrected: "Lead signal" was applied to stories that were not the lead.** The label read `story.kind`, not `day.leadSlug`; any day with two trending stories printed it on both. It now derives from the actual lead, and the enum is validated so an unknown value fails loudly instead of rendering a plausible wrong label.
- **Truth corrected: one RUM row is not one pageload.** Most `/v/rum` objects are `ux` events. Counting rows would have overstated per-article reach by roughly 10x and published it as a visitor number on a public page. The published figure is a browser pageload, and the feed states it is not people, not visitors, not deduplicated and not bot-filtered.
- **Truth changed: reader signals are aggregated for the first time.** Counts existed only in edge KV since S310. A cumulative counter that drops now publishes `reset` with both numbers rather than a fabricated decline in interest.
- **Truth corrected: two byte-drift gates had never run.** `generate-news-pages --check` and `build-news-desk-engagement --check` lived in an npm script nothing invoked. Their green status had meant nothing; they are now in `build:check` (295 → 302).
- **Truth corrected: `journey-conductor.js` had been 404ing on every page of the site since S306.** Predicate-loaded, never hash-named, unpromotable while the full-site lane is held.
- **Not verified, stated as such:** reach, reader signals and idle bands are all correct and all currently below their publish floors, so no real number has yet been rendered; the reactions probe and the idle-band path have never completed a scheduled end-to-end run; and the stale `Link:` preload header at the edge still requires a full-site deploy and was not addressed.

## S316 Deploy-Currency Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The deploy-currency reader now consumes the producer's real `state` vocabulary through a declared map; an unrecognised future state degrades to neutral rather than borrowing another state's colour. |
| Prompt/template alignment | 5 | Every audit premise was verified against live code, live feeds, or live CI before inclusion; two candidates were rejected as false premises and recorded as skipped rather than shipped. |
| Derived-view freshness | 5 | Canonical build:check passed 295/295 from step one on the final tree after cascade-resync; Playwright compliance 18/18; doctor blockingFailing 0. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, truth audit, status JSON, and agent memory all record S316. |
| Contradiction density | 5 | The false `diverged` was disproved directly (`git merge-base --is-ancestor`) and re-measured from a complete clone rather than argued about. |

**Genome total: 25/25 — green.** Project health remains yellow only because of the unchanged full-site Obelisk identity/deploy hold.

- **Truth corrected: production was never `diverged`.** `api/deploy-currency.json` reported the most severe state in its vocabulary because CI ran a depth-1 checkout, in which `git cat-file -e <deployedSha>` fails for every non-tip commit. The deployed sha `9527f22714e7` is an ordinary ancestor of `main`. Re-probed from a complete clone, the true state is `content-current` — 515 commits behind, shell fingerprints matched.
- **Truth corrected: the public `/status/` deploy-currency tile had never reported a real state.** It read `d.status`, which the producer does not emit, so it rendered a neutral "Unverified" regardless of the feed — including while the feed said `diverged`. Two errors were cancelling into a confident non-signal.
- **Truth changed: divergence now requires complete history.** `classify()` returns `unverified` rather than `diverged` when the clone is truncated, and `honesty.historyComplete` publishes whether the run could answer history questions at all, so the claim is auditable instead of assumed.
- **Truth corrected: a green `check-workflow-git-depth` did not mean the workflows were safe.** The gate matched only a direct `execFileSync('git', ['log'…])` shape and was blind to the live generator's helper-bound `git(['cat-file'…])` calls. Its greenness for this class was meaningless until this session, and it is now mutation-proven against the real tree.
- **Truth corrected: a green E2E compliance suite did not mean the status surface was right.** The shell-parity assertion could only match the two degraded states, so it went red exactly when production was healthy.
- **Truth changed: `resolveCapability` again distinguishes UNKNOWN from MISSING.** An inbound propagation had reverted the CANON-019 distinction, making a mistyped capability name indistinguishable from a genuinely absent credential — the phantom blocker the distinction exists to prevent.
- **Truth preserved: no sibling repository tree was edited.** All three upstream regressions were restored locally and reported to studio-ops as Ark cargo.
- **Not verified, stated as such:** the corrected feed was re-probed from this workstation, not from CI, so CI-side proof is still outstanding; and the light-theme pixel capture of the changed tile did not apply the theme swap, so only the dark-theme render is proven.


## S313 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Every real story carries a unique visual asset, scene, three exact article anchors, scene alt, generated-art disclosure, and institutional satire contract; validators reject reuse and duplicate decoded pixels. |
| Prompt/template alignment | 5 | Founder direction was recorded, ImageGen was used for authored bitmap inputs, staging preceded production, CANON-053 covered 42 rendered states, and the content lane preserved the unrelated identity hold. |
| Derived-view freshness | 5 | Release candidate passed 295/295; the post-release compliance failure was traced to Vault Momentum and all exposed dependents were rebuilt before the final follow-up. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, creative-direction record, audit, implement plan, status JSON, SIL, and truth audit record S313. |
| Contradiction density | 5 | Live claims are bound to canonical description/icon/art bytes; source masters are verified absent from the public lane; generated art is explicitly not factual evidence. |

**Genome total: 25/25 — green.** Project health remains yellow only because the separate full-site Obelisk real-provider/deploy-currency hold remains; the S313 News release itself is live and exact-byte verified.

- Truth changed: the public News corpus has seven distinct source-bound editorial illustrations instead of seven interchangeable symbolic cartoons.
- Truth changed: /news/ serves the new description, and every News story explicitly carries the VaultSpark favicon/touch-icon/manifest contract.
- Truth changed: production freshness is a release invariant. Future News promotions compare deployed-origin description/icon/art bytes to the candidate after purge and compare canonical edge bytes whenever that vantage is not Cloudflare-challenged; independent canonical proof remains required.
- Truth preserved: generated art is editorial illustration, never cited as factual evidence; full-resolution source masters are withheld from the served surface.
- Truth corrected: the post-release E2E compliance failure was stale derived intelligence data, not a failed News deployment; the actual E2E browser job passed.

## S312 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | New News day validates through the existing day schema, feed, stats, claims, and no-prediction format behavior. |
| Prompt/template alignment | 5 | `/arc` ran through start, audit, implement, verification, staging-first release, and closeout write-back without touching the full-site identity hold. |
| Derived-view freshness | 5 | Full `build:check` 295/295 with receipt `cf774febfdc668dae34a51bf`; News artifacts, stats, feed, and visual QA regenerated after drift surfaced. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, status JSON, truth audit, SIL, and visual QA all record S312. |
| Contradiction density | 5 | The local image-viewer failure is named rather than hidden; production full-site remains held while staging/content-lane deployment is stated separately. |

**Genome total: 25/25 — green.** Project health remains yellow because the full production candidate still has the Obelisk real-provider/deploy-currency hold; the S312 News content itself is staged and ready for content-lane production promotion.
<!-- truth-audit-version: 1.1 -->
# Truth Audit
## S308 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The second stance axis is additive and optional (`horizon` defaults to 0); `validateStance` rejects out-of-range values; `validateDay` rejects half-editioned days and per-edition overflow. The topic queue declares `publicSafe: false` and carries a content hash. The Dispatch endpoint returns a shape-identical response whether or not an address already exists, so it cannot be used to enumerate subscribers. |
| Prompt/template alignment | 5 | Triage verified S307 was genuinely closed rather than assuming a cut-off, so no ceremonial recovery commit was fabricated. `/start` → `/audit` → `/implement` → `/closeout` ran in order; every audit premise was checked against live code or a live service; the Obelisk hold was not touched. |
| Derived-view freshness | 5 | News ledger, carousel, claims feed, and JSON Feed all byte-stable under `--check` after the axis change — the backward-compatibility claim is verified by artifacts, not asserted. Genius list regenerated and committed after its generator was fixed. Full build authority re-run to EXIT 0 with the exit code read directly, never through a pipe. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions (D-S308.1–.11), SIL, project status, truth audit, audit doc, and agent memory all record S308. |
| Contradiction density | 5 | Two contradictions were found and root-fixed rather than waived: the genius-list generator marked BRAND items actionable while writing "requires founder sign-off" into their rationale, and a flat gold button asserted a contrast the light theme could not deliver. Both fixes make the contradiction structurally impossible rather than currently absent. |

**Genome total: 25/25 — green.** Project health remains **yellow**: the exact stable-staging Obelisk callback is still unregistered and production deploy-currency intentionally retains the content-lane baseline.

- **Truth corrected — a scoring signal was silently dead.** The trend radar corroboration term, its highest-weighted input, could never fire: every Google News RSS link is a `news.google.com` redirect, so a hundred independent outlets resolved to one domain. The symptom was a merely-thin queue, which reads exactly like a quiet news day. Outlet identity is now recovered from the feed `<source>` tag, and both directions are regression-tested. Live queue 7 → 24.
- **Truth corrected — a generator contradicted its own validator.** The genius list declared BRAND items actionable while its rationale text asserted they required founder sign-off. The gate-integrity check reads task and rationale and correctly failed. The gate now derives from the category that produces the prose; the check was not softened.
- **Truth changed — published heat is now provably immovable.** The second stance axis could have silently rescaled every previously published heat value. Backward compatibility is structural (`horizon` defaults to 0; the divisor stays at the 1-D maximum) and is asserted by a dedicated test plus byte-stable derived artifacts, rather than being claimed in prose.
- **Truth RESOLVED (2026-08-09) — `news@` reachability is now verified, not assumed.** S308 recorded that the Zoho catch-all could not be confirmed from the agent side: MX resolved to Zoho and a 106-day-old note claimed a domain catch-all, but notes are not live state, and the connected Gmail turned out to hold no `founder@` mail at all — only Search Console notices about the domain — so it was not a valid observation point. A probe was sent to `news@vaultsparkstudios.com` and the founder confirms it arrived. The catch-all works, an arbitrary local-part on this domain is reply-capable without provisioning, and `Reply-To: news@` on The Dispatch therefore satisfies D-S259.2. The stale memory has been re-verified and dated, and the Gmail dead-end recorded so the next session does not repeat it.
- **Truth still open (2026-08-09) — The Dispatch has zero confirmed subscribers.** The confirmation email delivers, but list 3 reports `totalSubscribers: 0` and `founder@` remains on `listIds: [2]`. Brevo attaches a contact only after the reader clicks, so the final hop of the chain (form → function → Brevo → inbox → confirm → list) is the one link still untested. This is the double-opt-in contract behaving correctly, not a defect, and it is not counted as a subscriber.
- **Truth held — a consent contract was reported as it behaved.** The Dispatch verification probe returned 200, but the contact correctly remained on list `[2]` and was NOT added to list 3, because Brevo attaches only after the reader clicks. This is recorded as the double-opt-in contract working, not counted as a subscriber.
- **Truth held — an unreachable source is reported, not absorbed.** Anthropic and Meta AI publish no public RSS (both verified 404 by live probe). The radar records `sourceHealth.failed` explicitly and refuses to overwrite the queue when every source fails, so a dead feed can never read as a quiet news day.
- **Truth corrected — a green visual matrix proved nothing about the changed surface.** The theme matrix captures at 1366×900, so the newly added CTA sat below the fold and never appeared in any of the 42 shots. Focused component captures found a blocking light-theme WCAG failure that source review and the matrix both missed.

## S301 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The identity receipt gains `coverage` + `unobserved` + `bindings.callbackSource`, so a pass declares which direction it rests on and which source answered. Capability resolution gains `known`, separating an absent credential from an absent name. Both link-readiness and identity receipts carry validators that reject email-, uuid-, and credential-shaped values. |
| Prompt/template alignment | 5 | `/start → /audit → /implement → /closeout` in order; every audit premise verified against live systems before ranking; the auth-flow change escalated rather than shipped; production write paused for explicit founder approval; cross-repo defect shipped as Ark cargo, no sibling tree touched. |
| Derived-view freshness | 5 | Full cascade resync after each context write-back; suite re-run to EXIT 0 with directly captured exit codes after three honest failures (function source hash, release-proof drift, startup session coherence) were each root-fixed rather than waived. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions (D-S301.1–.8), SIL, project status, truth audit, CDR, audit doc, and agent memory all record S301. |
| Contradiction density | 5 | Two of the session's own assertions were wrong and are corrected **in place** with the reasoning kept: a behavioural control that measured rank while reporting plan, and a marker extractor that emitted a phantom literal. The piped-exit-code lapse is recorded in the SIL score, not elided. |

**Genome total: 25/25 — green.** Project health remains **yellow**: production is still behind main pending the founder's `confirm_content` dispatch, and one identity blocker still requires a real human sign-in.

- **Truth corrected (the big one):** the classified archive was not "narrowed for the Eternal tier" — `public.get_classified_files()` was **raising SQLSTATE 42702 for every authenticated caller**. Catalog inspection could not see it; only executing the function did. The audit's premise was directionally right and materially understated, and is corrected in the record rather than quietly restated.
- **Truth changed:** the identity evidence file can no longer be hand-authored. Two production blockers were previously clearable by editing prose; two live verifiers are now its only supported writers and write only what they re-read from the provider after the write.
- **Truth changed:** identity receipt blockers **3 → 1**. Nothing was waived — the migration and the function were actually deployed and re-verified.
- **Truth corrected:** the public receipt had been advertising the **staging** callback host while production is the live relying party, because it took the first `OBELISK_REDIRECT_URI` in `wrangler.toml` and production overrides none.
- **Truth corrected:** `check-secrets.mjs --for supabase` reported MISSING across multiple sessions while all four Supabase authority planes probed ready. There is no capability *named* `supabase`. A caller error had been rendering as a founder credential action — the phantom blocker CANON-019 forbids, generated by the tool meant to prevent it.
- **Truth corrected:** the account count is **252**, not the 143 carried on the board and in D-S300.11.
- **Truth recorded (limit, not a pass):** the plan-inheritance fix cannot be proven end-to-end against live data — the only gated row needs rank 3 and the only Eternal subscriber holds rank 2. The receipt says `coverage: "partial"` and names the unobserved check rather than implying full verification.
- **Truth recorded:** every login pages every user; at 2,000 accounts every sign-in fails. Fails closed, so a capacity cliff, not a hole. Measured (1,748 accounts of headroom) and escalated, not patched.
- **Truth recorded (self):** the first suite verdict this session was reported green off a piped exit code and had actually failed at step 4. In the work log and the SIL score, which is **974, not 1000**.
- **Truth preserved:** no hold released, nothing dispatched, no sibling tree edited, no credential fabricated as present, no user record written.

## S300 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Deploy-currency gains `retainedForHours` + a published retention ceiling; every state maps to an explicit verdict and an unrecognised state fails closed. Geo-vitals publishes `confidenceSamples` and rejects unlabelled **and** mis-labelled rows. Receipt round-trip asserted as a property. |
| Prompt/template alignment | 5 | `/start → /audit → /implement → /closeout` run in order; live-premise verification before every claim; Ark-only cross-repo posture; production interlock preserved and nothing dispatched. |
| Derived-view freshness | 5 | `build:check` **261/261 EXIT 0** from step 1 after full cascade resync; all workflows green on the pushed tip; `--check-content` structure stable at the pre-push gate. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, project status, closeout brief + boundary receipt, audit, implement plan, truth audit, and agent memory all record S300. |
| Contradiction density | 5 | The session's own audit is **corrected in place** on three points rather than left to disagree with the shipped code; two self-inflicted regressions are recorded, not elided; `deploy-currency-live` is named distinctly so it cannot be confused with the studio-ops strategy probe. |

**Genome total: 25/25 — green.** Project health remains **yellow**, and now for a sharper reason than before: production is measurably 424 commits / 7.1 days stale, and that is a *blocking* doctor finding rather than an invisible one.

- Truth changed: production staleness is measured, alarmed, and **blocking**. The doctor moved from 13/15-all-clear to 13/16 with one blocking issue. The condition did not change; our ability to see it did.
- Truth changed: retention now expires. A challenged vantage reports `unverified` instead of rendering a frozen number as a live measurement.
- Truth corrected: CANON-036 was reported `doctor-owned / 0 GAP` while its owning probe verifies strategy *declaration*, not currency. Four further canon (three ABSOLUTE-tier) name probes that exist in no registry at all.
- Truth corrected (self): the audit's item 4 overstated severity — the nine feeds return honest **404s**, not 200+HTML. Inferred from response bodies without checking status; fixed in the audit rather than quietly downgraded.
- Truth corrected (self): the audit's item 1 design was wrong. All-or-nothing content purity was dead on arrival at 206/529 impure paths; corrected to a partition before shipping.
- Truth recorded: production publishes the entire git-tracked tree — `/.cache/`, `/context/` and `/logs/` serve 200 today. Pre-existing; the new lane is barred from widening it; the underlying fix is deferred and named.
- Truth recorded: two regressions were introduced by this session and fixed by it — `agents.json` drift and a receipt round-trip break that only manifests on a challenged vantage. Both are in the work log and the SIL score, which is **967, not 1000**.
- Truth preserved: no hold released, nothing dispatched, no sibling tree edited, no credential fabricated as present.

## S299 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Continuity anchor validates its own identity (`summaryId`), binds head to the receipt, and digests the canonical ledger render; served comparison re-validates the chain independently. |
| Prompt/template alignment | 5 | Continuous agent-neutral arc, live-premise audit, saturation, staging-served comparison, Ark-only cross-repo posture, direct-main closeout, production hold respected. |
| Derived-view freshness | 5 | Write-back preceded a full canonical `npm run build`; public-intelligence and its candidate→release→status→citation cascade resynced; `build:check` 257/257 from step 1. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, project status, audit, truth audit, innovation pack, and agent memory all record S299. |
| Contradiction density | 5 | Independent served verification, held production, cross-repo defers with outstanding evidence, and the external RUM wait remain distinct and explicit; no surface disagrees. |

**Genome total: 25/25 — green.** Project health remains **yellow** because production/provider and recovery truth is genuinely incomplete, not because repository surfaces disagree.

- Truth changed: the served deploy-history ledger is now independently fetched and compared (depth + head + canonical digest), not merely validated locally.
- Truth changed: a reproducible continuity anchor is published and excluded from the candidate manifest, so it cannot create a receipt/manifest cycle.
- Truth corrected: pre-existing un-cascaded-publisher drift on `main` (a CORE_PATHS leaf) is resynced; `build:check` is green on a clean tree, not only at closeout.
- Truth preserved: cross-repo and external items are honest, evidence-backed defers — not re-shipped, forked, or backfilled.

## S298 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Diagnostic feeds, deploy receipt, deploy history, and release proof validate their own identities and cross-bind current heads. |
| Prompt/template alignment | 5 | Continuous arc, live-premise audit, saturation, staging-first, Ark-only cross-repo transport, direct-main closeout, and production hold respected. |
| Derived-view freshness | 5 | Candidate artifacts rebuilt; exact staging receipt and its public bytes revalidated; evidence graph remains acyclic and reachable. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, project status, audit, CDR, truth audit, innovation pack, and deployment ledger record S298. |
| Contradiction density | 5 | Candidate-ready staging, held production, absent provider authority, stale production/RUM, and protocol-owner follow-up stay distinct and explicit. |

**Genome total: 25/25 — green.** Project health remains **yellow** because production/provider and recovery truth is genuinely incomplete, not because repository surfaces disagree.

- Truth corrected: diagnostic discovery no longer equates file existence with trustworthy evidence.
- Truth changed: staging has a source/candidate/archive/rollback/parity receipt with remote byte acknowledgement.
- Truth changed: deployment chronology is an append-only hash chain whose head must equal the current receipt.
- Truth corrected: the first deploy parser failure was real and is now impossible to reinterpret as a successful attestation.
- Truth changed: canonical staging serves receipt bytes exactly equal to the local attestation over HTTPS.
- Truth corrected: generated discovery no longer fingerprints the receipt it advertises; its blocking contract and candidate Merkle binding preserve coverage without a cryptographic cycle.
- Truth preserved: production remains intentionally unpromoted and release proof remains held on genuine provider/auth/control-plane conditions.

## S297 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Build/proof schema-2 receipts validate totals, rows, classes, coverage, plan/source identities, content IDs, paired artifacts, and freshness. |
| Prompt/template alignment | 5 | Continuous arc, live-premise audit, full implementation, staging-first, Ark-only cross-repo transport, direct-main closeout, and production hold all respected. |
| Derived-view freshness | 5 | Final generated candidate passed 253/253; startup, closeout, status, Genius cache, agents discovery, and diagnostics derive from validated sources. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, project status, audit, CDR, truth audit, and innovation ledger record S297. |
| Contradiction density | 5 | Candidate-green staging, yellow/stale production, partial provider authority, stale RUM, and zero actionable autonomous items remain distinct and consistent. |

**Genome total: 25/25 — green.** Project health remains **yellow** because production/provider and telemetry-recovery truth is genuinely incomplete, not because repository surfaces disagree.

- Truth corrected: the canonical green test signal was a mutable projection; it now requires the complete source-bound receipt.
- Truth corrected: nine build/security preflights ran outside the measured receipt; all 253 commands now live behind one measured entrypoint.
- Truth changed: proof observability distinguishes 66 blocking and 15 advisory commands without hiding either class.
- Truth changed: exact staging candidate is green with rollback `20260727235826`; production remains intentionally unpromoted.
- Truth corrected: isolated public CI cannot re-resolve the private revenue source; absence is now explicitly unverifiable while source-present agreement remains strict.
- Honest deferrals: fresh RUM, real recovery, provider ceremony, and Supabase control-plane authority remain external evidence gates, not fabricated tasks or greens.

## S296 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Supply-chain, Doctor, revenue, RUM, closeout-boundary, agent-discovery, status-proof, and build diagnostics each self-test their current contracts. |
| Prompt/template alignment | 5 | Continuous arc, live-premise audit, complete implementation, direct-main closeout, try-first discipline, production hold, and Ark-only cross-repo transport respected. |
| Derived-view freshness | 5 | Shared freshness resolver removes startup/Doctor disagreement; generated audit, Genius List, innovation pack, diagnostics, status, and closeout surfaces are regenerated from source. |
| Handoff continuity | 5 | Current state, board, handoff, work log, decisions, SIL, project status, audit, CDR, truth audit, and closeout receipts record S296. |
| Contradiction density | 5 | Stale RUM is unavailable, Doctor parse gaps are warnings, revenue is 6d fresh, production is held, and the actionable list is zero across canonical surfaces. |

**Genome total: 25/25 — green.** Project health remains **yellow** because production/provider and telemetry-recovery truth is genuinely incomplete, not because repository surfaces disagree.

- Truth corrected: the prior supply-chain wrapper invoked a portfolio-default scan and ignored nested canonical findings; it is now project-bound and fail-closed.
- Truth corrected: unparseable Doctor evidence was previously represented as a passing warning; unavailable evidence now cannot earn green.
- Truth corrected: startup and Doctor used different revenue paths; one resolver now owns candidate priority, age, thresholds, and provenance.
- Truth corrected: “no RUM anomaly” was not supported by 24-day-old, insufficient route evidence; current verdict is explicitly unavailable.
- Truth changed: closeout task-board rotation is now an enforced operation, not agent memory.
- Truth changed: successful build gates now self-report and reject pathological single-step concentration.
- Honest deferrals: production recovery, founder-voice publication, and auth/security promotion remain outside autonomous scope; none was relabelled green.

## S295 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Worker history, deploy currency, release proof, status proof, agent discovery, and evidence graph validate one shared onset/parity/recovery contract. |
| Prompt/template alignment | 5 | Full continuous arc, staging-first, direct-main, try-first blocker discipline, and production hold all respected. |
| Derived-view freshness | 5 | Build EXIT 0; build-check 241/241 EXIT 0; publisher cascade 27/27; all affected generated artifacts rebuilt. |
| Handoff continuity | 5 | Current state, board, handoff, work log, decisions, SIL, project status, audit, truth audit, and closeout receipts record S295. |
| Contradiction density | 5 | Candidate-ready staging, stale production, 0/5 Worker routes, bounded onset, and awaiting-real-recovery are represented consistently. |

**Genome total: 25/25 — green.** Project health remains **yellow** because production/provider truth is genuinely incomplete, not because repository surfaces disagree.

- Truth changed: onset is a source-labelled lower/upper interval; no source resolution is inflated.
- Truth corrected: the old deploy parity command was a local self-comparison with an incomplete parser, so prior “missing” output mixed real drift with detector error.
- Truth changed: deploy currency now contains independent route-shell parity and retains the last usable observation through runner challenges.
- Truth changed: a future real recovery must prove exact closure; current production remains `awaiting-real-recovery`.
- Truth changed: staging is exact candidate-ready while yellow production parity remains expected and public.
- Honest exception: no `/status/` Lighthouse ≥90 claim was made because the repository has no pinned local Lighthouse binary or tier for that route; browser/visual/mobile/console contracts are the evidence used.

## S293 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | New route-history and evidence-projection contracts parse, self-validate, and pass the public-contract gate without an allowlist exemption; SIL invariant `sum(categories) == silScore == 998` holds. |
| Prompt/template alignment | 5 | Continuous start/audit/implement/closeout arc; direct-to-main; production Worker deploy left under the founder hold rather than overridden (CANON-019). |
| Derived-view freshness | 5 | `build` EXIT 0; `build:check` **234/234 passed, 0 failed**; every new artifact byte-checked and registered in the evidence graph and publish cascade. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, truth audit, project status, audit doc, and agent memory all record S293. |
| Contradiction density | 5 | The production hold, the 0/5 route mismatch, and the observation-bounded onset are represented identically in the ledger, the public feed, the status page, and PROJECT_STATUS. |

**Genome total: 25/25 — green.** Overall project truth remains **yellow** because the external control-plane and real-provider gates are still incomplete — not because repository surfaces disagree.

- Truth changed (S293): **the edge incident is now a duration, not a level.** 0/5 route contracts unmatched for at least 13.3 days, measured from an append-only semantic ledger rather than restated from a snapshot.
- Truth changed (S293): **onset is published as an upper bound.** `onsetNotLaterThan` is corroborated by an independent coarser probe and explicitly labelled; the true start may precede all observation and the feed says so.
- Truth corrected (S293): **a declared verification was never executed.** The evidence graph advertised `build-status-proof.mjs --check --check-content` while the only caller passed `--check`, so the embedded-content half had never run. Now wired in and gated for every node.
- Truth corrected (S293): **`api/public-status.json` was an unmodelled node, and that blindness hid a real strand.** `vault-narrative.yml` had been stranding public-status and status-proof on every daily run; the graph edge made it visible.
- Truth corrected (S293): **the mid-session content-drift red was self-caused, not latent.** Re-running the check against the committed tree (probe stashed) passed, so it was not reported as discovered pre-existing drift.
- Truth corrected (S293): **the brief's `✓ Deploy gaps — no gaps` was a lie with no producer behind it.** `portfolio/DEPLOY_GAPS.json` is written by nothing in this repo; the renderer defaulted an absent file to green and cited a non-existent command. It now defaults to UNVERIFIED and reads from a real producer.
- Truth changed (S293): **production content deploys are 134 commits / 2.3 days stale** (`4a72961d`, 2026-07-24) despite green Pages-deploy and cache-purge jobs on every push. `verify:deploy-parity` is red on four missing live shell assets. This is a **separate** incident from the founder-held Worker route hold, and is now measured every 30 minutes by `api/deploy-currency.json`.
- Honest gate (S293): **the deploy path itself is diagnosed but not fixed.** A workflow reporting success without changing the origin is carried as the top P0, not written up as resolved.
- Honest gate (S293): **the incident-close path is unproven on real data.** Synthetic self-tests cover it; no real recovery has been observed. Carried as an open `[SIL]` item rather than implied by a green suite.
- Honest gate (S293): **production remains unchanged.** No Worker deploy, no promotion, no hold cleared.

## S290 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Control-plane, identity, staging, release, status, audit, and project-status contracts parse and cross-check. |
| Prompt/template alignment | 5 | Recovery boundary preceded a continuous start/audit/implement/closeout arc; staging-first and no-force rules held. |
| Derived-view freshness | 5 | Build/check 218/218, data integrity 57/57, exact candidate SHA live on canonical staging, and remote browser gates green. |
| Handoff continuity | 5 | All canonical context ledgers, audit ledger, closeout brief, state vector inputs, and work log record S290. |
| Contradiction density | 5 | Production hold, 1/4 Supabase authority, undeployed runtime changes, and absent provider ceremony are consistently represented as explicit dark evidence. |

**Genome total: 25/25 — green.** Overall project truth remains yellow because the external control-plane and real-provider gates are incomplete, not because repository surfaces disagree.

- Truth changed (S290): **Supabase authority is four independently evidenced planes.** REST is ready (HTTP 200); management, SQL, and Functions remain blocked.
- Truth changed (S290): **identity migration truth is a durable honest-dark receipt.** It carries source/staging/rollback evidence now and refuses production eligibility until the real provider journey exists.
- Truth changed (S290): **promotion is proof-bound.** Identity, authority, runtime, provider, review, and explicit confirmation dependencies all feed the physical production interlock.
- Truth corrected (S290): **candidate-green requires exact deployed SHA equality.** A structurally similar but older staging build can no longer pass.
- Truth corrected (S290): **the S289 remote compliance red was a destructive test fixture, not a product failure.** Exact CI now passes 29/29 and repeated concurrent stress passes 40/40 without weakening persistence assertions.
- Truth changed (S290): **the exact implementation candidate is remotely verified.** Lighthouse, Accessibility, E2E compliance, secret lint, and skip-only production workflows passed on cbf33a1898a1889bdcd29a593295a6345f9ff443.
- Honest gate (S290): **production remains unchanged.** SQL/Function runtime state and a real-provider callback/session/role/revocation ceremony are still unverified.

## S289 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | OIDC/session/compatibility contracts validate; all 78 final changed JSON/NDJSON files parse; additive SQL is source-consistent and rollback-noted. |
| Prompt/template alignment | 5 | Recovery reconstructed the interrupted intent before mutation and followed the authorized staging-first, no-force, direct-main boundary. |
| Derived-view freshness | 5 | Full build + 218/218 build-check pass; auth unit 46/46; canonical staging was redeployed from the exact post-build tree. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, truth audit, audit JSON, and closeout brief record the recovered boundary. |
| Contradiction density | 4 | Repository/staging truth is coherent; one point is withheld because SQL/function source is ahead of deployed Supabase state and real-provider signed-in E2E remains absent. |

**Genome total: 24/25 — green with an explicit promotion hold.** Overall project truth remains yellow until the Supabase migration/function deploy and real-provider E2E reconcile source with runtime.

- Truth changed (S289): **Obelisk is the edge identity authority on canonical staging.** OIDC code+PKCE, claim verification, signed edge sessions, and KV-backed revocation are active in final recovered Worker version `773ec75d-4de8-4246-8f59-582fb061298f`.
- Truth changed (S289): **Supabase browser sessions are compatibility transport only.** `/api/auth/me` owns identity; compatibility credentials are memory-only and issued only after a valid edge session.
- Truth changed (S289): **canonical staging is Worker-capable and rollback-aware.** Its public host reaches the named Worker without a `workers.dev` redirect and the static origin is atomically snapshot-backed.
- Truth corrected (S289): **`supabase.admin` READY does not mean migrations/functions can be deployed.** Service-role REST is available; the management access token/database deployment path is absent.
- Honest gate (S289): **archive entitlement SQL and Eternal CORS source are not deployed.** The live archive RPC still reports `42702`; the existing Eternal function still rejects canonical staging. Production remains unchanged.
- Honest gate (S289): **mocked compatibility users are not real-provider proof.** A full signed-in Obelisk callback/session/role/revocation journey remains mandatory before production.
- Truth changed (S289 recovery hardening): **ordinary main pushes cannot mutate routed production.** Pages deploy, Worker deploy, cache purge, and Sentry production receipt all fail closed behind the explicit hold plus manual-confirmed dispatch. GitHub Pages remains a public warm-rollback origin, not the routed live surface.
- Truth corrected (S289 recovery hardening): **repo-local Doctor is green, not phantom-red.** The 24/25 genome is categorically green; descriptive yellow project truth is stored separately. Current result is 14/15 with `blockingFailing=0`; one sibling-lock advisory remains external to this repo.

## S288 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Latest SIL ledger, PROJECT_STATUS, audit JSON, release proof, and discovery contracts share validated shapes. |
| Prompt/template alignment | 5 | Continuous arc followed canonical start/audit/implement/closeout ordering and founder-directed saturation. |
| Derived-view freshness | 5 | Full build + 218/218 build-check passed; generated innovation, sitemap, startup, and public feeds derive from source. |
| Handoff continuity | 5 | Current state, task board, handoff, work log, decisions, SIL, truth audit, CDR, and audit ledger record S288. |
| Contradiction density | 5 | Obelisk authorization and Cloudflare R2 scope remain explicit honest gates; neither is presented as integrated/green. |

**Genome total: 25/25 — green.** Overall project truth remains yellow because provider authorization/scope are incomplete, not because the surfaces disagree.

- Truth changed (S288): **promotion proof is route-aware and honest-dark per route.** `/`, `/vault-member/`, and `/games/franchise-architect/` are observed independently; aggregates include only observed evidence.
- Truth corrected (S288): **one behind production receipt means settling, not stranded.** The CI beacon requires two consecutive behind receipts before raising a stranded deployment.
- Truth changed (S288): **Cloudflare deploy readiness includes the bound R2 resource.** Live token verification + Workers listing pass, but `vaultspark-rum` returns HTTP 403, so the accurate capability class is `scope-error`.
- Truth corrected (S288): **SIL score/session/category truth comes from the latest completed SIL ledger.** A shared parser and integrity gate prevent in-progress intent headings or stale PROJECT_STATUS vectors from winning.
- Truth changed (S288): **`/ip/` is a canonical public proprietary-rights route.** It has unique metadata/voice and is gated alongside privacy, terms, and contact in universal sitemap coverage.
- Truth changed (S288): **the second-order innovation pack is reproducible.** The registered generator emits `docs/INNOVATION_PACK.md` and `--check` fails drift.
- Honest gate (S288): **Obelisk Phase-2 remains authorization- and RP-credential-gated.** The Supabase provider posture is unchanged and no auth migration was silently attempted.

## S286 Protocol Genome

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | PROJECT_STATUS, audit JSON, release proof, and public contracts validate after the hourly rebase. |
| Prompt/template alignment | 5 | Doctor prompt-version check is aligned; startup and closeout protocols ran canonically. |
| Derived-view freshness | 5 | Full build regenerated post-rebase; build:check 215/215 and release proof check pass. |
| Handoff continuity | 5 | Full + compact handoff, work log, state vector, task board, and SIL all record S286. |
| Contradiction density | 4 | Obelisk overclaim was corrected everywhere; one point withheld until behavioral activation and production receipt land. |

**Genome total: 24/25 — green.** Overall project truth remains yellow because the identity migration is explicitly incomplete.

- Truth corrected (S286): **Obelisk is not fully integrated; the old phase-1 passport posture overstated an incomplete scaffold.** Supabase and its normal UI remain active; ~110 direct auth call sites remain; no runtime journey activates Obelisk. Callback storage {identityId, expiresAt, capabilities} disagrees with normalization {sub, token}, so it yields no session. The regex gate misses this. RP credentials and the Supabase JWT/RLS bridge are absent. Posture is now `phase-1-scaffold-incomplete`.
- Truth changed (S286): **Hetzner staging is 200 and candidate-green.** Deploy permissions self-heal; production parity is a separate yellow pre-promotion signal.
- Truth changed (S286): **staging CSP is route-scoped and browser-exact.** Caddy serves 157 bounded policies; real staging replay has zero console errors.
- Truth changed (S286): **startup pressure is a fresh-reader projection**, shared by renderer and freshness gate.
- Truth changed (S286): **public-intelligence and founder-presence are single-flight**, proven as one request each in a fresh browser.
- Truth corrected (S286): **closeout state no longer prints a false SIL denominator or fabricated genome zero.** STATE_VECTOR derives 1000 from PROJECT_STATUS; missing genome dimension inputs are null/unscored.

- Truth corrected (S272): **startup context pressure now derives from `usedTokens / limit`.** The previous renderer treated sub-1 `pctUsed` values as fractions, inflating low context usage into false high-pressure closeout signals. `docs/STARTUP_BRIEF.md` now reports the mathematically derived percent.
- Truth corrected (S272): **startup context age falls back to `PROJECT_STATUS.lastUpdated`.** When `CURRENT_STATE.md` has no `Last updated:` header, the startup brief no longer shows `Context age ?d` if the repo-owned project status has a valid date.
- Truth changed (S272): **startup meter freshness now blocks bad rendered percentages.** `scripts/check-startup-meter-freshness.mjs` parses `% used` from the brief and fails mismatches against the live token ratio.- Honest blocker (S267): **Worker deploy is red because the Cloudflare deploy token lacks R2 bucket permission for the RUM binding.** GitHub Actions Deploy Cloudflare Worker fails in wrangler deploy on /r2/buckets/vaultspark-rum with Cloudflare API error 10000. Local cloudflare.deploy and cloudflare.studio tokens also fail wrangler r2 bucket list; Pages deploy is green, so this is a token-scope gate rather than a code or generated-artifact failure.
- Truth corrected (S267): **field performance authority now excludes unusable lifecycle-noisy RUM samples.** `assets/rum-beacon.js` emits visibility/navigation/page-age context, `cloudflare/security-headers-worker.js` stores it, and `scripts/rollup-rum.mjs` filters no-vital, hidden-start, restored, prerender, and back/forward samples. The corrected state is 27 usable samples and 0 sufficient routes, so homepage LCP and Football GM INP are not closed; they are evidence-gated until clean field data accrues.- Truth corrected (S266): **`/membership-value/` now actually loads the calculator runtime it was already designed to mount.** The page had `data-membership-value-calculator` plus calculator CSS but no `membership-value-calculator.js`, so the interactive value card was blank. `check-page-script-relevance` now fails that missing-runtime class, and `check-orphan-assets --strict` prevents future browser-shipped asset orphans from passing as advisory-only.
- Truth changed (S261): **Trusted Types burndown now has a source-checked active-local manifest.** `scripts/analyze-tt-violations.mjs` writes `.cache/tt-active-local-sinks.json`, and `scripts/check-active-tt-sinks.mjs` proves active-local unresolved HTML-string sinks are 0. Enforcement remains AMBER because live soak reports still show nonzero TT violations and require near-zero fresh soak plus founder-device verification before enforcement.
- Truth changed (S257): **CTA denominator contracts now come from a registry.** `scripts/lib/cta-contract-registry.mjs` declares tracked CTA families, and `scripts/check-cta-impression-contracts.mjs` proves each family's source, shown/click events, rollup family, epoch, and gated-helper invariant.
- Truth changed (S257): **proof-surface substep health is now a committed public-safe artifact.** `scripts/check-proof-surface.mjs` writes `api/proof-surface-diagnostics.json` and `docs/PROOF_SURFACE_DIAGNOSTICS.md`; latest run reports 66/66 passing substeps.
- Truth corrected (S257): **the fresh `/leaderboards/` Trusted Types fallback/skeleton sink was real, but enforcement is still AMBER.** The July 4 reprobe found nonzero evidence (401 `tt:*` keys, 26 counter days/30d); the July 3 leaderboard sink was fixed with DOM row helpers and propagated to generated subpages. TT enforce must still wait for fresh near-zero soak proof and founder real-device verification.
- Truth corrected (S256): **proof-line impressions now mean viewport views.** proof-line:shown previously fired after the proof line rendered, even if the visitor had not seen the bottom-of-page CTA. It now fires only through IntersectionObserver at >=50% visibility, and scripts/check-cta-impression-contracts.mjs guards play-next + proof-line together.
- Truth changed (S256): **build-check health is now a committed public-safe diagnostic feed.** scripts/run-build-check.mjs writes per-step status/duration summaries to pi/build-check-diagnostics.json and docs/BUILD_CHECK_DIAGNOSTICS.md; latest full suite is 167/167 passing, 155.0s total, with check-proof-surface.mjs the slowest step at 45.4s.

- Truth corrected (S255): **`npm run build:check` was not reliably runnable on Windows once the suite exceeded shell command-line limits.** The check chain itself was valid, but invoking it as one huge package-script command failed before the steps could execute. Corrected: `npm run build:check` now calls `scripts/run-build-check.mjs`, preserving the full chain in `build:check:steps` and running 164 direct-exit steps with `shell:false`.
- Truth changed (S255): **page generators now own complete social/discovery head contracts.** `scripts/check-generator-head-contracts.mjs` verifies page-owning generator templates include canonical URL, meta description, `og:image`, and `twitter:image`; rendered-page checks are no longer the only backstop.
- Honest boundary (S255): **Studio Ops `arc-profile.mjs` still misclassifies this repo as infrastructure/internal/FORGE.** This repo executes from local source-of-truth (`website`/`public-live`/`SPARKED`) and shipped Ark cargo `01JSLS5C7NE4AE9D044420DEDA`; no sibling tree was edited.
- Truth corrected (S250): **two prior closeouts (S248, S249) reported "build:check green" while the remote `E2E Test Suite` CI workflow was RED across 4 runs.** The failing `compliance` job's `build-lqip-map --check` flagged coverage drift — the S249 VEILOS/Vorn covers had no placeholder in the committed `data/lqip-map.json` (S249 regenerated it transiently via `npm run build` but never staged it). Local build:check passed off that in-tree regen; CI checked the committed-stale file and failed. Corrected: committed the regenerated map (in-sync, 229 images) and verified the E2E workflow flips to green on the new tip. Lesson recorded (D-S250.1/.2): "build:check green" is not "CI green" — the deploy gate is the REMOTE run, confirmed via `gh run`/beacon, never the local wrapper exit.

- Truth corrected (S248): **a stale `CATALOG_NOTES` override kept the old Velaxis lie alive.** After S247 rewrote the Velaxis page/registry to the Solana no-custody operator cockpit, the catalog note (which feeds Atlas/constellation) still said "Crypto market intelligence dashboard v1.7"; corrected to match the S247 truth.
- Truth clarified (S248): **the homepage hero is now an explicit editorial curation, not an emergent progress ranking.** A `HERO_SPOTLIGHT` source list drives which projects lead the hero; the change is transparent (curation of order + membership only), counts stay catalog-wide-truthful, and `check-hero-spotlight-coherence.mjs` gates that the rendered hero matches the declared curation end-to-end.
- Truth corrected (S248): **the football-gm hero tile linked to a generic landing.** Registry id `football-gm` vs page dir `vaultspark-football-gm/` made the tile resolve to `/games/`; a `PAGE_ALIAS` now routes it to the real page (self-test enforced).

- Truth corrected (S247): **the "INP root-fix is data-blocked (totalSamples: 0)" claim was false.** `rollup-inp-telemetry` read `data/rum-raw.ndjson` — a file no pipeline step writes — and fell back to phase-less aggregates; 217 real `inp:slow_interaction` phase rows existed in `.cache/rum-raw/dt=*`. The rollup now reads the real partitions, its `--check` fails on wrong-source fallback, and `data/inp-breakdown.json` v1.1 carries both phase data and per-route web-vitals INP. Caveat recorded: pre-S247 phase samples are hover-polluted (no `interactionId` filter) — the performance fix waits for clean data.
- Truth corrected (S247): **`/projects/velaxis/` misrepresented the product.** The page sold a generic "real-time crypto intelligence dashboard" — the exact identity the product README explicitly disclaims. Page + FAQ + registry now state the true identity (Solana memecoin operator cockpit, no-custody hard boundary, live at `velaxis.markets`, SPARKED).
- Truth corrected (S247): **four project pages contradicted the nav's status promotion** (velaxis/vorn/promogrind/vault-member: hero "Forge" vs nav "Sparked"; registry truth sparked with live URLs). Fixed and gated by blocking `check-project-status-coherence.mjs`.

- Truth changed (S244): **S243 is now remotely deployed and production-verified.** GitHub Pages deployment for `b432904c2499d1996a63919c1b4effd30a99720b` succeeded; the CI beacon reports E2E, Accessibility, and Lighthouse all green with no dead crons; `api/status-proof.json` carries the refreshed CI/deploy proof; production Worker version `77123fa5-6f33-4995-9a9e-c4c9bebd8299` is live on `vaultsparkstudios.com/*` and `hub.vaultsparkstudios.com/*`.
- Honest dark (S244): **the canonical closeout impact brief renderer is missing locally** (`scripts/render-closeout-brief.mjs` absent), and `arc-profile.mjs` still misclassifies this repo as infrastructure/internal/FORGE despite project status truth being website/public-live/SPARKED.


- Truth changed (S243): **the homepage Studio Signal proof now derives from `/api/status-proof.json`.** The page renders proof freshness/trust from the status-proof source of truth, status-proof now reports 10/10 fresh feeds with trust 100%, raw stale `field-verdicts` is excluded in favor of fresh `field-win`, and uptime freshness now matches its real 6h publication cadence.
- Truth changed (S242): **Oracle and Studio Pulse public intelligence surfaces now render from verified source-of-truth fallbacks.** Oracle no longer blanks on production-like missing private IGNIS output; it reads public ecosystem velocity/state feeds and treats missing cognition/repo arrays as optional. Studio Pulse no longer shows an empty placeholder when founder-confirmed graph edges are absent; it renders public catalog nodes only and labels the no-edge state. Obelisk posture is also corrected: fail-closed verifier route exists, but full identity-provider activation remains gated by real verifier secret/capability and Supabase RLS bridge.

Overall status: yellow — exact-SHA Obelisk staging candidate green; Supabase runtime deploy + real-provider E2E incomplete
Last reviewed: 2026-07-24 (S290)
- Truth corrected (S241): **the homepage no longer renders Portfolio Heartbeat.** The source feed was not accurate enough for a public homepage proof claim, so the mount and homepage runtime fetch paths were removed instead of refreshed cosmetically.
- Truth changed (S241): **the homepage Studio Signal now derives from `/api/public-intelligence.json` portfolio counts** (SPARKED/FORGE) instead of heartbeat pulse cadence.
- Truth changed (S241): **the canonical public Studio Discord invite is `https://discord.gg/rKG9GGaSdu`.** Rendered pages, nav/footer sources, generated public feeds, Studio Hub registry source, and website/social/hub contracts now use it.
- Truth changed (S241): **CI/dead-cron and Genius List observability now self-validate more of their source contracts.** Dead-cron status shape is validated, warnings surface on stdout, startup smoke reads both output streams, and stale Genius List carries are suppressed only when artifact/source evidence exists.
- Honest dark (S241): **do not restore homepage heartbeat claims until an authoritative, self-validating source exists.** INP, Ark HMAC, first push, founder voice, and non-headless visual-tint items remain honestly deferred.- Truth changed (S240): **capability readiness now reads the real Studio Ops capability map when this public repo has no local map.** `scripts/lib/secrets.mjs` resolves sibling `secrets/CAPABILITY_MAP.json`; `check-secrets --for claude.api` reports the required/found key names instead of false `0/0`.
- Truth corrected (S241): **the homepage no longer renders Portfolio Heartbeat.** The source feed was not accurate enough for a public homepage proof claim, so the mount and homepage runtime fetch paths were removed instead of refreshed cosmetically.
- Truth changed (S241): **the homepage Studio Signal now derives from `/api/public-intelligence.json` portfolio counts** (SPARKED/FORGE) instead of heartbeat pulse cadence.
- Truth changed (S241): **the canonical public Studio Discord invite is `https://discord.gg/rKG9GGaSdu`.** Rendered pages, nav/footer sources, generated public feeds, Studio Hub registry source, and website/social/hub contracts now use it.
- Truth changed (S241): **CI/dead-cron and Genius List observability now self-validate more of their source contracts.** Dead-cron status shape is validated, warnings surface on stdout, startup smoke reads both output streams, and stale Genius List carries are suppressed only when artifact/source evidence exists.
- Honest dark (S241): **do not restore homepage heartbeat claims until an authoritative, self-validating source exists.** INP, Ark HMAC, first push, founder voice, and non-headless visual-tint items remain honestly deferred.- Truth changed (S240): **generic HTML Worker responses are buffered before multi-clone cache writes.** The S239 nonce-mode fix now covers the broader `isHtml` path; `check-worker-rewriter-safety.mjs` gates both transform buffering and generic HTML buffering.
- Truth corrected (S241): **the homepage no longer renders Portfolio Heartbeat.** The source feed was not accurate enough for a public homepage proof claim, so the mount and homepage runtime fetch paths were removed instead of refreshed cosmetically.
- Truth changed (S241): **the homepage Studio Signal now derives from `/api/public-intelligence.json` portfolio counts** (SPARKED/FORGE) instead of heartbeat pulse cadence.
- Truth changed (S241): **the canonical public Studio Discord invite is `https://discord.gg/rKG9GGaSdu`.** Rendered pages, nav/footer sources, generated public feeds, Studio Hub registry source, and website/social/hub contracts now use it.
- Truth changed (S241): **CI/dead-cron and Genius List observability now self-validate more of their source contracts.** Dead-cron status shape is validated, warnings surface on stdout, startup smoke reads both output streams, and stale Genius List carries are suppressed only when artifact/source evidence exists.
- Honest dark (S241): **do not restore homepage heartbeat claims until an authoritative, self-validating source exists.** INP, Ark HMAC, first push, founder voice, and non-headless visual-tint items remain honestly deferred.- Truth changed (S240): **the genius list now uses fresh CI truth from `api/ci-status.json` and suppresses later-proven historical carries.** CI now renders all-green when `ci-status.json` is fresh and all-green; stale OG/proof/VideoGame/workflow-cache/old-CI/Lighthouse/scheduled-workflow rows no longer promote as open work.
- Truth corrected (S241): **the homepage no longer renders Portfolio Heartbeat.** The source feed was not accurate enough for a public homepage proof claim, so the mount and homepage runtime fetch paths were removed instead of refreshed cosmetically.
- Truth changed (S241): **the homepage Studio Signal now derives from `/api/public-intelligence.json` portfolio counts** (SPARKED/FORGE) instead of heartbeat pulse cadence.
- Truth changed (S241): **the canonical public Studio Discord invite is `https://discord.gg/rKG9GGaSdu`.** Rendered pages, nav/footer sources, generated public feeds, Studio Hub registry source, and website/social/hub contracts now use it.
- Truth changed (S241): **CI/dead-cron and Genius List observability now self-validate more of their source contracts.** Dead-cron status shape is validated, warnings surface on stdout, startup smoke reads both output streams, and stale Genius List carries are suppressed only when artifact/source evidence exists.
- Honest dark (S241): **do not restore homepage heartbeat claims until an authoritative, self-validating source exists.** INP, Ark HMAC, first push, founder voice, and non-headless visual-tint items remain honestly deferred.- Truth changed (S240): **orphan shell CSS assets are gone.** The three tracked, unreferenced `assets/style.shell-*.css` files reported by the shell orphan check were removed; `check-orphan-shell-assets` now reports no orphans.
- Honest dark (S240): **INP root-fix remains data-blocked** — `data/inp-breakdown.json` totalSamples=0; no route/handler/phase root-cause claim should be made until real samples exist.- Truth changed (S238): **`api/feed-publishers.json` is a new public, committed provenance inventory** generated by `scripts/check-feed-publisher-manifest.mjs` from the `SURFACES` table in `check-trust-feed-freshness.mjs`. It maps every public trust feed to its generator script, exact recovery command, scheduled workflow, and freshness ceilings; it is advertised in `agents.json` (feed catalog) for agent discoverability. Churn-free write (preserves `generatedAt` when feeds content unchanged).
- Truth changed (S238): **12 public pages gained bespoke OG share cards** (7 pathways, 3 Solara, membership-value, feedback) via `build-og-cards.mjs` `PUBLIC_NO_OG`; their `og:image`/`twitter:image` now point at real rasterized PNGs in `assets/og/`. The other 42 card-less pages are explicitly classified intentionally-dark in `check-og-images.mjs`; the gate ERRORS on any new card-less public page that is neither carded nor allowlisted (was warn-only).
- Truth changed (S238): **stale/blocked trust-feed messages now name the exact recovery command** (`check-trust-feed-freshness` reads `recover` from `SURFACES`), and `check-feed-publisher-manifest.mjs --recover-stale` can execute it. No fabricated freshness data — each feed self-reports `generatedAt`.
- Honest dark (S238): **INP root-fix remains data-blocked** — `data/inp-breakdown.json` totalSamples=0; no performance root-cause claim until real field samples exist.
- Truth changed (S235): **`oracle/answers/index.json` is a new public, committed Oracle answer corpus** generated by `scripts/build-oracle-answers.mjs` from public feeds only. It contains source-backed answers with structured citations and `runtimeCost: "zero"`; `assets/ignis-answer-engine.js` reads it before keyword fallback. `agents.json` exposes `oracle.answer.lookup`; `.well-known/llms.txt` links the corpus.
- Truth changed (S235): **`/membership-value/` now includes an interactive value calculator** sourced from canonical tier price data. The calculator emits `value-calc:compute`; the Worker RUM allowlist admits that event, so telemetry is accepted rather than silently dropped.
- Truth corrected (S235): **startup brief signals no longer claim false dates or false SIL collapse.** `render-startup-brief.mjs` no longer treats numeric `silLastSession` as a date (fixed `Last active: 20632d`), missing local revenue signal is neutral, and `sil-forecaster` parses compact v3 category lines (rendered forecast 989/1000, not 0/1000).
- Deployment truth (S235): **production Worker version `97c7daa5-27df-49c1-89a1-de54586ef8cb` is live** with the agent-friendly generic HTTP client policy and the `value-calc:compute` RUM allowlist. Live smokes returned 200 for `curl/8.0` on `/` and `python-requests/2.31` on `/agents.json`.
- Honest dark (S235): **INP root-fix remains data-blocked.** `data/inp-breakdown.json` has zero samples/routes; no root-cause performance claim should be made until real field samples exist.- Truth changed (S209): **the dead-CTA detector is now recency-bounded.** `rollup-rum-ux.mjs` `families[]` sums impressions over `WINDOW_DAYS` (30) but a family may now declare a `epoch` floor; `play-next` epoch = `2026-06-18` (its S207 retiming). All 18 prior `play-next:shown` impressions predate the epoch (funnel data reaches 2026-06-14), so they no longer count against the retimed copy — `api/dead-ctas.json` `deadCount` is **0** (honest "insufficient post-retiming data", not "dead"). The family carries `since: 2026-06-18`. Re-measure rotation only once post-epoch impressions accrue. See D-S209.1.
- Truth changed (S209): **`api/citation.json` synced to its source feeds** — the uptime claim advanced 88→89 checks (the `status-proof.json` source updated; `asOf` derives from the freshest source date, determinism preserved). `build-citation --check` green.
- Truth reconciled (S209): **`PROJECT_STATUS.json` SIL fields resynced to the SIL.md ledger** — `silScore`/`silCategoriesV3` had drifted from the authoritative SIL.md entry. The JSON is a derived mirror; the SIL.md entry is source of truth (D-S209.2).
- Truth changed (S208): **`api/public-intelligence.json` (the catalog) is now the singular source of truth for project counts, links, AND page existence.** The press-kit portfolio counts derive from it (`build-portfolio-counts.mjs`, number→word for prose) — joining the hero + studio-pulse, which already auto-derive; no hand-maintained count surface remains. Every Atlas + hero link is verified to resolve to a real on-disk page or a valid (non-dev-host) live URL (`check-project-links.mjs`). New public projects auto-get a studio page (`build-forge-project-pages.mjs`). The website is self-validating against the catalog at build time.
- Truth changed (S208): **the catalog now surfaces 20 public projects** (was 11) — the local `studio-hub/src/data/studioRegistry.js` was synced to cover the canonical public set (Seamline, Hashmark, SHADOW, Concurrent, Ouren, SparkRaid, Syntha, Obelisk added). **Live product URLs are now accurate + external-first:** Velaxis → velaxis.markets, PromoGrind → promogrind.bet, Vorn → joinvorn.com, VEILOS → veilos.io (all SPARKED with dual buttons); Obelisk references obeliskgate.com. A DEV_HOST guard ensures railway/pages.dev/workers.dev never surface as a public CTA. `check-registry-freshness.mjs` (advisory, sibling read-only) now surfaces any future local↔canonical divergence so it can't go silent.
- Truth changed (S208): **S207's "SEALED purged sitewide" claim was FALSE** — the footer status legend rendered `⬡ SEALED — Vault sealed` on 89 pages + a `sealed-vault-row` component used it as a status badge. Now genuinely purged (legend root-fixed at the propagator + components/prose migrated); `check-vocabulary-consistency.mjs` hardened to scan the footer so the retired status vocab can't recur. The studio's evocative "seal/sealed" brand metaphor (Canon's "sealed record", narrative "sealed lore", the offline page) is intentionally preserved — only the retired STATUS label was removed.
- Truth changed: **`/atlas/` is a new public page** — the ecosystem map, server-rendered from `api/public-intelligence.json` by `scripts/build-atlas.mjs` (Sparked/Forge/Vaulted groups + ItemList JSON-LD); in the Studio nav (91 pages) + sitemap. Stays current with the catalog by construction.
- Truth changed: **"SEALED" is retired studio vocabulary** — it duplicated VAULTED and was purged from every surface (hero, Atlas, homepage strip, accessibility + leaderboard legends, Oracle lifecycle donut, Portfolio Heartbeat, traction scoreboard, ignis-project-block). The live status is **SPARKED**, never "Live". Lifecycle canon: `docs/VAULT_LIFECYCLE.md` (FORGE→SPARKED→VAULTED, umbrella VAULT, reversible UNVAULT/RESPARK). Proposed to Studio Canon via Ark.
- Truth changed: **hero tile links are status-aware** — SPARKED→live site, FORGE→studio page (no raw dev URLs); MindFrame no longer points at its railway URL. Per-project categories are real (MindFrame = AI Intelligence, etc.).
- Truth changed: **the homepage hero is now the fused cinematic-split + living-portfolio** (live on prod — `prod-verify-wave` `/` sentinel `hero-showcase` PASS). The right showcase is a server-rendered bento of REAL project tiles (`scripts/build-hero-portfolio.mjs` from `api/public-intelligence.json`) with legible titles, status dots, type kickers, CTAs, monograms, + an ItemList JSON-LD for agents. Counts (3 live · 8 forge · 27 total) are data-derived. The old centered text-only hero is superseded; `?hero=classic` only reverts the background glow treatment, not the new layout.
- Access incident (resolved): a parallel Obelisk-login change briefly added a BLANKET auth gate to `index.html` redirecting all visitors to `obeliskgate.com`; reverted in `ede02ece` ("remove accidental blanket auth gate"). Current prod `index.html` has NO redirect (verified, browser UA → 200). `obeliskgate.com` now appears ONLY in `login.html` (the intended Obelisk IdP for the login page). Residual visitor lockouts are stale client state (cached 301 / cookie) — fixed by clearing site data; the SW navigation handler is network-first so it serves fresh HTML.
- Post-closeout truth changed: **the `TRIAL50` 50%-off offer is now REAL** — a live Stripe coupon (`vMXTeDFL`, 50% off, duration once) + active promotion_code `TRIAL50` exist; `create-checkout` resolves them and applies the discount. The earlier "honestly shows expired until the coupon exists" caveat no longer applies — the discount is live end-to-end.
- Post-closeout truth changed: **`cloudflare.vapid` capability is READY** — VAPID P-256 keypair provisioned in the gateway. NOTE: the push *feature* is NOT live yet (no Worker push endpoint / client subscribe UI / pinned `web-push`); the credential is provisioned but no notifications send. Don't claim push is live.
- Post-closeout truth changed: **hero v2 is the DEFAULT homepage hero** (single centered glow + faster wordmark + earlier CTAs); the original 3-glow hero is now reachable only via `?hero=classic` / `localStorage('heroClassic')`. The S205 "v2 is flag-gated behind `?hero=v2`" statement is superseded.
- Post-closeout truth changed: **the Worker serving prod is `v9c4395c7`** with the S207 RUM allowlist (prefixes `cta`, `oracle-feedback`; statics `passport:inbound`, `oracle:graph_traverse`). Beacons for those families are no longer dropped at the edge.
- Session 207 truth changed: **`api/oracle-feedback-themes.json` is a new derived feed** (`scripts/build-oracle-feedback-themes.mjs`). Ranks Oracle topics by thumbs-down "tell us more" submission volume, attributed via the `oracle-feedback:<cluster>` RUM family. Free-text feedback is NEVER transmitted (privacy) — only the topic cluster. `honestDark:true` until 5+ submissions (currently dark — 0 submissions in field data).
- Session 207 truth changed: **`data/cta-state.json` is a new derived feed** (`scripts/build-cta-state.mjs` from `data/cta-variants.json` + `api/dead-ctas.json`). Holds the active copy-variant index per tracked CTA. Deterministic/idempotent — rotation advances only on `--advance`. Currently `play-next=v0` (the S207 retimed copy; deadCycles=0, not dead). **S209 NOTE:** the recency epoch (D-S209.1) means play-next is no longer flagged dead at all — its pre-2026-06-18 impressions are excluded — so there is no rotation pressure until post-epoch impressions accrue.
- Session 207 truth changed: **`data/wave-manifest.json` lists the current wave's expected prod surfaces**, consumed by `scripts/prod-verify-wave.mjs` to assert liveness on the pages.dev origin. At closeout: all S206 artifacts live; the new S207 passport copy ("Forge your own Vault Passport") is correctly PENDING on prod (committed, not yet CF-Pages-deployed) — the verifier flagged it by design.
- Session 207 truth changed: **the cross-game play-next card now reveals on engagement, not above-the-fold.** Its `play-next:shown` impression now fires only on real reveal (scroll ≥60% / 45s dwell / exit-intent), so the `api/dead-ctas.json` 18-shown/0-click signal will be re-measured under the new timing.
- Session 207 truth changed: **the trial offer's target moved from `/join/` to `/vaultsparked/`** (D-S207.1) — the discount now lands on the paid checkout that can actually honor it. The real 50%-off requires a Stripe `TRIAL50` coupon (founder); until then the path honestly surfaces "Promo code not found or expired".
- Session 206 truth changed: **`/vault-member/passport/` is a new auth-gated page** — not indexed, not in sitewide nav, not in nav-orphan checks. It renders a member identity card with rank, tenure, achievements. Source: `vault_members` Supabase table via `VSSupabase.auth.getSession()`. The `passport:viewed` and `passport:shared` RUM events emit on load and share-tap.
- Session 206 truth changed: **`api/oracle-query-insights.json` is a new derived feed** (from `scripts/build-oracle-query-insights.mjs`). Contains chip interaction counts, top cluster summaries, and `honestDark:true` when `totalAnswers < 10`. Not yet consuming real field data (totalAnswers=0 at ship time; feed is correct but dark until Oracle traffic arrives).
- Session 206 truth changed: **`api/constellation-activity.json` is a new derived feed** (from `scripts/build-constellation-activity.mjs`). Aggregates `constellation:unlock:*` events from `data/rum-ux-history.ndjson`. `honestDark:true` when `totalUnlocks < 3`. Currently `honestDark:true` (0 unlocks in field data).
- Session 206 truth changed: **`scripts/build-parallel-phase.mjs` is now in the `npm run build` pipeline** — runs 13 independent generators in parallel via `Promise.allSettled`. Serial generator calls removed from `package.json` build script. The 13 generators it covers: `build-og-cards`, `build-changelog-narrative`, `build-entity-graph`, `build-ai-canonical-pages`, `build-ignis-roi`, `build-commit-map`, `build-forge-feed`, `build-feedback-provenance`, `build-ship-receipts`, `build-field-win-proof`, `build-oracle-query-insights`, `build-constellation-activity`, `build-ark-signature-dossier`.
- Session 206 truth changed: **`ignis-answer-engine.js` now carries prefix cache logic** (`vs_ignis_prefix_cache` localStorage key, 20 LRU entries, 24h TTL) and an **oracle feedback form** (👎 vote expands to a `.vs-ignis-fb-form` text input; submit emits `oracle:feedback_submitted`). Both additions use CSS classes defined in `ensureStyles()` — no inline `style=` attributes (RUNTIME_TARGET constraint respected).
- Session 205 truth changed: **`data/ignis-search-index.json` now carries entityType and relatedEntities[] fields on 15 of 31 documents.** Built at `npm run build` from `data/game-registry.json` + a static entity map in `build-ignis-search-index.mjs`. The `relatedEntities[]` field contains slug + label + type for up to 4 related entities. These fields are passed through to the `ignis-answer-engine.js` answer rendering pipeline where they appear as "Related:" chips. Truth claim: a doc with `entityType: 'game'` and `relatedEntities` in the index has those chips rendered to the user — this is verifiable by asking the Oracle about a game and checking the answer footer. 16 docs with NO entityType are left as is (they are non-game/non-hub pages where entity context is not meaningful).
- Session 205 truth changed: **`/membership-value/` and `/vaultsparked/` now redirect via Worker Layer 0c 301s** to `/membership/#benefits` and `/membership/#tiers` respectively. Anyone with a saved link to the old URLs lands on the correct anchor of the tabbed hub. The `/vaultsparked/` HTML page still exists in the repository as a redirect stub only — the canonical membership experience is `/membership/` with the sticky tab nav.
- Session 205 truth changed: **`api/changelog-narrative.json` is a new derived SOUL-voice feed.** Generated by `scripts/build-changelog-narrative.mjs` from `api/commit-map.json`. Its summaries are written in plain English with SOUL-voice verb patterns, not raw commit message text. This feed is distinct from the raw changelog — it is a visitor-facing interpretation layer, not a source of truth for what was shipped (that remains `api/commit-map.json`).
- Session 205 truth changed: **`api/dead-ctas.json` is a new derived feed.** Generated by `scripts/check-dead-ctas.mjs` from `api/funnel-summary.json`. It lists CTAs that have been shown ≥5 times with 0 clicks. Currently 1 entry: `play-next` (shown 18, click 0). This is informational — the gate is advisory, not a hard build fail.
- Session 203 truth changed: **The public studio narrative is now self-consistent with the FORGE/SPARKED/VAULTED canon and the full portfolio.** The VaultSpark Manifesto (`/studio/`) and 6 echoing surfaces (homepage hero + "Inside The Vault", studio FAQ, press short bio, universe mythology, join subtext) were rewritten to (a) describe the connected portfolio — games, cinematic worlds, creative/trading tools, AI-native intelligence — not games-only; and (b) remove the lifecycle contradiction (old copy asserted a sparked world "cannot be un-sparked / cannot go back into containment / permanent," contradicting the real VAULTED status; the studio page's own "How We Build" step 03 already documented re-sealing). Deployed live; apex `/studio/` verified serving the corrected copy. Note: a `build-public-status` proof-feed drift is pre-existing (present on a clean tree), not introduced here — regenerate via `node scripts/build-public-status.mjs` when desired.
- Session 200 truth changed: **The Oracle 60-day heatmap + smart-insights now render on production from a committed public feed.** `api/ecosystem-velocity.json` (generated by `scripts/build-oracle-velocity-public.mjs`, daily commit series only — no internal data) is the deployed source `oracle-extra.js` falls back to when the gitignored `/ignis/output/ecosystem-velocity.json` 404s. Previously those panels sat at "Loading…" for every public visitor. Co-activity/IGNIS insight cards self-skip without internal data (honest partial render).
- Session 200 truth changed: **Game cards carry bespoke generated cover art** (`assets/covers/<class>.png` via `scripts/build-game-covers.mjs`) layered over the per-game accent gradient fallback; the gradient is the load/failure layer, not the primary art. The dead-end "Gridiron GM Play" grid card was removed (the `/games/gridiron-gm-play/` URL still exists as a redirect target).
- Session 200 truth changed: **The homepage "initiatives" count is now derived, not asserted.** `assets/home-initiative-counter.js` renders live live/forge/sealed counts from `api/public-intelligence.json` (honest empty state — hidden if the feed is down), replacing the static "27 initiatives" copy.
- Session 195 truth changed: **BreadcrumbList structured data now covers all indexable public pages** (86, up from 57). `scripts/inject-breadcrumb-jsonld.mjs` derives the trail from URL path + page `<title>` and injects one schema.org block before `</head>`; idempotent. Its `--check` mode is a coverage gate folded into the `check-proof-surface` orchestrator (no cmd.exe build:check-chain growth). Homepage + `.ai/` machine pages + internal portals intentionally excluded.
- Session 195 truth changed: **`/security/` is the public trust surface and now renders a verifiable posture**, not a flat control list — `security-posture.js` adds an overall verdict (N of M controls verified from live repo evidence), a live uptime card from the first-party probe, and a status-proof.json link. `/obelisk-passport/` is auth-only (login/callback) — there is NO public passport landing page; do not advertise one.
- Session 195 truth changed: **INP is now an enforced field-budget signal.** The beacon already captured INP and `pull-rum-summary` already computed `p75.inp`; `check-perf-budget` now evaluates it against `fieldBudget.inp`, guarded so it stays dormant (never false-fails) until a route's field p75 carries INP. Conversational IGNIS + Cmd+K inline answers are client-side over the existing index — **no new edge-LLM cost** (CANON-029).
- Session 191 truth changed: **`api/public-status.json` is now a DERIVED feed, not a hand-seed.** Generated by `scripts/build-public-status.mjs` from live public feeds (public-intelligence + heartbeat + commit-map); it was previously a frozen 2026-05-22 hand-committed seed that would have crossed its 720h status-proof threshold on 2026-06-21 and dragged the public trustScore. Deterministic (date-of-freshest-source `generatedAt`; stable activity-derived `ignisHeartbeatAt`).
- Session 191 truth changed: **New public surface `api/citation.json`** (via `scripts/build-citation.mjs`) — structured, dated, sourced citation facts for AI agents, discoverable via the agents.json discovery block + a Citation line in `.well-known/llms.txt`. Claims are emitted only when their source confirms them; license declared Proprietary per CANON-008.
- Session 191 truth changed: **`api/status-proof.json` now includes the conversion funnel** as an `honestDarkOk` feed (graded present+fresh, never stale) and carries a `summary.seedRisk` array flagging posture feeds past half their staleAfter window (currently staging-health 92%, security-posture 54%).
- Session 191 verification truth: **All 27 gates exercising this session's changes pass individually**; `build:check` end-to-end is blocked ONLY by a pre-existing untracked `obelisk-passport/` WIP directory (not created this session, not in git HEAD, not part of the push) failing the nav-orphan disk crawl. Since it is untracked it will not be pushed, so CI's build:check (run on the pushed tree) stays green.
- Session 182 truth changed: **A live production outage occurred and was fixed.** The apex hung (Worker self-loop fetching its own route post-Pages-migration); `pages.dev` origin was healthy throughout. Fixed via by-hostname origin fetch + a post-deploy liveness gate (`scripts/smoke-live.mjs`) + auto-rollback. Site verified healthy (6/6 smoke); Worker deploys green in CI.
- Session 182 truth changed (correction): **`build:check` is NOT green locally**, contrary to the S181 claim below. Non-deterministic `--check` gates (`build-ignis-search-index`, `sanitize-public-oracle-feed`) report stale immediately after `npm run build` regenerates them. This is logged as audit finding #23. Overall status stays green because the *site* is up, Worker deploys are green, and secret + supply-chain scans are clean — but the local build gate's green/red signal is not currently trustworthy.
- Session 182 truth changed: **Edge-fn security fixes are committed but NOT yet deployed.** Error-redaction (create-checkout, stripe-webhook, assign-discord-role) and odds env-CORS are in the repo but require `supabase functions deploy <name>` to take effect (no CI deploy exists for edge functions). `/v/rum` rate-limiting IS live (Worker deployed).
- Session 181 truth changed: **AI discovery health is now a public generated artifact.** `scripts/build-ai-discovery-health.mjs` publishes `api/ai-discovery-health.json` from the same validators as `check-ai-discovery-spine.mjs`; current state is `healthy` with 13 public projects, 8 manifest shards, 8 llms shards, header discovery present, and no dead internal URLs. `/status/` renders this as an "AI discovery spine" live-signal tile.
- Session 181 truth changed: **The active task-board runway is singular and build-checked.** `scripts/check-stale-open-tasks.mjs` now flags multiple active `Now` sections before the first `Previous` block and multiple current `Human Action Required` sections. `TASK_BOARD.md` currently has one S181 runway and one current founder-action block; older blocks are preserved as historical.
- Session 181 verification truth: **`npm run build` and `npm run build:check` passed after S181 changes.** The final gate crawled 108 HTML files with 0 status failures and 0 blocking-script findings. The website overlay's mobile Lighthouse >=90 check remains CI-owned through `.github/workflows/lighthouse.yml`; no repo-local Lighthouse runner exists without downloading tooling.
- Session 179 truth changed: **The AI-discovery spine is complete and self-consistent.** `/agents.json` now exists (generated by `scripts/build-agents-json.mjs` from `ignis/output/ecosystem-state.json`) and pairs with `.well-known/llms.txt` + the per-project `llms-full.txt` shards. `scripts/check-ai-discovery-spine.mjs` (build:check gate) enforces agents.json ⨯ llms.txt shard-set equality + no dead internal URLs. Building it removed pre-existing **phantom shards** from llms.txt's index (3 pure-forge projects with no page) and corrected a stale call-of-doodie URL, so the spine no longer advertises any unresolvable surface.
- Session 179 truth changed: **Every indexable public page is guaranteed a meta description.** `scripts/check-meta-descriptions.mjs` (build:check gate) hard-fails any indexable, non-internal, non-noindex page missing or with an empty description (advisory on length). 86 pages pass, 0 errors.
- Session 179 truth changed: **The sitewide nav active link is semantically marked.** `propagate-nav.mjs` now emits `aria-current="page"` (was 0 occurrences) on the active link across all pages.
- Session 179 verification truth: **`npm run build` and `npm run build:check` passed after S179 changes.** The final gate crawled 108 HTML files with 0 status failures and 0 blocking-script findings, including the 2 new self-tested gates (ai-discovery-spine 10/10, meta-desc 8/8). Advisory signals unchanged (no RUM field samples on the new boundary yet; `/` field verdict pending; 10 over-long meta descriptions flagged advisory; three membership/vaultsparked orphan assets still await a founder rewire/delete decision).
- Session 170 truth changed: **Long-tail studio posture is now build-enforced.** `scripts/check-longtail-studio-posture.mjs` covers representative project, policy, terms, FAQ, and journal surfaces so professional creative studio framing extends beyond main wayfinding pages.
- Session 170 truth changed: **Ask IGNIS disclosure is local-first where the product is local-first.** `/privacy/` and `/terms/` now distinguish local cited retrieval from model-backed gated features; `scripts/check-ai-disclosure-alignment.mjs` prevents old blanket Anthropic forwarding claims from returning.
- Session 170 truth changed: **The inline-style extractor is a supported maintenance utility.** `scripts/extract-inline-styles.mjs` now has `--check`, `--list-targets`, and target validation; the workflow is documented in `docs/STUDIO_THEME_EVOLUTION_SYSTEM.md`.
- Session 170 verification truth: **`npm run build` and `npm run build:check` passed after S170 changes.** The final gate included the new long-tail and AI disclosure checks and crawled 108 HTML files with 0 status failures and 0 blocking-script findings. Advisory signals remain non-blocking: no RUM field samples yet, `/` synthetic LCP remains advisory, portfolio coherence reports 4 baseline missing public dirs, and three feature-bearing membership/vaultsparked orphan assets still require a rewire/delete decision.
- Session 169 truth changed: **Professional studio posture is now enforced across the main wayfinding surfaces.** Home, `/studio/`, `/projects/`, `/games/`, `/universe/`, `/membership/`, and `/roadmap/` now frame VaultSpark as a professional creative studio with a connected portfolio, Studio OS, public momentum, identity layer, and release discipline.
- Session 169 truth changed: **The intelligence style contract is strict.** The S168 advisory inline-style baseline was extracted from the seven target pages, runtime feedback/social/security renderers now use class-based markup, and `scripts/check-intelligence-style-contract.mjs --strict` is wired into `npm run build:check`.
- Session 169 truth changed: **The Studio Theme Evolution System exists.** `docs/STUDIO_THEME_EVOLUTION_SYSTEM.md` documents posture and copy floor; `assets/style.css` includes `.vs-immersive-band`, `.vs-section-kicker`, `.vs-signal-grid`, and `.vs-proof-note`; `scripts/check-studio-theme-evolution.mjs` guards the contract.
- Session 169 verification truth: **`npm run build` and `npm run build:check` passed after S169 changes.** The final gate crawled 108 HTML files with 0 status failures and 0 blocking-script findings. Advisory signals remain non-blocking: no RUM field samples yet, `/` synthetic LCP remains advisory, portfolio coherence reports 4 baseline missing public dirs, and three feature-bearing membership/vaultsparked orphan assets still require a rewire/delete decision.
- Session 168 truth changed: **Public studio positioning now leads with professional studio depth, not solo-origin proof.** `/studio/` metadata/body copy was rewritten around VaultSpark as a professional creative studio with Studio OS, portfolio standards, release discipline, public intelligence, and collaboration posture. Solo-bet phrasing was also removed from `games/index.html`, `journal/vault-opened/index.html`, and `roadmap/index.html`.
- Session 168 truth changed: **`scripts/check-studio-content-posture.mjs` is now the public copy posture guard.** It scans 117 public HTML files for solo-bet framing and required professional studio posture terms, and is wired into `npm run build:check`.
- Session 168 truth changed: **Signed-in member state now has focused browser proof and a stronger body/html attr contract.** `tests/signed-in-member-state.spec.js` seeds Supabase localStorage and passed 2/2 in Chromium; `assets/signed-in-state.js` reapplies signed-in attrs to both `html` and `body` after boot. `scripts/check-session-state-contract.mjs` guards the ambient ordering contract.
- Session 168 verification truth: **`npm run build` and `npm run build:check` passed after S168 writeback.** The final gate crawled 108 HTML files with 0 status failures and 0 blocking-script findings. Advisory signals remain non-blocking: no RUM field samples yet, `/` synthetic LCP remains advisory, portfolio coherence reports 4 baseline missing public dirs, intelligence inline-style debt is advisory, and three feature-bearing membership/vaultsparked orphan assets still require a rewire/delete decision.
- Session 167 truth changed: **Signed-in member state is now sitewide browser truth.** `assets/signed-in-state.js` reads persisted Supabase auth storage, normalizes the session, stamps `data-vs-signed-in` on both `body` and `html`, and emits `vs:session-ready`; `assets/account-chip-loader.js` lazy-loads the top-right dropdown when a valid session or account intent exists. `assets/visit-depth.js` and `assets/rank-orb.js` now suppress anonymous "become a member" surfaces for signed-in users.
- Session 167 truth changed: **The S167 broad website audit was implemented in the worktree.** New public surfaces and contracts include `/nervous-system/`, `/pathways/` plus six child pages, `api/nervous-system.json`, `data/intent-graph.json`, `data/ignis-search-index.json`, `api/feedback-decision-board.json`, `api/social-dashboard-public.json`, `api/security-posture.json`, and `api/ux-decision-ledger.json`.
- Session 167 verification truth: **`npm run build` and `npm run build:check` passed after closeout writeback regenerated public intelligence.** The final gate crawled 108 HTML files with 0 status failures and 0 blocking-script findings. Advisory signals remain non-blocking: no RUM field samples yet, `/` synthetic LCP remains advisory, portfolio coherence reports 4 baseline missing public dirs, and three feature-bearing membership/vaultsparked orphan assets still require a rewire/delete decision.
- Session 165 continuation truth changed: **S164 completion is now proven against the current worktree.** `docs/AUDIT_2026-05-26.{md,json}` still shows 4/4 audit items shipped, `docs/IMPLEMENT_PLAN.md` records the shipped sequence, and a fresh verification pass ran `npm run build:check`. The first pass caught deterministic generated drift; `npm run build` refreshed the public derived artifacts, and the second `npm run build:check` passed end-to-end.
- Session 164 continuation truth changed: **Generated public intelligence is now refreshed to the current S164 state.** A live `npm run build:check` caught stale `api/public-intelligence.json` and related contract artifacts. `npm run build` refreshed deterministic public artifacts, then `npm run build:check` passed end-to-end. This does not change product behavior; it closes the evidence gap between S164's handoff and current generated outputs.
- Session 164 truth changed: **The command palette is no longer an ambient-bundle source.** `assets/command-palette-loader.js` is now in `AMBIENT_SOURCES`; it injects `/assets/command-palette.js` only after Cmd/Ctrl+K or mobile search intent. `report-ambient-coverage --check` fails if the heavy palette returns to `AMBIENT_SOURCES`, and `tests/ambient-bundle-integrity.spec.js` verifies lazy injection plus visible palette open on local Chromium.
- Session 164 truth changed: **`api/nav-sheet-stats.json` is the mobile-sheet default-swap decision artifact.** It is generated by `scripts/build-nav-sheet-stats.mjs` from allowlisted raw RUM `ux` events only. Current artifact source is `none`, 0 opens, `defaultSwapReady:false`; therefore the bottom-sheet nav default remains unflipped.
- Session 161 truth changed: **The `/` LCP regression is RESOLVED in production.** The Worker HTML edge-cache fix (commit `30514b9b`) was committed in S160-carries but never pushed; S161 pushed it and `cloudflare-worker-deploy` deployed it. A fresh prod trace confirms `/` desktop LCP 14,528ms → 2,756ms (−81%). Note: `data/perf-history.ndjson` still contains the pre-fix 14.5s samples (append-only) — they are historical, not current. perf-budget `--strict` stays advisory: absolute budgets are unmet on the GitHub Pages origin (2.7–6.3s, FCP===LCP, TTFB-bound), which is the next ceiling, not a layout/render bug.
- Session 161 truth changed: **`/membership/` journey stage is set pre-paint on `<html>`.** `assets/membership-journey.js` writes `documentElement` (not `body`); an inline `<head>` script applies the visit-count stage before first paint; journey CSS targets `html[data-journey-stage]`. The canonical visit-count key is `vs_visit_count` (set by `intent-state.js`), not `vs-visit-count`.
- Session 157 truth changed: **Trusted Types report-only no longer depends on the R2 bucket unlock.** The Cloudflare Worker now emits a report-only Trusted Types CSP header and `Reporting-Endpoints` for `/v/tt-report`; that route samples reports at 0.5%, privacy-minimizes payloads, and stores a rolling 1000-entry/day `tt:` ring in the existing `RATE_LIMIT` KV namespace with 24h TTL.
- Session 157 truth changed: **`docs/AUDIT_2026-05-22-S156.json` is now the machine-readable sidecar for the S156 audit addendum.** The Markdown audit and `docs/IMPLEMENT_PLAN.md` both include execution status for the S156 items.
- Session 157 verification truth: **`npm run build:check` passed end-to-end after the Trusted Types KV route.** Advisory signals remain non-blocking: production `/` desktop perf history still reflects the pre-validation regression, portfolio coherence has 4 report-only missing dirs, protocol script info reports 2 missing scripts, and one orphan shell asset is warn-only.
- Session 152 truth changed: **External production/staging perf proof is now self-gated by deploy parity.** `scripts/measure-page-performance.mjs` verifies shell fingerprint parity for external `--check --base=...` runs before launching browser measurement unless `--skip-deploy-parity` is passed.
- Session 152 truth changed: **Disk headroom is now a first-class diagnostic.** `scripts/check-disk-headroom.mjs` reports free disk and generated project-local cleanup candidates without deleting anything; `npm run verify:disk-headroom` exposes it. Current S152 proof is 37MB free and 204MB reclaimable from generated artifacts.
- Session 152 truth changed: **Compliance velocity includes actionable sibling drift detail.** `scripts/track-compliance-velocity.mjs` persists current failing projects/issues in `context/COMPLIANCE_HISTORY.json` and `docs/COMPLIANCE_HISTORY.md`; `scripts/check-compliance-velocity.mjs` is a shim to that canonical tracker.
- Session 151 truth changed: **Homepage below-fold intelligence is owned by `assets/home-idle-loader.js`.** `index.html` keeps hero/nav-critical scripts direct, but heartbeat, studio milestones, home intelligence, personalization, stats, IGNIS live, micro-feedback, and showcase spine now load after idle. `data/renderer-contracts.json` and `scripts/check-s151-contracts.mjs` guard this boundary.
- Session 151 truth changed: **Deploy parity is required before live perf proof.** `scripts/check-deploy-parity.mjs` compares target shell asset fingerprints to `assets/shell-manifest.json`; `npm run verify:deploy-parity` runs the local form. Production/staging performance traces should not be interpreted as post-deploy evidence until parity passes.
- Session 151 truth changed: **Forge Window is again the public label while `/studio-pulse/` remains the route.** `scripts/propagate-nav.mjs` now emits Forge Window in nav/footer copy, and `/studio-pulse/index.html` metadata/body labels match. This supersedes stale S118 user-facing "Studio Pulse" label drift without changing the URL.
- Session 151 truth changed: **`scripts/check-s151-contracts.mjs` is the structural guard for S151 work.** It fails on homepage idle-loader drift, missing deploy-parity self-test/parser coverage, stale public `/studio-pulse/` anchor labels, or `/studio-pulse/` title drift. Wired into `npm run build:check`.
- Session 138 truth changed: **Oracle Layer 3 constellation read is live in repo.** `/oracle/` now includes shareable two-project comparison via `?compare=a,b`, cross-project gravity cards, and velocity-chart event markers. `assets/ignis-project-block.js` sanitizes upstream project voice/focus text into public vocabulary before rendering. `tests/oracle-extra.spec.js` now enforces Layer 3 rendering and visible public-copy vocabulary.
- Session 128 truth changed: **`/studio-pulse/` now loads the runtime that hydrates its public-intelligence data.** `assets/studio-pulse-live.js` is included through the ambient block for `studio-pulse`, so the heartbeat tiles, current focus, world/tool grids, sealed-vault count, and latest signal strip hydrate from `/api/public-intelligence.json`.
- Session 128 truth changed: **Studio Pulse realtime uses the initialized Supabase client.** `/studio-pulse/index.html` loads Supabase UMD + `assets/supabase-client.js`, and both `assets/vault-heartbeat.js` and `assets/studio-pulse-live.js` use `window.VSSupabase` for realtime channels. The honest offline fallback remains when realtime cannot subscribe.
- Session 128 truth changed: **`assets/micro-feedback.js` renders feedback collapsed-first.** Pages with `[data-micro-feedback-root]` now show a fixed bottom-right `Feedback` button and hide the full Signal Feedback panel until expanded. This replaces the old always-visible survey-like section behavior.
- Session 128 truth changed: **Header Resources menu is canonical in `scripts/propagate-nav.mjs`.** Public pages now expose footer-level utility links through a header `Resources` dropdown. Edits should be made in the propagator, then re-run/rebuild shell assets.
- Session 128 truth changed: **Single canonical shell CSS hash is `style.shell-2b7b10dde5.css`.** The previous `style.shell-f2d32a2e8d.css` asset is deleted; `assets/shell-manifest.json`, `sw.js`, and public HTML references point at the new hash.
- Session 126 truth changed: **`assets/turnstile.js` now uses lazy-render-in-slot + never reparents the iframe.** The widget container is created and inserted directly into the currently-visible `[data-vs-turnstile-slot]` at first `getToken()` call (or `document.body` fallback if no slot is in view yet). `_surfaceWidget` and `_hideWidget` are pure CSS-style toggles — they never move the DOM node. On error / timeout / tab-switch the old container is detached and a fresh one is created on the next render (Turnstile's "already rendered, rejected" guard sees a virgin element). `turnstile.remove()` is still never called in normal operation per [[feedback_turnstile_invisible_pattern]] Rule 1. Memory file Rule 5 + 4-mode symptom triage table reflect this. Supersedes the S125 `_surfaceWidget` reparenting branch.
- Session 126 truth changed: **`scripts/propagate-nav.mjs` injects a Speculation Rules block into `<head>` of every public page.** `<script type="speculationrules">` (data, not code — CSP-exempt) with prerender on hover-intent for all non-portal/admin/api paths, plus a conservative prefetch fallback. Refreshable via `<!-- vs-speculation:start -->` / `<!-- vs-speculation:end -->` markers. The ambient block now also owns two new assets: `hover-prefetch.js` (warms `/api/*` JSON shards on 80 ms hover-intent for top nav targets) and `edge-swipe-nav.js` (mobile left-edge swipe-right opens drawer).
- Session 126 truth changed: **`scripts/check-sri.mjs` is the canonical Subresource Integrity lint.** Enforces `integrity` + `crossorigin` on every cross-origin `<script src>` on `cdn.jsdelivr.net` / `unpkg.com` / `cdnjs.cloudflare.com`. Documented exemptions for dynamic-URL hosts (`js.stripe.com`, `challenges.cloudflare.com`, `www.googletagmanager.com`, `www.google-analytics.com`). Wired into `build:check`. `vaultsparked/index.html` Supabase tag was missing SRI — fixed.
- Session 126 truth changed: **`scripts/check-js-budget.mjs` enforces a blocking-JS budget per page.** 80 KB gzipped for public pages, 120 KB for explicit portal pages (`PORTAL_PAGES` allowlist: vault-member, vault-member/admin/ignis-spend, investor-portal/*, studio-hub). Counts only eager+blocking first-party scripts (skips `defer`/`async`/`type=module` and cross-origin). Wired into `build:check`. All 108 pages currently within budget.
- Session 126 truth changed: **`assets/hero-ticker.js` is presence-aware.** Reads `/api/founder-presence.json` first. When `live:true` it renders an "In the forge right now" tile (red live-dot via `forgeLivePulse` keyframe + label + freshness). Falls back to the existing recent-ships ticker (`/api/recent-ships.json` → `/api/changelog.json` → `/api/heartbeat.json`) when idle. CSS variant `.hero-ticker-live` in `assets/style.css` (reduced-motion-safe).
- Session 126 truth changed: **`assets/dispatch-voice.js` mounts a Web Speech API TTS button on every `.disp-card` on `/journal/dispatches/`.** Sentence-split via `Intl.Segmenter` with active-sentence highlighting (`.vs-voice-sentence.is-active`). Deep-voice preference heuristic (Daniel/Alex/Microsoft Guy/etc). Stops on tab-hide. Idempotent + MutationObserver-aware for async list hydration.
- Session 126 truth changed: **`.well-known/security.txt Expires` rolled forward to 2027-05-13T00:00:00.000Z.**
- Session 126 truth changed: **Single canonical shell CSS hash is `style.shell-f2d32a2e8d.css`.** 6 historical orphans deleted (`26ca68bcae`, `2f73d3b0de`, `3e8aa20451`, `552a8d1b43`, `edd010f51e`, `172e5de62d`). `check-orphan-shell-assets` clean.
- Session 126 truth changed: **`docs/AUDIT_2026-05-13.md` is the canonical audit ledger and `docs/IMPLEMENT_PLAN.md` is the canonical sprint sequencing for S127+ work.** The audit's Execution Log shows what shipped vs deferred per item; future `/implement` passes append to that log.
- Session 123 truth changed: **Homepage `/` section order rewritten (prove-first).** New canonical order in `index.html`: Hero → Vault Proof Stats → Studio Pulse teaser → Forged From The Vault → Universe Bridge → Universe Signal Teaser → Recent Shipped Work → Portfolio Heartbeat → Studio Milestones → Inside The Vault → Latest Signal Log → Vault Membership → Vault Tools → Trust Depth → Vault Signal — Live Activity → Social. Worlds + universe surfaces appear before any ask. Vault Membership preserved intact at earned §12 position. See `context/DECISIONS.md 2026-05-13` entry for the rule.
- Session 123 truth changed: **`/` no longer carries these ask-surfaces:** `<div id="home-personalized-welcome">`, `<section class="dispatch-strip">`, `<section class="micro-feedback">`, `<section class="surface-section related-rail">`. Dispatch capture now lives in `journal/index.html` only (`data-funnel-form="journal_dispatch"`). Micro-feedback still mounts on `/membership/`, `/vaultsparked/`, `/studio-pulse/` via `[data-micro-feedback-root]`.
- Session 123 truth changed: **`assets/home-personalized.js` + `assets/adaptive-cta.js` early-return on `pathname === '/'`.** The bare homepage no longer mutates DOM based on `trust_level`/`journey_stage`/`intent` enums. Deeper pages still personalize.
- Session 123 truth changed: **New `assets/hero-ticker.js` (defer-loaded).** Hydrates `[data-hero-ticker]` (which is `#home-dynamic-spotlight` on `/`). Tries `/api/recent-ships.json` → `/api/changelog.json` → `/api/heartbeat.json`, picks newest entry, renders one-line ticker pill. Silent empty state on all-404 — never injects placeholder copy.
- Session 123 truth changed: **`assets/style.css` adds `.hero-ticker-*` pill rules + `@media (hover:hover)` cinematic block.** `.card:hover .card-art::before` parallax scale + saturation; `.card:has(.status-sparked):hover .card-art` adds gold pressure glow (`box-shadow: inset 0 0 0 1px rgba(255,196,0,0.18), 0 0 38px -8px rgba(255,196,0,0.32)`) + title text-shadow. CSS-only; reduced-motion-safe (transitions, not animations).
- Session 121 truth changed: **`assets/turnstile.js` now uses single-widget lifecycle.** Widget is created once and never destroyed. `getToken()` calls `window.turnstile.reset(_widgetId)` to get a fresh token from the existing widget. Shared `_onToken`/`_onError`/`_onExpired` callbacks. `_pendingResolvers`/`_pendingRejecters` arrays handle concurrent callers. Background reset after serving cached token. `turnstile.remove()` is never called during normal auth flows.
- Session 121 truth changed: **`vault-member/portal-auth.js` has `_mapAuthError(msg)` helper.** All auth form error paths (register `authErr`, `rpcErr`, `rpcResult.error`; login `signInWithPassword` error) pass through this function before display. Raw Supabase error codes are never shown to users.
- Session 121 truth changed: **`switchTab()` in `portal-core.js` clears `#auth-view .form-error` elements.** All `.form-error` elements within `#auth-view` have their `textContent`, `.show` class, and `style` cleared on every tab switch.
- Session 121 truth changed: **`portal-settings.js` `onAuthStateChange` handles `SIGNED_OUT`.** When `event === 'SIGNED_OUT' && !session`, the page calls `showAuth(); switchTab('login')`. This was previously unhandled — expired/revoked sessions left users on a broken dashboard.
- Session 120 truth changed: **Nonce CSP is now the sole enforcer.** All 109 `<meta http-equiv="Content-Security-Policy">` tags have been stripped from HTML files. The Cloudflare Worker (`cloudflare/security-headers-worker.js`) injects a per-request nonce via `NonceInjector` and also runs `MetaCspStripper` to remove any meta CSP tags at the edge. `scripts/propagate-csp.mjs` is disabled with `process.exit(1)`. `scripts/strip-meta-csp.mjs` was a one-time cleanup script. CSP is now managed exclusively via `config/csp-policy.mjs` → `WORKER_CSP` export → Cloudflare Worker HTTP header. Worker version: `1c069071-81c9-46c9-9e8f-1294e263cffb`.
- Session 120 truth changed: **`config/csp-policy.mjs` GTM hash added.** `sha256-YDBc0l4e7MoGJMuzaifAmfTbiM7yz8H4VUdl1WAOklU=` is now in the `WORKER_CSP` and `PAGE_CSP` arrays (was previously only in a comment). This hash covers the GTM inline init script on `vault-member/#login`.
- Session 120 truth changed: **`vault-member/portal-cache.js` is now the canonical IndexedDB member cache.** Exposes `window.VSMemberCache = { put(member), get(userId), clear(userId?) }` with 10-min TTL. Required before `portal-core.js` in the vault-member script load order.
- Session 120 truth changed: **`assets/turnstile.js` no longer uses `size:'invisible'`.** The correct invisible-widget parameter is `appearance:'interaction-only'`. A 4-min token cache is active via `_cachedToken` / `_tokenExpiry`. The widget pre-renders on `__vsTurnstileReady` callback.
- Session 120 truth changed: **`supabase/kudos-migration.sql` defines the kudos schema** — `kudos` table + daily unique constraint + `send_kudos(p_to_username TEXT)` + `get_my_kudos_received()` SECURITY DEFINER RPCs. **Not yet run in Supabase SQL Editor — founder action required to activate.**
- Session 119 truth changed: `scripts/generate-public-intelligence.mjs` `PROJECT_EDGES` is now `[]` — no constellation edges on record. Previous 6 edges (including the 3 Voidfall edges removed S118 and the 4 remaining ones confirmed invalid S119) were all canon errors. `INTERNAL_IDS` blocklist + `developmentPhase === 'live-internal'` filter added to `loadRegistryCatalog()` to structurally prevent internal ops tools from appearing in the public constellation. `api/public-intelligence.json` projectGraph is now `{nodes: [], edges: []}`. New constellation edges may only be added after founder confirmation; primary source is `PROJECT_REGISTRY.json companionTo` field in studio-ops.
- Session 119 truth changed: `audits/2026-04-16-6.json` now has canonical `date` and `session` fields (was using legacy `sessionDate`/`sessionNumber`). IGNIS audit schema canonical fields are `date` (ISO string) + `session` (integer). `vaultspark-ignis/utils.ts computeFreshness` now accepts `string | undefined` and returns `0.5` on missing input.
- Session 119 truth changed: `context/PROJECT_STATUS.json ignisLastComputed` updated to `2026-05-01`; doctor IGNIS freshness check now passes (13/13).
- Session 119 truth changed: `scripts/ops/index.mjs` now registers `rescore` command pointing to `rescore-ignis.mjs`. `node scripts/ops.mjs rescore` is the canonical IGNIS staleness check + re-score trigger.
- Session 106 truth changed: `scripts/check-sibling-locks.mjs` is now the canonical sibling-repo lock freshness check; `scripts/ops/index.mjs` exposes it and `scripts/run-doctor.mjs` surfaces stale sibling locks during doctor/startup so cross-repo drift is caught before writes fail
- Session 106 truth changed: `supabase/functions/eternal-intelligence/index.ts` now supports the same authoritative probe-branch pattern used by Ask IGNIS (`POST {probe:true}` / `?probe=1`), and `vault-member/portal-dashboard.js` uses that probe-first flow before hydrating the full Eternal dispatch
- Session 106 truth changed: Forge Window is now the public-facing label across nav/footer/shared runtime copy, while `/studio-pulse/` remains the canonical route and SEO target; this decision is recorded in `context/DECISIONS.md`
- Session 106 truth changed: `scripts/validate-supabase-queries.mjs` is strict-by-default and `--relaxed` is the explicit opt-out; `package.json` and `build:check` now treat strict validation as the normal path
- Session 106 truth changed: `tests/eternal-dispatch.spec.js` plus the `eternal` account path in `scripts/provision-vault-test-accounts.mjs` / `tests/helpers/vaultAuth.js` are the canonical QA entry points for Eternal member-path verification, even though the positive-path browser pass still needs a durable QA account
- Session 105 truth changed: `supabase/functions/ask-ignis/index.ts` gained `{probe: true}` short-circuit branch (deployed live to `fjnpzjjyhnpmunfoycrp`); `assets/vault-oracle.js` rewrites the mount flow to render a locked panel for unauthenticated + non-Sparked visitors before any input is shown
- Session 105 truth changed: new `/ignis-health/` internal canary page is the canonical diagnostic surface for the `ask-ignis` edge function (noindex, sitemap-excluded, `robots.txt` disallow); runbook at `docs/IGNIS_HEALTH_CANARY.md`
- Session 105 truth changed: new `api/eternal-credits.json` (schema v1.0) is the contract-of-record for the Eternal splash-screen credits roster consumed by game projects via `assets/eternal-credits.js`; stays in sync with `ETERNAL_CREDITS_JSON` Supabase secret via founder edits
- Session 105 truth changed: `scripts/validate-supabase-queries.mjs` now validates write-path column references (`.insert/.update/.upsert` object literals) against the schema contract; `scripts/lib/supabase-schema-contracts.json` gained `vault_members.onboarding_completed` + `delete_requested`; validator reports 0/0 across 100 files
- Session 105 truth changed: `scripts/check-revenue-freshness.mjs` now treats sibling `vaultspark-studio-ops/portfolio/REVENUE_SIGNALS.md` as an authoritative fallback; `context/PROJECT_STATUS.json:ignisLastComputed` bumped to 2026-04-23
- Session 105 truth changed: `scripts/csp-audit.mjs --suggest-hash` is the canonical path for adding a new inline-script hash to `config/csp-policy.mjs` (replaces ad-hoc `node -e crypto` workflow)
- Session 99 truth changed: `scripts/lib/human-action-ages.mjs` now exists as a required module — `render-startup-brief.mjs` imports it; `.cache/human-action-ages.json` is its persisted ledger
- Session 99 truth changed: `scripts/generate-genius-list.mjs` scoring formula is now linear decay (96−3×rank, floor 55/ceil 100) with session-age weighting + tag penalties; cache invalidation now includes generator script in INPUTS so scoring changes automatically expire the cache
- Session 99 truth changed: `docs/GENIUS_LIST.md` and `.cache/genius-list.json` reflect the updated scoring; stale cached list was force-regenerated
- Session 99 truth changed: TASK_BOARD HAR section is now accurate — 2 phantom blockers (`[STRIPE-ANNUAL]`, `[CF-WORKER-TOKEN]`) cleared; cross-page content audit (universe, ignis, membership-value, investor-portal) confirmed clean
Public-safe summary:
- public-facing copy should stay aligned with actual live behavior
- pricing, availability, and access messaging should not over-promise
- sensitive internal verification notes are maintained privately
- prompts/closeout.md synced to studio-ops v2.4 (S46) — Step 7.5 replaced by Step 8.5; canonical template source is studio-ops
- tests/theme-persistence.spec.js updated (S46) to match custom picker runtime; `body[data-theme]` is the authoritative theme signal set by theme-toggle.js
- /open-source/ is now a redirect to /rights/ (S64) — all nav/footer/sitemap references updated; compliance-pages.spec.js updated to match
- gold contrast: `--gold: #7a5c00` in light mode (S65) — WCAG AA compliant (~5:1 on cream); dark panels with hardcoded bg still use `#FFC400` override; no copy changes needed
- CSP registry (S65): `scripts/csp-hash-registry.json` documents excluded pages' CSP snapshots; 404.html + offline.html no longer carry `'unsafe-inline'` debt, and skipped-page drift checks now pass cleanly
- Repo-wide CSP truth changed in S69: `node scripts/csp-audit.mjs` now passes across all 93 HTML files after the legacy debt cleanup
- Cloudflare Worker truth changed in S69: live production security-header policy was redeployed manually via Wrangler; Worker version `f0c9672a-25ae-413f-b131-e0ee9027b69b` now matches the repo-side CSP state
- Policy-generation truth changed in S70: `config/csp-policy.mjs` is now the shared source of truth for page CSP, redirect-page CSP, Worker CSP, and the repo-wide audit path
- Redirect truth changed in S70: legacy `investor/**` pages are now minimal hardened redirects without inline GA/bootstrap/redirect code
- Derived-view freshness improved in S70: `api/public-intelligence.json` was regenerated during closeout after memory updates so the public intelligence payload reflects current Session 70 truth
- Startup truth changed in S71: `prompts/start.md` now treats `LATEST_HANDOFF.md` and `SELF_IMPROVEMENT_LOOP.md` as section-scoped startup sources, so current-session startup reads no longer depend on loading full append-only histories
- Contract truth changed in S72: `context/contracts/website-public.json`, `hub.json`, and `social-dashboard.json` are now generated alongside `api/public-intelligence.json` as the shared public-safe bridge between website, Studio Hub, and Social Dashboard
- Verification truth changed in S72: local-first browser verification now uses `scripts/local-preview-server.mjs` + `scripts/run-local-browser-verify.mjs` with a BASE_URL override so unshipped code can be validated without depending on live production
- Protocol truth changed in S73: `prompts/start.md` is resynced to studio-ops template v3.2 while preserving the repo-specific targeted-read discipline added in S71
- Protocol truth changed further in S73 closeout: `prompts/closeout.md` is also resynced to studio-ops template v3.2 while keeping the website repo's generated public-intelligence gate intact
- Intelligence truth changed in S73: IGNIS was rescored locally to `46,489 FORGE` on 2026-04-15, so repo status/public derivatives should no longer describe the score as stale
- Visitor-intelligence truth changed in Session 74: homepage, membership, VaultSparked, join, and invite now render shared pathway and related-content rails via external scripts instead of leaving the route choice implicit
- Startup truth changed in Session 74: `scripts/startup-snapshot.mjs` now exists as a deterministic startup aid, and `prompts/start.md` explicitly recognizes it
- Verification truth changed in Session 74: `scripts/verify-live-headers.mjs` now codifies the browser-like live header check and `cloudflare/deploy-worker-local.ps1` codifies the manual Wrangler fallback path
- Pricing truth changed in Session 74: annual membership pricing may be shown, but annual checkout now fails honestly until the real Stripe annual plan keys exist
- Closeout truth changed in Session 74: project status, handoff, task board, SIL, audit JSON, and generated public-intelligence surfaces were refreshed together before the repo was committed and pushed
- Session 75 truth changed: `assets/intent-state.js` is now the shared visitor-state source for public intelligence/conversion surfaces instead of letting each module infer intent independently
- Session 75 truth changed: telemetry, trust, and network surfaces now render from shared modules on homepage, membership, VaultSparked, and Studio Pulse
- Session 75 truth changed: `sw.js` cache name moved to `vaultspark-20260415-intent` and now caches the new shared intelligence assets
- Session 75 truth changed: generated public-intelligence/contracts were refreshed again after the final Session 75 memory/task updates so downstream public surfaces read current truth
- Session 76 truth changed: `assets/micro-feedback.js` now provides browser-local, public-safe feedback capture and local summary rendering across homepage, membership, VaultSparked, join, invite, and Studio Pulse
- Session 76 truth changed: `assets/public-intelligence.js`, `assets/telemetry-matrix.js`, and `assets/trust-depth.js` can now enrich runtime reads with feedback-summary data without exposing private user data
- Session 76 truth changed: `scripts/release-confidence.mjs` now exists and `package.json` exposes `npm run verify:confidence` as the scoped release gate for changed intelligence surfaces
- Session 76 truth changed: `scripts/run-local-browser-verify.mjs` now supports the focused `intelligence` tier and prefers the local Playwright binary instead of `npx`
- Session 76 truth changed: `assets/intent-state.js` no longer emits shared change events from `noteExposure()`, fixing the local-preview render/exposure loop on homepage, membership, VaultSparked, and Studio Pulse
- Session 76 truth changed: `sw.js` cache name moved to `vaultspark-20260416-feedback` so the new feedback asset is cache-tracked with the existing shared runtime
- Verification truth changed in Session 76: `node scripts/release-confidence.mjs` passed on 2026-04-16 with public-intelligence generation, local browser verify (`intelligence` tier), live header verification, and staging health all green
- Session 77 truth changed: `scripts/build-shell-assets.mjs` and `assets/shell-manifest.json` now define the canonical shared shell release, and all public HTML pages are rewritten to the generated fingerprinted shell asset URLs during build
- Session 77 truth changed: shared shell runtime now includes `assets/shell-health.js`, and the homepage explicitly monitors the brand/header shell, hero heading, stylesheet attachment, and forge-letter reveal contract
- Session 77 truth changed: `sw.js` now caches only fingerprinted shell asset URLs and bypasses mutable shell source URLs, so shell cache behavior is tied to the generated manifest instead of stable filenames
- Session 77 truth changed: `tests/homepage-hero-regression.spec.js`, `scripts/run-live-browser-verify.mjs`, the updated local verify runner, release-confidence script, and CI workflow now treat the homepage header/hero shell as a dedicated browser-gated truth surface
- Verification truth changed in Session 77: `npm run build`, `npm run build:check`, `node scripts/verify-sw-assets.mjs`, and the focused local browser verify run all passed against the new fingerprinted shell path on 2026-04-16
- Verification truth changed further in Session 77: `scripts/run-live-browser-verify.mjs` is now Windows-safe for `.cmd` Playwright launches, and the homepage shell regression spec passed against both production and staging after the push on 2026-04-16
- Session 78 truth changed: `scripts/run-local-browser-verify.mjs` now caps local Chromium worker pressure by tier so the broad local suite is optimized for repeatable signal rather than maximum parallelism
- Session 78 truth changed: `tests/compliance-pages.spec.js` now targets the visible cookie banner surface and seeds consent state before navigation, which matches the real runtime contract more accurately than checking the zero-sized wrapper node
- Session 78 truth changed: `tests/responsive.spec.js` now targets a deterministic leaderboard wrapper and `tests/games.spec.js` now uses `waitUntil: 'domcontentloaded'` for page-load smoke checks, removing two avoidable local-timeout classes
- Session 78 truth changed: `assets/shell-health.js` now dedupes repeated shell issue events per browser session and records an explicit healthy state when the homepage shell resolves cleanly
- Verification truth changed in Session 78: the targeted local verify batch (`compliance-pages`, `responsive`, `vault-wall`) passed `27/27`, and the full extended local Chromium suite passed `86/86` on 2026-04-16
- Session 79 truth changed: `assets/trust-depth.js` now renders context-specific conversion-proof modules for homepage, membership, and VaultSparked instead of one generic proof-card set
- Session 79 truth changed: `assets/intent-state.js` now infers per-world affinity for the flagship game and universe routes, and `assets/related-content.js` plus the key game/universe pages now render shared world-gravity rails instead of leaving those routes as dead ends
- Verification truth changed in Session 79: `tests/intelligence-surfaces.spec.js` now covers the new game/universe gravity rails and the focused local intelligence-surface verify passed `12/12` on 2026-04-16 after the timeout ceiling was raised for the heavier coverage
- Documentation truth changed in Session 79: `docs/LOCAL_VERIFY.md` now defines the supported local browser verification tiers and worker-count contract explicitly, so the lower-worker local runner policy is not implicit knowledge anymore
- Session 88 truth changed: `.github/workflows/e2e.yml` now runs its browser gates against the local preview artifact instead of Cloudflare-fronted production, extending the S82 local-preview release-confidence decision to the full E2E workflow.
- Session 88 truth changed: `scripts/generate-genius-list.mjs` and `npm run genius:list` now generate `docs/GENIUS_LIST.md` from current repo truth, replacing the stale Session 75 static hit list.
- Verification truth changed in Session 88: non-browser gates passed locally (`build:check`, CSP audit on 98 HTML files, JS syntax, JSON parse, diff whitespace, and HTTP preview smoke), while local Playwright browser execution remains blocked by sandbox hangs; post-push GitHub Actions is the authoritative browser signal.
- Post-push verification truth changed in Session 88: E2E and Accessibility now pass in GitHub Actions against the local preview artifact; Lighthouse is the only red gate, failing on real thresholds rather than Cloudflare challenge HTML (homepage performance `0.56`, homepage SEO `0.93`).
- Session 91 truth changed: `/membership-value/` no longer contains internal pricing-strategy/proposal language and now describes live annual billing options publicly; Eternal/Elite membership surfaces no longer promise Founder video updates; `pro_founder_video` was removed from the shared membership entitlement config.
- Session 92 truth changed: annual checkout is locally contract-verified via `scripts/verify-annual-checkout-contract.mjs`, but still needs real-browser/staging checkout verification before being considered browser-confirmed.
- Session 92 truth changed: `send-push` now routes classified-file, SPARKED drop, leaderboard overtake, and challenge notification categories; real notification receipt still needs browser/device verification.
- Session 92 truth changed: website, Hub, and Social Dashboard contracts now expose a public-safe `normalizedActivity` schema/payload stub on the website side; producer-side Social Dashboard mirroring remains cross-repo gated.
- Session 92 truth changed: `/games/` and `/universe/` now mount the pathways router, and `/changelog/` now includes the Studio Time Machine scrubber.
- Session 92 truth changed: `scripts/generate-genius-list.mjs` now emits valid JSON and filters/dedupes stale carry-forwards, so `docs/GENIUS_LIST.md` reflects current gated work rather than older duplicate rows.
- Session 93 truth changed: all 6 categories of internal-ops content (session IDs, ops badge text, engineering jargon, raw blockers) are no longer present on any consumer-facing page. `api/public-intelligence.json` is now separated into a static `publicPulse` for consumers and a `CONSUMER_CHANGELOG` array — `project.blockers` is never exposed in the public API.
- Session 93 truth changed: `/membership/` no longer contains the `vault-journey-rail` or `network-spine` ops blocks. The Rank Progression Strip (9 tiers) and World Vault Teaser (4 cards × 3 tier rows) are the canonical membership intelligence surfaces.
- Session 94 truth changed: `assets/schema-injector.js` now injects `Organization` on every page, `WebSite` with `SearchAction` on the homepage, and `SoftwareApplication` on `data-schema-type="app"` body pages. These augment the existing per-page `VideoGame`, `FAQPage`, and `BreadcrumbList` injections.
- Session 94 truth changed: `--gold` in light mode is now `#8a6000` (WCAG AA compliant, ~5:1 on cream), overriding the default `#d4af37` which failed contrast checks. This propagates to oracle, lens, IGNIS chip, rank strip active state, and access badge colors.
- Session 94 truth changed: `assets/membership-live-tier.js` adds live tier-aware state to the membership rank strip (`.rank-strip-item--active` with gold glow) and world vault teaser (`.mem-world-access-badge--yes/no`). Falls back silently when not signed in — static display is the honest unauthenticated state.
- Session 94 truth changed: `404.html` now includes `native-feel.js`, `ignis-lens.js`, and `schema-injector.js` — lost visitors have the "Ask IGNIS" recovery path and correct breadcrumb schema.
- Session 94 truth changed: shell fingerprint is now `32a27b63c7` (was `90a7b3d01c`/`93fad06736`); propagated to 93 HTML files and `sw.js` by `build-shell-assets.mjs` after the CSS additions.
- Session 94 truth changed: `secrets/` is now in `.gitignore`. The `secrets/.access.log` runtime artifact was accidentally committed and immediately removed; the gitignore entry prevents recurrence.
- Session 94 truth changed: `:focus-visible` gold outline ring is now a global CSS rule, and `:focus:not(:focus-visible)` suppresses the outline on click — keyboard accessibility is now consistent across all interactive elements without affecting mouse UX.
- Session 154 truth changed: final GitHub closeout status is all-green in `api/ci-status.json` after E2E, Accessibility, Lighthouse, Secret Lint, Sentry Release, brief-format, sitemap, cache purge, and Pages passed on the pushed S154 repair state.
- Session 173 truth changed: homepage critical CSS is generated-shell-only. `index.html` no longer owns a page-local `<style id="critical-css">`; `scripts/check-home-critical-css-contract.mjs` is the gate.
- Session 173 truth changed: current local homepage LCP proof is reproducible through `scripts/analyze-home-lcp.mjs` and `scripts/capture-home-first-viewport-proof.mjs`; latest generated autopsy records 324ms LCP and the visual proof set lives in `docs/visual-proof/home-lcp-s173/`.
- Session 173 truth changed: the base ambient bundle excludes guarded modules loaded by `assets/ambient-loader.js`; current ambient bundle is 27 sources / 104.5KB.
- Session 173 truth changed: RUM strict promotion is ladder-gated by `scripts/check-rum-strict-ladder.mjs`; current state is accumulating with 33 total samples and `/` needing 37 more route samples.
- Session 173 truth changed: TT enforce remains held by evidence, not caution alone. `docs/TT_SOAK_EVIDENCE_2026-06-05.md` shows 81 violations from the 100%-sample soak.
- Session 173 truth changed: staging health is measured by `api/staging-health.json` and is currently yellow because prod/staging shell/header parity differs on sampled routes.
- Session 173 truth changed: public intelligence surfaces remain cost-neutral; `api/intelligence-budget.json` and `docs/INTELLIGENCE_BUDGET_LEDGER.md` record zero paid runtime AI cost for the measured surfaces.
- Session 174 truth changed: staging health is GREEN (3/3 routes). The yellow was three stacked defects — Caddy try_files served the homepage for every subdirectory route, staging carried zero security headers, and the parity compare was structurally unpassable against per-request CSP nonces. `scripts/sync-staging-headers.mjs` + nonce-normalized `check-staging-parity.mjs` are the maintenance path.
- Session 174 truth changed: TT soak forensics are real. The Worker intake now parses Reporting-API array bodies + the `sample` field (was 80/81 all-null); `scripts/analyze-tt-violations.mjs` clusters by sourceFile:line. Evidence overturned the gtag hypothesis — top sink was `journal/dispatches/`:364 innerHTML (30×), now fixed along with all clustered sinks. Burndown ledger: `docs/TT_BURNDOWN_2026-06-05.md`.
- Session 174 truth changed: field RUM accrual is automated (`.github/workflows/rum-pull.yml`, daily). Deploy verification is owned by `scripts/compare-rum-windows.mjs` → `data/field-verdicts.json` + public `api/field-verdicts.json`; the S173 perf deploy is registered and PENDING until ≥5 post-deploy samples per side.
- Session 174 truth changed: startup-brief Tests/Context-age/Genome signals read real sources again (116/116 build:check gates via `scripts/update-test-signal.mjs`; `- Date:` snapshot headers parsed; genome from GENOME_HISTORY).
- Session 175 truth changed: production origin is Cloudflare Pages (project `vaultsparkstudios-website`); GitHub Pages is the warm rollback origin. Deploys flow through `.github/workflows/pages-deploy.yml` (push→prod ~27s + zone purge). Rollback = restore 4 GH A records + www CNAME (verified during the flip-1 incident).
- Session 175 truth changed: the ambient bundle is TWO bundles — `ambient-core.shell-*` (stable) + `ambient-feature.shell-*` (rotates). Single-bundle references are historical.
- Session 175 truth changed: analytics are first-party only. `api/analytics-summary.json` (from the unsampled RUM beacon) is the canonical traffic surface; gtag/GA stopped accruing 2026-06-05. `api/geo-vitals.json` is the canonical per-country vitals surface.
- Session 175 truth changed: Worker deploy truth — routes live under `[env.production]`; only `wrangler deploy --env production` updates the live worker. Production worker version 7c805a3f+ carries TT intake parsing, origin failover, 300s HTML edge window, GA-free CSP. TT soak evidence before late 2026-06-05 predates the live intake fix.
- Session 237 truth changed: `scripts/check-videogame-schema.mjs` now reports 11 clean VideoGame pages after source-derived `offers` / `applicationCategory` / `operatingSystem` enrichment; unsourced ratings remain forbidden.
- Session 237 truth changed: `scripts/check-og-images.mjs` now has 0 duplicate-card warning groups after explicit generated-card overrides for seven secondary share surfaces. It still reports 54 no-og:image warnings, which remain non-blocking triage rather than hidden debt.
- Session 237 truth changed: `scripts/check-trust-feed-freshness.mjs` now checks 11 public proof feeds instead of 4, so freshness truth covers AI discovery, field-win, GEO vitals, staging health, CI status, public status, and security posture in addition to core status feeds.
- Session 251 truth changed: `context/TASK_BOARD.md` no longer contains 9 items describing already-shipped work as open — PROOF-LINE-TELEMETRY, IGNIS-HINT-CONVERSION-TRACKING, CLOSEOUT-BUILD-ORDER-MODULE, SearchAction `/search/`, CSP nonce migration, rate-limit+CSRF (partial), Ask IGNIS concierge, cross-portal shell, ETERNAL tier vocabulary, and PROGRESSIVE-MEMBERSHIP-UNLOCK were all confirmed live in the codebase and checked off with evidence citations. The `check-stale-open-tasks.mjs` gate's 3-session recency window means this class can recur; no automated gate closes it (see DECISIONS D-S251.1).
- Session 251 truth changed: the homepage's lab-Lighthouse LCP figure surfaced by `check-lighthouse-trend.mjs` (6057ms) was confirmed stale — the underlying `lighthouse-results/lhr-*.json` report is dated 2026-06-25, 7 days old. Real field RUM (`data/rum-summary.json`) shows homepage p75 LCP 1276ms, CWV pass. No perf regression exists on `/`.


## 2026-07-05 — S259 Truth Delta

- **Obelisk posture:** source-of-truth moved from `phase-0-declared` to `phase-1-passport-bridge` in `context/OBELISK_ADOPTION.md`; public security posture derives from that doc via `scripts/check-obelisk-posture.mjs` and `scripts/build-security-posture.mjs`.
- **Credential truth:** `obelisk` capability is READY, but `obelisk.identity.verify` lacks `OBELISK_RP_ID`, `OBELISK_RP_NAME`, and `OBELISK_RP_ORIGIN`; therefore full Obelisk provider/data-plane readiness remains false.
- **TT truth:** `docs/TT_BURNDOWN_2026-07-05.md` now separates current active/warm Trusted Types sinks from stale long-window volume. Enforcement readiness still requires near-zero active/warm clusters plus founder-device verification.

## 2026-07-07 — S265 Truth Delta

- **Startup activity-age truth corrected.** `scripts/render-startup-brief.mjs` no longer treats numeric session ids such as `silLastSession` as date candidates; `docs/STARTUP_BRIEF.md` now reports current activity age from valid ISO dates only, and `scripts/smoke-startup-scripts.mjs` guards the class.
- **AI discovery route truth corrected.** `agents.json` and `llms-full` shard generation now prefer real on-site `games/` / `projects/` pages across original and stripped slugs before external or heuristic fallback. MindFrame and Football GM now advertise on-site canonical routes with committed shards.
- **Honest dark:** homepage Lighthouse floor remains an advisory performance carry. This session inspected the ledger but did not claim a root perf fix without fresh trace evidence.

## 2026-07-08 — S269 Truth Delta

- **Lighthouse release-bar truth changed.** `.lighthouserc.json` now enforces Performance as `error >=0.85` instead of `warn >=0.80`; the stated S80 release bar is no longer advisory for performance.
- **Release-bar drift is now self-checking.** `scripts/smoke-startup-scripts.mjs` validates Lighthouse Performance/A11y/Best Practices/SEO floors inside `npm run build:check`.
- **Remote CI truth clarified.** S268 E2E and Lighthouse completed green in GitHub Actions; the remaining Worker deploy red is the already-recorded Cloudflare R2 token-scope blocker.

## 2026-07-08 — S270 Truth Delta

- **CI-status truth changed.** `api/ci-status.json` now distinguishes `terminalState`, `browserGatesGreen`, and `knownTerminalBlockers`. The current artifact honestly reports Lighthouse as an unexpected pre-S270 failure and Deploy Cloudflare Worker as `known_blocked` on Cloudflare R2 token scope.
- **Lighthouse release-bar truth changed.** `.lighthouserc.json` now carries the global minimum Performance floor, while `config/lighthouse-route-tiers.json` is the source of truth for per-route floors enforced by `scripts/check-lighthouse-route-tiers.mjs` in CI and build-check.
- **Honest dark:** homepage lab Lighthouse is not claimed at 0.85. Current evidence is around 0.76; restoring a stricter homepage bar requires a focused trace-backed performance pass.

## 2026-07-08 — S271 Truth Delta

- **Post-push CI truth confirmed.** E2E Test Suite, Accessibility Audit, and Lighthouse CI completed successfully for e052deb241a6c37484971499aa524fd5ecaa7fb; pi/ci-status.json now reports rowserGatesGreen:true instead of carrying the pre-S270 Lighthouse failure.
- **CI beacon provenance improved.** scripts/build-ci-status-beacon.mjs now persists per-workflow headSha and vent, and derives erifiedBrowserHeadSha only when all browser gates are green on the same commit.
- **Honest dark:** Worker deploy remains known-blocked on Cloudflare R2 token scope, and homepage Lighthouse 0.85 remains a future trace-backed performance target rather than a claimed release gate.

## 2026-07-12 — S275 Truth Delta

- **RUM/TT/CSP-report ingest has been dark since 2026-07-03 — now root-caused and honestly surfaced.** The production worker on `vaultsparkstudios.com/*` was replaced 2026-07-03T01:40Z by an out-of-band deploy carrying a ~June-5 build with no `/v/rum`, `/v/tt-report`, or `/v/csp-report` handlers (live script downloaded + verified; POST /v/rum falls through to Pages 405). All field-CWV numbers newer than 07-03 do not exist; `data/rum-summary.json` totalSamples 0 is the truthful state, not a pipeline bug. TT `newestLastSeen 2026-07-03` has the same root cause.
- **Detection is now structural.** `probe-uptime` sends OPTIONS /v/rum every scheduled run — 204 proves the real worker, 405 proves a fallen-through route — and a failure marks the public availability state `edge-degraded`. The current incident is correctly flagged (live dry-run) and will auto-clear when the re-scoped token lets the worker redeploy.
- **INP field numbers before S275 overstate.** `rum-beacon.js` counted no-interactionId hover events as INP (Football GM "640ms p75" was hover-repaint pollution). Post-fix field data (once ingest resumes) will not be comparable to pre-S275 INP values.
- **Honest dark:** worker redeploy is founder-gated on token scopes (`Workers R2 Storage:Edit` + `User Details:Read` + `Memberships:Read`); both the CI token and the gateway deploy token fail wrangler validation with auth error 10000. Agent-side paths exhausted per CANON-019 and evidence logged.
## 2026-07-25 — S292 Truth Delta

- **Availability truth is dimensional.** `api/uptime.json` preserves strict full-stack `upPct` while separately publishing origin-content, edge-liveness, and Worker-ingest denominators. Legacy history never fabricates newer probe results.
- **Production Worker truth is route-observed.** `api/worker-route-provenance.json` records 0/5 expected semantics using bounded GET/OPTIONS probes with no body, cookie, credential, or identifier retention.
- **Candidate identity now includes content.** The 24-leaf Merkle manifest must match staged root and leaf count before candidate readiness.
- **Evidence ownership changed.** `config/evidence-graph.json` owns transitive derived-artifact closure across build, pre-push, and scheduled publishers.
- **Honest dark:** production remains held; a green static candidate does not prove undeployed runtime state or repair the stale Worker.
# S305 recovery truth correction — 2026-08-04

- **Interrupted-closeout truth:** S305 had product commits plus an interim brief, but no final SIL/status/work-log boundary. Those claims are now separated from recovery evidence; the session did not previously close.
- **Test truth:** the first clean direct build-check was red on generator convergence, and the all-browser default suite timed out under its 1-worker/full-matrix shape. The supported blocking receipt is a fresh complete 275/275 direct build-check plus 70/70 unit and 32/32 provider self-tests; no timeout is reported green.
- **Deploy truth:** the apex probe's 111-hour retention was not current evidence. Provider-owned Pages observation proves production shell drift at 796 commits / 11.9 days behind. Doctor blockingFailing remains 1 until promotion.
- **Staging truth:** exact candidate receipt `69a1a3cd02cdddf1d9316100`, chain depth 31, served receipt and ledger independently verified. Visual/responsive surface is green; identity parity is red because the exact staging callback is absent from the Obelisk client registry.
- **Provider truth:** W242 revoke/logout is now live by public discovery. The remaining provider-owned release defect is staging callback registration, not route deployment.

## 2026-08-06 — S306 Truth Delta

- **Founder-visible production truth:** the founder is correct that News and Obelisk are not visible on the live website. Two independent deploy vantages agree production is 802 commits / 12.2 days behind the repository; shell drift is real.
- **News truth:** the source has a `/news/` hub and two fixture stories, but every day is simulated, every page is noindex, a preview banner is mandatory, and nav/sitemap promotion is intentionally absent. `api/news-desk.json state=live` describes generator state and must not be read as a production-launch claim.
- **Identity truth:** source and canonical staging carry the Obelisk relying-party flow and branding. Production still serves the old static account shell; staging cannot be promoted because the provider rejects the exact callback as unregistered. Revocation/logout discovery is live, but that does not prove callback registration.
- **RUM/geo truth changed:** the Worker producer is live and R2 contains current-day rows. The month-old geo window came from the consumer returning only tracked cache files and ignoring fresh downloads. After the union fix, `api/geo-vitals.json.dataWindow.lastDay` is 2026-08-06 and total aggregated samples are 668.
- **Release truth:** the canonical ceremony is rejected until redirect, browser, promotion, and Doctor gates agree. A green visual matrix cannot lend green to identity or production currency.
- **Implementation truth:** the fresh audit is 14/14 shipped and all innovation-reserve entries have implementations. The refreshed Genius List has no local code item; remaining NOW work is external/conditional or post-push verification.

## 2026-08-07 — S307 News graduation and release audit

- **News source truth:** `/news/` is no longer a simulated preview in the working candidate. The only public day is `2026-08-07`, marked `simulated:false`, with two primary-source stories, deterministic pages/cards/claims/predictions, JSON Feed 1.1, header/footer navigation, sitemap, agents.json, and llms discovery.
- **News deployed truth:** the candidate has not reached stable staging or production. Production serves older build `4a72961d`, so the founder-visible absence of News is expected and accurately reported.
- **Identity truth:** the production callback `https://vaultsparkstudios.com/auth/callback` is registered. The stable-staging callback `https://website.staging.vaultsparkstudios.com/auth/callback` is not. The registration therefore changed main-site readiness but did not complete the mandatory staging environment.
- **Release truth:** local authority is 283/283 with accessibility 23/23 and 42 reviewed News captures. Release is still NO-GO because the staging callback is rejected and the real provider journey remains pending. Local green cannot lend green to an unverified environment.
- **Scope truth:** News and Obelisk are separate. The release hold is site-wide architecture, not editorial coupling.
- **Post-closeout deployed truth (2026-08-08):** News is now served on canonical staging and production through a content-pure overlay. Production workflow `31243742496` completed successfully; live HTML proves the Desk hero, REX/MARA/DOT board, Studio dropdown link, footer link, and two-item JSON Feed.
- **Boundary truth:** this was not a full-candidate promotion. Production still advertises baseline SHA `4a72961d` by design, while the content workflow head was `df912545d`. Root discovery files rejected by the content classifier (`sitemap.xml`, `agents.json`, and `.well-known/*`) remain source-ready but await the full release; human header/footer discovery is live now.
- **Identity truth rechecked:** production callback remains registered; stable staging remains `redirect-not-registered`; both tenant-negative controls reject. The founder's personal Obelisk account cannot be inferred from a public redirect probe, and the production account shell remains the older deployed surface.
## 2026-08-13 — S314 Truth Delta

- **Public measurement truth changed:** /stats/ and /stats.json now expose eight source-dated, denominator-bearing aggregate metrics. No thin-sample conversion, prediction accuracy, or Core Web Vitals pass rate is inferred.
- **Interaction truth changed:** reaction controls remember only server-accepted/already-counted delivery; hero choice performance now has viewport-qualified denominators.
- **Visual-review truth changed:** docs/visual-qa/LATEST.json distinguishes 42 manually reviewed capture hashes from automated checks; a global reviewed boolean no longer lends judgment to unseen states.
- **Release truth changed:** final production content run 31739144442 is green. Receipt cc5d67845b37e33b2ecc6d34031051103ddf2af4e29d226d118b7f8e262bd2f7 binds baseline, content head, 240 promoted paths, discovery root, workflow URL, exact News pages/assets, the exact Stats share-card bytes, and continuity depth 6.
- **Verification truth:** final build:check passed 295/295 from step one on the rebased tree with receipt 16cd2fe9841849b708b166cc; the gate forced Stats social-card and breadcrumb coverage plus visual-review command discoverability before certifying the tree.
- **Honest dark:** full-site promotion remains held by the deferred Obelisk/real-provider journey; the content overlay does not claim that auth/Worker/source surfaces moved. The raw-SHA quorum remains challenge-bound, while Doctor now classifies the fresh exact composite receipt as content-current with a warning; invalid, aged, missing, or unreachable receipt evidence still fails.

## 2026-08-14 — S315 Truth Delta

- **Measurement truth changed:** public Stats now distinguishes first-party interaction/performance samples, Cloudflare Web Analytics visits/page loads, and Cloudflare Dashboard edge requests. Cross-instrument sums and comparisons without matching periods/denominators are forbidden.
- **Ecosystem truth changed:** `api/ecosystem-analytics.json`, `api/ecosystem-stats.json`, and `/stats/ecosystem/` expose a public-safe, divided view across 29 active zones and 19 project states. Staging/internal traffic never lends audience to production products.
- **Desk engagement truth changed:** every generated illustration has a unique reaction key; every article has separate live-presence and visible-and-focused reading-time contracts. Public engaged-time values are null below five observations, and live counts below three are banded.
- **Privacy truth changed:** live presence persists only short-lived keyed hashes; reading summaries contain route, story slug, bounded seconds, timestamp, and measurement name—no IP, session id, cookie, referrer, or user identity.
- **Credential truth:** the configured analytics token can read active zone/account analytics but cannot read or edit Web Analytics Site Info. Main-domain Cloudflare Web Analytics remains `unobserved` until a narrow Account Settings capability is supplied and verified.
- **Deployment truth:** static pages/assets/workflows are release candidates; Worker-backed reaction/presence writes are source-only under the unchanged identity/full-Worker hold. An unavailable UI state is not proof of a live endpoint.
- **Verification truth:** canonical build-check passed 295/295 from step one (authoritative receipt: `api/build-check-diagnostics.json`; plan `d808a9610d8b1a4e18defbb4`; source `e71cc9478c5293283a4c0d8e`), alongside 32/32 browser/Axe, 42/42 Worker units, 56/56 manual visual states, and 42 News pixel states.

## 2026-08-18 — S319

**Status: yellow.** Two source-of-truth corrections and one live contradiction resolved.

- **A public trust surface was publishing an unknowable state for a knowable reason.** `api/deploy-currency.json` read `unverified` because the deploy-currency probe never received Cloudflare credentials that already existed as repository secrets — a missing env line in one workflow step. With the wiring in place the quorum agrees on two vantages and the honest reading is `stale`, 731 commits / 13.2 days. An absent credential had been presenting as an unknowable production state.
- **A promotion receipt was judging an artifact its own producer had just invalidated.** The hourly `uptime-probe` commit rewrote five hashed leaves of the candidate artifact *and* the manifest and release-proof that evaluate it. Three distinct roots were observed for one unchanged source. Root computation now covers only commit-derived bytes; live measurements hash into a separate `observedRoot` that is published but cannot invalidate a promotion.
- **`api/build-sha.json` had four producers and three shapes.** A consumer reading `baselineSha` received it after a content-lane deploy and `undefined` after a full build, with nothing to distinguish the cases. All four producers now emit one declared 1.1 field set with content-lane provenance nulled rather than absent.
- **A live production defect was invisible to every trust surface.** `/login` has been returning HTTP 500 to real visitors. Uptime, route provenance and status surfaces all read healthy because none of them exercises the auth entry point. Recorded as a P0 board item; the surfaces were not adjusted to claim otherwise.
- **The Desk cadence label remains evidence-derived and currently reads "Paused."** The scheduler that will earn "Daily" shipped this session, but the label continues to report the cadence observed in the corpus, not the cadence the schedule intends.
- **Honest deferral:** IGNIS freshness reads 15 days stale from a studio-ops portfolio artifact this repo cannot write. `ops.mjs rescore` reports every project fresh. Not backdated, not claimed as fixed.

## 2026-08-18 — S320

**Status: yellow.** One gate found reporting a pass on a measurement it never took, one probe found green on a path it never exercised, and one public staleness claim corrected by an actual deploy.

- **The arc's own cut-off detector was passing on nothing.** `check-writeback-currency` scanned a fixed 60-commit window and returned "no anchor in the inspected range — cannot measure" as `ok: true`, exit `0`. Because this repo's `[skip ci]` crons push dozens of commits between closeouts, the anchor falls out of view and the probe reports a clean bill of health for a measurement it never took. This is invisible to every surface-vs-surface coherence check, which stays green precisely because the surfaces agree with each other. Caught only because one session watched it report debt before a `git pull` and fall silent after one. `unmeasured` now returns `ok: false` and exits `3` — a third state, distinct from both current and debt.
- **A green probe was asserting the wrong thing about `/v/rum`.** The uptime cron probed `OPTIONS`, which `corsRumResponse` answers `204` unconditionally. It therefore read healthy throughout an outage in which `POST` returned 500 — for long enough that `data/news-desk-engagement-history.ndjson` never came into existence at all. Reachability was being published as if it were function. Now probed on the real method against an expected status.
- **`/login` was never probed, and the surfaces did not say so.** S319 recorded that a live 500 on the auth entry point was invisible to every trust surface. That gap is now closed rather than merely noted: the entry point is probed, a named `503 auth_store_unavailable` is classified as honest self-restoring degradation, and a 500/1101 is judged `down`.
- **A 13.8-day production staleness claim was corrected by deploying, not by relabelling.** `deploy-currency` read FAIL — 839 commits behind, past CANON-036's 48h ceiling. The content lane promoted 259 content-pure paths and the reading moved to `content-current`. `api/build-sha.json` still reports `baselineSha 9527f227`, so the surface does not claim production is at HEAD while the identity backlog is unpromoted. The number moved because the world moved.
- **A guard's refusal was diagnosed, not overridden.** The content lane blocked on nine callers referencing three Worker routes with no live provenance evidence. The routes were live (7/7 matched once probed from an unchallenged vantage); only the evidence was missing. The guard was correct and was left intact. The residual — CI cannot produce this evidence because it is bot-challenged at the production origin — is recorded as an open blocker rather than resolved by lowering the bar.
- **Honest deferral:** the `/v/rum` ingest probe's `contractLive` assertion is deliberately informational, not enforced. The Worker contract it checks is deployed and verified, but the probe shipped before the Worker could, and a caller that pages during its own callee's rollout window is a false alarm. Recorded on the board to be tightened, not quietly left loose.
- **Unchanged:** IGNIS freshness remains portfolio-owned and stale; not backdated. Sign-in remains 503 until the 00:00 UTC quota reset; not claimed as recovered before it is observed.



## 2026-08-19 — S323

**Status: yellow.** A dedicated sweep confirmed the name-vs-body defect (D-S321.4) is a class, not two instances: ten gates were found where the name promised a property the body never measured, and each was fixed to measure it, with a self-test that fails in the direction the old gate could not.

- **A safety gate ran half the checks it defined.** `check-worker-rewriter-safety` defined and self-tested four unsafe-op scanners but composed only two into the code that runs against the real Worker — the nonce-`Content-Type`-drop and HEAD-cache-poison scanners were dead in production while green in self-test. Now all four run live; the Worker itself was confirmed safe. Wiring them surfaced that the HEAD-cache scanner's assertion had drifted from the Worker (the Worker strengthened its GET guard); the Worker was read before the gate was changed — scanner drift, not a Worker regression.
- **A compliance gate that could never fail.** `check-canon-compliance`'s CANON-008 leg passed on the mere presence of the string `"CANON-008"`, which the propagated canon index carries in every repo. It now requires an actual license declaration in the rights artifact. Not a relabel — the property is now measured.
- **A launch gate that silently exempted every launched project.** `check-launch-ready` compared `vaultStatus === 'SPARKED'` while the registry stores lowercase `'sparked'`, so no SPARKED-specific rule (staging, liveUrl, GO/NO-GO) ever fired for a real project; and it read `liveUrl` while the registry's canonical field is `runtimeUrl`. Both fixed; this repo now correctly reads GO rather than a false pass.
- **A coherence gate blind to one of its three fields; a freshness bucket that was never filled.** `check-news-engagement-coherence` checked engaged-time for fabrication but never drift; `check-registry-freshness` declared and returned a `urlDrift` bucket it never populated. Both now measure what they name — the latter immediately surfaced a real `mindframe` local≠canonical URL drift.
- **Honest deferral:** the surfaced sibling findings (mindframe registry drift, franchise-architect portfolio drift) are studio-ops-owned and were recorded as advisories, not reached across or backdated. build:check green was taken only from a real captured exit code, never from a background wrapper's reported status.

## 2026-08-21 — S325

**Status: yellow (project release architecture remains deliberately held; the Desk content lane is release-ready).**

- **Cadence truth corrected.** The workflow schedule existed, but no real edition had landed since August 11. The publisher now asserts the resulting current edition and fails otherwise; `api/news-desk-freshness.json` reports `daily`, latest `2026-08-21`, age zero.
- **Reader-stat truth corrected.** Every canonical article now renders the estimate immediately and the privacy-thresholded measurement state from `api/news-desk-engagement.json`. Eight rendered panels match the feed exactly; sub-floor observations say `Collecting` instead of showing a false zero.
- **Verification truth strengthened.** The authoritative suite reaches 233/233 declared build-scope gates and passes 368/368. The two newly enforced byte-check generators are modeled in the evidence graph, keeping unmodeled debt flat at 39 rather than raising the baseline.
- **Visual truth recorded.** The touched article and status surfaces were captured across seven themes at desktop and mobile; 28/28 were manually reviewed. The mobile runtime contract passes 235/235 with zero P0/P1.
- **Release truth preserved.** The full identity promotion hold is unchanged; this Desk release uses only the authorized content/static lane after canonical staging. No member/auth/Worker scope is implied by the Desk candidate.
## S330 Attention-Safe Release Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | One named attention claim and deterministic priority/cooldown rules cover every automatic public and portal surface. |
| Prompt/template alignment | 5 | The user-requested new/returning visitor overload check is an executable 15-case browser contract, not a prose checklist. |
| Derived-view freshness | 5 | Candidate root `0599ddc53600`, staging receipt `63c9201a665bcb5123e79283`, 370/370 build, 235/235 mobile, and 42/42 visual evidence agree. |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, SIL, work log, project status, and this audit distinguish staging-ready from production-live. |
| Contradiction density | 5 | Production is explicitly recorded as old and 3/15; staging is explicitly recorded as 15/15; no “fully deployed” claim survives the failed promotion gate. |

**Genome total: 25/25 — green.** Project health remains yellow because the attention-safe candidate is not production-live while the real-provider identity gate is unresolved.

- **Truth changed:** eligible automatic surfaces now share one per-tab attention budget; consent and functional onboarding have priority.
- **Truth corrected:** returning context no longer requires dismissing a duplicate floating membership nudge on the homepage.
- **Truth corrected:** a 19px membership-interview skip target was caught by the real mobile matrix and now measures at least 44px.
- **Truth preserved:** exact staging proof does not imply production deployment. The canonical gate rejected `real-provider-e2e-pending`; required probes confirmed missing Obelisk relying-party configuration and registration.
- **Not verified, stated as such:** the fixed contract has not run on production because those JavaScript bytes have not been promoted. Current production independently fails 12/15 cases; only recent-prompt cooldown suppression passes.

## S332 Evidence and Promotion Truth Correction

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Attention claims use two fixed enums and a 20-claim floor; canonical reachability uses one bounded 12-target receipt; CTA age states share one deterministic derivation. |
| Prompt/template alignment | 5 | `/status/`, release proof, the agent evidence graph, and scheduled refresh workflows consume the same generated artifacts and checks. |
| Derived-view freshness | 5 | Candidate root `1cb71fc2a094`, build 370/370, mobile 235/235, visual 14/14, staging receipt `3822cf612d7f040cd6feab5a`, continuity depth 58, ceremony 10/10, Pages run `33167403022`, and Worker run `33167667067` agree. |
| Handoff continuity | 5 | Current state, task board, handoff, decisions, SIL, work log, project status, and this audit separate staging proof, scoped promotion authority, and held identity evidence. |
| Contradiction density | 5 | Reachability reports two unknowns rather than passes; attention evidence reports suppressed/thin rather than zero; scoped promotion leaves the Obelisk/passkey hold intact. |

**Genome total: 25/25 — green.** The scoped public production release is verified current; project health stays yellow for the independent identity/auth hold and named stale/sparse operational evidence.

- **Truth changed:** eligible post-consent automatic surfaces now publish privacy-thresholded aggregate attention pressure.
- **Truth changed:** canonical product destinations now have sampled, repeat-observed reachability evidence with explicit unknowns.
- **Truth corrected:** CTA evidence age is visible; stale evidence no longer reads like a current countdown.
- **Truth corrected:** scheduled Refresh Live Data no longer calls a mode-required producer with no mode.
- **Truth preserved:** a blast-radius-disjoint production allowance is not evidence that the founder passkey ceremony or Obelisk relying-party registration completed.
- **Truth changed:** the S332 static and Worker release is live. Apex routes, CSP, build/candidate provenance, and the attention contract were verified directly; the production attention suite passes 15/15 across Chromium, Firefox, and WebKit.
- **Truth qualified:** the generated post-promotion browser receipt is degraded because it observes the Pages origin, where Worker-owned routes correctly do not exist. This is retained as an advisory; it is not substituted for the independently green apex proof.

## 2026-08-30 — S333

- **Corrected a source-of-truth claim from the previous session.** S332 recorded that it had "locked the contract with a 24/24 self-test" for the scheduled-CI invocation-mode regression. The self-test exists and passes, but `scripts/lib/build-order.mjs --self-test` was invoked by no npm script and no workflow, so the lock had never executed. The claim was true about the file and false about the protection. It is now a `build:check` step and is joined by a structural detector.
- **A green reachability gate did not cover the orphan class.** `check-build-gate-reachability.mjs` reported 246/246 build-scope gates reachable while an unreachable self-test sat outside its corpus. A denominator that excludes the failure class cannot report the failure; extending that corpus is committed to the task board.
- **Public editorial freshness was accurately reported throughout the outage.** `build-news-freshness.mjs --check --require-daily` failed loudly on every one of the eight dropped runs rather than passing a missing edition. The observability layer told the truth; only the selection layer was broken.
- **Destination unknowns no longer overstate or understate.** Two destinations (`scriptorium`, `vaultfront`) have never been confirmed reachable within retained history and now report `lastKnownGoodAt: null` rather than an invented anchor, with `neverKnownGood: 2` published. Accumulated unknown time is exposed as duration and is explicitly barred from becoming a failure verdict.
- **Status:** green. No fabricated evidence, no relabeled hold. `real-provider-e2e-pending`, the missing Obelisk relying-party values and staging registration, the founder passkey ceremony, the D-S303 warm-origin decision, and The Dispatch double opt-in all carry forward unchanged.

### S333 addendum — provider-advertised availability is not servability

- `GET /models` on the managed inference provider listed `Qwen/Qwen3.6-35B-A3B-FP8` as available while every completion against it returned 503. A model registry is a catalogue, not a health check, and no probe we had could tell the two apart.
- The Desk publisher told the truth throughout the incident: it refused to ship a half-written edition, and the cadence gate kept reporting the edition as 6 days old rather than passing a missing one. Every layer that could have lied did not.
- An in-session claim was overstated and is corrected here: this session did NOT restore Desk publishing end to end. It fixed selection, exposed and fixed a model-availability failure, and left the newsroom able to publish — with no published edition yet as evidence. Public state remains "periodic, latest 2026-08-25".

### S333 final correction — the Desk did publish, verified at the served surface

- An earlier entry in this session recorded that S333 had NOT restored Desk publishing end to end. That was accurate when written and is now superseded: edition `2026-08-31` is authored, promoted, deployed, and serving 200 at the URL above, with the public freshness feed reading `daily · age 0d`.
- Both statements are kept rather than the first being edited away. The sequence is the evidence: the claim was held back while it was unproven and released only once the served surface confirmed it.
- One honest gap remains in the chain: the run log shows `authored on attempt 1` but does not surface WHICH model authored. The `fellBackFrom` field exists in the inference result and the standby is the only servable model, so the edition was almost certainly standby-authored — but "almost certainly" is not a receipt. Threading `fellBackFrom` into the published story provenance is committed to the task board.

### S333 review-cycle addendum — what the session got wrong about itself

- **A settings change silently reverted and was only caught by re-checking.** The Opus 5 model pin written at session start read back as an alias (`opus[1m]`) at the end. Re-pinned explicitly. One of three things the founder explicitly asked for had regressed without any error.
- **A claim was made twice in opposite directions before being measured.** The receipt/manifest divergence was first recorded as an unmitigated design flaw, then corrected to a pure S333 regression, and finally settled by counting 24 commit tips: 19 coherent, 5 drifted, all five drifted tips cron commits pre-dating the session. Both earlier entries are kept and superseded rather than edited away.
- **A scheduled run going green was nearly reported as proof it publishes.** The 06:44 cron succeeded only because the cadence postcondition was already satisfied by a dispatched edition; its own `prepare` step failed. The distinction was found by reading the step outputs rather than the run status.
- **A self-test asserting correct behaviour had been failing undetected.** `publishedSlugs({windowDays:0})` returned a non-empty set from the moment the Desk published, and nothing reported it because the test was in no runner. Now wired.
- **Status:** green. Every correction above is recorded in place with its evidence, and no claim in this session's public-facing surfaces depends on a statement later found false.

S346 final local recovery verification (2026-09-09): full build suite 390/390, mobile runtime 215/215, reviewed theme captures 42/42, and Doctor blockingFailing 0 (two advisory failures). The recovery checkpoint and S347 full arc remain active. Hosted Community accessibility is a distinct known failure; no new production deployment is claimed.
## S347 recovered full arc (2026-09-09)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | Portal feedback now sends only the verified `path` and reaction contract; no schema, row-level security, identity, or tier mutation was made. |
| Prompt/template alignment | 5 | Audit Markdown is derived from its JSON sidecar; all 23 items carry shipped execution evidence. |
| Public claim accuracy | 5 | Static News dates, visitor-facing Conduit eligibility, and Reader-to-Director absence language now match observed evidence. Performance misses and unavailable observations remain explicit. |
| Internal consistency | 5 | Derived builder arguments, dependency ordering, evidence levels, and invocation-mode reachability are governed by shared contracts and the complete 477-step gate. |
| Evidence integrity | 5 | 84/84 normal rendered captures were manually reviewed and hash-bound; 84 supplemental state captures cover touched interactions. Receipt ordering passes against candidate root `df98b4fb84b4`. |
| Credential status honesty | 4 | The project-credential mismatch remains named and owner-routed; management authority is not represented as working project REST authority. |
| Audience voice integrity | 5 | Public change narration excludes operational work and requires a recognized visitor-facing subject. |
| Completion-claim discipline | 5 | Local implementation is complete; production currency remains red until the staging-first release is actually observed. Identity, newsletter, signup, cadence, and field-performance claims remain unmade. |

**Net:** the interrupted candidate is real and locally green, but deployment and independent identity/provider acceptance remain separate evidence planes.

## S348 evidence-completeness and argument-map correction (2026-09-10)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | All 67 checked generators are represented by 80 validated graph nodes; critique packets use stable fact ids and explicit linked/unlinked status. |
| Prompt/template alignment | 5 | Build order, evidence projection, reachability checks, and 29 publisher workflows regenerate the same declared fan-out. |
| Public claim accuracy | 5 | Volatile lab performance abstains; unsupported predictions stay unlinked; source-feed retention reflects published outcomes. |
| Internal consistency | 5 | Source-derived clocks are byte-stable, Git history windows disclose ceilings, and the hot CURRENT_STATE links its exact archive. |
| Evidence integrity | 5 | Critique manifest hashes all 30 story packets; visual evidence retains page/art hashes and review state. |
| Credential status honesty | 5 | No credential, identity, auth, privacy, or newsletter gate was relabeled or cleared. |
| Audience voice integrity | 5 | The Desk exposes inspectable evidence without replacing its fictional correspondents' arguments with system verdicts. |
| Completion-claim discipline | 5 | Final release evidence is withheld until synchronized tests, rendered pixels, staging, production, and post-push CI complete. |

**Net: 40/40 — green local truth posture.** Production currency remains a separate closeout observation until the S348 release is served.
# S348 Release Truth Addendum (2026-09-10)

- Production serves the immutable Vault Pulse module and its fingerprinted parent loader; the live keyframe is transform-only and the compatibility ticker feed returns HTTP 200.
- The production build stamp truthfully separates baseline `7ea9b3c579e5` from content-lane head `761ebb3ddd536755380f16120034838feb33f79a` and workflow `34508529884`.
- Staging lineage is intact at depth 71 and the release ceremony passed 10/10. Mobile and visual receipts bind the final rebased source rather than a pre-rebase tree.
- The first push CI run found real sitemap drift after a concurrent publisher rebase. The sitemap was regenerated to 147 indexable routes and the canonical publisher landed the identical fix; the corrected E2E run is the authoritative CI observation.

## S351 — 2026-09-12

**Two producers were structurally incapable of telling the truth, and both reported success.**

`scripts/build-brand-assets.mjs` resolved `BRAND_ROOT` from the *sanitized* literal `<user-home>/Documents/VaultSpark Studios/Brand Assets` with nothing expanding the placeholder. Every job therefore skipped on every run, and the caller wrote `brand/assets.json` unconditionally from an empty accumulator and exited 0. The S350 `--sweep-repair` incident (a correct 7-entry manifest replaced by `"assets": []`) was not an edge case — it was the only behaviour the script had. Fixed at both ends: the placeholder expands at runtime so the masters resolve, and the writer refuses and exits 1 when any job was skipped. Verified in both directions — all 7 jobs build and reproduce every committed `.png` byte-identically; a deliberately bad root exits 1 with the manifest byte-preserved.

`scripts/drain-uptime-kv.mjs` read its namespace only from `UPTIME_SAMPLES_NAMESPACE_ID`, which nothing sets. It is the documented way to verify the sampler's enabling release, and it would have printed "the sampler has not been enabled yet" and exited 0 while draining nothing — reporting success for the exact step meant to prove the release worked. It now resolves the namespace from the deployed binding in `cloudflare/wrangler.toml`, with the env var kept as an override.

**Declared coverage that no runner executed.** `package.json` declared `test:unit` over five spec files; `build:check:steps` ran two of them; and `npm run test:unit` was invoked by no runner in the repository — not `run-build-check.mjs`, not any workflow in `.github/workflows/`. `tt-report-only`, `resync-derived` and `local-preview` (16 tests) were gated by nothing. Run directly they pass 16/16, so no red was being hidden; what was missing was the alarm. All five are now in the gate.

**Source-of-truth status:** `yellow` → `yellow`. The uptime surface's honesty is unchanged and deliberately so: the sampler is enabled but no sample has been read back, so `/status/` still reports the edge as UNMEASURED. That statement remains accurate and must not be upgraded until a sample parses.

### S351 addendum — "armed" was corrected to "not enabled" before it shipped

The first S351 write-back stated the uptime sampler was armed on a 30-minute cron. The deploy then refused the schedule (Cloudflare 10072 — the account's 5 Workers Free cron slots are all held by other projects). The Worker and its `UPTIME_SAMPLES` binding are genuinely live; the invoker is not, so `scheduled()` cannot run at all.

Every surface carrying the "armed" claim was corrected before commit, and `UPTIME_SAMPLER_ENABLED` was returned to `"0"` so the deployed Worker does not read as sampling when nothing can invoke it. Source-of-truth status stays `yellow`: the edge is UNMEASURED, `/status/` says so, and that is now backed by a named provider limit rather than an untested permission sentence.

A second, more general finding: **a green GitHub Actions run is not deploy evidence in this repo.** Both production workflows can take a "Promotion held — no production mutation" branch that skips every deploy step and still concludes `success`. Deploy claims must be verified against served bytes or the deployed Worker's own configuration.

## S357 — 2026-09-17

**A public truth surface was found lying, and it is the one that reports whether the site is current.**

`api/deploy-currency.json` published `state: content-current` with `shellParity.state: matched` while a live probe of the same production origin returned `stale` with four shell assets missing and three unexpected, over a 67.7h content backlog. `check-deploy-currency-gate` maps `content-current` to pass, so the gate was green on a stale production.

- **Source-of-truth status changed:** shell parity now records the identity of BOTH operands. Previously `actual` (production) was evidence and `expected` (the prober's own tree) was not, which is what let a CI reading survive a rebase into a tree it had never measured.
- **A snapshot is no longer read as a measurement.** `matched` expires. The pre-existing observation clock is reset by a successful build-sha sub-probe, so it could never bound the parity reading — the defence that looked present was structurally unreachable.
- **A claim was narrowed to what its vantage supports.** Parity is probed at the pages.dev origin, which cannot see the apex Worker. A match certifies the promoted artifact, never the served surface, and the gate string said the latter.

**A second surface was overclaiming its scope.** `check-generated-drift-preflight` printed `generated artifacts are current` — no quantifier, no denominator — from 6 subjects out of 94 `--check`-gated generators, and was observed saying it while two generators were stale. It now states its own measured fraction and the evidence strength of its sample (0 drift-comparing / 1 shape-only / 5 unclassified), so a green cannot read as whole-tree freshness.

**A public page was about to publish internal language as reader-facing truth.** `/changelog/` renders "You asked → we shipped" from raw git subjects; the window included lines carrying a candidate hash and internal operation verbs, presented as things readers had asked for. Filtering is now structural and fails closed, and an illegible line is dropped rather than rewritten — rewriting would fabricate the claim the surface exists to evidence.

**Two board items were false and are corrected rather than carried.** `.ignis-chip` was described as "solid orange with near-black text" defined in `ignis-answer-engine.js`; it is an 8%-alpha tint with `#FF7A00` text, defined in two page-level style blocks, already patched for light theme since S94, with a residual 4.22:1 over the hero wash. The leaderboard item named 2 failing declarations; there are 5.

**What remains unproven, stated plainly.** Production has not been promoted, so every claim above is verified on staging and in the repo, not in production. Production continues to serve `e65eca737` from 2026-09-14 and no surface claims otherwise — `build-deploy-currency` now reports `stale`, which is the truth. The 25 remaining unhashed client scripts are a measured exposure, not a hypothesis: 27 of 171 were serving pre-S356 bytes when measured.


## S358 — 2026-09-18

- **Write-back debt recovered.** S357's final closeout commit (`b3e28806`) never touched the SIL, and three substantive commits landed after it (`24933cc9` safe-spawn, `0d6d5459` lane drift in the ceremony, `f695a43f` resync). `check-writeback-currency` flagged 9 commits, oldest 18.2h. Recorded in S358's surfaces; no code re-implemented.
- **A blocker sentence expired — and then un-expired.** PROJECT_STATUS named a Supabase outage. At session start a re-probe found the provider healthy and production `/v/desk-comments` at 200, so the blocker was closed on evidence. By release the same project reported db/rest/auth UNHEALTHY again (status still ACTIVE_HEALTHY). One healthy probe does not establish recovery from an intermittent fault: the blocker is reopened as INTERMITTENT, and the closing is recorded as premature.
- **A gate reported two false RISK rows** (`studio-now`, `journey-conductor`) by reading an unserved loader source. Fixed at the mechanism (D-S358.1).
- **A public surface claimed a retired feature.** The /changelog/ loop section still described the founder-presence underline. Removed (D-S358.3).


## S359 — 2026-09-18

- **"You asked" was counting our own commits as reader demand.** The feedbackSignals figure came from keyword-classified commits; the only reader signal (k-anonymous sampler) has observed 0. Fixed at the source (D-S359.1).
- **A dormant path would have sent commit text to subscribers.** The push notifier read the commit-derived narrative. Never run to completion (no sentinel); now re-sourced (D-S359.2).
- **A thumbnail-scale suspicion was measured and disproved** (/membership/ 4.61:1), and one was confirmed and fixed (/games/ 1.47–2.22:1).
- **Supabase outage persists**; sign-in is affected as well as comments.

## S360 — 2026-09-18

- **/status/ opened on "All Systems Operational" for about five seconds on every load**, including during a total database outage, because it summarised a partial set (only the Website row had reported). It now waits for all 7 (D-S360.1).
- **/status/ counted a gateway 401/403 as a working database.** It now accepts a refusal only when it carries a Postgres SQLSTATE code (D-S360.1).
- **Two open board items described defects that no longer existed** (IGNIS chip, drift-preflight scope; both fixed in S357). A third (leaderboard greys) named the wrong cause: the defect had moved from hard-coded greys to inherited host tokens. All three were corrected against the code (D-S360.2, D-S360.3).
- **SIL rolling header had stopped at S356**; S357–S360 folded in, and the 10-session average is left blank rather than estimated.
- **Supabase outage persists** (db/rest/auth UNHEALTHY at S360 start).

## S361 — 2026-09-19

- **The service worker never installed in production** (since at least 2026-06-03): duplicate precache entries made `Cache.addAll` reject, so every install went `redundant`. No offline precache existed, and no member could enable push. No gate measured a real install (D-S361.1).
- **/status/ counted a browser capability as a service**, so a private window read "Partial Outage" (D-S361.2).
- **Supabase outage resolved** (recovered by 09:00Z; not an agent action).



## S364 — Desk signup evidence boundary (2026-09-22)

The production 503 was a real Worker exception, not a report-only Trusted Types warning. Staging now returns the intended protected validation responses after the code and widget-binding repair. The website-specific backend verifier passes 6/6 no-send checks. Unit tests verify successful forwarding using a controlled mock; that is not an actual email delivery. Real browser challenge automation timed out. Production promotion remains pending at this checkpoint.

### S364 production truth — 2026-09-23

S364: production Desk signup response crash repaired, matching Turnstile binding installed, and consumed-token reuse fixed. Production returns the intended missing-token rejection instead of 503. Static production serves the repaired candidate. No real confirmation email was sent; delivery remains unverified. Provider configuration checks pass 6/6 without sending. A 403 missing-token result proves error-path recovery and enforcement, not successful mail delivery.
## S365 Source Receipts and Scoped Production Truth (2026-09-29)

| Dimension | Score | Evidence |
|---|---:|---|
| Schema alignment | 5 | The 83-story corpus, rendered article receipts and claims feed pass parity; the content deployment metadata distinguishes the production baseline from the content head. |
| Prompt/template alignment | 5 | Desk generation orders short version, story and source receipts before illustration and reactions. |
| Public claim accuracy | 5 | The 2026-09-28 edition's navigation, promotion and caption fragments were removed from facts; the semantic body extractor and quality gate prevent that source-shape error. |
| Internal consistency | 5 | The staged receipt and ledger verify at depth 87; the 11/11 ceremony records identity as held while allowing only scoped content. |
| Evidence freshness | 5 | Hosted Lighthouse local/staging, E2E/compliance and the live production article were verified on 2026-09-29. |

**What was true and is no longer:** the article performance floor was failing at 0.85–0.88; hosted candidate local and staging Lighthouse now pass the unchanged 0.90 gate. Production now serves the reader-first article order. Identity/provider acceptance and real signup email delivery remain unverified.

## S366 Desk release truth (2026-09-30 UTC)

The Desk's four UTC authoring slots are scheduled; a new workflow is active on a successful News Publish `workflow_run`. Its manual recovery run `36663473926` passed the same corpus, restricted staging deploy and 109-route byte parity checks, and production run `36663563135` completed live News verification. The current Pages receipt names baseline `c46f22fa36d52901e505f2a99433cef9276fbbd0` and Desk content head `dc86372c6b665cb5cf02bbb075c85fac0640c351`. The Robinhood feature and homepage lead are live. The next scheduled event trigger has not yet been observed, so daily automatic end-to-end cadence remains a monitored claim rather than historical fact.

Daily surface-assurance was added to CI Health Monitor and verified by hosted manual run `36667110751`: 232 local HTML routes, 201 live sitemap routes, eight public files, the newest Desk chain, edge liveness, and 15 Chromium cases passed. The first scheduled execution of this new job remains unobserved. These checks prove route delivery and selected behavior; they do not claim pixel review of every page or a completed member sign-in/email journey.

Closeout checked the newer hosted gates: the E2E/compliance failures identify one unrotated completed task-board block, which was archived and then passed the local startup budget check. A hosted rerun is still needed. The latest homepage Lighthouse reading is below its unchanged longtail floor (0.73 versus 0.76), so the full-site release gate remains held. The previously verified 109-path Desk content deployment is the current live production state; committing these records does not itself assert a new deployment.

The IGNIS ROI feed's last evidence remains September 9. Its new `rebuiltAt` reports when the same input was processed, not when new token usage occurred. The public `generatedAt` source date was not advanced to make a stale fact look fresh.
## Post-S366 Desk persona release truth — 2026-09-30

The eight fictional correspondent profiles are live, not just built: PR #132 merged and Pages run `36791903046` completed. All 147 scoped files matched canonical staging and the public Pages origin; REX, VERA and MICA returned 200 on the canonical domain. The Pages receipt keeps baseline SHA `c46f22fa36d52901e505f2a99433cef9276fbbd0` because the deployment is a content overlay, not a full-site promotion. The standing identity/provider hold is still real. MICA's empty feed truthfully represents zero published contributions. The visual-regression baseline refresh was checked against current production and does not substitute for the separate profile UI screenshots.

## Post-S366 daily Desk release truth — 2026-10-01

The latest publisher created the 90th story, but its first downstream run failed while staging referenced an unmerged commit. Recovery then held production on omitted persona assets; another run caught the October archive absent from staging. After the repository and restricted server rules were reconciled, recovery `36835514861` and Pages `36835622726` passed. The public origin matches 159/159 candidate paths, preserving all 153 previous paths; the October article and archive return 200. This proves the repaired manual path, not yet the next scheduled trigger. The full-site identity/provider hold remains.

## Post-S366 News archive release truth — 2026-10-01

PR #134 merged and Pages run `36813693699` succeeded. The public News hub, archive index, August/September month pages and sampled profile routes return 200. Its 153-path overlay includes all 147 paths in the preceding Desk release; canonical staging and the Pages origin match the released source bytes at every path. The archive and hub retain links to all 89 nonsuperseded stories, while the hub itself is 92,390 source bytes. The baseline SHA remains `c46f22fa36d52901e505f2a99433cef9276fbbd0` because this was another content overlay. No full-site identity/provider acceptance is inferred from this release.


## 2026-10-06 — S369 candidate source changes

MindFrame's public launch truth is https://usemindframe.com/. Spark's source is api/spark-manifest.json, generated from public project/game/intelligence inputs with safe URL and availability validation. Browser-local progress is not studio telemetry or proof of shipping. Source publication, staging acceptance and production delivery must be reported separately. Candidate manifest now binds Spark feed and both MindFrame surfaces.


## S369 actual delivery disposition — 2026-10-06T19:13:21.847Z

Production content lane: Pages run 37515965605, source 61efa22a56fad17326fcf0fd733b11669e4735e9; edge Worker 97e7e2b3-b93e-41eb-814f-71495d22a778. Live Spark 10/10 and seeded-history Membership 14/14 (seven themes × desktop/mobile) verified. Both old corner guides remain absent. MindFrame launches at https://usemindframe.com/. Full local build 530/530, mobile contract 215/215, staging ceremony 11/11; actual receipts and images are linked in docs/SPARK_RELEASE_2026-10-06.md. Existing identity/Supabase holds remain unchanged. The Desk ships a premium AI news masthead, clickable anchor profiles, mini navigation and a sitewide AI News/subscribe strip. Articles lead with artwork and version-bound public image threads beside it, then source-attributed News Briefs, The Desk’s Take and the signal-versus-hype axis. Satire follows all persona discussion before the full AI disclosure and subscription area. Readership cards expose thresholded recorded homepage/article loads and engaged reading evidence; missing values stay Collecting. Verification: 22/22 browser cases, 7/7 verification-helper cases, 33/33 metric cases, exact claim parity, 210 Desk captures reviewed in seven themes, including profile pagination preserving every contribution and 215/215 full mobile checks. Full identity-tree promotion is not claimed.


## S369 final closeout metadata reconciliation

S369 Spark and premium AI News Desk are deployed: Pages 37515965605 (61efa22a56fad17326fcf0fd733b11669e4735e9), Worker 97e7e2b3-b93e-41eb-814f-71495d22a778. Live Desk 12/12, Spark 10/10 and returning Membership 14/14 passed; full build 530/530. Detailed acceptance: docs/SPARK_RELEASE_2026-10-06.md. Identity holds remain distinct from this scoped release. Stale agent, candidate-only summary and older testing-surface notes are corrected; historical entries and unmeasured conversion/field-performance claims stay explicit.


### Desk signup recovery

Desk signup recovery (2026-10-06): production trace confirmed shared KV daily write exhaustion caused edge_handler_unavailable before Turnstile or the email provider. Public-form counters now use their isolated SQLite Durable Object binding, retaining atomic three attempts per IP/form per fixed hour, CSRF and Turnstile. Current production Worker 13980895-7780-4963-9e42-c7b7f5f3fa3a; staging dfc45f3e-949e-4277-a5c4-72a4de5f6a8d. Focused Worker/counter tests 78/78 passed; independent review passed; staging and production empty no-send requests return expected 403 turnstile_token_missing rather than 503. Provider no-send checks 6/6 passed. No confirmation email was sent by the agent; founder will test through the normal public form. Delivery remains unverified until that retry.


### S369 newsletter evidence update

Founder reports the regular Desk signup worked correctly. New requested follow-through removes newsletter Turnstile friction for humans and AI agents, preserves email double opt-in, and adds recipient24h/globalUTC100 send limits inside the email function so direct callers cannot bypass them. Premium confirmation HTML/plain-text emails include signed cancel/unsubscribe links and one-click headers; daily digest masthead is upgraded. The welcome page has a colorful moving sphere, newsroom/profile/feed links, seven themes, reduced motion and explicit unsubscribe/error states. Scoped canonical staging verified145 HTML/art/discovery files; newsletter backend deployed with no-send6/6 and real database rollback assertions passing. Production Worker/Pages publication of this follow-through is pending final checks. Sender is active from a provider read; mail HTML, plain text and headers are fixture-verified. A rendered browser email preview is not evidence of real mailbox rendering or delivery.


### S369 newsletter production edge acceptance

Newsletter production Worker d12535f4-a4a9-4baf-ab41-03c4a502102a deployed after11/11 release-ceremony checks. An actual curl-User-Agent POST with valid signed CSRF returned400 invalid_email without a challenge or email send. Independent edge review passed84/84; newsletter suites23/23. Current homepage mobile regression passed5/5 widths; unchanged210 prior cells were retained only after exact source/capture hash checks. Frontend publication remains pending until the confirmed Pages content deployment lands. New-template mailbox delivery remains unverified.


### S369 final newsletter publication

Newsletter follow-through is published: source d607927ec56d1a3bda4b57856b9ae917c70388ea, confirmed Pages run37548337150 (successful actual deploy), production Worker d12535f4-a4a9-4baf-ab41-03c4a502102a after11/11 ceremony checks. The uninterrupted full suite passed530/530, with zero secret findings. Live desktop1366/mobile390 welcome screens were captured and inspected; the served content head matches, all newsletter challenge slots are absent and the human/agent contract is available. Backend recipient/global limits, premium confirmation/plain-text emails and signed cancellation are deployed; the digest design is updated. No extra real emails were sent. Founder confirmed the prior regular signup; delivery/rendering of the upgraded email in a real mailbox remains unverified. All four temporarily paused publishers are active again. Existing identity holds remain separate.


## 2026-10-07 — S370 candidate truth

Observed scheduled art releases 37549313182/37590125126 and scheduled publisher release 37622619279 succeeded. Candidate evidence verifies 39/39 focused checks and independent review. Broad checks exposed stale startup/generated evidence; release remains pending until corrected and observed. No clean/full production claim is made from a partial runner receipt.


## 2026-10-07 — S370 observed release

Candidate 8068adfcea36eef062c3b6a7dbd56260f82571a6; pinned Desk run 37651535578; production Desk run 37651733967; general content run 37652265810. Hosted acceptance succeeded; live image hashes and article references passed. Independent review passed; focused checks 39/39, mobile 215/215, visual 28/28 in seven themes, staging content byte parity and browser contracts passed. Existing identity holds remain enforced. Full and diagnostic partial runs are distinguished in the release report. A successful HTTP image response alone cannot establish current approved artwork. No identity hold or historical uncertain uptime row was reclassified.


## S371 maintenance evidence checkpoint — 2026-10-09

Four source outcomes reviewed; tests4/4, generated news153/153, current mobile215/215 and refreshed visual84/84 pass. Deployment is not inferred from a commit or these local receipts. Original S370 production acceptance remains historical; S371 staging and exact-source production acceptance are pending. New routine ledger binds source maintenance, not delivery.


## S371 final observed acceptance — 2026-10-09

Candidate `f50960d2156091769e7922e0ac8904b22b65c516` (tag release-S371-f50960d21) is verified live through Pages run `37981014146`. All three exact-candidate required checks passed: e2e.yml 37978505492, lighthouse.yml 37978505511, accessibility.yml 37978505521. Earlier Lighthouse failures and the predeployment provenance-expiry failure remain recorded. Fresh production Worker provenance matched 9/9. Canonical staging 20261009191141 verified 562 overlays and 3 safe removals.

Production metadata and ten served artifacts match the pinned candidate after removing documented edge nonce attributes and the exact recognized Cloudflare JSD append. The regular cached article CSS URL also matches. Production Spark passed 11/11. Eight live article cases passed source focus, keyboard navigation, back-scroll and print checks; desktop/mobile dark/light inspection passed. Browser Find matched related-title text, but initial result visibility is a preexisting limitation also reproduced without the optimization; it is not claimed passing.

Local checks passed 531/531, refreshed mobile probes 215/215, and reviewed article captures 168/168; the initial 84 maintenance captures remain retained. Doctor: zero blocking findings and 3 advisories. The required render repair measured a 17% median local text-LCP improvement; field performance and conversion remain unmeasured. Identity holds remain unchanged. Production retains retired baseline hashed assets while current references resolve to the new exact bytes.

Rollback: previous Pages run 37807641227 and content head ee8db4f7fcb72857f3ba7401efd2bb19cca7658c; staging snapshot 20261009191141. Windows producer bootstrap passed 39/39 with original target bytes backed up locally.

S371915/1000 remains the recorded ten-category score; S370916/1000 is unchanged. IGNIS refresh did not finish within the bounded invocation; the previous dated result is preserved and no fresh score is claimed.


## S371 closing follow-through verified — 2026-10-09

Closing candidate `9b105d275e2f32cabe6ca2597205b6aebbd963cb` (tag `release-S371-9b105d275`) is verified live through Pages run `37986968939`. Required exact-candidate checks passed: E2E/compliance 37985123589, accessibility 37985123779, and Lighthouse 37985123593 including staging. Staging snapshot 20261009201032 verified 562 overlays and three safe removals. Fourteen staging artifacts matched the candidate.

Production metadata and fourteen served artifacts match the candidate after documented edge transforms. The normal cached article CSS and four normal public-feed URLs also match. Reviewed HTML and browser assets are preserved, with only the shell-manifest timestamp changed. All three bound sources and 168 screenshot hashes were independently verified unchanged before metadata-only rebinding; original capture and review dates remain. The earlier closing E2E failure 37983977935 is retained.

Canonical closeout completed with two full 531-step passes. Corrected native proof closure passed 92/92 blocking checks across 109 commands. Earlier 215 mobile probes and 168 reviewed article captures retain their actual observation dates. Live Spark passed 11/11 after the closing promotion. Initial browser Find positioning remains a documented preexisting limitation; identity holds remain unchanged.

The owner's original dirty checkout, local backups and private evidence are preserved. Retained temporary preview, capture and verification handles completed, and port 4175 no longer listens. Field performance and conversion remain unmeasured.

### S378 closing acceptance — 2026-10-14T01:34:10.290Z

S378 complete: Spark clears reader controls and editing, then returns with preferences and header recall preserved. Closing candidate 0a3fa422354d pushed normally to main and fully deployed by confirmed Pages run 38495788787. Exact required hosted checks passed; local full534/534, mobile215/215, Spark42/42, shell13/13 and56 inspected captures across seven themes. Closing staging/live Spark9/9, scoped content3 passed/3 identity held, attention15/15 and production ceremony11/11. Immutable served text matches the candidate; primary HTML matches after strictly bounded provider transport. Existing identity and field-vitals holds remain outside this release. Canonical closeout completed; temporary publishing schedules restored. Earlier pending/failed entries are retained as history; this addendum records actual final acceptance. Conversion and field-vitals effects remain unmeasured.


### S378 record recovery — 2026-10-14

Final post-closeout commits 3499f494 and 3c2c2c66 updated accepted release metadata and final production-source evidence. They introduced no additional feature or identity change. The accepted Spark control-clearance outcome and release evidence remain recorded in docs/RELEASE_S378.json. S378 score remains 933/1000; existing identity and field-vitals limitations remain. This addendum records those two commits before the fresh S379 arc.


### S379 — release-profile source disagreement resolved (2026-10-15)

Arc and shared skill discovery now agree on canonical S1 supported-release; local health remains yellow. Missing evidence stays unknown, and similarly named or ambiguous folders cannot borrow another project's record. First production acceptance is verified in RELEASE_S379.json. Existing identity holds, field-vitals freshness and D-S374.3 terminology exceptions remain explicit. Context usage was unmeasured. Canonical owner cargo delivery is not adoption. Final closeout publication remains tracked separately until actual readback.

### S379 closing acceptance — 2026-10-15T02:11:05.668Z

S379 complete: target-bound canonical release-profile discovery shipped, with exact identity and unknown fallback preserved. Closing candidate d049e56b763b pushed normally to main and fully deployed by confirmed Pages run 38669110903. Exact required hosted checks passed; complete535/535 and fresh mobile215/215, profile13/13, archive-deployer15/15,56 directly inspected cadence/counter captures across seven themes. Closing staging critical65/65, content3passed/3identityheld and attention15/15; production ceremony11/11. Immutable served text and primary source readback verified. Canonical closeout complete; all five publisher states and original operator capture restored. Existing identity and field-vitals limitations remain separate.

The closeout launch-counter drift was corrected with the existing producer, followed by28 fresh inspected captures and a new215-case mobile audit. Visual retention inventory and closeout brief artifact names were reconciled through their existing tools; failed/partial runs were never substituted for complete acceptance. Conversion and field-vitals effects remain unmeasured.


### S380 — browser discovery evidence (2026-10-15)

The inherited broad E2E discovery failure is reproduced and repaired. Actual browser inventories contain no Node unit specs and mandatory collection cannot be tolerated by the optional auth job. Full runtime coverage is not inferred from collection. Node suite 430 passed / 0 failed / 1 TODO; schema-lite TODO stays unverified. Full build and production acceptance remain pending in RELEASE_S380.json. No UI change, current rendered-pixel checker passed. Missing maintenance helpers are not claimed as executed.


### S380 rank-report prerequisite

Diagnostic freshness enforcement exposed a foreign-project service credential and an error-to-empty fallback. Target-origin validation now runs before privileged key resolution; valid public read200[] was observed. Provider failures preserve the previous file. Focused self-test and independent review passed. Full537 acceptance is still required; no authentication-policy, RLS or membership change.

### S380 final release acceptance — 2026-10-15T16:01:26.471Z

S380 complete: Playwright collects browser tests without loading Node unit suites and preserves mobile evidence. Collection is mandatory without authentication credentials; inventories are 689 Chromium, 619 Firefox and 619 WebKit tests. Fresh mobile cases passed 215/215 and survived collection byte-for-byte. The complete build passed 537/537 steps, isolation regressions 2/2, and Node tests 430 passed with zero failures and one existing TODO. Rank reports resolve privileged credentials only for their target and preserve previous evidence on fetch failure. Streamed SHA-256 verified the actual staging archive above 2 GiB; deployer self-tests passed 17/17. Shared brand, Discord and reaction names now contain their visible labels. Public accessibility passed 20/20; all 112 before/after captures across seven themes and two widths were inspected. Independent reviews passed, and concurrent Desk art commits were preserved by normal merge. Candidate 4ce367580b22 was pushed normally to main and fully deployed by confirmed Pages run 38763989597. Immutable and primary readback verified the deployed source. Staging verified 65/65 critical leaves and the tested source association. Browser checks passed three cases with three identity cases explicitly held; attention passed 15/15 and the production ceremony 11/11. All five publisher states were restored; canonical closeout is complete. Existing identity and field-vitals limitations remain separate. Broad optional E2E remains unresolved: 573 passed, 55 failed, 60 skipped, 1 flaky on exact candidate run 38761766861; the inherited workflow tolerates these failures when authentication email is absent.

Failed and partial checks remain recorded; they never substitute for complete acceptance. Conversion and field-vitals effects remain unmeasured.


### S381 — candidate association (2026-10-15)

The prior hosted nav failure shows production requests while BASE_URL selects loopback; visual fallback and PR workflow also bypassed the candidate. Source and actual-spec mutations prove the defect and repair. Origin correctness does not establish that historical visual baselines or optional browser failures pass. Production acceptance remains pending in RELEASE_S381.json.


S381 final verification (2026-10-15T18:52:03.511Z): S381 complete: browser release checks follow their selected candidate, and pull-request visual checks audit the checked-out preview. Actual-spec negative fixtures and independent review passed. Complete local validation passed 537/537, focused contracts 5/5 and real local navigation 1/1. Candidate 5bf58495904c passed required exact-SHA hosted checks and was fully deployed by confirmed Pages run 38787970210. Staging critical leaves passed 65/65 and release ceremony 11/11; production immutable and primary readback verified. All five publisher states restored and owned processes closed. Existing identity and field-vitals limitations and optional broad E2E diagnostics remain separate. Exact evidence: docs/RELEASE_S381.json.
The staging receipt build-stamp label is 9ae27125cc; actual checkout5563ad and all3601 shared source files independently establish this candidate. No authenticated identity journey is claimed.


### S382 — browser diagnostics (2026-10-16)

The hosted optional E2E job success concealed45 persistent failed assertions under its existing continue-on-error policy. Five refer to the retired palette; these are repaired and locally verified. Other40 remain diagnostic. Inventory covers all45 exact assertions from source5bf5849590; neither source review nor workflow green proves pixel correctness. Full S382 release remains pending in RELEASE_S382.json.


S382 final verification (2026-10-16T03:02:45.543Z): S382 complete: five obsolete palette tests now verify shipped Spark behavior, and all19 affected/existing cases run unconditionally in required CI. Broken actual-script loading is detected. The45 prior optional failures are classified; remaining40 retain their original provenance. Current optional broad run separately reports586 passed,43 failed and60 skipped; those failures are not claimed fixed. Local full validation passed537/537 and mobile215/215. Seven-theme visual review covers28 counter and112 inherited Desk-art captures. Candidate 791ef632d4ee passed required exact-SHA hosted checks and full Pages deployment 38842758645; stagingcritical65/65, ceremony11/11 and immutable/primary production readback verified. Five publisher states restored and owned processes closed. Existing identity/field-vitals limitations remain separate. Evidence: docs/RELEASE_S382.json.
Same scored session933/1000; no new score or engagement inference.


### S383 — exact homepage behavior (2026-10-16)

S383 repairs three reproduced homepage acceptance failures: real milestone interaction, proof → Vault Door → membership ordering, and deterministic network-bound intelligence hydration with exact score, score-band, feed-grade and gauge checks. All seven Chromium engagement cases pass; blocked milestone loading and corrupted score are detected. The suite is now unconditional required CI. Three Desk artwork cases pass in current reproduction; that observation does not resolve unrelated historical pixel or behavior failures. No runtime or visual-baseline change. Independent review passed after correcting audit wording. Full staging, hosted candidate checks and production acceptance remain pending in docs/RELEASE_S383.json.

The current local run does not certify unrelated optional failures. Native goal binding establishes this S383 association only; it never proves completion. CDR unchanged because no human creative direction was supplied. Existing identity/field-vitals limitations remain distinct from this nonidentity promotion.


S383 final verification (2026-10-16T05:41:17.807Z): S383 complete: three reproduced homepage acceptance failures now exercise the actual milestone loader, proof/Vault Door/membership ordering and network-bound public intelligence. All seven engagement cases run unconditionally in required CI. All21 cases across Chromium, Firefox and WebKit passed; blocked milestone loading and a corrupted intelligence score were detected by negative tests. The combined score/grade mutation proves score detection, not an independent grade-only mutation. No runtime or visual-baseline change. Local validation passed537/537 and mobile215/215. Candidate d4f69cca9327 passed the three required exact-SHA hosted checks and full Pages deployment 38856553984; stagingcritical65/65, ceremony11/11 and complete immutable/primary production readback verified. Exact-candidate optional broad diagnostics separately report589 passed,37 failed,3 flaky and60 skipped; these are not claimed fixed. Five publisher states restored and owned processes closed. Existing identity/field-vitals limitations remain separate. SIL933/1000 unchanged. Evidence: docs/RELEASE_S383.json.
Same scored session933/1000; no additional score or engagement inference.


Closing follow-through verified (2026-10-16T06:08:53.136Z): candidate f51949adfe6fd4fb091fa4f29f55213e7520f92c passed required exact-SHA hosted checks, stagingcritical65/65 and ceremony11/11, then full Pages deployment 38859007432. All1085 served text files and313 HTML routes were read back against the closing source. No runtime/test source change; original full source receipt537/537 still matches a6f6680091b984a079d53df6. Final evidence publication and publisher restoration follow. Existing identity and optional-diagnostic limitations remain separate.


Closing follow-through complete (2026-10-16T06:09:44.178Z): f51949adfe6fd4fb091fa4f29f55213e7520f92c passed exact hosted checks, current staging, full production 38859007432 and complete immutable/primary source readback. Candidate and closing evidence were pushed normally; all five original publisher states are restored. Final acceptance is recorded in docs/RELEASE_S383.json. Existing identity holds and unrelated optional diagnostics remain separate.
Same S383 score933/1000; no new scored session.


Closing follow-through verified (2026-10-16T06:43:06.552Z): candidate 6f80ad39edcd2548823eb73428e65bd515fe8870 passed required exact-SHA hosted checks, stagingcritical65/65 and ceremony11/11, then full Pages deployment 38862272871. All1085 served text files and313 HTML routes were read back against the closing source. No runtime/test source change; original full source receipt537/537 still matches a6f6680091b984a079d53df6. Final evidence publication and publisher restoration follow. Existing identity and optional-diagnostic limitations remain separate.


Final source seal verified (2026-10-16T06:43:12.082Z): 6f80ad39edcd2548823eb73428e65bd515fe8870 passed exact required hosted checks, stagingcritical65/65, ceremony11/11 and full Pages deployment 38862272871. Complete immutable and primary readback covers1085 served text files and313 HTML routes. The five publishing workflows remain intentionally held until this evidence is pushed; their actual original-state restoration, remote synchronization and strict served-source equivalence are verified afterwards in .cache/s383-final-completion-proof.json before native goal completion. No further Git mutation follows restoration. Existing identity and optional-diagnostic limitations remain separate.
Same S383 score933/1000; no new scored session.


### S384 — return-visit and diagnostic evidence (2026-10-16)

S384 restores returning-visitor acceptance to the shipped attention contract and retains optional browser diagnostic reports. Six cases pass across Chromium, Firefox and WebKit (18/18); homepage duplication, lost previous-baseline handoff and blocked script loading are independently detected by negative mutations. Required CI always runs the digest suite without credentials. The broad job now retains configured JSON/HTML reports and failure screenshots; a deliberately failing local run produced all three artifact types. No runtime or screenshot-baseline change. Independent review passed with zero findings. Current candidate staging, full local checks, hosted artifact verification and production acceptance remain pending in docs/RELEASE_S384.json.

The broad prior failures and pixel baselines remain unresolved. The new binding associates this goal only with S384; prior releases do not establish completion. Existing identity, field-vitals and terminology limitations remain separate from this nonidentity promotion.


S384 rendered-review prerequisite: sitemap URL labels now use the theme-aware muted token; count119 includes the already published REX page11. All28 before/after captures across seven themes and1366/390 widths were inspected in header/REX regions; measured all119 URL labels per theme at≥5.291:1. Axe reported zero violations but gradient results remain incomplete, not passed. Mobile215/215 and collection692/622/622 passed. No runtime JavaScript, membership, trust-policy or screenshot-baseline changes. Sitemap inline color is the only styling change. Staging/hosted/production acceptance remains pending.


S384 verified full release (2026-10-16T16:32:24.488Z): returning-visitor contract6/6 across three engines18/18, three negative mutations detected, mobile215/215,28 sitemap plus84 incoming-art rendered captures and119 sitemap labels/theme measured at minimum5.291:1. Complete current-source validation537/537; stagingcritical65/65; ceremony11/11; exact required hosted checks; full Pages deployment38931769343 at 7a9159690566056665f2cfb1a92f664f4dc8c87c. Immutable readback1089 served text files and primary315 HTML routes verified. Hosted optional diagnostics: 596 expected,36 unexpected,0 flaky,60 skipped; JSON/HTML reports and168 failure screenshots retained. Existing identity holds, field-vitals limitations and axe gradient incompleteness remain separate. Final metadata push, publisher restoration and owned-process cleanup follow before native goal completion. SIL933/1000 unchanged.
All authorized audit outcomes shipped; all three waves complete. Same S384 score, no additional scored session.


### S385 — public data contract truth (2026-10-16)

S385 verifies earned community ranks and ecosystem coverage against delivered data. The retained global link assertion exposed an actual directory defect: blank handles linked to invented or whitespace profiles. Directory cards now use neutral non-link labels for absent handles, trim valid handles and escape initials. All15 focused cases pass across Chromium, Firefox and WebKit; separate wrong-rank and dropped-project mutations fail as expected. Required CI runs all five public cases without credentials. Twenty-eight before/after captures across seven themes and two widths are inspected and source-bound. Gradient contrast analysis remains incomplete despite zero reported violations. Full local, staging, hosted candidate and production acceptance remain pending in docs/RELEASE_S385.json.
Prior session release evidence is not this goal completion evidence. Remaining Oracle and pixel diagnostics are separate from these two selected outcomes.


S385 delivery follow-through: live mutable directory URL is cached604800seconds. Existing shell pipeline now emits a hashed directory asset, rewrites the actual community script and excludes the mutable alias from service-worker caching. All15 focused cases re-pass across three engines; three negative mutations detect blocked hashed execution, wrong ranks and dropped projects. Existing13 shell unit cases pass, shell references are synchronized, and all14 after captures were recaptured and inspected across seven themes. Before captures remain original. Candidate binding is now present; first full gate failed honestly at160/537 on its absence, not a source runtime failure. Full mobile revalidation and complete local/staging/hosted/production acceptance remain pending.


S385 final implementation evidence:15/15 focused cases across three engines; three mutations detected;13 shell tests;112 image-inspected before/after captures across7themes and1366/390px, covering default, neutral search, trimmed search and empty results. Theme primary text fixes the measured light rank/avatar failures; all56 sampled card foreground/background combinations pass their scoped thresholds. Axe gradient analysis remains incomplete. Hashed delivery prevents the old seven-day mutable cache from retaining the bug. Complete current-source local/staging/hosted/production acceptance remains pending.


S385 verified full release (2026-10-16T19:09:25.849Z): neutral searchable directory identities, trimmed profile links, earned-rank boundaries and response-bound ecosystem coverage.15/15 local focused cases across3engines and3 negative mutations;13 shell tests;215 mobile cases;112 inspected before/after theme captures;56 scoped contrast samples pass. Complete current-source validation537/537; stagingcritical66/66; ceremony11/11; required exact hosted checks; confirmed full Pages run38950850357 at facc75343b677ac57817392a6cc29c51138a766a. Immutable readback1090 served text files and primary315 HTML routes verified. Live defaults14/15 with one Firefox driver body-retrieval failure; all15 original assertions pass with a Firefox-only original Fetch-clone reader and exact feed hash; a dropped-project mutation is still detected. Existing identity holds, field-vitals limits, axe gradient incompleteness and optional broad diagnostics600pass/34fail/1flaky/60skip remain explicit. SIL933/1000 unchanged.
All two selected outcomes shipped; all three waves complete. Same S385 score, no additional scored session.


### S386 — Desk art reviewer truth (2026-10-16)

The art-currency failure was not missing art generation: images existed and were rejected by a reviewer given a narrower story than the generator. Reviewer input now matches the generator brief. The two 2026-10-16 "release dispatch failed" lines were a temporarily disabled workflow; the art reached production through a later full release (served bytes verified identical).

S386 follow-through: "newest Desk story" now means the latest publication instant on the newest date, matching the homepage. Production /login 503 on 2026-10-16 was KV quota exhaustion, not a code regression; persona page 2+ 404s are a lane allowlist gap, not missing source.

### S387 final release acceptance

Verified 2026-10-18T16:46:56.351Z: exact source 3ceaae612d54f3f08c9a0c6b074ebc8ee7596ef7; Worker73bd16bb-e430-4609-9901-34d3a845f98a; Pages workflow39146002633. Deployment claims now rest on observed version, stored-report round trip and full served readback. Existing identity holds are not reclassified as accepted journeys.


## S388 — diagnostic completeness (2026-10-18)

CSP ring index was not a retained-record count; exactly200 reports could read as zero. New summaries count complete legacy/new stored records and expose unavailable on failures. The probe rejects old counter-only responses. Successful retained zero is not proof of no violations. Full staging/production evidence remains pending in docs/RELEASE_S388.json; existing identity/field evidence is not reclassified.


### S388 release acceptance

S388 deployed 98538ff5b9: Content Security Policy (CSP) diagnostics use private three-day R2 storage, with three batches/hour and a separate three-computations/hour summary budget. Intake never accesses shared sign-in KV. Complete retained summaries distinguish unavailable sources from verified zero. Focused tests89/89; full local checks541/541; exact-candidate hosted checks and staging ceremony11/11 passed. Production Worker b225a999-a147-4d94-bb51-88fe6e496f37 passed report storage/readback, fixture cleanup404 and Obelisk login302. Pages readback covered 1107 text paths with zero differences/unread responses and 323 primary HTML paths accounted for. Evidence: docs/RELEASE_S388.json. Canonical closeout is being finalized. Account-wide quota reduction remains unmeasured.


### S388 newly received performance signal

Post-closeout automation input reports a relative Lighthouse performance trend: /games/0.93→0.81 and homepage0.82→0.76. Cause is not established and the trend is unresolved. Required exact-candidate hosted Lighthouse gates passed; CSP source changes no UI/assets. The complete local runs preceded this new measurement input. No performance fix is claimed.


## S389 — command intent and handoff provenance (2026-10-19)

Ignored CLI arguments previously allowed help/typos to start outward deployment work. Strict admission now rejects malformed intent before operations. Old cached model summaries are no longer accepted as deterministic source extracts. Extract omissions remain explicit and require source lookup; source text is never inferred. No UI change, identity-policy change, current quota cure or performance improvement is claimed. Full deployment proof remains pending.


S389 full-check findings: startup source budget was42150/42000 and the human sitemap omitted two existing routes. Completed history is preserved, and the sitemap now has123 links with two additions. The root publish cascade is enforced; no new persona content or identity change is claimed.


S389 Oracle corpus drift was generatedAt only; answer text did not change. Its previously unmodeled dependency is now explicit and the two build profiles derive insights before answers. Diagnostic remainder runs never substitute for the final complete check.


S389 local closeout: S389 locally verifies five repairs: strict deployment argument admission, deterministic source-hashed handoffs, existing archive links and human sitemap publication, Oracle answer build order, and field-proof/recommendation publication order. Focused6/6, build-order43/43, cascade37/37 across31 workflows, mobile215/215 (zero P0/P1),28 inspected sitemap captures and independent review pass. Complete validation is pending canonical autopilot; staging, main push, required exact-SHA CI, full Pages/Worker deployment and strict readback remain pending. No performance improvement or identity acceptance is claimed. Automated art commits preserved. Timeline refresh uses the existing gateway credential after an unauthenticated rate limit; public GitHub/Desk observations recovered. Historical field regressions and identity holds remain visible.


S389 release verification: S389 verifies five repairs: deployment argument admission, deterministic handoff extraction, archive sitemap discovery, Oracle answer ordering, and field-proof publication ordering. Complete local validation passed542/542 twice; post-event closure109/109; mobile215/215 with zero P0/P1;28 sitemap captures inspected. Exact-candidate staging, hosted checks, full Pages and Worker deployment and strict production readback verified for c86109ee05dff52ad0fe134ed34a060b97bcbe4f. No measured performance improvement or authenticated identity acceptance is claimed. Release evidence: docs/RELEASE_S389.json. Score935/1000; velocity5. Existing historical partial attempts remain recorded; they are not counted as passing runs.


### S393 current validation addendum

S393 theme release dependency accepted locally: Final build/postbuild26 pass; generated-page theme tests9/9 including42 route/theme combinations, receipt rejection1/1, independent source review round2 pass. All84 final desktop/mobile captures inspected in seven theme contact sheets; actual root/body/stored theme matches; CANON053 hash-bound receipt passes. Pre-existing dismissible mobile Spark overlap is disclosed. Whole-project suite, current staging, sanitized main push, required exact-candidate CI and full production readback remain pending.


### S393 current runtime evidence

Fresh215/215 local mobile cells and84 inspected final theme captures pass. Both receipts bind the current candidate; all109 proof-surface checks pass (92 blocking, zero advisory findings). Partial remainder274–545 passes; it is diagnostic coverage, not a complete whole-project acceptance receipt. Canonical closeout filename/cache and obsolete capture-tool orphan exemption are corrected. Full545-step acceptance, current staging, sanitized main push, required exact-candidate hosted checks and normal full production readback remain pending.


## S396 — internal reference truth (2026-10-21)

Source-of-truth change: whether a public page's internal links and assets exist is now measured, not assumed. `scripts/check-local-references.mjs` runs in build:check; before S396 no gate resolved ordinary href/src, so two live 404s were invisible to every green suite. Known limits stay declared, not passed: `srcset`, CSS `url()`, JSON feeds and redirect destinations are unmeasured. The investor portal's missing theme system is a recorded CANON-047 gap.

## S398 — SI terminology truth (2026-10-22)

Source-of-truth change: first-use SI expansion on public pages is now measured in two places. Studio Ops `check-si-terminology` reports conform across 339 files. The Desk's `check-news-copy-quality` blocks a story whose first bare SI precedes its expansion, in render order. The Desk explainer headline was corrected in `data/news-desk/days/2026-10-04.json` and every derived surface was regenerated; no derived file was hand-edited. Release byte truth: the Pages origin is tree-current at 418d250656, while the apex remains a diagnostic vantage because of Worker HTML rewriting.


<!-- S403-closeout-writeback -->
## Session 403 — 2026-10-25 — preservation-safe ledger rotation

Dated session-ledger headings now rotate oldest-first, including same-day session ordering; byte planning uses UTF-8 and exact content-addressed preimages protect historical records. Four focused unit cases and19 existing self-tests pass; independent review round2 approved. Local mobile215/215 and56 current art-inclusive viewport captures are accepted; historical captures remain preserved. Full source547/547, required exact-SHA hosted checks and current staging accepted. Initial normal full production95cf0ccbada89ba1e7365dd00caf3bcfdac22ed6; served text1159/1159 covered (1149 identical,10 verified redirects,0 differences/unread), plus12/12 changed public images. Current closing/publication state is authoritative in docs/RELEASE_S403.json.

Selected implementation and release verified. Canonical closing checks, Ark and final remote publication remain separate until docs/RELEASE_S403.json wave4 is complete.

- Existing identity/provider and field-vitals gaps remain separate
- Strict typed premises passed before behavior edits; shared planning-artifact timing classifier retains three nonpassing startup/planning paths
- Shared radar write invocation failed; the read-only follow-up verified10/10 official sources current at that observation. Neither proves project readiness.
- No field availability, conversion, token-cost or performance gain is claimed

Website assessment: Hosted Lighthouse/local and staging audits passed; field samples remain absent, so no field Core Web Vitals gain is claimed. No conversion change or measured conversion gain. Latest Desk edition and concurrently approved art preserved and released;12 changed public images read back exactly. 56 current viewport captures individually reviewed across7themes and desktop/mobile;215-case mobile audit has zeroP0/P1.

CDR reviewed: no new creative direction. SIL939/1000 unchanged; velocity1. No field-performance, conversion or token-savings claim.



<!-- S403-final-closing-acceptance -->
### Session 403 final closing acceptance — 2026-10-26

Closing full production c352393f1af8d157d2dc0366646f10944de8a2ba verified by workflow40247839864 and Cloudflare deploymentd8f44bbe-c2c9-4488-8d70-4c426e2c0676. Current complete source547/547; hosted3/3; staging11/11 and68/68 critical leaves; fresh served text1159/1159 (1149 exact,10 verified redirects,0 differences/unread), changed public images12/12, and both full-release stamps. Git-index raw preservation is covered by the closing source measurement. All paused publishers restored; Ark summary delivered, recipient adoption unverified. Background jobs 79/79 closed at 2026-10-26T00:18:00.274Z; preview listeners0.

SIL939/1000 unchanged; velocity1. Existing unrelated identity/provider and field-vitals gaps remain. Two future SIL rows stay unselected. CDR reviewed; no new creative direction.


S404 visual finding: before42screens reviewed with one mobile overlap finding. Actual pre-fix geometry failed. The bounded padding repair passes56geometry cells; current after captures and fresh215cell mobile audit remain required before release. Earlier interrupted117/215mobile run is not complete evidence.


<!-- S404-final-release-acceptance -->
### S404 static served-surface acceptance

Full production a569b1ed3df3abb738193c24d93da6b7a4832cab accepted by workflow40435379890 and provider deployment89587749-d897-4033-b457-52ec2b56c93e. Current source547/547 and hosted3/3; staging11/11 and68/68 critical leaves; full static readback3607/3607 (3597 byte-identical,10 verified redirects), zero differences/unread. All5GitHub publishers and the owned nightly art task restored to their original states; uptime remained active. Ark cargo01K5THM0JDA067EE2251D9E1E0 sent; recipient adoption unverified. SIL939/1000 unchanged;2selected outcomes. No field/conversion/token gain claimed; existing independent identity/provider and field-vitals limitations remain.

The static contract covers every resource selected by the committed positive deployment manifest, including unchanged binaries. Pages control files are provider configuration, and api/build-sha.json is a deployment stamp verified separately on both public origins. This does not claim acceptance of unrelated provider/identity journeys or field-performance gains.

S405 observed release prerequisite: receipt-only capture validation now loads Playwright only in actual capture mode. The deterministic CLI tripwire failed before repair and both focused cases passed afterward without changing timeout bounds. Actual normal capture produced28 reviewed source-bound views after repair; independent review PASS0. Two selected outcomes are locally accepted; production acceptance remains governed by docs/RELEASE_S405.json. SIL939/1000 unchanged, implementation velocity2; no field or conversion gain claimed.

S405 final release acceptance — 2026-10-27T07:09:21.510Z: both selected L2 outcomes released at c06161b6aa3bd398bc7ced0a42d88979eb60697f. Native closeout completed with two full547/547passes (source e52ce81a7adb46229b49ba7c); mobile215/215 and28 manually reviewed seven-theme desktop/mobile captures; canonical full staging11/11 and final candidate68/68; required hosted3/3; successful full production run40464609207 with six actual deployment steps. Complete canonical readback3608/3608,3598byte-identical plus10verified redirects,0differences/0unread; new served-text scope1332/1332,1322identical plus10redirects. Provider and immutable/pages.dev/apex stamps verified. All5GitHub publishers and the owned nightly art task restored; uptime active. SIL939/1000 unchanged, implementation velocity2. Existing identity/provider and field-vitals holds stay separate; no new field, conversion or token-savings claim. Final authoritative evidence: docs/RELEASE_S405.json.


<!-- S406-closeout-writeback -->
## S406 verification posture — 2026-10-28

Both diagnostic CLIs now show help before health probes, self-tests, remediation, status writes or temporary-worktree operations. The existing shared helper is reused. Actual process tests8/8 passed, including throwing spawn boundaries, unchanged filesystem snapshots, both aliases and conflicting flags. Independent review PASS0. Full-source, current staging, exact hosted checks, full deployment and complete live readback remain pending in docs/RELEASE_S406.json.

The earlier --help observation actually ran the full Doctor lane; it completed15/17with0blocking failures and2advisories. This is observed behavior, not usage output. Both pre-repair copied CLI processes failed at the child-spawn tripwire. The initial broader test run overlapped the edit and is not claimed as a complete before baseline; the independent before receipt and current8/8after pass are authoritative.

No ABSOLUTE canon gap; unchanged CANON-045 STRONG gap remains justified. Original sync's timeouts are not passes: direct subsequent propagation and adoption suggestion/check completed. Future SIL ideas are unselected; native goal completion remains unproven until full release and closeout evidence are accepted.


<!-- S406-og-freshness -->
### S406 coverage freshness release prerequisite

S406 observed release prerequisite: both canonical full and refresh-live-data profiles now run the existing Open Graph (OG) inventory producer before public status and candidate sealing. Actual inventory337/337eligible public pages carded,18dark,0untriaged; age0.0days and unchanged2day limit. Existing build-order43/43, invocation-mode10/10 and generator6/6 checks passed; independent review PASS0. Complete source/staging/hosted/production acceptance remains pending in docs/RELEASE_S406.json.

Source attempt2 remains failed evidence:167passing of168executed/547planned. No timestamp-only repair, gate relaxation or skipped acceptance. Native OG recomputation and both profile entries fix the omitted producer. No UI, identity, pricing, lifecycle, trust-policy or dependency change. Rollback: bounded revert of the two profile entries. Local implementation velocity2; SIL939/1000unchanged, no product/conversion/field-performance or token-cost gain claimed.


<!-- S406-website-refresh-checkpoint -->
### S406 currentness and evidence boundaries

The founder expanded the same S406 goal to both portals and all website resources, developer APIs, feeds and integrations. Four added L2 outcomes are implemented: content-keyed member updates and a useful return briefing; a theme-aware investor workspace with honest private-data states and public evidence; purpose-led developer feed/action documentation; and factual reader updates with source-identity dispatch deduplication. The original two reliability outcomes remain preserved. Actual Chromium interaction20/20 and native package prebuild/build/postbuild passed. Final source-bound visual review, fresh full source/mobile verification and full staging/production acceptance remain pending in docs/RELEASE_S406.json.

Existing link-audit findings were reconciled against real redirect destinations and anchors; deliberate noindex pages remain excluded. Actual public feed reads passed; availability is separate from source freshness. Authorized read-only website backend inspection informed honest private-data states. Private records and credential material are not public artifacts. Pre-portal source548/staging11 and earlier mobile215 are preserved but do not certify the current UI. Final release acceptance remains false until the new candidate is actually verified and served.


<!-- S406-expanded-local-acceptance -->
Six S406 L2 outcomes are locally verified: diagnostic help safety, canonical Open Graph inventory refresh, current member return/release experience, decision-ready investor workspace, purpose-led developer integrations, and factual public content freshness. Actual Chromium behavior20/20 plus message46/46, mobile215/215, and all392 current desktop/mobile captures across seven themes passed review. Full current source verification, staging, hosted checks, production/readback, passive investor briefing and publisher restoration remain pending in docs/RELEASE_S406.json. No measured growth, conversion or field-performance uplift is claimed.


<!-- S406-cache-follow-through -->
The final delivery check found week-long caching on mutable portal assets. The existing shell builder now fingerprints five member/investor resources, resolves registered member assets relative to each page, preserves defer order and leaves unrelated/external URLs intact. Focused shell tests15/15, real persistent-browser warm-cache proof, current portal20/message46 interactions, native mobile215/215, and392 freshly captured/reviewed all-theme desktop/mobile views passed. Earlier full548 source acceptance at d161f7 is preserved as pre-cache-fix evidence; this source still requires fresh complete verification, staging, hosted checks and production/readback. No authentication, membership, pricing, financial document or outbound-message change was made. Release state remains docs/RELEASE_S406.json.


<!-- S406-explicit-closeout-2026-10-29 -->
## S406 explicit closeout — 2026-10-29

The six selected S406 improvements are released: diagnostic help safety, canonical share-card coverage refresh, current member return information, a decision-ready investor workspace, purpose-led developer resources and factual studio updates. The prior arc is complete. The founder now explicitly requests a fresh closeout, all context/memory/CDR/task-board updates, normal main commit/push and a full deployment of the resulting candidate.

Prior accepted application baseline: 94fe9ea36566d4ba63fb78fb9b61ae3dda5e6c74; verified 25-file metadata overlay: b0e4d7f2082461a82a1d8638b455690e85f9c83b. Final prior publication: bc670dc2dbda915e74865168ee81b1f852367922. Prior complete served verification: 3,668 resources, zero differences or unread files. This invocation records new acceptance separately in `docs/CLOSEOUT_S406_2026-10-29.json`; earlier source and deployment proofs are historical evidence, never re-dated.

Status: records reconciled; fresh native closeout verification, current staging, exact required checks, full production and readback remain pending for this explicit request. Existing identity/provider and field-vitals limitations remain separate. No new product features, prices, entitlements, creative direction, financial figures or growth claims are introduced.



### S409 recipient-owned score refresh
The local ownership-guarded scorer completed on this website and proved fresh history/mind outputs:45081 FORGE. The foreign delegation attempt is not counted. No sibling score or write is claimed.


<!-- S409-account-truth -->
## S409 account candidate — release evidence pending

The redesigned member and investor surfaces are source changes, not a completed production release. Focused member/onboarding tests17/17 and independent review pass; provider cards have actual public rendering evidence, while private data in local UI captures is fixture data. Nine deployed staging Worker recovery checks pass. Live public starts still send both intents to the provider sign-in screen; this does not prove open enrollment or successful authentication.

A staging snapshot was uploaded, then correctly rejected by parity after the source changed. It is not final staging acceptance. The complete final source gate, refreshed mobile matrix, exact staging/hosted candidate, affected authenticated journeys, production Worker/Pages readback and main publication remain separately tracked in docs/RELEASE_S409.json. No field-vitals, conversion, retention or global exactly-once feedback claim is made.


## S414 recovery — current evidence is nonpassing

S414 release verification was interrupted. Committed Games hero changes and intermediate staging/source receipts remain preserved; current full source check failed at step 3 (fixture navigation timeout), hosted E2E has ten visual failures, and doctor blockingFailing is 1 for production currency. No full closeout, new score or production acceptance is claimed. See docs/S414_RECOVERY_BOUNDARY.md. Historical 552-step receipts are not current proof. Fresh run attempted3/552 steps and exited1. Exact HEAD hosted E2E42964550489 failed10 visual cells with719passes/56skips; Lighthouse/accessibility are absent at HEAD. Capture42961446030 used production. No deployment or score is inferred.


## S415 — partial evidence stays partial

Authoritative current boundary: docs/S415_VERIFICATION_LEDGER.json. Successful generation does not accept baselines; successful Lighthouse/accessibility do not clear executed E2E failures. Diagnostic424/424 fromstep130 is not553/553 source acceptance. All failed native attempts are preserved separately. Staging preparation, fixture health and verified rollback are not deployed authenticated acceptance. No new score, completed closeout or production shipment is inferred.


## S419 — 2026-12-07 — source-of-truth update

Desk authoring is no longer an unverified gateway repair: normal scheduled run47889306354, artifact16091658098, CAS0f18ad611df372b10cb22c22d833616934d411b9 and native release47891086455 establish one real hosted edition. Live article text and prepared Pages bytes match. Original repaired staging and212-file retention proofs remain linked in the private acceptance records. Gemma protocol success is not content acceptance; that replacement is unadopted. Application baseline69b4772b is retained, and original authenticated acceptance remains unproved. No general factual infallibility, future-slot guarantee or global goal completion is asserted.

Independent-review chronology: the scheduled Velox article was authored at18:24UTC and published at18:28UTC. The source/prose/art review recorded during this closeout was retrospective. The original predeployment independent-review criterion is not proved; these records accept the live current state without inventing prior review.


### S419 closing validation is not previous-source CI

Founder explicitly requested /closeout, all memory/context/CDR/task-board updates, normal main commit/push and gated staging/production deployment. The prior autopilot stopped before commit: 107/108 executed build steps passed, with api/index.html stale at step108. Its source-derived machine-readable time has been regenerated; displayed date and page layout are unchanged. This failed partial run is retained, and current validation/publication remain pending. Full application promotion still requires the affected positive authenticated journeys; a separate Obelisk owner signature is not required.


### S419 frozen-source verification recovery

Closing validation recovery: the full retry passed172 executed steps and stopped at173/565 because active visual/mobile evidence still describes the prior edition and candidate. Those stale receipts are not current acceptance. Refresh actual browser captures and the215-cell mobile audit against a frozen closing source, then rerun qualification. A preparatory local commit freezes the records; it is not a successful closeout, push, deployment or global goal completion. Use the preservation-capable Desk release only; generic hotfix composition is excluded because it would discard newer content. Full application and non-Desk runtime projections remain held for the affected authenticated journeys.


### S419 closing acceptance authority

Final closing source, required CI, actual main push, staging/production deployment and retained-content readback are governed by [the S419 closing evidence receipt](../docs/visual-qa/S419-CLOSEOUT-RESULT.json). Until that receipt exists and reports the relevant acceptance, no final publication is inferred. This stable evidence reference permits actual deployment results to be recorded after source qualification without changing the reviewed application or pretending future success. The three Desk recovery outcomes remain delivered; the original full application stays partial on its affected authenticated journeys. No separate Obelisk owner signature is a deployment requirement. Non-Desk runtime projections stay with that application hold; the preservation-capable Desk release is the selected release path.


S419 closing check update: two complete565/565 local suites passed. Final push/release remains governed by the linked closing receipt; full application remains held.

### S427 explicit closeout verification — December 15, 2026

The served Desk history matches its receipt and has 14.7 MiB of room under the Pages asset cap. The staging continuity digest matches the served history for the installed candidate. Hosted checks passed for staging candidate 2c8b24dbc.

The production participation check is below the Ignition threshold. The available records begin after the provider return or on a recorded failure and cannot measure people who stop before returning to the site. The requested rollout remains partial. Production serves 69b4772b1. The current release gate requires live member and investor account verification. The latest member window expired before a callback reached staging.

The full local closeout check stopped at visual and mobile receipt ordering. Staging QA evidence remains bound to its own candidate.

## Session 429 — December 17, 2026

The live stats feed was dated December 13 while its metrics said "fresh" and it promised a daily refresh. The label was set at build time. The pages now measure age when read. The feed still publishes only with a release.

Fourteen recent Desk stories had headlines, summaries or commentary that went beyond their sources. Each was rewritten and carries a dated correction.

Staging sign-in was recorded as an isolated rehearsal. It uses the production identity service with a staging return address. No account data was submitted in this session.

Report checks prove that numbers, quotations and sources exist in the captured pages. They do not prove that a paraphrase is fair. One rehearsal sentence misread a model name as a measurement and still passed.

The first full check run in this session had 15 failures out of 573 steps. Release results for this session are recorded in audits/2026-12-17-S429.json and docs/S429_CODEX_HANDOFF.md.

## Session 431 — December 19, 2026

Production served a statistics feed dated December 18 at 02:03 UTC and described it as refreshed daily. It is current again since content run 50579638919, and the daily monitor now fails when it is overdue. The feed still depends on a release, so it can go stale again.

Production application code is 69b4772b1 and staging serves ca3845c1c. The candidate 3c3ef5093 was never installed on staging, so staging proof for the content release is the base commit plus a list of the 92 files that differ. All 47 sampled files on the Pages origin match the candidate, and the public domain serves the new statistics and IGNIS feeds.

An early local screenshot proof in this session was wrong: it compared against images made with the change under test. It was replaced by a comparison with the approved Linux images.

## Session 432 — December 20, 2026

The public site showed projects and statuses that differed from the Studio Ops record, including a game labeled live that has not launched. They now match, except for four open questions that the storefront check prints.

Production application code is 69b4772b1 and staging serves 04bdbf005. After the release, 15 sampled production addresses answered 200, four public feeds and the main stylesheet matched the candidate byte for byte, 43 referenced scripts and stylesheets loaded, and the security policy blocked no inline script on the six pages checked. The scripts on production are older than the pages, so changes that live only in scripts are not on production yet.

## Session 433 — December 22, 2026

- Staging identity source changed: staging signs in through `staging.obeliskgate.com`; production still uses the production Obelisk service. `api/obelisk-redirect-readiness.json` records the staging issuer.
- Staging data keys: the record of truth is `.cache/s433/role-renewal/VERIFIED.json` (local), pinned in `scripts/lib/current-stage-install-contract.mjs`. Expiry 2026-12-29 05:47 UTC.
- Contradiction, open: the staging Worker uses the renewed keys while the static staging install still carries the previous public key. Resolved by the next staging install.

## Session 435 truth refresh (December 23, 2026)

Production application is 69b4772b1. Production public content and staging are both 0594b70f1, read back after release. The staging test account stops at email verification, observed at 21:23 UTC. The desk-art task is disabled, and the 14 saved copies and three leftover checkouts are still on disk.


### S436 final delivery checks

The Studio site returned 404. Three cached provider responses were still visible at the first read. Three cached provider addresses now redirect to the Studio 404 page. The 87 checks covered staging, production, the provider and unaffected pages. Twelve additional requests followed the redirects to the 404 page. Keep the redirects and the site rewrite until cache expiry can be verified safely. A later scheduled News delivery passed in runs 52750446270 and 52752002670. We verified 622 entries and made 21 live checks. Both sites still reported application 413b349d0a. The local closeout check on main stopped at step 179 of 578. The scheduled News edition changed the home and News pages. The local publisher regenerated the public intelligence report. Those files and the current main commit differ from the reviewed application. The original receipts remain bound to the deployed release. No full local main pass is claimed.
