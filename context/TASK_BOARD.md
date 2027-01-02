## Current work after Session 439

- [x] Host all 66 books with an address for every verse, search, a reading plan, citations and open data.
- [x] Fix the nine findings from the independent review and add browser tests.
- [x] Keep the six application reports through general content releases and restore the originals on production and staging.
- [x] Prepare staging content for the staging data service.
- [x] Restart the daily note on the Dispatches page.
- [x] Compare every live verse with the signed source, using a program that shares no code with the build.
- [x] Add the cite page, quote check, verse images, saved verses, chapter steps and the book menu.
- [ ] Update the plain /llms.txt with the next application release. The advertised copy at /.well-known/llms.txt is current and names the Bible and the cite page.
- [ ] [SIL] Teach the public release check about general content releases. It needs a News edition's receipt on production, so it cannot pass between a general release and the next News release.
- [x] Write the full build record from the staging content tool, so the release check can read it.
- [ ] Teach the ledger rotation tool to read headings such as "Session 436 — December 23, 2026".
- [ ] Stop scheduled News runs from losing finished editions to other automated commits. Two were lost on January 1, and only one retry remained.
- [x] Run the reader tests in Chromium, Firefox and WebKit.
- [x] [SIL] Link a chapter to its film when an episode is released. Revelation 1 links to Episode 1. Add later episodes in `scripts/lib/faith/series.mjs`.
- [x] Add six public domain Bible versions, a page that compares them, and verses by topic.
- [x] Add full-screen reading, buttons that choose a verse, verse images with twelve backgrounds and the FAITH series page.
- [ ] [SIL] Make the content release refuse a commit that is not on main. One such release stopped a News edition on January 2.
- [ ] [SIL] Make the shared copyright year roll over automatically. The rendered footer still reads 2026 in 2027. Check the Privacy notice and generated credits separately. Preserve historical dates.
- [ ] Add the Reddit user profile @VaultSpark alongside the community and remove the inactive Sora profile from current social links. Preserve historical credits.
- [ ] Replace the three leaderboard reads on each page view with one shared snapshot. Studio Ops asked for this on December 15. It needs an application release.
- [ ] Write `context/RUN_RECIPE.json` so the standard project check can run.
- [x] Cover both hosted text positions in the Games and Membership screenshots, and hold the News headline fixed there.
- [ ] Remove the old prefetch step from the daily note workflow. The new writer does not use it.
- [ ] Reduce the tracked review images. They slow every GitHub checkout. One checkout took 21 minutes on January 1, and a test job ran out of time.
- [ ] Repair or retire the GitHub Pages recovery copy. It last deployed on December 20, 2026. Each attempt since has failed or been cancelled, and its package is 11.9 GB. The live site does not use it. The Studio Owner decides the recovery design.

## Current work after Session 438

- [ ] Check the next application candidate against its own desktop and mobile review. The cause of the repeated stop at step 179 is fixed.

- [x] Verify all eight application reports on the staging site, provider and public domain after publishing News.
- [x] Confirm all 5,294 files against the recorded application inventory, including the two unmodified protected records.
- [ ] [SIL] Before the next website build reaches the News publisher, compare the deployed files with the latest reviewed inventory. Exercise the first edition and the following edition.
- [ ] [SIL] Check the mobile status page’s service indicator against the staging data service and report the result separately from the website sign-in check.
- [ ] Review the two development dependency alerts for ws in the existing dependency review. The deployed archive contains no copy of the package.

- [ ] Keep the temporary redirects and verify cache expiry before removing them. Three original provider addresses now reach the Studio 404 page.
- [x] Check removal through all three hosting addresses and compare two News editions against both environments.
- [x] Show Pages publishing, the account result and final records separately. The previous release reported a failed workflow after successful delivery.
- [x] Compare application and News revisions, both reports and all sitemap addresses with the [read-only command](../docs/RELEASE_STATUS.md).

- [x] Default to unattended checks for routine releases. The production observer now requires explicit selection and manual readiness.
- [ ] Preserve the account hold and recovery site until the investor check and finalization have real evidence. Do not repeat personal sign-ins for routine changes.
- [x] Increase the wait for the request-limit check to eight seconds and allow a single nonbillable probe retry when that service is temporarily unavailable. All spending and request limits are unchanged.
- [x] Verify the staging publisher exits after the signed result and still reports an unsuccessful exit. Keep incomplete sign-ins out of the release record.
- [ ] Review the readability of the phone Feedback panel over busy backgrounds. Preserve its tap clearance and keyboard behavior.
- [x] [SIL] Preserve the six compiled application reports across News releases. The first edition recovered the original files.
- [ ] [SIL] Make a no-story edition report its actual outcome. Verify the editor, art backlog and delivery queue separately.

- [x] [SIL] Check the News workflow against the earlier and current held applications. The first and subsequent edition tests passed.
- [x] [SIL] Include the offline diagnostics in the unit and build test recipes.

## Completed in recovery on 2026-12-30

- [x] Renew the isolated staging data services and check both account journeys on the new installation.
- [x] Require two matching live reads before accepting independent timestamp changes for five approved files. Reject any change to file identity, contents, permissions or routes.
- [x] Restore the member status lookup and keep account actions disabled.
- [x] Protect the account menu from an automatic notice and include the versioned script in the release.
- [x] Publish the approved Feedback changelog entry without a notification.
- [x] Verify current News, illustrations, archive and sitemap on both environments. December 30 News run 52739620833 verified staging. Pages run 52748025523 published 616 content files. Both sites retained application 413b349d0a. We verified the new story and artwork on both sites and removed the temporary publishing hold.
- [x] Restore the preserved News pages after the account check stopped and verify a clean publishing run with the current stories.
- [x] Check the responsive menu and Desk signup across sizes, themes and account states. Remove the stacked announcement and make the studio update dismissible.
- [x] Reconcile project visibility on public pages, search, links, structured data and share images.

## Session 436 — December 23–24, 2026

All six audit outcomes met their stated checks. Production account verification remains open after delivery.

