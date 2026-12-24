# Genius Hit List — Session 436

Generated: 2026-12-24
Project: `VaultSparkStudios.github.io`
Source: deterministic repo-truth scan of PROJECT_STATUS.json, TASK_BOARD.md, and LATEST_HANDOFF.md

## Score Summary

- Overall opportunity pressure: **80/100**
- Health: **yellow**
- Current SIL: **853/1000**
- CI health: **check gh run list**
- Current focus: Promote the application once the staging test account can complete a sign-in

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

#### 2. [REVENUE] Ask the Studio Owner to approve removing the 14 bundled desk-art copi…
Final score: **95**
Ask the Studio Owner to approve removing the 14 bundled desk-art copies and three leftover checkouts, and to turn the desk-art task back on.
Why it matters: Ask the Studio Owner to approve removing the 14 bundled desk-art copie is on the direct checkout path; unblocking it can activate income without building new features.

#### 3. [AI] Partial: Claude Haiku 5.5. The Studio Hub callers are moved on main a…
Final score: **85**
Partial: Claude Haiku 5.5. The Studio Hub callers are moved on main and staging; the Ask IGNIS source is moved on main, and the deployed function is unchanged. Still open: the Hub footer still reads "Powered by Claude Haiku 4.5" (studio-hub/src/components/aiCopilotView.js); apply supabase/migrations/20261224010000_ignis_haiku_5_5_price.sql, then deploy Ask IGNIS (Studio Owner approval for production); re-admit the two function files in config/isolated-staging-admission.json; Studio Ops updates the shared model router.
Why it matters: Partial: Claude Haiku 5.5. The Studio Hub callers are moved on main an must stay grounded in public intelligence contracts — verify the Vault Oracle boundary is intact.

First command: `node scripts/generate-public-intelligence.mjs`

#### 4. [PRODUCT] Partial: American spelling. The check went from 558 to 135: 124 in pu…
Final score: **84**
Partial: American spelling. The check went from 558 to 135: 124 in published stories, persona lists and the archive and three in the Director's Report, all left as written; seven on the legal pages (Studio Owner); and one missed line on the subscription confirmation page ("cancelled", from scripts/generate-news-pages.mjs). Not counted by the check and still open: the search page's built-in list, one investor-page message and the contact share image.
Why it matters: Partial: American spelling. The check went from 558 to 135: 124 in pub is open, local, and unblocked — can ship this session.

### NEXT

#### 1. [PRODUCT] Clear or version unversioned scripts at the staging edge after a depl…
Final score: **84**
[SIL] Clear or version unversioned scripts at the staging edge after a deploy; staging served the old Feedback script from its seven-day cache.
Why it matters: Clear or version unversioned scripts at the staging edge after a deplo is open, local, and unblocked — can ship this session.

#### 2. [VERIFY] Promote the application. Needs the Studio Owner to verify the staging…
Final score: **80**
[BLOCKER] Promote the application. Needs the Studio Owner to verify the staging test account's email address once, then sign in on production.
Why it matters: Promote the application. Needs the Studio Owner to verify the staging  is a 436-session-old carry-forward; verify or close it so it stops polluting the hit list.

First command: `npm run build:check`

#### 3. [PRODUCT] In assets/micro-feedback.js, clear the scroll timer inside the frame …
Final score: **78**
[SIL] In assets/micro-feedback.js, clear the scroll timer inside the frame callback so the button measures once per cycle, and return focus after a keyboard submit.
Why it matters: In assets/micro-feedback.js, clear the scroll timer inside the frame c is open, local, and unblocked — can ship this session.

#### 4. [PRODUCT] Review notes: the card tests compare only the first four words of a r…
Final score: **75**
Review notes: the card tests compare only the first four words of a reading; tests/micro-feedback.spec.js should accept a hidden Feedback button; the public identity-migration receipt is dated August 26.
Why it matters: Review notes: the card tests compare only the first four words of a re is open, local, and unblocked — can ship this session.

#### 5. [PRODUCT] Give the Studio Pulse link more room on the Changelog and Community p…
Final score: **72**
Give the Studio Pulse link more room on the Changelog and Community pages at small widths, and fix the PromoGrind text wrap.
Why it matters: Give the Studio Pulse link more room on the Changelog and Community pa is open, local, and unblocked — can ship this session.

### LATER

