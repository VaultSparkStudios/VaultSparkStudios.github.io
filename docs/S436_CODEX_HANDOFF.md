# Session 436 handoff

State on December 24, 03:40 UTC: four audit items are committed locally (`f3aa05fac2`, merged with remote data in `182d644234`) and tested. Nothing is pushed yet. The audit is `docs/AUDIT_2026-12-24.json`; the order of work is `docs/IMPLEMENT_PLAN.md`.

## Tested on the candidate

- Build: `npm run build` exit 0.
- Unit suite: 0 failures (1,470, 109 and 367 tests in its three groups; 5 skipped and 1 known to-do).
- Build checks: 574 of 578 pass. The four that fail are the screenshot and phone receipts, which are recaptured on the final candidate.
- Whole browser suite on the local preview: 792 passed, 47 skipped, 0 failed. The 31 new and repaired tests all ran.
- Independent review: project cards pass; Haiku 5.5 pass; feedback button four faults, all fixed, second round pass; spelling two faults, one fixed in full and one left in part (search page list).

## What each item does

1. Project voice card tests run everywhere (they were skipped on hosted runs). The card no longer shows a status it was not given.
2. The feedback button steps aside when it would cover a link, button or field, and returns afterwards.
3. American spelling in page sources, standing pages, the Desk author and the pages generated from them: 558 findings down to 135, of which 124 are published story text left on purpose.
4. Claude Haiku 5.5 in Ask IGNIS and the Studio Hub. The migration `supabase/migrations/20261224010000_ignis_haiku_5_5_price.sql` is not applied to any database.
5. Thirty-six owed Ark threads answered and their states recorded. The Haiku 5.5 thread gets its reply once the change is on main.

## Next

- Seal the candidate, capture and review screenshots, tag, run hosted checks, deploy to staging, then release public content to production and merge to main.
- A production content release carries pages, feeds and fingerprinted scripts. It does not carry the feedback button script, the Studio Hub, the Ask IGNIS function or the membership page; those wait for an application release.
- Session lock copy: `.cache/s436/session-lock.copy`. Release scripts: `.cache/s436/rel/`.

## Waiting for the Studio Owner

- Verify the staging test account's email and do one production sign-in, so application code can be promoted.
- Approve applying the Haiku 5.5 meter migration to the production database, then deploying the Ask IGNIS function. Apply the migration first: without it the meter prices Haiku 5.5 calls at the default rate and daily caps trip early.
- Removing 14 bundled desk-art copies and three leftover checkouts, and turning the desk-art task back on.
- Seven British spellings on the legal pages (terms, privacy, cookies, DMCA, subscription terms).

## Follow-up tasks from the review (optional)

- Feedback button: clear its timer inside the animation-frame callback, so continuous scrolling runs one placement pass per cycle and not two.
- Feedback button: return focus to the button after a keyboard user saves an answer.
- Feedback button tests: assert that a sampled point lies inside the button's resting place at each phone size.
- Project card tests: compare the first sentence of a reading, not its first four words.
- Search page list, one investor message and the contact share image still use British spelling; change them with application code.