- [x] IGNIS card tests run everywhere; cards match readings by name (f3aa05fac2).
- [x] The Feedback button yields to controls on staging and production. The Invite sign-in target passed at five widths. Feedback reopened in nine layouts.
- [x] 37 owed Ark messages answered.
- [x] Second candidate 49f4a6329e on staging; public content on production (run 51539769173).
- [x] Trace the 136 remaining spelling matches across 482 files to published editorial copy and its excerpts. Preserve the separate contact image under D-S436.3.
- [x] Align the shared router, Hub callers, Ask IGNIS and the internal usage meter on Haiku 5.5 with prices and limits unchanged.
- [x] Application candidate 367ba54 installed on staging and paired test passed (December 25, 01:34 UTC). Not promoted.
- [x] Staging release browser test expects the staging sign-in service (d43d53bf1a).
- [x] Release file readback asks a Pages deployment for clean addresses (d805638114).
- [x] Deploy 413b349d0a to staging and production. Verify the full public inventory separately from signed-in production tests.
- [ ] Follow-up: the production account check allows one browser window per hosted run. A window that closes early costs a second production deployment. Allow a restart when no sign-in was observed.
- [x] Open both real production provider forms without submitting before requesting attendance.
- [ ] Follow-up: an art run that cannot write a missing edition should continue to the art backlog; an edition that publishes nothing should not end as a success.
- [x] Confirm the Worker source map comparison on the hosted runner. Run 52735503565 passed.
- [x] Staging backend slots freed: the 18 stopped `-s433-old-` copies were removed on 2026-12-25 at 05:37 UTC with the Studio Owner's approval (26 containers remain; the same 25 run before and after). One other stopped successor is left in place.
- [x] A workstation clock that runs fast can no longer get a staging observation refused: observer commands publish ten seconds after the stamp (9873805057).
- [ ] Document the exact date-sensitive inputs before treating a UTC day change as a reason to repeat the whole release.
- [ ] `scripts/stage-test-account-signin.mjs` idles after finishing (a child keeps stdin open).
- [ ] Move the clock check used before both dispatches into the shared release tools and keep the staging profile check with it.
- [ ] The hosted release ceremony names no failing browser test and keeps no report; add both.
- [x] 14 desk-art copies and three leftover checkouts removed on the Studio Owner's direct instruction (December 26); other proven duplicates cleared: 205.8 GiB on the workstation, 64 old staging folders moved to the server's archive disk.
- [x] Desk author gets the copy check's findings before art is made; record numbers are not shouting; an unpublishable Discovery record is skipped (59bfd5c49e). Two December 25 editions were lost to this.
- [x] Confirmed the December 26 late edition was published. A missing or unsuitable story remains a separate publishing outcome.
- [ ] A close edition the hosted editor rejects ends as a successful run that published nothing. Follow-up: make the run say so.
- [x] Desk-art task on again (December 25, Studio Owner's instruction); it must stay on. Ten missing images for five stories made, reviewed and released to staging and production (run 51747828931).
- [x] Daily art check fails after 24 hours without a banner and three days without a cartoon; a hand-started art run works from any shell path (2d24eb509d).
- [x] Late Desk edition unblocked: the copy rule accepts the SIMBAD database name (a784a2a2d7).
- [x] A render rejected as too dark and flat makes the retry ask for a clearly lit image and earns one further attempt (8bacfc31f5); the December 25 morning edition had stopped on such a banner.
- [x] A failed image gets one second generation pass before the run stops (69833e5f51). The December 25 morning edition was then written by the art task and released with both images (run 51755797414).
- [x] Pages receive step passes the archive inputs (da71db602b); hosted credential and staging browser checks proved by a hand-run workflow (d488708ed1); final production verification retries while a deployment settles (27fe6a8a77).
- [ ] The morning Desk edition loses its push to main when anything else commits during its 13-minute run, and its two retries start inside the busiest bot window (06:30 to 06:55 UTC). The art task now writes a missed edition at 07:45 UTC. Follow-up: move the morning schedule to a quieter window or let scheduled data commits wait for a publish in progress.
- [ ] An art run that finds another run active exits and is not retried; a hand-started run across a scheduled time drops that slot (seen at 07:45 UTC on December 25; the task was started again by hand). Follow-up: wait for the active run and then continue.
- [ ] [SIL] Clear or version unversioned scripts at the staging edge after a deploy.
- [x] [SIL] Games iPhone reference images refreshed for the 0 · 8 counts (fe32c955cf).
- [ ] [SIL] Keep main green after a landing: run 51518616826 failed receipt ordering after the merge. Land on a skip-CI head or accept generated-only merges.
- [ ] [SIL] Feedback button: measure once per scroll cycle; return focus after a keyboard submit.
- [ ] Review notes: card tests compare only four words; tests/micro-feedback.spec.js should accept a hidden button; identity-migration receipt is dated August 26.

## Session 435 — December 23, 2026

Audit docs/AUDIT_2026-12-23.json: four of five items shipped.

- [x] Desk-art runs save a small verified bundle and reuse their checkout (e505ade19d).
- [x] Changelog, Community, Invite and the Director's Report keep their first lines clear of the Studio Pulse link on phones (e505ade19d).
- [x] A read-only command reports whether the staging test account can sign in (scripts/check-stage-test-account.mjs).
- [x] Interrupted clean-checkout runs are listed and can be removed when they hold no unique work.
- [x] Public content released to staging and production (run 51437499845).
- [x] Blocker and desk-art approvals carried to Session 436.
- [x] [SIL] Move the floating Feedback button off "Sign in to your account" on the Invite page at phone widths (Session 436, f3aa05fac2).
- [x] [SIL] Refresh the local IGNIS voices file or point its five browser tests at the published copy; hosted checks skip them (Session 436, f3aa05fac2).
## Session 434 — December 22–23, 2026 (recovered record)

Audit docs/AUDIT_2026-12-22.json: two of three items shipped.

- [x] Keep the observed rollback build during staging cleanup (81611ddb4d).
- [x] Report missing staging archives (81611ddb4d).
- [x] Keep Signal Log text clear of the Studio Pulse link on phones (5dfac525e3).
- [x] Publish the current public content to production (run 51285042139).
- [x] Blocker carried to Session 436; phone clearance and desk-art storage done in Session 435 (e505ade19d).
- [ ] Fix the PromoGrind text wrap.
## Session 433 — December 20–22, 2026

Waves 1–6 done. Production application promotion not done.

- [x] Fix the Worker source-map check that stopped the December 21 production step (df3592afc4).
- [x] Staging sign-in through the Obelisk staging service with a staging-only test account; staging Worker pinned.
- [x] Desk waits during an application release (`DESK_STAGING_HOLD_UNTIL`).
- [x] Homepage follows the studio focus list; storefront questions answered through the Studio Ops contract.
- [x] Studio Hub proxy reads from the Cloudflare Pages deploy (goes live with the next production Worker).
- [x] Renew the 7-day staging data keys (new expiry 2026-12-29 05:47 UTC) and re-pin the staging Worker ec643bf4.
- [x] Remove 22 stopped leftover staging containers (owner-approved).
- [x] Blocker carried to Session 436.
- [ ] Retire GitHub Pages only after production account verification and a fresh protected Hub check. Preserve the rollback settings.
- [x] Propose a shorter release with provider rehearsals, one status summary and separate reporting of News delivery. No gate removed.
- [ ] Renew the staging data keys before 2026-12-29 05:47 UTC.
- [ ] Waiting on others: cover art from Obelisk and Discovery; the Gridiron GM mapping from Studio Ops.
- [ ] Review follow-ups: alert when a held art dispatch is cancelled; check Pages relative redirects through the Hub proxy; keep the pre-rollback build after a staging rollback; fix the staging-tmp-retention comment about --apply-prepared.
- [ ] [SIL] Deploy the staging Worker only through the release operator; block the plain staging deploy when an operator receipt is pinned.
- [ ] [SIL] Make the staging data key renewal one reusable command with the census bound and consumer count read from live inventory.
## Session 432 — December 20, 2026

Waves 1–9 done. Application promotion not done.

- [x] Storefront contract and its check, Projects filter, one-row header, paused panels, load and screenshot commands, Desk symbols, content release.
- [x] Blocker carried to Session 436.
- [ ] Answer four storefront questions: keep or remove Voidfall, The Exodus and VaultSpark Forge, and the homepage order. Owner decision.
- [ ] Answer Studio Ops on the shared Supabase dependencies (Ark 01K9SB04).
- [x] [SIL] Run the whole browser suite locally before tagging (done in Session 436).
- [ ] [SIL] Make tests read project counts and statuses from the registry.
## Session 431 — December 19, 2026

- [x] Statistics alarm, IGNIS projection, screenshot position and content release. Its load check, Linux screenshots, header row, CSP probe and merged build items were finished in Session 432.
- [ ] Get a quiet period from StatVault image builds before the next window.
- [ ] Retire old staging search containers. Each candidate adds one.
- [ ] Stop the games and membership phone screenshots from needing a retry.
## Session 429 — December 17, 2026

- [x] Lead each Desk story with an independent Studio report and keep the short recap apart from it.
- [x] Write full reports for the 15 stories from December 11 to 17 and correct 14 after a source recheck.
- [x] Hold a persona vote with one separate model call per persona and record abstentions and silence.
- [x] Rehearse report writing on the Desk’s live model and confirm it fits the free allowance.
- [x] Reach every public page and every header destination from every footer.
- [x] Show a stale stats feed as stale when it is read.
- [x] Describe StatVault without a retired rating name.
- [x] Keep the phone consent sheet clear of the homepage invite link.
- [x] Decide whether staging sign-in gets its own identity service. Approved for staging only on December 18 (D-S430.2). The switch follows the production promotion.
- [ ] Publish the stats feed with every Desk release. The change is written and waits for the Studio Owner, because it widens a file list on the staging server.
- [ ] Review one live-model Desk report each week for fair paraphrase and clear writing.
- [ ] [SIL:1] Run the live-model rehearsal before any change to Desk writing rules is released.
- [x] [SIL] Fail the stats check when the served feed is older than twice its promised refresh. The daily monitor does this since Session 431.
- [ ] Trace growth of local staging archives and expire only packages proven disposable. No deletion was made.
## Session 428 — December 15, 2026

- [x] Restore Desk image publication and validate responsive image references.
- [x] Add a sign-in readiness check and verify staging access.
- [x] Prevent investor verification from leaving the dashboard during active reads.
- [ ] Verify Discovery structured data after the generator owner ships the correction.
- [x] Validate challenge handling with signed production sitemap evidence.
- [ ] Refresh StatVault descriptions in the next planned release. Verify the current term against the project source and replace outdated ForgeRating references across the homepage and generated project summaries.
- [x] Detect shared server configuration changes before requesting sign-in.
- [ ] Coordinate shared server maintenance with the next sign-in window.
- [ ] Distinguish failed response categories in redacted verifier reports.
- [x] Separate display-only member reads from account evidence.
- [x] Verify member sign-in, account choice, sign-out and temporary staging data cleanup on 37c7ccd.
- [ ] Track hosted WebKit stability across releases.
- [x] Verify both staging roles on 37c7ccd and run hosted browser checks before requesting another session.
- [x] Refresh the staging search index and verify the published Desk articles.
- [ ] Confirm isolated signup and account recovery with Obelisk and Studio Ops.
- [ ] Check for scheduled content changes before requesting sign-in.
- [ ] Warn when staging access will expire before the next verification window.
- [ ] Check the secondary homepage action with mobile consent controls visible.
## Session 427 — Application release

- [x] Install and verify the Discovery links and redesigned Vault on staging.
- [x] Move Discovery after Resources, balance the label size, and verify the exact staged candidate and its hosted checks.
- [ ] [BLOCKER] Superseded on December 26: production now serves f30711a248, with its account check still open (see the first item). Earlier text: Production serves 69b4772b1. The current release gate requires live member and investor account verification. The latest member window expired before a callback reached staging. Verify sign-in, account switching and sign-out for both portals before production promotion.
- [ ] Coordinate an approved dedicated Obelisk test identity with the access needed for repeatable member and investor checks.
- [ ] Verify a new member through account creation, Vault Handle selection, saved profile, sign-out, and sign-in. Record where the path fails if the check stops before profile creation.
- [ ] Measure how many visitors start account creation and how many complete a Vault profile using aggregate events.
- [x] [SIL] Bound the exact staged candidate, installation, hosted checks and served continuity in the closeout audit.
- [x] Measured eligible production members in a read-only aggregate. The threshold remains unmet.
- [ ] Schedule Ignition after a fresh count verifies 100 eligible production members with completed profiles. See D-S426.4.
- [x] [SIL] Verify deployed Desk history headroom and the exact staging continuity receipt.
- [ ] [SIL] Make the ledger headroom check visible during scheduled release preflight.
## Sessions 422-423 — page readiness release — December 12, 2026

- [x] Release the S422 page work: CI, staging and production content lane (release-s423-3031be7, live readback).
- [x] Land the release on main and close out S422 and S423.
- [ ] [SIL] Run the real content gate (`check-content-hotfix-gate.mjs --paths-file=… --baseline=…`) before captures. Carried from S421, with Worker route provenance age and staging root identity.
- [x] Desk releases live again; held releases now fail and open an issue.
- [x] WEB-25 function permissions (D-S423.5).
- [ ] Founder: approve the WEB-25 remainder (views, admin guard, leaked passwords).
- [ ] Founder: passkey account check on staging; admin allowlist address in `assets/admin-ignis-spend.js`.
- [x] Desk section for Discovery, built dark; launch switch `config/discovery-desk.json`.
- [x] Launch approved and switched on 2026-12-12. Confirm the announcement and first record live.
- [ ] Discovery navigation and homepage widget, staged first.
- [x] Staging receiver limits tripled (3,072 files).
- [x] Release path lists travel by file, past the 128 KB Linux cap.
- [ ] Staging sign-in: cause unknown; Ark `01K9KBJ4IJ…` to Obelisk. Save a reason for every failed return.
## Founder request — AI/agent descriptions — December 11, 2026

- [ ] Rewrite the AI- and agent-facing text (`/.well-known/llms.txt`, `llms-full.txt` and its shards, `/agents.json`, the `.ai/` pages, related JSON-LD) so it fully and currently describes the studio: mission, value proposition, branding, and the top projects and games (StatVault is now the featured hero). Derive counts and statuses from the registry rather than hand-writing them; keep CANON-028 (no founder name) and CANON-030 (expand acronyms).

- [ ] Lead order for that text (founder): Obelisk, Envolt, StatVault, Vorn, MindFrame, Seamline, Canon, The Living Protocol, VEILOS, then Franchise Architect, Call of Doodie and the rest. One written line each, statuses from the registry. Add a cinematic-studios group once the founder approves the public names.
- [ ] Add a "Cinematic studios" group to that text, The Montage Showroom first (it launches first; no date). Approved one-liners: The Montage Showroom, "Cinematic films and montages that bring faith, history and the human spirit to life."; Somewhere Unseen, "Original story universes told through animated and cinematic films." Full approved paragraphs: docs/CREATIVE_DIRECTION_RECORD.md (Session 423). Unannounced titles stay private.
- [x] Remove the Voidfall companion staging URL from public agent discovery. Shipped in S425.
- [ ] Give Envolt a page here.
- [ ] Mobile: the fixed page sigil covers the /devlog/ banner text.
## Session 421 — release convergence — December 10, 2026

Finished items: logs/WORK_LOG.md.

- [ ] [SIL] Scripted tag-pinned release driver (candidate, stamp, capture, review, seal, tag, dispatch) replacing the hand-run .cache helpers.
- [ ] Fix "1 destinations" grammar in vault-member/portal-dashboard.js.
- [ ] Founder: genuine Windows-passkey private/menu/account-choice/logout acceptance on staging; identity hold stays founder-reserved.
- [ ] Review failed S421 staging roots.
- [ ] Drain the Ark doorbell (obelisk handoff + answer, studio-ops council cargo).

<!-- S420-E6-staging-checkpoint-20261209 -->
## Continuation checkpoint — staging updated, release unfinished — December 9, 2026

- [ ] Finish review of the ten actual CI screenshot changes after the requested artifact-download decision.
- [ ] Integrate the tested SQL-contract/single-action fixture repairs and reviewed snapshot baselines; obtain passing required CI for the resulting candidate.
- [ ] Apply the prepared, tested forward fix that derives deployment served counts/hashes from actual uploaded/final inventory.
- [ ] Complete genuine existing-account member/investor, account-choice and logout checks with temporary staging-fixture cleanup where applicable.
- [ ] Complete qualified production promotion/readback and final closeout/write-back.

No genuine sign-in completion or production promotion is claimed. Previous task sections remain historical.
## Welcome and Vault home direction — December 9, 2026

- [x] Record genuine partial passkey recognition and verified-identity/profile-setup state without claiming a completed account journey.
- [x] Implement welcome/home/navigation/favorites with 42 focused portal checks, 17 membership checks and inspected working fixture images; retain final-candidate qualification as separate.
- [x] Preserve reserved-handle safeguards; distinguish missing isolated-stage membership from production data without copying profiles or granting privileges.
- [x] Remove only the failed successor's never-started container with exact preservation checks; retain its failed evidence.
- [x] Finish shared one-primary-action/investor working review and fix both independent portal review findings.
- [x] Freeze the current generated corpus and qualify/install its backend successor with independent readback and eight anonymous checks.
- [ ] Establish final compiled source, visual/mobile evidence and required exact-source CI.
- [ ] Finish current immutable staging installation and genuine existing-account private/menu/choice/logout acceptance with authorized cleanup.
- [ ] Complete qualified production promotion/readback and final closeout. Keep Ask paused and cost audit AUDIT-PENDING.

Provider branding and owner-contract questions were delivered; delivery does not establish adoption. Durable419 / operational420 / historical SIL799 remain.
## Account sign-in repair — December 8, 2026

- [x] Record the founder’s failed real passkey return without treating earlier prefetch tests as authentication acceptance.
- [x] Diagnose one-use flow storage and incomplete-callback handling; implement the existing-binding durable repair in source.
- [x] Keep identity routes out of service-worker caches; actual-handler and controlled headless-browser checks pass.
- [x] Finish independent auth source review and immutable staging Worker qualification/activation; nine live boundary cases pass.
- [ ] Verify a genuine existing-account return, account menu, private access, account choice and logout.
- [ ] Converge canonical public bytes, refresh exact backend corpus if changed, capture current visual evidence and pass required exact-source CI.
- [ ] Complete native staging acceptance, qualified production deployment/readback and requested final closeout.
## Account and portal continuation — source repairs reviewed, release pending — December 8, 2026

- [x] Implement and review the current source-owned installation and existing-account verification path; preserve historical authority records.
- [x] Push sourceff74f7957d normally; install its static staging website and preserve the wrapper refusal without claiming acceptance.
- [x] Repair the generator-export import check; full module scan and focused parser tests pass.
- [x] Exclude account/private routes from static and adaptive speculation and distinguish actual login navigation from preloads; browser and regression checks pass.
- [x] Rebuild served assets and inspect final desktop/mobile member/investor entry pages in all seven themes; preserve before/after provenance.
- [x] Review website dependency preservation with explicit limits on unrelated shared-host claims; focused regressions and independent review pass.
- [ ] Publish the new source normally, qualify its required CI, and obtain fresh installation/admission evidence.
- [ ] Complete genuine existing-account private/menu/account-choice/logout journeys through the visible sign-in entry.
- [ ] Complete qualified production code deployment/readback and final closeout.
- [ ] Restore Ask only by separate review after acceptance; cap0 and broad cost AUDIT-PENDING remain.

Durable419 / operational420 / historical SIL799 are preserved. No full deployment is claimed.
## S419 Desk recovery — delivered

Next, separately scoped:

- [ ] Preserve original S418 account/provider acceptance; establish an approved trusted actor/native-session path before full application promotion.
- [ ] [SIL:1 S419] Evaluate source-faithfulness checks against the archived capability-overclaim fixtures; no new model or paid service is adopted by this task.
- [ ] [SIL:1 S419] Reuse the isolated artifact-retaining evaluation harness and verify real scheduled runs before starting replacement-model experiments.

Scaffold: three selected Delivery outcomes done; replacement-model experiments not adopted.
## S418 founder closeout — 2026-12-03

- [ ] Preserve and resume original account/provider outcomes with a trusted existing staging actor; fixture authorization is already recorded.
- [ ] Run the new native goal's full arc after recovery; no prior session is borrowed as completion.
## Landing-page card identities — 2026-12-02

Historical checkpoint preserved in [handoff archive](HANDOFF_ARCHIVE.md#s420-startup-budget-history-rotation--december-8-2026). Current release gates remain above.
## S418 recovery — current source acceptance pending — 2026-12-02

- [ ] Verify fresh rendered evidence for reopened outcome9, the complete source suite, current CI, staging and permitted production readback.
- [ ] Complete remaining account/provider outcomes, including the authorized temporary isolated-staging fixtures; retain their separate scope and access gates.
## S418 partial verification checkpoint — 2026-12-01T22:51:08.148Z

E4 `1197811b33dd4a72f898679ca0b0c2bb8af60539` passed normal build,350 original reviews,215 mobile cases,full565 and normal main push. Compliance/accessibility/Lighthouse passed; primary E2E failed the Membership iPhone SE light comparison. Static seal passed; fresh predecessor capture failed before mutation, so activation remains pending. Agent inventory refresh/new source cycle and authorized image review remain next; no full-release acceptance.

- [ ] Exact hosted acceptance/current frontend activation: E7 refused before mutation on concurrent shared-host peer drift; owner coordination remains.
- [ ] Complete permitted native/provider and production outcomes; preserve existing holds and profile restrictions.
## S418 partial delivery — 2026-12-01

- [ ] Exact hosted acceptance: current shared-host predecessor refused E7 activation before mutation.
- [ ] Existing-account/provider acceptance; no new profiles/accounts.
- [ ] Kit access, Desk cloud repair and D-S434 production scope remain open.

Twelve outcomes: [IMPLEMENT_PLAN](../docs/IMPLEMENT_PLAN.md). Partial record; no native/arc completion. The Desk keeps Brevo; Envolt remains design-only.

<!-- S417-active-waves -->
## S417 — recovery and selected outcomes

- [ ] S417 account/current staging/production acceptance and executable-baseline reconciliation; retain holds.

S412–417 remain partial; recovery earns no release credit.

<!-- S416-active-waves -->
## S416 selected outcomes

- [ ] Verify affected signup/sign-in and real member/approved-investor journeys.
- [ ] Current staging parity, permitted production and served readback remain blocked by recorded host/identity/provider dependencies.
- [ ] Finish S415/S416 writeback and closeout, then native-completion audit.

Staging passed; auth/remaining waves pending. Evidence: docs/S416_VERIFICATION_LEDGER.json. History retains its scope.

<!-- S415-active-waves -->
## S415 selected outcomes

- [ ] Affected deployed authentication, current isolated staging parity, authorized production promotion/readback and full closeout.

Waves1–3 locally verified;4 release acceptance in progress;5 full closeout pending. Evidence: docs/S415_IMPLEMENTATION_CHECKPOINT.json.

<!-- S414-recovery-boundary -->
## S414 recovered acceptance boundary

- [ ] Reproduce the historical S414 fixture-navigation timeout; current passing tests do not prove that reproduction.
- [ ] Remaining authenticated/current-stage/production acceptance retains its original scope.
- [ ] Verify affected authenticated journeys and current staging parity before authorized production promotion/readback.

Wave 1 recovery checkpoint complete; prior release and full closeout remain partial. New invocation requires its own full startup/audit/implementation/closeout.

<!-- S413-active-waves -->
## S413 selected outcomes and acceptance

- [ ] Verify the final publication candidate after public-documentation projections and final source freeze; intermediate worktree proof does not cover those changes.
- [ ] Complete isolated access/security acceptance and affected member/investor journeys before data-route exposure.
- [ ] Exact candidate native visual/required CI, current staging parity and rollback.
- [ ] Permitted production promotion, served readback and full closeout.

<!-- S412-active-waves -->
S412: startup and audit verified; two code repairs verified locally; reference/account acceptance and closeout pending. Deployment authorization persists.

<!-- S411-release-recovery-progress-2026-11-08 -->
## Current recovery checkpoint and authorized continuation

- [ ] Finalize this local recovery closeout and QA checkpoint; release stays pending.
- [ ] Run this native invocation's fresh full arc after recovery; bind the new session by native identity.
- [ ] Complete current hosted/staging and affected real member/investor acceptance, then authorized main/production/readback.

The isolated account target/adapter is agent-owned coordination work, not a request for credentials from the founder. Current request01K6P86PIP867ACE3471F97190 remains pending functional acceptance. Existing two future SIL commitments below remain unselected.

<!-- S411-recovery-records -->
## S411 recovered outcomes and pending release

- [ ] Exact current hosted checks and current staging verification.
- [ ] Affected real new-member and approved-investor journeys.
- [ ] Permitted production promotion/readback and final closeout.

Wave1 prior implementation recovered; Wave2 local integration verified; Wave3 release acceptance pending. No release completion claimed.

Future unselected followups:
- [ ] [S411][SIL] Reproduce session-history scale limits before changing capture quotas.
- [ ] [S411][SIL] Review discussion intent coverage after a reproduced missing state.

<!-- S410-local-runtime-acceptance -->
## S410 selected outcomes and release ownership

Wave1 fresh startup/audit complete. Wave2 three selected L2 repairs locally verified. Wave3 combined-source/current staging/hosted/account acceptance and Wave4 main/production/readback/final closeout follow the live RELEASE_S410 ledger; they are not claimed complete by this writeback. Keep S410 lock/binding on continuation. No new audit or session on automatic continuation.

Future unselected commitments:
- [ ] [S410][SIL] Review another sleep-based browser fixture only after a reproduced ordering failure.
- [ ] [S410][SIL] Consider an inherited-WIP timing baseline only after owner-scoped proof design; preserve current strict checker and its native verdict.

<!-- S410-implementation-verified -->
## S409 recovery disposition

- [ ] Source acceptance: full attempt failed129 (128/549 passed); diagnose duplicate reaction event and Windows cleanup in the fresh audit.
- [ ] Current staging, exact hosted checks, real member/investor acceptance, main publication, production and readback remain pending.

Wave1 recovery: partial handoff recorded. Wave2 fresh startup/audit: pending for the new native goal. Wave3 selected implementation and Wave4 authorized release/closeout: pending. Existing future SIL items remain unselected.

<!-- S409-writeback -->
## S409 — local implementation, release pending
Open member signup; investor approval retained. Five local implementations; release acceptance: docs/RELEASE_S409.json. Resume S409 if unfinished. Full notes in [archive](archive/task-board/2026-11-03-S409-access-budget/TASK_BOARD.full.md).
- [ ] [S409][SIL] Reproduce offline retry failure before selection.
- [ ] [S409][SIL] Review share URL schemes separately.

<!-- S408-writeback -->
## S408

Wave1 audit done. Wave2 five L2 outcomes verified. Wave3: docs/RELEASE_S408.json.
- [ ] [S408][SIL] Classify old visual failures (future).
- [ ] [S408][SIL] Benchmark history only after failure (future).

<!-- S407-release-acceptance -->
## S407
Verified release: docs/RELEASE_S407.json. Future unselected:
- [ ] [S407][SIL] Classify historical visual failures.
- [ ] [S407][SIL] Isolate build-check help side effects.

---

<!-- S406-explicit-closeout-2026-10-29 -->
## S406 explicit closeout

Current acceptance: `docs/CLOSEOUT_S406_2026-10-29.json`. No new product work or score increase. The duplicated completed header is preserved byte-for-byte in [VaultSparkStudios.github.io-TASK_BOARD.2026-10-29T18-53-46-816Z.full.md](archive/task-board/2026-10-29-S406-explicit-closeout-budget/VaultSparkStudios.github.io-TASK_BOARD.2026-10-29T18-53-46-816Z.full.md).

Future unselected SIL commitments:
- [ ] [S406][FOLLOW-UP] Reproduce the34 optional E2E failures before changing implementation, baselines or CI policy; same failure names exist on the accepted baseline. Unselected; docs/S406_explicit-closeout-optional-e2e.json.
- [ ] [S406][SIL] Consider extending help-only process fixtures to another operator CLI only after reproducing its side effects.
- [ ] [S406][SIL] Measure help startup separately from probe execution before attempting runtime optimization. No performance or token saving is currently claimed.

---

<!-- S405-closeout-writeback -->
## S405 selected outcome

- [ ] [SIL][S405] Consider migration of scheduled text probes only after measuring coverage and compatibility for each caller; future, unselected.
- [ ] [SIL][S405] Consider redirect-target body verification only if a real redirected destination failure is reproduced; future, unselected.

Wave 1 complete: fresh startup, nine-axis audit, strict premise2/2 and pending admission.
Wave 2 complete: selected L2 implementation, real HTTP regressions4/4, independent approval.
Wave 3 release verification and Wave 4 final publication are tracked in docs/RELEASE_S405.json; that ledger owns their current state and final reconciliation. This section records implementation acceptance, not a production-completion claim.

<!-- S404-closeout-writeback -->
## S404 selected outcomes

- [ ] [SIL][S404] Consider response-body streaming only if measured remote readback memory pressure justifies it; future, unselected.
- [ ] [SIL][S404] Consider native positive-manifest text parity as a separately reviewed default migration; preserve legacy default in this session. Future, unselected.

Wave 1 complete: new invocation startup, fresh nine-axis audit, strict typed premises and candidate admission.
Wave 2 complete locally: complete inventory, efficient binary hashing, real HTTP/CLI fixtures and corrected independent review.
Wave 3 release and Wave 4 closeout/publication acceptance have their authoritative state in docs/RELEASE_S404.json. Local verification alone proves neither.
## Session 402 selected outcome

- [ ] [SIL][S402] Extend method-specific corroboration coverage if additional signals are introduced; future, unselected.

Waves1–3 complete. Wave4 canonical closeout and publication have their authoritative state in docs/RELEASE_S402.json, waves[3]. S403 follow-up: session-heading support completed; additional method-specific corroboration remains future/unselected.
## Session 401 selected outcome

- [ ] [SIL][S401] Consider per-member byte verification only if source mutation during packaging is observed; not selected in this arc.
## S400 — reference integrity and persona readability

Wave 1 · Startup and fresh audits — complete.
Wave 2 · Both selected L2 outcomes — locally verified; Reference49/49, Chromium differential16/16; readability23/23 including16 rendered-background contrast cases (minimum6.04:1), shell14/14 and SW100/100. Final112 persona captures and separate28 disclosure states were actually inspected; CANON-053 passes.
Wave 3 · Staging, full suite, push and production readback — authoritative state: docs/RELEASE_S400.json, waves[2].
Wave 4 · Canonical closeout and final native audit — authoritative state: docs/RELEASE_S400.json, waves[3].

Release and closeout are complete only when the corresponding ledger waves are complete and releaseAccepted is true; local verification alone does not establish deployment.

- [ ] [SIL][S400] Coordinate an evidence-backed distinction between formatting-only source writes and actual pixel changes in visual freshness; existing mandatory gate remains enforced. Future selection only.
## S399

Wave 1 · Spark reading clearance — done.
Wave 2 · Responsive image reference gate — done.
Wave 3 · Full S399 Pages promotion and 1,137-file readback — done.
Wave 4 · S399 closeout records, checks, publication and cleanup — done. Release, readback, writebacks, intelligence, independent review, two complete547 suites, Ark and owned-process cleanup verified.

- [ ] [SIL][S399] Verify Studio Ops acceptance of the planning-artifact timing classification reproduction; delivered cargo does not prove an applied fix. Future only.
## S398 — SI, offline gate

- [ ] [SIL][S398] Staging lineage tolerant of publisher data drift.
## S397 — offline reliability

- [ ] [SIL][S397] Reuse the canonical Pages broker in deploy-currency provider observations; the current Worker-token Pages probe returns403. Future selection only.
## S396 — dead internal references fixed and gated

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [SIL][S396] Gate srcset, CSS url(), redirect targets. Future only.
## S395 — complete served coverage and full deployment

Session Intent: /arc then I authorize a direct push/commit to main/remote and fully deploy.

- [ ] [SIL][S395][PROTOCOL/P2] Investigate timing classification of incoming pre-session same-identity automation after a pre-sync lock; preserve original failure. Future selection only.
- [ ] [SIL][S395][VERIFY/P2] Separately assess served binary coverage against real release risk; current verifier explicitly measures tracked served text. Future selection only.

Waves1–3 product outcomes verified. Closing acceptance is recorded in docs/RELEASE_S395.json. Existing future SIL rows remain unselected.

The closing release also carries the article stylesheet correction. Its acceptance and retained prior hosted failures are recorded in docs/RELEASE_S395.json.
## S394 — truthful shell parity and full release

Session Intent: /arc then I authorize a direct push/commit to main/remote and fully deploy.

- [ ] [SIL][S394][PROTOCOL/P2] Keep startup-generated genius-list drift distinguishable from selected implementation in premise timing; preserve the original nonpassing receipt. Future selection only.
- [ ] [SIL][S394][RELIABILITY/P2] Assess cross-origin redirect handling in diagnostic HTTP commands with measured caller compatibility. Future selection only.

Waves 1–4 product outcomes verified. Closing status publication is recorded in docs/RELEASE_S394.json. Future SIL items are unselected.
## S393 — rank-report integrity and authorized full release

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

Session Intent: /arc then I authorize a direct push/commit to main/remote and fully deploy.

- [ ] [SIL][S393][PROTOCOL/P2] Record strict premise acceptance before creating any plan artifact in the next selected audit.
- [ ] [SIL][S393][BUILD/P2] Measure and remove generated leaderboard metadata/whitespace churn at its existing builder boundaries; preserve canonical social previews and rendered evidence. Future selection only.

Waves1–3 implemented and verified for the full product release. Closing status/publication receipts are maintained in docs/RELEASE_S393.json; the two future SIL rows remain unselected.
## S391 — operational reliability

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [SIL][S391] Require the strict premise checkpoint before delegated edits.
- [ ] [UI follow-up][S391] Assess the existing mobile Spark overlap with article prose in a future UI audit.

Waves1–2 implemented; Wave3 release pending. Goal association: LATEST_HANDOFF.md.
## S390 — public data contracts

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [S390][FOUNDER REVIEW] vault-sdk member fetch fails on vault_rank; fixing changes consumer gating.
- [ ] [S390][UX/P2] Rank orb never renders for members.
- [ ] [S390][DATA/P2] Member achievements schema/display.
- [ ] [S390][SEC/P2] event_rsvps exposes user_id to anon.
## S388 — release follow-through

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [SIL][S388][OBS/P2] Observe real post-release CSP collection and shared KV usage before claiming account-wide quota isolation.

Waves1–3 verified; release evidence: docs/RELEASE_S388.json.
## S387 — reliability follow-through

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [SIL][S387][RELIABILITY/P1] Attribute remaining shared KV writers (CSP reports, rate counters and other account namespaces); verify real daily usage before claiming the account-wide outage risk eliminated.
- [ ] [SIL][S387][OBS/P2] Re-read the current 30-day TT cohort after production promotion; no-data or incomplete evidence never authorizes enforcement.

Wave 1 · trace diagnostic quota coupling and audit: complete. Wave 2 · isolate intake and preserve evidence: implementation/staging verified. Wave 3 · exact-candidate release and closeout: acceptance source docs/RELEASE_S387.json.
## S386 — Desk art review contract

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [P0][S386] KV write quota (1,186/day 10-16) 503s /login: isolate auth; cut telemetry writes.
- [ ] [S386] Persona page/N 404s: lane allowlist + Hetzner rules together.
- [ ] [SIL][S386] Disabled-workflow 422 = deferred; idle 30-min ingest scan.
## S385 — public data contracts

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

S385 release acceptance: docs/RELEASE_S385.json (verified).
- [ ] [SIL][S385] Investigate remaining Oracle canonical-route and feed assertions against actual source; preserve privacy and current navigation.
- [ ] [SIL][S385] Inspect retained pixel diagnostic failures against original route/theme/viewport before proposing baseline changes.
## S384 — returning-visitor reliability

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- S384 release acceptance is tracked in docs/RELEASE_S384.json and the Wave3 implementation plan.
- [ ] [SIL][S384] Reproduce remaining stats/Oracle/community contract failures against controlled current fixtures; preserve actual rank/privacy semantics.
- [ ] [SIL][S384] Inspect original pixel differences by route/theme/viewport before proposing baselines.
## S383 — homepage engagement acceptance

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- S383 release acceptance and remaining gates: docs/RELEASE_S383.json is authoritative; completion requires accepted:true and no remaining gates.
- [ ] [SIL][S383] Reproduce remaining optional behavioral diagnostics against the current candidate before changes.
- [ ] [SIL][S383] Inspect original pixel differences by route/theme/viewport before proposing baselines.
## S382 — Spark browser acceptance

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

S382 release acceptance and remaining phases: `docs/RELEASE_S382.json`. Implementation complete; full release unproven until that receipt passes.
- [ ] [SIL][S382] Investigate the eight unresolved behavior assertions from E2E_DIAGNOSTICS_S382.json; reproduce runtime before changing tests.
- [ ] [SIL][S382] Inspect24 pixel differences against exact route/theme/viewport before any baseline proposal.
## S381 — selected candidate verification

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

Release acceptance and remaining gates: `docs/RELEASE_S381.json`. This ledger remains nonpassing until hosted checks and production readback are verified.
- [ ] [SIL][S381] Classify the remaining broad E2E failures against the candidate now that target association is corrected; do not refresh visual baselines to conceal differences.
- [ ] [SIL][S381] Assess candidate-origin contracts for other browser API probes in a future bounded audit; keep explicit external integration checks distinct.
## S380 — browser discovery release

Completed history: context/archive/TASK_BOARD_ARCHIVE.md (S384 lossless excerpt).
- [ ] [SIL][S380] Evaluate the existing Node schema-lite TODO with focused schema fixtures in a future authorized scope.
- [ ] [SIL][S380] Separate optional authenticated runtime coverage from public browser failures using measured current results; discovery is now mandatory.
## S379 — accepted implementation and release

Completed history: context/archive/TASK_BOARD_ARCHIVE.md (S384 lossless excerpt).
- [ ] [SIL][S379][OPS/P2] Reduce staging archive overhead through the existing production public-surface policy; prove advertised routes and rollback before changing the manifest.
- [ ] [SIL][S379][QA/P2] Give staging theme captures a session-specific output directory so runtime gates preserve pre-existing operator screenshots.
## S378 arc — Spark clears reader controls

Completed history: context/archive/TASK_BOARD_ARCHIVE.md (S385 lossless excerpt).
- [ ] [SIL/P3 · S378] Keep attribute-only interaction regressions synchronized with selector membership when companion controls evolve.
- [ ] [SIL/P3 · S378] Inspect hidden-opener focus return after future placement changes; preserve header fallback.
## S377 arc — homepage Recent Ships

Completed history: context/archive/TASK_BOARD_ARCHIVE.md (S385 lossless excerpt).
- [ ] [SIL/P3 · S377] Census deferred homepage modules before enabling home-intelligence; preserve dormant member-query scope until its own review.
- [ ] [SIL/P3 · S377] Keep generated receipt repairs in dependency order: status-proof before stats-surface; verify current candidate after rebases.
## S376 arc — reader feedback on Desk articles

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] **[SIL/P2 · S376]** Firefox loses a reaction tap issued straight after a jump about 2 in 14 (late sections resize while anchoring settles; passes on retry). Decide between exact section size hints and no deferral, with Lighthouse evidence.
- [ ] **[OPS/P3 · S376]** Start maintenance lane has no local copy here; task-slice and check-audit-premises shipped S377.
## S374 arc — scripts after first paint, SI first use

Completed waves: [verbatim archive](archive/TASK_BOARD_ARCHIVE.md).

- [ ] **[SIL/P2 · S374]** Four browser specs fail on this machine against both production and the local build, before and after this session's change: `ambient-engagement` (milestones, first-scroll order, IGNIS tier) and `stats-theme-accessibility` (expects 19 projects, feed has 22). The CI `e2e` job reported success at 4e2f42773 but its log shows no Playwright totals. Establish whether CI runs them, then fix or retire each.
- [ ] **[HOME/P2 · S374]** `home-intelligence.js` remains dormant after deferred injection; review its member-data and layout scope before enabling. `recent-ships.js` shipped with early/late initialization and hashed delivery in S377.
## S372 arc — assurance and redirect repair

- [ ] **[PERF/P2 · S372]** Lighthouse is sitting on its floors: homepage 0.75–0.78 vs 0.76 and `/news/2026-08-11/cloudflare-gave…/` bimodal 0.88 or 0.92 vs 0.90 (text LCP, render delay 2.2s vs 3.4s, TBT 0). Three of the last five runs needed a re-run. Find the render-delay cause or mark the tier lab-volatile with corroboration; do not lower floors. **S373 evidence:** observed FCP equals observed LCP (160–230ms) and ten scripts finish before it in every run; simulated FCP is steady at 1.3s while simulated LCP swings 2.3–3.9s. The gap is the script graph. Next: load below-the-fold Desk scripts after paint (CSP-safe) and compare in CI. The homepage tier now reads recurring sub-floor. — **S374:** script loading changed on both page types (D-S374.1); **S374: improved, not stable.** be218812c8 passed first time (article 0.98/0.99/0.99); 1f29cc7bf9 failed once on the article (0.88/0.88/0.96) and passed on re-run. Failing runs had the load event before first paint with 24 to 25 requests done, including fetches from eager `desk-presence` and ambient scripts. Next: delay those first fetches until after paint.
## S371 release maintenance

- [ ] [SIL/P2 · next scope] Exercise the art receipt path on the next real scheduled publish; confirm consumer accepts the exact SHA/path ledger.
- [ ] [SIL/P2 · next scope] Keep shell regeneration and SRI stamping in a single documented sequence when running partial generators.

# Task Board — VaultSparkStudios.github.io
## S370 arc

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] **[SIL/P2 · next scope]** Preserve project-local capability contracts during incoming propagation; source copies that remove known exports must fail before being applied.