#### 1. [VERIFY] Keep main green after a landing: the hosted run on main for the landi…
Final score: **71**
[SIL] Keep main green after a landing: the hosted run on main for the landing merge (51518616826) failed receipt ordering because the merge changed generated files after the reviewed candidate, as it did after the Session 435 landings. Mark the landing head as skip-CI or let the check accept a merge of generated files only.
Why it matters: Keep main green after a landing: the hosted run on main for the landin is a 436-session-old carry-forward; verify or close it so it stops polluting the hit list.

First command: `npm run build:check && node scripts/csp-audit.mjs`

#### 2. [PRODUCT] Studio Ops requests due December 24: stop desk-art runs keeping a ful…
Final score: **69**
Studio Ops requests due December 24: stop desk-art runs keeping a full copy each time, list the saved copies, then turn the paused task back on.
Why it matters: Studio Ops requests due December 24: stop desk-art runs keeping a full is open, local, and unblocked — can ship this session.

#### 3. [PRODUCT] Promote the application: stage 0–6, the Owner's one production sign-i…
Final score: **66**
[BLOCKER] Promote the application: stage 0–6, the Owner's one production sign-in (planned 5–6 pm ET, December 22), production Worker. Stage 0 also reinstalls staging with the renewed public key.
Why it matters: Promote the application: stage 0–6, the Owner's one production sign-in is open, local, and unblocked — can ship this session.

### DEFERRED / GATED

#### 1. [PRODUCT] Lead order for that text (founder): Obelisk, Envolt, StatVault, Vorn,…
Final score: **96**
Lead order for that text (founder): Obelisk, Envolt, StatVault, Vorn, MindFrame, Seamline, Canon, The Living Protocol, VEILOS, then Franchise Architect, Call of Doodie and the rest. One written line each, statuses from the registry. Add a cinematic-studios group once the founder approves the public names.
Why it matters: Requires explicit founder authorization or an approved auth/security decision before implementation.

#### 2. [PRODUCT] Fix "1 destinations" grammar in vault-member/portal-dashboard.js.
Final score: **93**
Fix "1 destinations" grammar in vault-member/portal-dashboard.js.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 3. [PRODUCT] Drain the Ark doorbell (obelisk handoff + answer, studio-ops council …
Final score: **90**
Drain the Ark doorbell (obelisk handoff + answer, studio-ops council cargo).
Why it matters: Owned by another repo or already moved through Ark cargo.

#### 4. [PRODUCT] Preserve original S418 account/provider acceptance; establish an appr…
Final score: **87**
Preserve original S418 account/provider acceptance; establish an approved trusted actor/native-session path before full application promotion.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 5. [PRODUCT] Preserve and resume original account/provider outcomes with a trusted…
Final score: **84**
Preserve and resume original account/provider outcomes with a trusted existing staging actor; fixture authorization is already recorded.
Why it matters: Requires explicit founder authorization or an approved auth/security decision before implementation.

#### 6. [PRODUCT] Complete remaining account/provider outcomes, including the authorize…
Final score: **81**
Complete remaining account/provider outcomes, including the authorized temporary isolated-staging fixtures; retain their separate scope and access gates.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 7. [PRODUCT] Complete permitted native/provider and production outcomes; preserve …
Final score: **78**
Complete permitted native/provider and production outcomes; preserve existing holds and profile restrictions.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

#### 8. [PRODUCT] Existing-account/provider acceptance; no new profiles/accounts.
Final score: **75**
Existing-account/provider acceptance; no new profiles/accounts.
Why it matters: Requires missing credential, provider dashboard data, or an external access path.

## Recommended Build Order

1. Post-push CI confirmation
2. Ask the Studio Owner to approve removing the 14 bundled desk-art copi…
3. Partial: Claude Haiku 5.5. The Studio Hub callers are moved on main a…
4. Partial: American spelling. The check went from 558 to 135: 124 in pu…
5. Clear or version unversioned scripts at the staging edge after a depl…
6. Promote the application. Needs the Studio Owner to verify the staging…
7. In assets/micro-feedback.js, clear the scroll timer inside the frame …
8. Review notes: the card tests compare only the first four words of a r…
9. Give the Studio Pulse link more room on the Changelog and Community p…
10. Keep main green after a landing: the hosted run on main for the landi…
11. Studio Ops requests due December 24: stop desk-art runs keeping a ful…
12. Promote the application: stage 0–6, the Owner's one production sign-i…

## Best Immediate Move

Finish the top VERIFY item first, then rerun this generator so the list reflects the newly cleared gate.
