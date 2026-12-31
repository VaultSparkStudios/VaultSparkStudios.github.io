# Genius Hit List — Session 436

Generated: 2026-12-26
Project: `VaultSparkStudios.github.io`
Source: deterministic repo-truth scan of PROJECT_STATUS.json, TASK_BOARD.md, and LATEST_HANDOFF.md

## Score Summary

- Overall opportunity pressure: **81/100**
- Health: **yellow**
- Current SIL: **853/1000**
- CI health: **check gh run list**
- Current focus: Finish the December 26 application release: it is live, and the Studio Owner's production account check is still open

## Strategic Read

No current session intent found.

The strongest near-term leverage is release confidence first, then cross-surface cohesion. Founder, credential, sibling-owned, and field-soak items stay visible in the deferred ledger, but they are not ranked as local implementation work until their gate clears.

## Ranked Hit List

### NOW

#### 1. [VERIFY] Post-push CI confirmation
Final score: **96**
Confirm Lighthouse, Accessibility, and E2E after the local-preview CI recovery lands.
Why it matters: The current implementation is only complete once the remote browser gates prove the runner is auditing the real artifact.

First command: `gh run list --limit 10`

#### 2. [PRODUCT] Finish the application release. Candidate f30711a248 is live on stagi…
Final score: **90**
[BLOCKER] Finish the application release. Candidate f30711a248 is live on staging and production since December 26 (Worker run 51912774262, Pages runs 51919760121 and 51922494521), but the production account check was not completed, so the release is not recorded as verified. The check stopped before anyone could sign in; its cause is fixed in source. Remaining: a candidate that carries the fix, installed and tested on staging after the midday edition, then the Studio Owner's four production sign-ins.
Why it matters: Finish the application release. Candidate f30711a248 is live on stagin is open, local, and unblocked — can ship this session.

#### 3. [PRODUCT] Follow-up: the production account check allows one browser window per…
Final score: **87**
Follow-up: the production account check allows one browser window per hosted run. A window that closes early costs a second production deployment. Allow a restart when no sign-in was observed.
Why it matters: Follow-up: the production account check allows one browser window per  is open, local, and unblocked — can ship this session.

#### 4. [AI] Partial: Claude Haiku 5.5. Studio Hub callers done. The Ask IGNIS cha…
Final score: **85**
Partial: Claude Haiku 5.5. Studio Hub callers done. The Ask IGNIS change and its price migration wait on branch s436-ask-ignis-haiku-5-5 for their own function release (Studio Owner approves). Studio Ops updates the shared model router. Details: handoff.
Why it matters: Partial: Claude Haiku 5.5. Studio Hub callers done. The Ask IGNIS chan must stay grounded in public intelligence contracts — verify the Vault Oracle boundary is intact.

First command: `node scripts/generate-public-intelligence.mjs`

### NEXT