Last updated: 2026-10-08 UTC (S370 requested closeout)
## S368 final — open follow-ups (2026-10-05)

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] **[SIL/P2]** Push helper as a repo script (`scripts/push-main.mjs`): autostash merge, regenerate conflicted generated outputs, `repair-evidence-graph`, push — replacing the session-local PowerShell helper that four separate failure modes tripped this session.
## S368 — Audit 2026-10-02

- [ ] **[AUTH/P0]** Obelisk Ark `01K3SH847CF5020D9D7209EB07`: reopen signup + test identity → login E2E; Sparked-as-free.
- [ ] **[P1]** Approve Desk digest test → `autoSend`; apply caller-trust-column-revokes; Ark `01K3SJ87…` reply.
## Desk archive follow-up — 2026-10-01

- [x] Archive 90 stories by month; seven recent editions keep the hub below 200 KiB.
- [x] PR #134 and Pages run `36813693699`: 153-path staging/production parity preserves all 147 prior Desk paths; hosted and browser checks pass.
- [x] Repair the daily Desk lane's staging ancestry, 24 withheld persona/archive paths and restricted receiver rules; recovery `36835514861` and Pages `36835622726` passed with 159/159 production bytes.
- [x] **[DESK/RELEASE/P2 · S370 verified run 37622619279]** Observe the next scheduled publisher-to-release trigger after the October 1 repair; the manual recovery path is proven.
- [ ] **[DESK/QA/P2]** Add a generated-fixture check for month rollover so a future edition automatically creates its month archive and retains all older story links.
## Desk persona follow-up — 2026-09-30

