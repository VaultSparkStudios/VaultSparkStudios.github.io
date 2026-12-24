# Session 436 handoff

State on December 24, 01:50 UTC: four of six audit items are implemented locally and tested; none is committed yet. The audit is `docs/AUDIT_2026-12-24.json` and the order of work is `docs/IMPLEMENT_PLAN.md`.

## Done locally, not yet committed

1. Project voice card tests now run (21 pass, none skipped). The card no longer shows a status it was not given.
2. The feedback button steps aside when it would cover a link, button or field, and returns afterwards (7 browser tests pass).
3. American spelling in page sources, standing pages and the Desk author. Generated pages still need one `npm run build`. Legal pages and published story text were left alone on purpose.
4. Claude Haiku 5.5 in Ask IGNIS and the Studio Hub: new model name, price table and meter migration, replies read by block type, declined requests handled, thinking turned off for short replies (25 unit tests pass). The migration `supabase/migrations/20261224010000_ignis_haiku_5_5_price.sql` is not applied to any database.

## Done and sent

5. Thirty-six owed Ark threads answered and their states recorded. Fifteen stay open as accepted work, four wait for the Studio Owner, and the Haiku 5.5 thread gets its reply once the change is on main.

## Next

- Take the independent review findings, fix them, then run `npm run build` once and the unit, build and browser suites within the same UTC day.
- Rebase onto origin/main (it has moved), then release: staging first, then production public content from a tested tag. The staging test account still reports `email-unverified`, so application code (scripts, Hub, Ask IGNIS function, Worker) cannot be promoted this session.
- Session lock copy: `.cache/s436/session-lock.copy`. Release scripts: `.cache/s436/rel/`.

## Waiting for the Studio Owner

- Verify the staging test account's email and do one production sign-in, so application code can be promoted.
- Approve applying the Haiku 5.5 meter migration to the production database, then deploying the Ask IGNIS function.
- Removing 14 bundled desk-art copies and three leftover checkouts, and turning the desk-art task back on.
- Eight British spellings on the legal pages (terms, privacy, cookies, DMCA, subscription terms).