#### 1. [PRODUCT] Partial: American spelling, 558 to 135. Open: seven on legal pages (S…
Final score: **84**
Partial: American spelling, 558 to 135. Open: seven on legal pages (Studio Owner); the search page list, the subscription page script, one investor message and the contact share image.
Why it matters: Partial: American spelling, 558 to 135. Open: seven on legal pages (St is open, local, and unblocked — can ship this session.

#### 2. [PRODUCT] Follow-up: rehearse the production sign-in page before asking for the…
Final score: **84**
Follow-up: rehearse the production sign-in page before asking for the owner: open both sign-in links on production without signing in and confirm the check would not stop.
Why it matters: Follow-up: rehearse the production sign-in page before asking for the  is open, local, and unblocked — can ship this session.

#### 3. [PRODUCT] The Worker workflow's step after its deployment checks the staging ev…
Final score: **81**
The Worker workflow's step after its deployment checks the staging evidence at the current time; measured December 21 it starts about two minutes after the evidence arrives, so this is low risk and needs no change now. Its source map comparison fix is on main and has not yet run on a hosted runner.
Why it matters: The Worker workflow's step after its deployment checks the staging evi is open, local, and unblocked — can ship this session.

#### 4. [PRODUCT] Follow-up: date-based values in the built pages (the homepage launch …
Final score: **78**
Follow-up: date-based values in the built pages (the homepage launch age among them) force the build, the hosted checks and the production workflows into one UTC day. Computing them in the browser would let a candidate be built and tested a day ahead of the sign-ins.
Why it matters: Follow-up: date-based values in the built pages (the homepage launch a is open, local, and unblocked — can ship this session.

#### 5. [PRODUCT] scripts/stage-test-account-signin.mjs idles after finishing (a child …
Final score: **75**
scripts/stage-test-account-signin.mjs idles after finishing (a child keeps stdin open).
Why it matters: scripts/stage-test-account-signin.mjs idles after finishing (a child k is open, local, and unblocked — can ship this session.

### LATER

#### 1. [PRODUCT] Add to the release tools: a clock-offset check before each dispatch, …
Final score: **72**
Add to the release tools: a clock-offset check before each dispatch, and a member-profile check in scripts/check-stage-test-account.mjs.
Why it matters: Add to the release tools: a clock-offset check before each dispatch, a is open, local, and unblocked — can ship this session.

#### 2. [PRODUCT] The hosted release ceremony names no failing browser test and keeps n…
Final score: **69**
The hosted release ceremony names no failing browser test and keeps no report; add both.
Why it matters: The hosted release ceremony names no failing browser test and keeps no is open, local, and unblocked — can ship this session.

#### 3. [PRODUCT] Confirm that fix on the first live late edition (December 26, 22:07 U…
Final score: **66**
Confirm that fix on the first live late edition (December 26, 22:07 UTC).
Why it matters: Confirm that fix on the first live late edition (December 26, 22:07 UT is open, local, and unblocked — can ship this session.

### DEFERRED / GATED

#### 1. [PRODUCT] Follow-up: an art run that cannot write a missing edition should cont…
Final score: **96**
Follow-up: an art run that cannot write a missing edition should continue to the art backlog; an edition that publishes nothing should not end as a success.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 2. [PRODUCT] Lead order for that text (founder): Obelisk, Envolt, StatVault, Vorn,…
Final score: **93**
Lead order for that text (founder): Obelisk, Envolt, StatVault, Vorn, MindFrame, Seamline, Canon, The Living Protocol, VEILOS, then Franchise Architect, Call of Doodie and the rest. One written line each, statuses from the registry. Add a cinematic-studios group once the founder approves the public names.
Why it matters: Requires explicit founder authorization or an approved auth/security decision before implementation.

#### 3. [PRODUCT] Fix "1 destinations" grammar in vault-member/portal-dashboard.js.
Final score: **90**
Fix "1 destinations" grammar in vault-member/portal-dashboard.js.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 4. [PRODUCT] Drain the Ark doorbell (obelisk handoff + answer, studio-ops council …
Final score: **87**
Drain the Ark doorbell (obelisk handoff + answer, studio-ops council cargo).
Why it matters: Owned by another repo or already moved through Ark cargo.

#### 5. [PRODUCT] Preserve original S418 account/provider acceptance; establish an appr…
Final score: **84**
Preserve original S418 account/provider acceptance; establish an approved trusted actor/native-session path before full application promotion.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 6. [PRODUCT] Preserve and resume original account/provider outcomes with a trusted…
Final score: **81**
Preserve and resume original account/provider outcomes with a trusted existing staging actor; fixture authorization is already recorded.
Why it matters: Requires explicit founder authorization or an approved auth/security decision before implementation.

#### 7. [PRODUCT] Complete remaining account/provider outcomes, including the authorize…
Final score: **78**
Complete remaining account/provider outcomes, including the authorized temporary isolated-staging fixtures; retain their separate scope and access gates.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 8. [PRODUCT] Complete permitted native/provider and production outcomes; preserve …
Final score: **75**
Complete permitted native/provider and production outcomes; preserve existing holds and profile restrictions.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

## Recommended Build Order

1. Post-push CI confirmation
2. Finish the application release. Candidate f30711a248 is live on stagi…
3. Follow-up: the production account check allows one browser window per…
4. Partial: Claude Haiku 5.5. Studio Hub callers done. The Ask IGNIS cha…
5. Partial: American spelling, 558 to 135. Open: seven on legal pages (S…
6. Follow-up: rehearse the production sign-in page before asking for the…
7. The Worker workflow's step after its deployment checks the staging ev…
8. Follow-up: date-based values in the built pages (the homepage launch …
9. scripts/stage-test-account-signin.mjs idles after finishing (a child …
10. Add to the release tools: a clock-offset check before each dispatch, …
11. The hosted release ceremony names no failing browser test and keeps n…
12. Confirm that fix on the first live late edition (December 26, 22:07 U…

## Best Immediate Move

Finish the top VERIFY item first, then rerun this generator so the list reflects the newly cleared gate.