- [x] Release eight fictional correspondents with portraits, marks, voices, sourced feeds and prediction records; add creative-tools MICA with an honestly empty feed.
- [x] Label panel turns accurately; keep historical articles and the Directors report unchanged.
- [x] PR #132 and Pages run `36791903046`: 506 build checks, 215 mobile cases, 70 reviewed captures, hosted gates and 147-path parity passed. Full-site identity remains held.
- [ ] **[DESK/RELEASE/P2]** Verify prior-overlay path preservation automatically before scoped Pages deploys.
- [ ] **[QA/P2]** Review measured Linux screenshots before refreshing visual-regression references.
## S366 — Robinhood Summit and daily homepage publication

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] **[S366][RELEASE/P2]** Track growth of the Desk overlay from the production baseline; arrange a reviewed baseline reset before accumulated story paths or artwork hit the staging archive or Pages limits.
## S365 — completed arc and follow-up

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] **[S365][CI/P2]** Make staging deployment regenerate its continuity summary before a release ceremony can read it. The first S365 ceremony ran before that summary and rejected only lineage; the settled rerun passed 11/11.
- [ ] **[S365][PERF/P3]** Watch the next three article Lighthouse runs for stability at the unchanged 0.90 floor. Investigate if the median falls below the threshold again; preserve the reader-first order and theme evidence.
- [ ] **[S365][OPS/P2]** Teach the closeout wipe guard to recognize a byte-preserving work-log archive move, so routine cap rotation no longer needs `--allow-wipe`; keep unarchived deletion blocking.
- [ ] **[S365][DESK/P3]** Decode literal HTML entities in a few older Desk source-receipt excerpts (`&#x27;`, `&#8217;`), then regenerate and visually verify those pages. The S365 post-edition visual matrix exposed the artifacts in mobile source cards.
## S364 — requested signup repair

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] Verify one real confirmation only after explicit email-send authorization; no email sent yet.
## Open — S362

- [ ] **[SIL][S360][OBS/P2]** Surface the Supabase health API per-service verdict (db/rest/auth) on /status/ through a scheduled, credential-side probe that writes a public JSON. The browser probes can say "not responding" but not "the database is up and the gateway is not".
- [ ] **[SIL][S362][OBS/P3]** The doctor names `rescore-ignis --stale` as the IGNIS remedy, but the propagated copy reads `portfolio/PROJECT_REGISTRY.json` from this repo root and finds nothing, so the remedy is a structural no-op here (D-S362.6). Awaiting the studio-ops answer to Ark repo-question `01K2TR2MCB649E1AD036E22BAD`; until then the stale score stands honestly reported.
- [x] **[SIL][S362][OBS/P3]** The staleness probe checked count flickered — **DONE S363** (D-S363.9). Root cause found: the budget was a flat 24 s for the whole sweep, one sequential `gh` call per cron, so the count tracked API latency rather than the repo — measured live at **4/14 reached, deadline exhausted**, minutes after the same probe reported a clean `checked: 14`. Budget now scales per discovered workflow (8 s each, 24 s floor, 150 s ceiling) and the verdict is bound to coverage: a clean reading over an incomplete scan reports `⚠ PARTIAL` and exits non-zero, naming every cron it never reached. The pass line states its denominator (`14/14 scheduled workflows reached`). Four self-test cases pin the seam, including the S362 shape itself — a reachable subset that reads perfectly clean. **Reopened once during S363:** an earlier attempt closed this on a single stable `checked: 14`, which was one reading under a healthy budget, not a bound denominator.

- [ ] **[S362][OBS/P3]** `desk-model-servability` dropped to 1/2 during this session: `Qwen3.8-27B` is unmeasured at the provider. Advisory and external; re-probe next session before treating it as a defect.
- [ ] **[S362][OBS/P3]** The newsletter cron still shows 6 consecutive failures until the first held run on 2026-10-02 (D-S362.8). Expected, not a regression — confirm the run concludes success with a `held` annotation.
## Now (next session ready)

[Completed website checks from Sessions 329–363](archive/TASK_BOARD_S434_COMPLETED.md) moved to the archive in Session 434.

Completed single-line rows are preserved verbatim in [TASK_BOARD_ARCHIVE.md](archive/TASK_BOARD_ARCHIVE.md) (S410 startup-budget repair).

- [ ] **[SIL][S363][PROTOCOL/P1]** Refuse an inbound propagation that removes an exported symbol this repo's own code imports. S363 merged back eight such symbols (D-S363.4), and S316 had already restored one of them and shipped cargo upstream so the next drain would carry it — it did not. Upstream cargo alone does not hold, so the recipient needs its own check: diff exported symbols pre/post drain and fail the drain, not the next build. Seven of the eight failed loudly as named imports; the eighth degraded silently and was caught only by a contract test, so detection is currently partly luck.
- [ ] **[SIL][S363][PROTOCOL/P2]** Reconcile the four propagated checkers that encode studio-ops' own layout (D-S363.5, D-S363.7, D-S363.8, D-S363.9): `check-windows-hide` scan roots, the wipe guard's status-row format and archive naming, and `arc-profile.mjs` resolving `PROJECT_REGISTRY` to a path that exists only inside studio-ops. Each produced a false failure or a false inference that no local change could fix. Ark cargo `01K30UDB1264A040FE519B8D8B` carries the upstream ask; this item tracks whether the next drain actually lands it.

