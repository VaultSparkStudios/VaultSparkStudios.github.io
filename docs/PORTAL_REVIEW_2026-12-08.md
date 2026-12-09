# Account and portal review — December 8, 2026

Status: local implementation and scoped visual review complete; isolated V3 anonymous three-handler acceptance passed. Recorded static576/Worker a654/data6fb scopes remain tied to installed source294104. Current rebuilt source includes newer scheduled content and needs final qualification. Normal build plus26 postbuild checks passed; current full565/CI, genuine private/logout journeys, verifier-extension approval and production code promotion remain pending.

## Account model

The website owns navigation and the visible account menu. Obelisk remains the identity authority. The menu delegates account management and another-account sign-in to existing Obelisk routes. It does not create a remembered account switcher or a universal game-profile system. Game characters and saves belong to the game that supports them; this change introduces no shared progression, purchase transfer or membership entitlement.

The design follows the recognizable account-menu pattern: identity, account destinations, account management, another-account action and sign-out. GitHub documents switching between separate accounts; Microsoft's account manager groups identity, management, switching and sign-out. These references inform presentation, not new studio policy: [GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/switching-between-accounts), [Microsoft](https://techcommunity.microsoft.com/blog/microsoft365insiderblog/easy-account-switching-with-account-manager/4209197).

## Findings and repairs

| Finding | Local repair | Verification scope |
|---|---|---|
| Member header omitted shared signed-in scripts | Load the shared state and account control on member and investor page types | Actual HTML/browser fixtures; genuine account journey still pending |
| Invalid nested interactive controls and viewport overflow | Separate account button/menu; bounded placement, keyboard navigation and mobile targets | Desktop/mobile rendered menus and owning tests |
| Membership queries could delay identity or retain stale paid labels | Immediate neutral account state, verified tier enrichment and stale-response guards | Query failures, pending reads and identity changes |
| Week-long raw-script cache could retain the broken header | Content-addressed account scripts and nested loader references | Existing shell pipeline and browser URL assertion |
| Public plan guide could invoke a paid model | Three-question guide using the canonical tier catalog | Browser choices and request inspection; no inference |
| Public search used model generation | Cited excerpts from the existing published corpus | Actual handler retrieval, cache, empty and rate-limit cases |
| Unpaid or uncertain membership could reach inference | Paid-only inference; expired/canceled subscription authoritative; lookup failure returns unavailable; absent model configuration returns unavailable | Hermetic actual handler cases; zero provider calls |
| Eternal Dispatch could retain a stale paid member grant after subscription expiry/cancellation | Existing subscription state is authoritative; returned or thrown membership lookup failures return unavailable before generation | 49 actual-handler cases plus 21 existing rate-limit cases passed; no provider calls |
| Member body contained weak light-theme contrast, stale loading status and awkward word breaks | Theme text, visible heatmap cells, archive error status and natural settings wrapping | Final source-bound local captures across seven themes and desktop/mobile widths |
| Admin page promised uploads and offered a dead upload link | Clear upload-unavailable status and a link to existing documents; header describes available actions | Admin opening, four panels and denied state across seven themes and both widths |

Prices, membership quotas and paid checkout availability remain as recorded in the canonical catalog. Initial containment disabled the two public guidance/search inference budgets at zero and left Ask IGNIS unchanged. A later review of downloaded live Ask IGNIS code found that an expired/canceled subscriber with stale paid-member data could still reach its configured provider-request path. An ordinary Free chat request was denied; that denial did not cover stale eligibility. No charges were inferred.

Ask IGNIS was then separately disabled at zero: one changed budget row and disabled readback were verified, with every other budget row preserved and no model calls. Legitimate paid Ask IGNIS is temporarily unavailable too. The old authenticated budget-read failure behavior can fail open, so this containment is not an outage-safe generation guarantee. The corrected source still needs deployment and acceptance before any separately reviewed budget restoration.

The scoped website function audit found two model-call sites: Ask IGNIS and Eternal Dispatch. The downloaded Eternal code had a similar entitlement defect, but its required inference configuration names were absent from the observed metadata; configured live Eternal generation was not established. Shared pre-generated content and cache reads do not themselves request new per-user inference. The revised Ask IGNIS, public search and Eternal handlers passed V3 isolated anonymous acceptance. The stage-only corpus embedding repairs EdgeRuntime filesystem access; dispatcher, authentication and twelve other handlers are unchanged. Production code deployment remains pending. This scoped review does not complete the broader cost audit; its status remains AUDIT-PENDING.

## Completed evidence and remaining checks

The final scoped visual review covers 560 local captures at desktop 1366px and mobile 390px across dark, light, ambient, warm, cool, lava and high-contrast themes:

| Reviewed surface | Captures | Scope |
|---|---:|---|
| Account menus across nine routes | 126 | Menu, account control and adjacent header |
| Free, VaultSparked and Eternal account states | 42 | Account controls and tier presentation |
| Local membership guide | 98 | Choices, recommendations and calls to action |
| Paid member states | 42 | Sparked body, Eternal error state and populated Eternal benefits panel |
| Member publication modal | 14 | Complete notice, action and footer |
| Free member opening and ten tabs | 154 | Dashboard body and empty/error states |
| Investor administration | 84 | Opening, four panels and ordinary denied state |

The reviews bind capture-time sources, candidate manifests and individual image hashes. Unchanged pixels inherit acceptance only after both originals match; changed images receive direct review. The 126 later route-header/menu captures retain their own scope. Earlier failed reviews and stopped full-check attempts remain historical. The earlier full565 failed startup-budget step27. The current normal merged build and26 postbuild checks passed; a fresh full565 and required CI remain pending.

Scoped staging checks passed: immutable static installation/byte parity (receipt SHA256 576a65d7…), current Worker activation/readback (a654fefb…), and data-role currency/recovery (6fb5e038…). Read-only entitlement catalog and denial checks establish policy/negative-control scope; genuine account/private/logout acceptance remains pending. Earlier failed attempts retain their history. These separate results do not establish full release acceptance. The staging-verifier extension is approval-PENDING. V3 independently verified the three staging handlers in anonymous scope. Genuine authenticated acceptance remains pending. The current rebuilt candidate requires fresh source/staging qualification.

Local fixture identities and empty/error private-data states establish presentation and handler behavior only. They do not prove Obelisk authentication, investor approval, private-data access, account switching or logout. Account-menu captures do not certify entire route bodies; populated Eternal acceptance is scoped to the benefits panel. No numerical contrast certification or full application acceptance is claimed.

The canonical request-limit migration was applied and independently checked on staging and production, affecting only its two database objects. Production handlers remain versions6/19/10; Ask stays paused at0. Zero model calls or new users were created. This migration is not production handler acceptance.

Release still requires the final exact candidate, genuine authenticated journeys, approved evidence-admission extension, full checks/CI, rollback readiness and production readback. The live budget containment above is distinct from deploying the revised functions. The earlier Desk content release remains separate.

Source35713c967e is published on main. Its hosted browser job, accessibility and local/staging Lighthouse passed; overall E2E failed build-check37 on the previous authority receipt source hash. A fresh canonical read-only probe passed all four authority planes and the receipt check. New exact-source CI remains pending. Pages took the production-hold path, with deployment skipped. The duplicate local full run was stopped incomplete. Private verifier components pass33 offline tests but remain incomplete and unapplied.