Completed historical checkpoint preserved in [handoff archive](HANDOFF_ARCHIVE.md#s420-additional-completed-checkpoint-rotation--december-8-2026).

- [ ] **[S356][PRIVACY/P0] Purge api/founder-presence.json from public git history.** 30 revisions carry live:true with project names and exact start timestamps; founder authorised the purge. Requires crons disabled, filter-repo rewrite, force-push, then regenerating SHA-pinned proof artifacts.
- [ ] **[S356][PRODUCT/P2] "Coming soon" / "TBD" copy on six live game pages.** Founder copy decision: call-of-doodie, franchise-architect, gridiron-gm (trailer + screenshots), vaultfront (backend), mindframe, project-unknown (platform, title).
- [ ] **[S356][OBS/P3] Staging Worker observability.** Still the only way to source the S354/S355 staging 503s; needs a Worker deploy and a free-tier cost check.

- [ ] **[S355][UX/P3] Mount the narrative on /journal/.** Deferred: a UI change needs its own theme-matrix receipt cycle; declare the script in page-script scope.
- [ ] **[S355][OBS/P3] Enable Worker observability for staging.** Deferred: needs a Worker deploy and a Workers Logs free-tier cost check (CANON-029); without it the S354 staging 503s cannot be sourced.

- [ ] **[S354][FOUNDER DIRECTIVE] Founder-owned items deferred.** Passkey sign-in, signup walkthrough, public member data, newsletter arming, Desk cadence, warm-origin, Workers Paid and the small confirmations wait until the founder picks them up; agent-owned items continue.

- [ ] **[S353][SIL:1][CI/P2] Model the proof-surface generators, highest-risk first — 19 left.** S354 modeled `build-release-dependencies` (and its missing `release-proof` edge, which exposed a real weekly-maintenance strand, now closed). Start with `build-release-dependencies` (weekly-maintenance stages its output). Read each generator for REAL sources, add the node, `--update` to lower the baseline.
- [ ] **[S353][SIL][OBS/P2] Verify the first Vault Narrative run after the S353 fix publishes a dispatch.** Expect `[vault-narrative] wrote … (anchor:…)` and `--check-fresh` green; if it rejects, the log now prints the rejected text.
- [ ] **[S352][SIL][OBS/P1] Ship the sampler RPC entrypoint on Ark acceptance.** Ark `01K2EQ77M9F29A0EC9619EA4BC` asks studio-ops to reuse `studio-ops-cron` */30 via a service binding. The website half needs a node-side `cloudflare:workers` shim for the unit tests.

- [ ] **[S351][OBS/P0 · FOUNDER DECISION] Free a cron slot, or move the account to Workers Paid.** S352: an agent-side third option went to studio-ops via Ark (row above); this row closes if studio-ops accepts. This is the single thing standing between the studio and ever observing its own edge, and it is now a one-sentence decision rather than an investigation. Five of five free-plan cron triggers are in use by other projects. Retiring one is a live change to that project (founder call); Workers Paid raises the cap to 1,000 and is a billing action reserved to a human under CANON-019. Everything downstream is already built, deployed and verified — namespace, binding, handler, drain, 12/12 drain self-tests.

- [ ] **[S351][CI/P1] The `[skip ci]` publishers still do not cascade their derived artifacts.** `b67c283d1 feat(desk): publish the latenight edition [skip ci]` added news pages plus art and changed `index.html` at 22:20Z, then skipped CI — leaving the sitemap stale, five images missing from `data/lqip-map.json`, the mobile receipt bound to a superseded `index.html`, and the startup brief disagreeing with the shared revenue resolver. S351 ran that cascade BY HAND (lqip-map, sitemap, news-freshness, home-desk-module, oracle feed sanitizer, oracle answers, candidate manifest, plus a 215-cell mobile re-capture) and the repo was green afterwards. The debt is structural, not one bad commit: any publisher that takes `[skip ci]` must either run its own cascade or hand the work to a follow-up workflow. Until it does, every session that follows a publisher pays this tax. **S352:** the sitemap strand is closed structurally (graph node `sitemap <- news/`, 4 publishers fixed); the general class stays open, see the [SIL] row.

- [ ] **[S349→S351][OBS/P1] Enable the edge uptime sampler — BLOCKED ON A CRON SLOT, and now precisely.** S351 cleared the S350 hold (the KV namespace created on the first attempt: `production-UPTIME_SAMPLES` = `adfe5ed60c90426ea1286321360138e3`) and deployed the Worker with the binding LIVE in production. The cron was then REFUSED: Cloudflare error 10072 — Workers Free caps the account at 5 cron triggers and all five belong to other projects (seamline `*/5`, studio-ops-cron `*/30`, veilos hourly, velaxis-proxy ×2). No cron = no invoker = `scheduled()` never runs, so the flag is back to `"0"` and the cron is commented out; left declared it fails EVERY future Worker deploy at the trigger step, because wrangler does not roll back the successful part. **Remaining work is two lines** once a founder picks (a) free a slot by retiring one of the five — a live change to a different project, not this repo's call — or (b) Workers Paid, which is billing and founder-reserved under CANON-019.
- [ ] **[S349][OBS/P2] Retire the 604 unresolved pre-S349 uptime rows on merit, not by rewriting them.** They are published as `unresolvedLegacyChecks` because a challenge and a real edge outage leave an identical footprint once the shape is gone, so they cannot now be told apart. Once the edge sampler has produced a full 31-day window, the retained history ages them out naturally and the public number becomes fully classifier-current. Do NOT re-score them to improve the figure.

- [ ] **[NEXT][SIL][OBS/P1] Close field-vitals freshness only with real evidence.** Surface observed-through/stale-days, obtain a genuinely fresh post-S262 RUM cohort, and bind cohort verdicts to a release SHA so a fresh generated clock can never imply fresh field evidence.

- [ ] **[S345→S347][ENG/P0] Member-newsletter deployment and explicit arming decision remain separate.** S347 hardened the existing operator (8/8 focused tests); no deploy, secret update or send occurred. Management/function inspection is agent-capable; prior-session sandbox refusals are historical, not fresh human-only proof. Preserve D-S341.4 and the separate arming/first-send decision; verify the exact unauthenticated 401 guard before any approved send.

- [ ] **[S344][DESK/P1] ESCALATION: The Desk's cadence lever is still the founder's pick -- but the S344 symptom sentence has EXPIRED.** **Re-probed S345:** `build-news-freshness --check --require-daily` now reports `daily - latest 2026-09-07 - age 0d`, and 2 editions published on 2026-09-07. The S344 text ('nothing has published since 2026-09-04', 'degraded to `periodic`') was true when written and is false now; it is corrected here rather than carried, because a blocker sentence is a claim with an expiry. **What is NOT resolved, and is not claimed to be:** the queue-width constraint that caused the 3-day gap is UNMEASURED locally -- the radar cache is CI-only and absent from a local tree, so this session could not confirm whether the queue widened or the day was simply lucky. 2 editions against a 4-slot/day promise is a partial recovery, not a met promise. The founder's pick (widen radar yield, shorten novelty, or reduce slots) stands, and the cadence gate's reds remain HONEST (D-S344.5).

- [ ] **[S344→S347][SEC/P0] Scoped website credential owner reconciliation.** Fresh S347 preflight still reports credential-project mismatch while management/SQL/function inspection is available. Ark 01K22H17HM5F6D2952E9B84165 requests the studio-ops owner fix without exposing credentials. Owner-pending, not a claim that credentials are absent or that only the founder can act; provider truth reads remain unproven.

- [ ] **[S344][INFRA/P1] Re-evaluate the data plane for the shared box once `STUDIO_PG_ADMIN_URL` is vaulted.** CANON-038 makes self-hosted Postgres first choice and cloud-managed the justified exception; D-S344.2 records the justification. The shared cluster's admin DSN is **ABSENT**, which CANON-038 itself names as its remaining founder-aware step, so there is currently nothing to migrate to. When it exists: this is an **escalation, not a task** — it moves live member accounts and the sign-in path onto a single box, `AGENTS.md` requires escalation before changing auth flows, and the cost saving is ~zero because the Supabase free tier is already cost-neutral (CANON-029). The static site is deliberately excluded: a free global CDN is not beaten by one box.

Completed historical checkpoint preserved in [handoff archive](HANDOFF_ARCHIVE.md#s420-additional-completed-checkpoint-rotation--december-8-2026).

- [ ] **[S343][QA/P0] The Phase 0 gate is a HUMAN walkthrough and has not been run.** The plan's own gate is a real signup in a clean browser profile with the subscribe box left checked, landing on the dashboard. The fix is verified by build:check 388/388, mobile 215/215, worker 57/57, and by reading the SERVED bundle — but not by a person actually creating an account. ~3 minutes; do it before any onboarding push.

- [ ] **[S342][AUTH/P0] Complete the Obelisk provider journey — it is the LAST step, and the command is `--watch`.** `node scripts/verify-provider-journey.mjs --watch`, then in YOUR OWN browser (native Windows Hello works): sign in at `/login` → land on `/vault-member/` → **SIGN OUT there** (the logout leg is the revocation evidence). 12-hour window, live `callback:✓ compat:✓ logout:✓`. Self-check: `/api/auth/me` returning `identity: {...}` means the callback landed. Do NOT use `--live` unless the passkey is in Windows Hello — it opens a fresh automated profile that cannot reach a Chrome-held credential (two 10-min runs expired writing nothing). Everything upstream is verified live: registration `active` with both callbacks, authorize with correct PKCE, revocation endpoint live, `recordJourney` wired at all three Worker legs. Clears `real-provider-e2e-pending` and unholds `auth/**`, `surface:identity`, `worker:identity`. **Re-probed S372 (2026-10-10):** `--watch --since=168` observed no callback, compat or logout leg in the last 7 days, so the hold condition is still unmet. The upstream dependency `obelisk-staging-registration` now reads `completed` and live-verified (4/4 checks, probed 2026-10-05), so the founder passkey sign-in and sign-out is the only remaining step. The S372 full promotion (run 38017202206) shipped under the SCOPED path with this hold in place; byte parity showed every `auth/**` page already identical to main. **S425 update:** Qualify the current staging installer before running the member and investor journeys. Keep the existing requirement for separate production verification.

Completed historical checkpoint preserved in [handoff archive](HANDOFF_ARCHIVE.md#s420-additional-completed-checkpoint-rotation--december-8-2026).

- [ ] **[S341][OPS/P1] Decide whether to arm the Monthly Member Newsletter — it has never once sent.** Every scheduled run since 2026-04-02 has failed; zero successes on record. Two confirmed causes: `NEWSLETTER_SECRET` does not exist as a repository secret, so the workflow sends `Authorization: Bearer ` with an empty token; and `POST {SUPABASE_FUNCTION_BASE_URL}/send-member-newsletter` returns `404 NOT_FOUND` because `supabase/functions/send-member-newsletter/` exists here but was never deployed. **Not** founder-blocked: `supabase.management` is READY, so both the deploy and the secret are agent paths (CANON-019, phantom-blocker test satisfied). Deliberately not armed because doing so emails every member on the 2nd of next month, which is not a side effect of a website deploy session (D-S341.4). If armed: deploy the function, mint the secret, dispatch ONE manual run before the cron fires.

  **DONE S340 — verified in CI.** Run `33705213412` on `b5420deb3` completed **success** with BOTH jobs green (`e2e: success`, `compliance: success`). The eight runs before the fix died at ~1m30s in the smoke pre-gate without ever reaching the suite; the two runs after the pre-gate fix reached it and reported `e2e: success` at ~10.5 minutes while `compliance` still failed on `build-intelligence-budget` drift — the second wave the pre-gate had been masking — and this run is the first with both green. Original text follows. S340 fixed it at the root and proved it locally: the smoke went 12 checks to 26 with 0 failures, and all eight previously-stranded specs pass (26 passed / 0 failed against the preview). But the workflow itself had been red on eight consecutive pushes, and the proof that it is fixed is a green run on GitHub -- which had not happened at closeout. Check `gh run list --workflow="E2E Test Suite"`. If it is still red, read the failing step before touching anything: the pre-gate is no longer the failure point, so anything red now is a consumer that was masked for 17 hours and has not yet been seen.

- [ ] **[S337][SEC/P1] The Trusted Types enforce blocker is LOAD ORDER, and it is measured.** `ambient-core.bundle.js` installs the TT `default` policy that the site's ~167 legacy `innerHTML` sinks depend on, and its own comment says it "MUST load before any sink usage" — but ambient-core is not the first script on the page. Measured across 137 built pages in S337: **31 sink-bearing client assets load before it**, led by `pwa-nav.js` (81 pages) and `pwa-install.js` (72). Report-Only hides this; enforcement throws. This is the concrete blocker the board has been recording as "stale soak evidence" — both are true, only this one names a defect. The repair hoists the policy installer ahead of every sink-bearing asset, which rewrites the head of every page and invalidates every hash-bound receipt at once, so it needs its own session and its own reseal budget, not a rider on a deploy. Re-measure with the scan in D-S337.3 before and after. (D-S337.3)

- [ ] **[S336][VERIFY/P2] Manual CANON-053 rendered-pixel review of the surfaces that only NOW actually serve.** S335 captured automated receipts for `/community/#wall`, `/changelog/#requests`, `/evidence/#verify`, `/how-we-build/` and the member dashboard meter — but production was serving the pre-S335 build at the time, so those captures could not have been of the live pages. They serve as of S336. Capture across all seven themes at 1366px desktop and 390px mobile, inspect the images, and leave a hash-bound `docs/visual-qa/LATEST.json`. Verify with `check-visual-qa.mjs --project . --changed`.

- [ ] **[S336][SEC/P1] Re-run the Trusted Types KV soak, then decide the enforce flip on current evidence.** **S336 fixed the receipt, not the blocker.** `build-tt-readiness.mjs` computed no age at all — `amber-soak` held whenever a warm row existed, forever, while `nextAction` told the reader to wait for rows to age out that nothing aged — and it re-stamped `generatedAt` every build over a manifest generated 2026-07-07 against a declared 30-day window. It now ages rows for real, publishes `manifestAgeDays`/`soakWindowDays`/`evidenceStale`, and reports the new `stale-evidence` status, which keeps `enforceEligible:false`. That refusal is deliberate: all 17 warm rows would age out, so ageing alone would have manufactured `enforce-candidate` from a fossil. The remaining work is INPUT, not code — run `scripts/analyze-tt-violations.mjs` against live Workers KV to regenerate `.cache/tt-active-local-sinks.json`, then re-read the receipt. Only if it reaches `enforce-candidate` do you set `TT_ENFORCE_ENABLED="1"` in `cloudflare/wrangler.toml`, deploy, verify live headers on the apex (not pages.dev), and regenerate `api/security-posture.json` so "active" means enforced. Founder approval for the flip was given in S335 and still stands. (D-S336.4)

- [ ] **[S336][SEC/P1 · FOUNDER DECISION] Four public tables still render a silent zero — decide which member activity becomes publicly readable, then ship one migration.** **S336 completed the audit; the remaining step is a decision, not investigation.** Verified against the migrations and probed live: `challenge_submissions` (no anon SELECT policy — only `read_own` + admin; read anonymously by `/community/` and all seven `/leaderboards/*`; probe returns HTTP 200 count 0), `game_sessions` (no anon SELECT at all; `/community/` and `/`), `point_events` (`auth.uid() = user_id` only — powers the referral leaderboard and the public profile's "Recent activity", which renders its empty state forever), `member_achievements` (`auth.uid() = member_id` only — public profile shows "No achievements unlocked yet." permanently; its policy also keys `member_id` while the client filters `user_id`). The `vault_members(username,…)` PostgREST embeds at `leaderboards/index.html:822,868` resolve to null for anon, so fixing the four alone would render raw UUIDs. Proposed shape, generalizing S335's `public_leaderboard`: definer projection views (`public_challenge_feed`, `public_game_activity`, `public_point_events`, `public_member_achievements`), each honouring `vault_members.public_profile`, each with an explicit `grant select … to anon, authenticated`, then repoint the ~20 call sites. **NOT applied in S336 because it decides what member activity is publicly visible — a privacy/product call reserved for the founder.** Apply with `scripts/apply-supabase-migration.mjs` (pre-image + probe) once the columns are chosen. (D-S336.5)

- [ ] <!-- evidence-open: the config files named are the ones to EDIT; the deliverable is the deleted page + 301, not their existence --> **[S335][IA/P3] Retire `/atlas/` into `/oracle/` + `/sitemap-page/`.** Third rendering of the project inventory (Pulse and Oracle carry the other two). It is generated by `build-atlas.mjs` (build step) and listed in `config/intelligence-suite.json` + `config/resource-links.json`; retiring means removing the build step, deleting the page, an edge 301, and the propagate-nav context rule for `vault-atlas.js`. Confirm nothing consumes an atlas JSON feed first. Deferred from S335 as lowest-value of the IA set.
- [ ] **[S335][ENGAGE/P2] Confirm the founder-approved Season 1 defaults, then watch the first week.** `data/seasons.json` declares "Season 1 — Ignition" (2026-09-02 → 2026-10-14, rewards in Vault Points only). Founder may veto name/dates/rewards at review. After a week: does `season_xp` move, does the weekly board fill, does the community `#wall` countdown render on mobile across all themes (CANON-053 receipt).

- [ ] **[S334][OBS/P1] `startup-revenue-agreement` is red and the cause is upstream, not here.** The promoted v5 startup brief renders `Revenue sig. 1d old (2026-08-30)` while the shared resolver — the same one doctor uses — computes 2 days. Both clock paths inside `revenue-freshness.mjs` agree on 2 (`studioCalendarDate()` and the UTC default both return 2026-09-01), so the disagreement is in the v5 renderer's SIGNALS composition, which promotes over the v3 block that computed correctly. `context/SIGNALS.md`, the documented fallback, is 18 days stale and says `not found`, so a reader is keyed on an artifact its producer stopped writing. This is a studio-ops brief-renderer concern — ship `repo-question` or `pattern-share` cargo rather than editing the sibling repo. It surfaced only because the date rolled over mid-session; it will recur every session boundary until fixed.

- **RESOLVED S418 — no action; standing guardrail, no delivery credit.** **[S334][PERF/P3] Two audit items were disproved, not deferred — do not re-raise them without new measurement.** The homepage's inline CSS is page-unique (7% overlap with the shared sheet) and its measured mobile LCP is ~900ms; the member dashboard measures FCP 860ms at 1,414 DOM nodes. A controlled A/B also confirmed S275's blocking-stylesheet decision (724ms vs 752ms median FCP), and the alarming 4,724ms `/games/` reading was a cold-start artifact of the first page load in a fresh browser process. Any future perf work here starts from a warmed-browser measurement, not from document size.

- [ ] **[S333][NEWS/P1] Readable-source breadth is the last untouched lever, and it is now isolated.** ~70 topics are blocked by nothing except having no readable body: they are corroborated, castable, fresh, and unusable because every source is a Google News redirect. Corroboration cannot help them and clustering cannot either. The only remaining approaches are more publisher-direct feeds (probe reachability and 72h freshness first, as S333 did — four were added this way) or resolving aggregator items to publisher URLs by matching on entities rather than the current same-outlet headline rule. Measure with `--scan`, whose single-blocker headroom tally now reports this number directly.

- [ ] **[S333][NEWS/P2] Watch whether Hetzner repools `Qwen/Qwen3.6-35B-A3B-FP8`, and review standby-authored editions for voice drift.** The Desk prompts were tuned for Qwen3.6. Every standby-authored edition costs one wasted 503 round-trip (~500ms) and may read differently; if the retirement proves permanent, promote `Qwen3.8-27B` to primary and retune, rather than leaving a dead model as the declared preference.
- [ ] **[S333][OBS/P2] Alert when a provider advertises a model it cannot serve.** `GET /models` listed the retired model as available, so no health check could distinguish "model exists" from "model is servable". A cheap periodic completion against each declared authoring model would have caught this before it stopped the newsroom.

- [ ] **[S325][SIL:2⛔][NEWS/P1] Prove the first privacy-thresholded article measurements from the repaired publisher.** Wait for at least five real browser pageloads on a Desk article, then verify Reader views and measured engaged time replace the honest “Collecting” state without changing the privacy floor or counting UX events as views. The new qualification summary must identify the first qualifying receipt; it currently abstains honestly at zero qualified stories. (Blocked on real traffic + the CF Web Analytics founder unlock — exempt from forced escalation while externally starved.)

## Human Action Required

- [x] **[S330][AUTH/P0] Complete Obelisk relying-party setup and the real-provider passkey ceremony.** Duplicate consolidated into the S342 provider journey task. S347 registration checks now pass; a real provider/hardware-backed acceptance journey remains separately unobserved. Do not repeat obsolete missing-registration claims.
- [x] **Complete the real-provider passkey ceremony.** Duplicate consolidated into the S342 provider journey task; no ceremony is claimed complete.
- [ ] **Authorize or decline immutable warm-origin migration.** D-S303 reserves the GitHub Pages rollback-origin architecture decision for the founder; the current warm origin still follows mutable `main`.
- [x] **Confirm The Dispatch double opt-in.** Founder reports the regular public signup worked correctly on2026-10-06; subscriber count still comes from provider-backed metrics rather than assumptions.
- [x] **[S329→S354] Cloudflare Web Analytics — WORKING, verified end to end S354.** Enabled with auto-install since 2026-03-04. Real Chromium: one nonce-bound beacon, no CSP violations, report POST to same-origin `/cdn-cgi/rum` 204, and four headless test visits appeared in GraphQL within minutes (bot=1). The seven-day zero before them was real: no browser page loads were reported. Not a CSP or injection problem; both were tested and ruled out.

- [x] **[S321][FOUNDER/P0] Run the real-provider sign-in ceremony — it is now the ONLY thing holding production promotion.** Duplicate consolidated into the S342 provider journey task. Scoped content promotion and identity approval remain distinct.
- [x] **[S321→S322][SIL][RELEASE/P1] Wire the staging `workers_dev` binding as the route-provenance corroborating vantage.** ✅ (S322) `build-worker-route-provenance.mjs --probe` now also probes `https://vaultspark-security-headers-staging.founder-d73.workers.dev` and writes a `buildVantage` field (`attests: "build"`, own state/summary/sourceSha256) alongside the primary receipt. CI's existing `--probe` step in `uptime-probe.yml` picks it up with no workflow change. Deliberately additive: `observedOrigin`, `routes[]`, and `state` on the primary receipt are untouched, so `check-content-capability-slice.mjs`'s `observedOrigin === production` gate still requires the real thing — a build attestation can never stand in for production route provenance. self-test 19/19 (6 new cases) · build:check 319/319.
- [x] **[S321→S323][SIL][GATE/P1] Audit the remaining gate names against what they actually assert.** ✅ (S323) Swept all 173 `check-*.mjs` gates (five in-process reader agents), verified each candidate against live code, and fixed ten offenders — most severe: `check-worker-rewriter-safety` ran 2 of the 4 unsafe-op scanners it defines (nonce-`Content-Type`-drop + HEAD-cache-poison dead in production, green in self-test); `check-canon-compliance` CANON-008 passed on a canon-id substring the propagated index always carries; `check-launch-ready` compared case-sensitive `'SPARKED'` vs the registry's lowercase `'sparked'`, silently disabling all SPARKED enforcement, and read `liveUrl` where the field is `runtimeUrl`. Also fixed: news-engagement engaged-time drift, build-step unguarded-read blindness, game-playability sourceRepo-in-loop, registry-freshness dead urlDrift bucket, hero-jsonld empty-array truthiness, journal-dates comma≠day, portfolio-coherence phantom sitemap leg. Each fix locked by a both-directions self-test. build:check 319/319 (real captured exit — the wrapper's "exit 0" masked a real exit 1 first run).

- [x] **[S323→S324][SIL][GATE/P2] Swept the `build-*.mjs --check` gates as a class — the defect was worse than predicted.** ✅ (S324) The predicted shapes (volatile-input drift, absent-input-defaults-green) were rare. The real class defect was **gates nothing ever invokes**: of 82 `build-*.mjs --check` implementations, 54 were wired into `build:check:steps`, 16 reached one hop in through `check-proof-surface` / `check-generated-drift-preflight`, and **12 were reachable by no runner at all**. Run individually, three were RED — `api/changelog-narrative.json`, `api/intent-map.json`, and `data/stats-surface.json`+`stats.json` were all stale on the live site while `build:check` read 319/319 green. Two more gates were name-vs-body: `build-release-dependencies --check` printed `state: rejected` and exited 0, and `build-tt-summary --check` derived the fresh payload then never compared it. All fixed, all locked with both-directions self-tests, and replaced by a structural gate (`check-build-gate-reachability.mjs`) so the next unreachable `--check` cannot be born silently. build:check 327/327 (real captured exit 0).
- [x] **[S324→S325][SIL][OBS/P2] Give `api/ecosystem-velocity.json` a real closed-day drift gate.** ✅ The feed now hashes completed UTC date/count pairs, verifies overlapping closed days, tolerates only the open edge, normalizes committer timestamps to UTC, and is modeled as a Git-metadata-sourced evidence node. 14/14 self-tests; 59 closed days stable.
- [x] **[S324→S325][SIL][RELEASE/P2] Make the four-hour publisher-promotion cadence explicit.** ✅ `api/deploy-currency.json` publishes the cost-neutral coalesced strategy, maximum four-hour lag, and promoter workflow; `/status/` renders it, the exact fields are contract-checked, and all seven themes passed desktop/mobile review.
- [x] **[S324→S325][SIL][GATE/P2] Extend verification reachability beyond `build-*.mjs`.** ✅ The structural gate now covers source-declared build/check/generate/derive/enrich scopes and proves 233/233 build-scope gates reachable, with lifecycle tools explicitly classified. All 33 raw child-process imports were routed through the Windows-safe spawn boundary; 11/11 mutation cases pass.
- [ ] **[S323][ARK] Ship a `pattern-share` to studio-ops on two launch-ready latent bugs.** The registry's canonical live-URL field is `runtimeUrl`, not `liveUrl`; and case-sensitive `vaultStatus === 'SPARKED'` comparisons silently disable SPARKED enforcement portfolio-wide. Both are latent in any sibling that copied the launch-ready / compliance pattern.
- [ ] **[S323][ADVISORY] Surfaced, studio-ops-owned (CANON-018):** `mindframe` registry `deployedUrl` drift (local `steadfast-determination-production.up.railway.app` ≠ canonical `usemindframe.com`) and `franchise-architect` portfolio-coherence drift. Resolve upstream, not from here.

- [x] **[S319][RELEASE/P0] Scoped the release ceremony's browser evidence to the promotion blast radius.** `held` is a first-class receipt state, permitted only when the promotion resolves as `scoped` and the contract's surface is inside an active radius. Coverage stays total (executed + held = expected); skips still reject; a failure on a promoted surface still rejects. 15 self-test cases, fail-closed in five directions, contract map pinned against the real spec.
- [x] **[S319][AUTH/P0] Landed the /login guard and repaired the live outage.** Root cause was a Cloudflare KV write-quota exhaustion (`10048`), not the discovery document: `/v/rum` wrote a rate-limit counter on every request and burned the ~1,000/day budget, after which every KV-writing route threw. Worker deployed and verified live: `/v/rum` 500→202, `/login` 500→503 `auth_store_unavailable`. Counter is now sampled so it cannot recur.
- [x] **[S319][OBS/P0] Add live `/login` AND `/v/rum` synthetic probes to the uptime cron.** SHIPPED S320 — Both returned HTTP 500 in production and every trust surface still read healthy, because the probe exercises neither the auth entry point nor the telemetry beacon. `/v/rum` had been down long enough that `data/news-desk-engagement-history.ndjson` never existed at all. Assert expected STATUS, not merely reachability. (Original item text: add a live `/login` synthetic probe to the uptime cron.** Production sign-in returned HTTP 500 long enough that it was found incidentally while deploying. The uptime probe watches liveness and route provenance but never exercised the auth entry point, so a dead conversion path was invisible to every trust surface.
- [x] **[S319][OBS/P1] Publish a real deploy-currency observation on a schedule.** SHIPPED S320 — The probe only forms quorum when the Cloudflare Pages vantage has credentials; that env wiring is now in place, but the `Publish uptime status` step short-circuits on "no commit-worthy change", so a healthy hour skips the probe entirely and the committed reading can age silently.
- [x] **[S318][ROLLBACK/P0] Founder decision: authorize or decline migration of the GitHub Pages warm rollback origin away from mutable `main`.** Duplicate consolidated into the canonical immutable warm-origin decision row; D-S303 remains reserved.
- [x] **[SIL][NEWS/P1] Complete Reader-signal → Director's Report closure.** S347: optional declared response actions bind verified observation content, sufficient signals and safe local candidate routes; Reader 29/29 and reactions 12/12 focused tests. Current real report has no qualifying declared actions; no response or causal relationship is fabricated.
- [ ] **[SIL][OBS/P1] Confirm the Desk surfaces cross their floors on real traffic.** S319 observed that `data/news-desk-engagement-history.ndjson` **has never existed**, so the engagement path has never produced data end to end and every row correctly reads `unavailable`. Verify the first scheduled `rum-pull` run that writes a history row. **Do not lower a floor to make the page look alive.**
- [ ] **[S319][ECOSYSTEM/P2] IGNIS freshness is portfolio-owned.** Reads 15 days stale while `ops.mjs rescore` reports every project fresh, so the stale artifact lives in studio-ops and cannot be written from here (CANON-018). Resolve upstream rather than backdating a timestamp.
- [ ] **[NEXT][SIL][ANALYTICA/P1] Main-domain Cloudflare Web Analytics activation receipt.** Unchanged from S318.
- [x] **[S319][RELEASE/P1] Promote the static content lane.** SHIPPED S320 — The Worker lane carried the outage fix, but production markup still serves baseline `9527f227` — so the homepage Desk module and 700+ commits of content are not yet live. The ceremony now reaches 8/8 with scoped evidence, so this is unblocked.
- [x] **[S319][OBS/P1] Confirm RUM history begins accruing.** Duplicate observation obligation consolidated into the current Desk traffic-floor row. No traffic floor, first sample or healthy window is claimed here.

- [x] **[S320][RELEASE/P0] Give route-provenance a vantage CI can actually use — PREMISE DISPROVEN S321, re-scoped above (D-S321.5).** The committed approach was to probe the `pages.dev` origin as a corroborating second vantage. Measured directly in S321, `pages.dev` returns 404 for `/_health` and `/api/auth/me` and 405 for `OPTIONS /v/rum`: it is the Pages origin *behind* the Worker, and the Worker owns the `vaultsparkstudios.com/*` route, so it can never observe Worker route provenance. Implementing it as written would have been worse than leaving the gap open — `isMissingRoute` treats a 404 beside a clear control as a fact about the deployment, so this vantage could have produced a false `routes-absent-from-deployed-worker` verdict. Re-scoped to the staging `workers_dev` binding (see the S321 item above). The underlying gap remains open; only this approach is closed.
- [x] **[S320][SIL][OBS/P1] Promote `contractLive` to a hard assertion in the `/v/rum` ingest probe.** SHIPPED S321 — the tolerance existed only for the Worker rollout window (D-S320.4) and the code said so ("Tighten once contractLive holds"). Verified live `202 {"ok":true,"synthetic":true}`, so `summarize()` now treats `contractLive === false` as `edge-degraded`. Both directions self-tested (a healthy contract must not page, or the assertion gets muted). probe-uptime 40/40.
- [x] **[S320][VERIFY/P1] Confirm sign-in recovers at the 00:00 UTC KV reset.** VERIFIED S321 — `GET /login` returns **302** to `obeliskgate.com/auth/authorize` carrying a complete S256 PKCE challenge. The 503 cleared. Verifying it also surfaced that the recovery was never retracted from the public status surface, and that the S319 crash fix covered only the start leg; both fixed this session.
## Next (future runway)

- [x] **[S348][SIL][NEWS/AI/P1] Claim-evidence relationship map + agent critique packet — DONE.** Every Desk story now links to a deterministic `critique.json` argument map joining stable fact receipts, stances, predictions, and hash-bound visual evidence. Unsupported claims stay explicitly `unlinked`; orphan cross-references fail closed; no runtime model call is made.
## Next (historical)

- [x] **[S260][SIL][PROCESS/P2] Generalize active-sink guards from specific TT rows to freshness-ranked input — DONE S261.** Analyzer emits `.cache/tt-active-local-sinks.json`; guard consumes it and proves active-local unresolved rows are 0.
## Historical Runway (Session 249)

- [~] **[SIL:2⛔][PERF/P1] INP root-fix when CLEAN field data lands** — PARTIAL S262: clean R2 pull named `/games/vaultspark-football-gm/` as the dominant route (91 phase samples, presentation-heavy pointer hover); shipped page-level paint/compositing mitigation. Needs post-deploy field soak before closing.
- [ ] **[EXTERNAL][ENGAGE/P1] play-next conversion redesign — once the honest window has data** — S249 fixed the impression metric (IntersectionObserver true-viewport `play-next:shown`; epoch bumped 2026-07-02). Let ~1 week of honest viewport-view vs click data accrue, THEN decide placement vs copy vs retire from a trustworthy denominator (the 37/0 was a dishonest trigger-fire count).
- [~] **[OPS/P2] Atlas registry freshness reconciliation** — Ark cargo `01JSSHJD94DA233EFA5EC7E9FA` shipped to `studio-ops` in S262; no sibling tree edits. Await owner reply/cargo before local close.
## Premium-site roadmap — S208 outcome

Top themes identified S207, run via S208 `/audit`→`/implement`:
- [x] **[PERF/P1] Core Web Vitals — DONE (S208).** The lingering `/ desktop LCP 13060ms` was a PHANTOM: a rolling-3 median dragged by two 26-day-old, already-fixed S161 incident traces (real RUM p75 = 976ms). Root fix = a recency staleness horizon in `check-perf-budget` so resolved incidents expire (not a data edit — a control self-test proves it). Plus AVIF+WebP covers (~93% smaller) via `image-set()`+`@supports`.
- [x] **[POLISH/P2] Bespoke OG cards — DONE (S208).** Atlas repointed from generic `og-home.png` to its bespoke `og-atlas.png` (the generator made the card; the meta hand-referenced the homepage's). Homepage correctly keeps `og-home.png`; no other page misused it.
- [~] **[COHESION/P2] Graduate the elite hero treatment — PARTIAL (S208).** The **Atlas rows** slice is done (cover thumbnails). The per-page hero-glow graduation to /games//membership//studio/ is **deferred** — mature-surface visual change wanting real-device verification; tracked in S208-committed above.
- [x] **[DEPTH/P3] Atlas v2 — DONE (S208).** Per-project cover thumbnails on every row (6 bespoke covers via image-set + 5 accent-initial fallbacks). The "moving this week" live strip is **honestly deferred** — no per-project activity data source exists; building it would be a lying surface (CANON-031).
- [ ] **[HUMAN][CONTENT/P1·FOUNDER] Publish the forge devlog** (`journal/_drafts/forge-week-2026-06-18.md`) — clears the changelog stale warn. Founder-voice essay; never auto-published.
## Resolved this session (carries from S188 Now)
## Historical Runway (Session 189 — carries folded into S190 Now)

- [ ] **[S187][CONTENT/P1·FOUNDER] Review + publish the forge devlog draft.** `journal/_drafts/forge-week-2026-06-11.md` is generated; founder reviews SOUL voice, then publish to `journal/` to clear the 81d-stale journal gate (build:check warns until then). Re-verified S251: still unpublished, still correctly founder-gated (never auto-publish per AGENTS.md).

<!--
Verification, S281 (do not re-derive):
  $ node scripts/check-secrets.mjs --for supabase.admin
    supabase.admin   ✓ READY   2/2 all present
-->

- [~] **[S187][UX/P2] FLAGSHIP-PRODUCT-STORYTELLING — 3/4 sub-items already DONE, "screenshot" honestly re-scoped S251.** Verified against the two true SPARKED flagships (`games/call-of-doodie/`, `games/vaultspark-football-gm/`): narrative hero ✓ (`.hero-art` promise copy), single CTA ✓ (primary "Play Now — Free" + secondary), voice copy ✓ (comedy-voiced tagline, distinct per game). Attempted adding each game's bespoke cover art (`assets/covers/{doodie,footballgm}.{avif,webp,png}`) as a blurred hero backdrop via `image-set()` — reverted after inspection: those covers are abstract branded title-cards with baked-in text ("Call of Doodie", "SPARKED", genre label), not gameplay art, so blurring one behind the hero just duplicated the page's own heading as illegible mush and added no real information. A genuine screenshot needs either founder-provided gameplay captures or a real image-generation pipeline for game art — neither exists yet. Honest deferral, not a skip.
- [ ] **[S186→S281][SECURITY/P1] TT-ENFORCE-REPROBE — CANONICAL ENTRY (S177/S180/S184/S185 records consolidated here S281, D-S281.4).** One job, previously logged as five open entries; all evidence preserved below.
  - **Verdict: AMBER** (S257 reprobe, newest evidence): 401 `tt:*` keys across 26 counter days/30d — not the clean GREEN a flip needs.
  - **Prior datapoint** (S184, 2026-06-10): 148 violations/30d. Top sinks: `journal/dispatches:364` (×30, recurring), `home-idle-loader.js:16`, football-gm `appCore.js` (cross-repo), `schema-injector.js:23`, `ambient.shell`.
  - **Progress:** the July 3 `/leaderboards/` fallback/skeleton sink was root-fixed with DOM row helpers and propagated. Soak clock restarted 2026-06-05 (env-fix); S176's default-policy bridge burned down the founder-named sinks.
  - **Reprobe:** `node scripts/probe-tt-soak.mjs && node scripts/analyze-tt-violations.mjs`
  - **Burn-down plan + flip command:** `docs/TT_ENFORCE_READINESS_2026-06-10.md`
  - **Next steps:** named-policy migration of the 4 first-party sinks · Ark cargo to football-gm for the cross-repo sink (CANON-018 — never edit the sibling tree directly) · post-deploy soak verification + stale-cluster aging.
  - **Gate:** enforce flip stays founder-device verified (SOUL #3). Not agent-flippable.
- [ ] **[S180][FOUNDER] nav-sheet device verify** (mobile bottom-sheet default-swap — real-device confirmation).
## Historical Runway (Session 183 — superseded by S186 Now)

- [ ] **[S183][ORACLE/FOUNDER] RICHER-IGNIS-LAYER-PUBLIC-SAFE-DECISION.** Oracle's core feed is fixed via `/api/public-intelligence.json`, but the richer layer (per-project IGNIS voices, ecosystem-velocity chart, cognition aggregate score) still sources from the gitignored local-only `/ignis/output/*`. Deploying it needs a public-safe decision (what cross-project/sealed intelligence is exposable) + a sanitized deploy path + a refresh mechanism (generation is local-only — reads all sibling repos). Founder call.
- [ ] **[S180][FOUNDER/DEVICE] NAV-SHEET DEVICE VERIFY.** `assets/vaultsparked-proof.js` was already deleted and verified in S186; the only remaining action is the real founder-device nav-sheet behavior check required by SOUL #3. No deletion work remains.
- [x] **[SIL] IGNIS-HINT-CONVERSION-TRACKING — DONE, phantom carry closed S251.** `assets/ignis-answer-engine.js` `showHint()` fires `emitUx('ignis-hint:shown'/'click'/'dismissed')` through the existing RUM pipeline (functionally equivalent to the proposed `vs:ux` CustomEvent); all three allowlisted in `cloudflare/security-headers-worker.js` `RUM_UX_EVENTS`.
- [x] **[SIL] CLOSEOUT-BUILD-ORDER-MODULE — DONE, phantom carry closed S251.** `scripts/lib/build-order.mjs` exists (`DERIVED_BUILD_ORDER` + `runDerivedBuilds()`), imported directly by `scripts/closeout-autopilot.mjs`.
## Historical Runway (Session 182)
## Historical Runway (Session 177)
## Historical Runway (Session 176 additions)
## Previous (historical)

- [ ] **[S97→S98][FOLLOWUP carry]** IGNIS + model fallback, exit-intent timing, Studio Milestones render, changelog live-feed, rank strip highlight.
## Previous (historical)
## Previous (historical)

- [x] **[SIL] Membership rank strip — logged-in tier highlight** — DONE S94: `membership-live-tier.js` queries Supabase session, gets vault_points + plan, highlights active tier in strip with gold glow + scroll-into-view + haptic event.
- [x] **[SIL] World Vault Teaser — live unlock gates** — DONE S94: `membership-live-tier.js` adds live "✓ You have access" / "→ Upgrade to unlock" badges to all world card unlock rows based on member's actual plan tier.
- [ ] **[S94][FOLLOWUP] Verify membership-live-tier.js in browser** — sign in as a member and confirm rank strip highlights active tier (gold glow + scroll-into-view), world vault shows "✓ You have access" badges for tier unlocks. Check mobile layout.
- [ ] **[S93][FOLLOWUP] Verify real web push receipt in browser** — contract guard passes; need real browser/device subscription + classified-file or category notification confirmed received.
- [x] **[FOLLOWUP] Forge Window nav rename** — shipped S106: nav/footer/guidance labels now use "Forge Window" sitewide via `scripts/propagate-nav.mjs` and shared runtime copy updates while preserving `/studio-pulse/` as the canonical route for SEO/backlinks. **DONE S106**
- [ ] **[FOLLOWUP] Verify annual checkout end-to-end** — test the annual billing toggle → checkout → Stripe → portal flow against staging. Annual prices are live but the path hasn't been browser-tested yet. **S92 local guard:** `npm run verify:annual-checkout` now verifies annual UI plan keys, edge price IDs, success URLs, and public copy; browser Stripe redirect remains open.
## Historical Runway (Session 77)

- [x] **[SIL:2⛔] Genius Hit List as scheduled audit** — **DONE S88**: scheduled-audit generator now exists and can be rerun with `npm run genius:list`.
- [ ] **[GENIUS][CONVERSION] Extend proof/depth beyond the three core pages** — carry the stronger trust language into join/invite or other high-intent public entry routes if the next session stays conversion-focused.
- [x] **[GENIUS][COHESION] Extend gravity onto the `/games/` and `/universe/` hubs** — **DONE S92**: `/games/` and `/universe/` now mount `pathways-router.js` with context-specific four-card intent routing before their existing related rails; `pathways-router.js` understands `games` and `universe` contexts. Verification: `npm run build:check`, `npm run smoke:http`, `node scripts/csp-audit.mjs`, and `node --check assets/pathways-router.js`.
- [ ] **[OPS] Annual Stripe activation once keys exist** — replace the annual placeholder path only after the real Stripe annual plan keys are created.
- [ ] **[OPS] CF Worker automation unblock** — add `CF_WORKER_API_TOKEN` so Worker deploys stop depending on local Wrangler auth.
## Next (prior)

- [ ] **Per-form Web3Forms keys** — create 3 separate keys in Web3Forms dashboard (join/, contact/, data-deletion/) for per-form lead tracking; update access_key values in each HTML [low priority]
- [ ] **Cloudflare WAF rule (CN/RU/HK)** — JS Challenge firewall rule; requires API token with Zone / Firewall Services / Edit + Zone / Zone / Read; or Studio Owner can create in dashboard [human action / provide token]
- [ ] **Web3Forms browser test** — manually submit /join/ and /contact/ to confirm email delivery to inbox [human action]
- [ ] **[SIL] Add `beacon.env`** — once Studio Owner runs `node scripts/configure-beacon.mjs` in studio-ops, copy resulting `.claude/beacon.env` to this repo (gitignored); enables active session indicator in Studio Hub

---
## Deferred to Project Agents

- cross-repo item owned by another repo agent:
## Blocked

*(none)*

---
## Later

- [x] **Voidfall teaser → full page** — expanded with Transmission Archive (3 fragments), The Signal world-building, Known Entities (3 entities), Saga meta grid; CSS added (S47)
- [x] **Sentry release tagging** — `.github/workflows/sentry-release.yml` created; tags each main push as a Sentry release; requires SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT repo secrets/vars (human action to configure, S47)
- [ ] **`/vaultsparked/` Phase 2** — open Phase 2 when Phase 1 fills (subscriber_cap)
- [ ] **Web push test** — subscribe in portal, upload classified file, verify notification received. **S92 local guard:** `npm run verify:push-contract` now verifies portal opt-in, service worker receipt, `send-push` edge route, stale subscription cleanup, and public prompt wiring; real browser notification receipt remains open.

---
## Historical Human Action Required

- [x] **[DB] `register_open` migration** — phase56 applied live (S48): `referred_by` column, `p_ref_by` param, milestones updated ✅
- [x] **[Sentry] Configure release workflow** — `SENTRY_AUTH_TOKEN` secret set; org/project hardcoded in workflow; CI passing (S48) ✅
- [x] **[STRIPE-ANNUAL]** Create the annual Stripe yearly price IDs so the honest annual pricing preview can be activated into a real checkout route. ✅ (S99: prices `price_1TNJPfGMN60PfJYsHKVkjL12` + `price_1TNJPtGMN60PfJYsAXZYQNVj` active in Stripe, hardcoded in edge fn, wired in billing-toggle.js — phantom blocker)
- [x] **[CF-WORKER-TOKEN]** Add `CF_WORKER_API_TOKEN` to GitHub Actions secrets so Worker deploys stop depending on local Wrangler auth. ✅ (S99: secret confirmed set 2026-04-17 — phantom blocker)
- [ ] **[WEB3FORMS]** Test contact form from browser — confirm email arrives at founder@vaultsparkstudios.com (server-side test blocked by Web3Forms free tier). Verify with `node -e "fetch('https://vaultsparkstudios.com/contact/').then(r=>r.text()).then(t=>console.log('form-access_key:', /access_key/.test(t) ? 'wired' : 'MISSING'))"` (expect `form-access_key: wired`); after submitting from browser, confirm receipt at founder@vaultsparkstudios.com inbox.
- [ ] **[WAF]** Confirm Cloudflare WAF JS Challenge rule for CN/RU/HK is active in dashboard — CF API token lacks Zone:Security Read scope; needs token with that permission or dashboard check. Verify (post-token-scope-fix) with `node -e "fetch('https://api.cloudflare.com/client/v4/zones/'+process.env.CLOUDFLARE_ZONE_ID+'/firewall/rules',{headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN}}).then(r=>r.json()).then(j=>console.log('rules:', (j.result||[]).filter(r=>/CN|RU|HK/.test(JSON.stringify(r.filter||r))).length))"` (expect ≥1).
- [ ] **[BEACON]** Run `node scripts/configure-beacon.mjs` in studio-ops → copy `.claude/beacon.env` here — no beacon Gist found in GitHub gists; Gist must be created first (Hub Settings → Active Session Beacon). Verify with `node -e "console.log(require('fs').existsSync('.claude/beacon.env') ? 'beacon-env: present' : 'beacon-env: MISSING')"` (expect `present`).
- [ ] **[WEB3FORMS-KEYS]** Create 3 separate keys in Web3Forms dashboard (join/, contact/, data-deletion/) for per-form lead tracking [low priority]. Verify with `node -e "Promise.all(['/contact/','/join/','/data-deletion/'].map(p=>fetch('https://vaultsparkstudios.com'+p).then(r=>r.text()).then(t=>(t.match(/access_key[\"']\\s*value=[\"']([\\w-]+)/)||[])[1]||null))).then(keys=>{const u=new Set(keys.filter(Boolean)); console.log('unique-access-keys:', u.size, '/', keys.filter(Boolean).length)})"` (expect `3 / 3`).
- [ ] **[CF-EMAIL-ROUTING-SCOPE]** Expand `CLOUDFLARE_API_TOKEN` scope to include `Zone › Email Routing Addresses › Edit` and `Zone › Email Routing Rules › Edit` (currently neither `CLOUDFLARE_API_TOKEN` nor `CLOUDFLARE_DNS_TOKEN` carries either scope — verified S114 via 403 probe against `/zones/<id>/email/routing/rules`). Steps: (1) CF dashboard → My Profile → API Tokens → edit existing or create new; (2) add the two scopes against the vaultsparkstudios.com zone; (3) update `secrets/cloudflare.env` in studio-ops; (4) verify with `node -e "fetch('https://api.cloudflare.com/client/v4/zones/'+process.env.CLOUDFLARE_ZONE_ID+'/email/routing/rules',{headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN}}).then(r=>console.log('HTTP',r.status))"` (expect HTTP 200). [low priority — only needed if we automate adding new CF-hosted domains to email routing]
- [x] **[DB] Founding Vault Badge** — migration applied 2026-04-12 via Supabase CLI; 4 founding members badged: DreadSpike, OneKingdom, VaultSpark, Voidfall ✅
- [x] **[CF-SECRETS]** Add `CF_API_TOKEN` (Zone/Cache Purge) and `CF_ZONE_ID` secrets to GitHub repo → Settings → Secrets; enables auto cache purge workflow added S53 ✅ (S54)
- [x] **[CSP-VERIFY]** After S53 deploy: open vault-member/index.html in DevTools console (incognito); confirm zero `Content-Security-Policy` errors ✅ (S54 — verified; remaining Cloudflare edge-injected inline scripts are platform-generated, unfixable with static hashes, accepted as limitation)
- [x] **[CF-WORKER-TOKEN]** Add `CF_WORKER_API_TOKEN` secret to GitHub repo → Settings → Secrets → Actions. ✅ (S100: duplicate phantom — secret confirmed set 2026-04-17 per S99 audit; GitHub API confirmed CF_WORKER_API_TOKEN present)
- [x] **[DB] Phase59 public_profile migration** — applied S61 via `supabase db query --linked`; `public_profile boolean NOT NULL DEFAULT true` column confirmed; partial index `idx_vault_members_public_profile` confirmed. Portal toggle + vault-wall filter now live. ✅

---
## Completed historical work

Completed S30–S69 entries are preserved in [TASK_BOARD_ARCHIVE.md](archive/TASK_BOARD_ARCHIVE.md).
## S364 follow-up

- [ ] **[SIL][S364][OBS/P2]** Add a scheduled no-send public-form configuration probe that distinguishes missing challenge configuration from ordinary invalid input. No scheduled email sends.
## S369 focused follow-ups

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] **[SIL][S369][P2]** Recheck VaultFront. The earlier 503 indicated an availability issue. Keep retired destinations out of the check.
- [ ] **[SIL][S369][P2]** Review Spark aggregate usage only after a fresh consented cohort exists; no conversion improvement is claimed from lab tests.

### S369 — Expanded Desk delivery

### S369 closeout record reconciliation

### S369 requested newsletter experience

- [ ] [SIL] Check upgraded invite/unsubscribe in a real mailbox during the next authorized signup; new-template delivery remains unverified.
- [ ] [SIL] Evaluate explicit confirmation POST to avoid mail-scanner opt-in while preserving a simple agent workflow; existing confirmation GET retained in this release.

Eight older completed technical tasks are preserved in context/archive/TASK_BOARD_ARCHIVE.md.

### 2026-10-07 requested follow-through

### S370 explicit final closeout

- [ ] **[SIL/P2 · future maintenance]** Make candidate-manifest changes select the existing receipt-ordering check before push, including metadata-only rebuilds; retain source/image guards and original review dates.

- [ ] **[UX/P2 · separate scope]** Stabilize initial browser Find positioning during article expansion. S371 production diagnostics reproduced the offscreen selected title with both current CSS and the appended optimization removed; script blocking preserved visibility. Evidence: `docs/S371_PRODUCTION_ACCEPTANCE.json`.

### S378 record recovery — 2026-10-14

Final post-closeout commits 3499f494 and 3c2c2c66 updated accepted release metadata and final production-source evidence. They introduced no additional feature or identity change. The accepted Spark control-clearance outcome and release evidence remain recorded in docs/RELEASE_S378.json. S378 score remains 933/1000; existing identity and field-vitals limitations remain. This addendum records those two commits before the fresh S379 arc.
## S392 checkpoint + remaining release

Completed rows: context/archive/TASK_BOARD_ARCHIVE.md (S399 rotation).

- [ ] [S392] Finish full validation, staging, push and production readback. Supabase unhealthy; one restart approval pending. Evidence: docs/RELEASE_S392.json.
- [ ] [SIL][S392] Run tracked-test parity and generated-data preflight before the full suite.
- [ ] [SIL][S392] Keep active handoff headings distinct from completed-session evidence.

Wave 1 ✔ fresh audit. Wave 2 ✔ two input-boundary fixes. Wave 3 ◻ release gates and deployment carried forward. Phase tally:3 phases,2 done,1 open.

### S393 release-dependent theme outcome

Both selected local outcomes are accepted. Whole-project and release checks remain pending; no prior-session acceptance is borrowed.

- [ ] [S401 FOLLOW-UP] Diagnose live-browser simulated origin-outage ERR_FAILED and Sparked QA entitlement mismatch; both reproduce on prior immutable release with unchanged code. Retained in docs/RELEASE_S401.json; not selected for this archive-integrity arc.

- [ ] [SIL][S403] Assess the separate shard-ledger byte-offset path before generalizing dated-ledger UTF-8 planning; future, unselected.
- [ ] [SIL][S403] Verify Studio Ops adoption of the rotated-ledger pattern after Ark delivery; transport alone does not prove adoption. Future, unselected.

<!-- S406-og-freshness -->
### S406 coverage freshness release prerequisite

S406 observed release prerequisite: both canonical full and refresh-live-data profiles now run the existing Open Graph (OG) inventory producer before public status and candidate sealing. Actual inventory337/337eligible public pages carded,18dark,0untriaged; age0.0days and unchanged2day limit. Existing build-order43/43, invocation-mode10/10 and generator6/6 checks passed; independent review PASS0. Complete source/staging/hosted/production acceptance remains pending in docs/RELEASE_S406.json.

Source attempt2 remains failed evidence:167passing of168executed/547planned. No timestamp-only repair, gate relaxation or skipped acceptance. Native OG recomputation and both profile entries fix the omitted producer. No UI, identity, pricing, lifecycle, trust-policy or dependency change. Rollback: bounded revert of the two profile entries. Local implementation velocity2; SIL939/1000unchanged, no product/conversion/field-performance or token-cost gain claimed.

<!-- S406-cache-follow-through -->
The final delivery check found week-long caching on mutable portal assets. The existing shell builder now fingerprints five member/investor resources, resolves registered member assets relative to each page, preserves defer order and leaves unrelated/external URLs intact. Focused shell tests15/15, real persistent-browser warm-cache proof, current portal20/message46 interactions, native mobile215/215, and392 freshly captured/reviewed all-theme desktop/mobile views passed. Earlier full548 source acceptance at d161f7 is preserved as pre-cache-fix evidence; this source still requires fresh complete verification, staging, hosted checks and production/readback. No authentication, membership, pricing, financial document or outbound-message change was made. Release state remains docs/RELEASE_S406.json.

<!-- S411-partial-recovery-boundary-2026-11-08 -->
## S411 partial recovery boundary — release remains pending

Recorded 2026-11-08T15:35:56.285Z. This is an honest partial recovery checkpoint at the existing isolated-account dependency, not a successful release or full closeout. Local verification receipts retain their actual timestamps, source fingerprints and scopes; this note does not rebind them. The failed closeout autopilot, executed CI failures, flaky observations and unresolved visual cause remain preserved. Diagnostic observations: comparison: 42494681623, completed, failure; provisional-generation: 42494683475, completed, success. Generation output remains provisional and is not accepted baseline evidence.

Follow context/DECISIONS.md:1215 and1251 and SESSION_PROTOCOL §3.0: checkpoint the recovered S411 record, then run this native invocation's genuine full startup and fresh audit; carry pending visual repair, exact candidate checks, isolated member/approved-investor journeys and authorized production acceptance into that arc. Successful production promotion is not a prerequisite for fresh startup. Existing push/deployment authorization persists; isolation and affected authenticated acceptance remain required before promotion.

Native invocation 01a1b213-67c9-7af0-9148-611b5d9cbc66, created 1793988988, still requires its own full start/audit/implementation/closeout. Inspect native identity and run the binding helper before triage; start-new-arc requires a new monotonic startup lock before --apply. Do not use --restart for an unbound invocation. This record neither changes the lock nor binds/completes the goal. Prior939/1000 and its categories remain historical and unchanged; no new score, release velocity or full-closeout credit is awarded.

- [ ] Fresh invocation: actual full startup, fresh audit, selected implementation and closeout; release/account work carries pending.
- [ ] Preserve unaccepted visual diagnostics and select a repair only from actual paired evidence.
- [ ] Complete isolated member registration/return/recovery and approved-investor private-update acceptance before production promotion.

<!-- S412-verified-code-checkpoint -->
## S412 — verified code, release pending

20 capture-provenance checks and8 Oracle payload checks passed with independent review. Source/release verification remains separate; details and preserved limitations: docs/S412_implementation-verification.json. No new score or production credit.

- [ ] S412 three Linux reference reviews/comparison after the exact-artifact trust decision.
- [ ] S412 isolated member/investor acceptance and authorized release promotion.

Waves1–3 verified;4reference/account/release prerequisites unresolved;5full closeout pending.
## S418 resumed release waves — 2026-12-02

- [x] Wave1: fresh original host facts; exact predecessor metadata refresh; no host mutation.
- [x] Wave2: bounded CSP traversal repair and tested closed-checkout production authorization; provider hold retained.
- [ ] Wave3: new exact-source build, rendered evidence, full checks and CI.
- [ ] Wave4: original guarded staging installation, applicable account evidence and permitted production promotion/readback.

Final operational receipts retain their actual candidate identity. No future pass or full completion is claimed here. Kit and unattended Desk dependencies remain open.
## S418 current continuation — 2026-12-02

- [x] Qualify and push E8: normal build,full565 and all four hosted workflows passed.
- [x] Diagnose archive refusal and verify unchanged website; restore maintenance workflows.
- [ ] Qualify the bounded packaging repair and complete guarded staging activation/readback.
- [ ] Verify the affected existing-account journey without creating a profile, then complete permitted production promotion/readback.
- [ ] Verify owner repair of unattended Desk authoring and finish Kit cleanup when private access exists.

These entries report actual E8 results; they do not confer acceptance on a later candidate.
## S418 current approval handoff — 2026-12-02

- [x] Explicit archive format repair; strict real-inventory and negative checks.
- [x] Fresh R36core105 manual review and mobile215, normal E9 push; original failures preserved.
- [x] Diagnose failed173 in local/hosted qualification; correct canonical public data and verify clean rebuild stability.
- [x] Prepare and independently review the bounded staging-only existing-account guard and harness;110 offline checks passed.
- [ ] Resolve scoped auth-flow approval before applying that reviewed proposal.
- [ ] Qualify the final approved source with fresh captures/full/CI, then verify guarded staging and permitted production readback.
- [ ] Verify the existing-account journey in the actual admitted browser; no new account or website profile.
- [ ] Complete Kit cleanup when private access exists and verify the Desk authoring owner repair.

No live/native/provider/production acceptance or full arc closeout is inferred from offline code readiness.

### S419 closing acceptance

Actual final source/CI/main-push/staging/production acceptance is governed by [S419 closing evidence](../docs/visual-qa/S419-CLOSEOUT-RESULT.json). An absent or pending receipt does not establish completion. Detailed validation chronology is preserved verbatim in [the task archive](archive/TASK_BOARD_ARCHIVE.md). Full authenticated application acceptance remains separate.
