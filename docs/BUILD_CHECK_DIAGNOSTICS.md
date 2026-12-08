# Build Check Diagnostics

Generated: 2026-12-08T12:39:52.290Z
Receipt: `d78ba6d58b953b5d756d8d26` · coverage 27/565 from step 1

Latest: **26/27** passed · failed 1 · total 915.2s
Concentration: **44.5%** in step 1 · ratchet BREACHED (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 1 | 407.2s | 0 | `node --test --test-concurrency=1 tests/ledger-rotation.unit.spec.mjs tests/staging-archive.unit.spec.mjs tests/offline-recovery.unit.spec.mjs tests/offline-navigation.unit.spec.mjs tests/deploy-parity.unit.spec.mjs tests/news-article-css.unit.spec.mjs tests/news-kicker-clearance.unit.spec.mjs tests/page-sigil-scroll.unit.spec.mjs tests/website-supabase-probe-credential.unit.spec.mjs tests/served-parity.unit.spec.mjs tests/account-data.unit.spec.mjs tests/account-data-browser.unit.spec.mjs tests/contact-report.unit.spec.mjs tests/edge-ai-rate-limit.unit.spec.mjs tests/eternal-inference-boundary.unit.spec.mjs tests/edge-remote-imports.unit.spec.mjs tests/public-mcp.unit.spec.mjs tests/account-kit-marketing.unit.spec.mjs tests/ignis-index-cache.unit.spec.mjs tests/account-data-transport.unit.spec.mjs tests/project-waitlist.unit.spec.mjs tests/project-waitlist-browser.unit.spec.mjs tests/inline-style-transaction.unit.spec.mjs tests/account-data-media.unit.spec.mjs tests/press-palette.unit.spec.mjs tests/availability-surfaces.unit.spec.mjs tests/active-availability.unit.spec.mjs` |
| 3 | 308.0s | 0 | `node --test --test-concurrency=1 tests/served-binary-parity.unit.spec.mjs tests/operational-admission.unit.spec.mjs tests/moderation-admission.unit.spec.mjs tests/public-rest-canary.unit.spec.mjs tests/metadata-backfill.unit.spec.mjs tests/heartbeat-snapshot.unit.spec.mjs tests/rollback-archive.unit.spec.mjs tests/diagnostic-help.unit.spec.mjs tests/writeback-history.unit.spec.mjs tests/git-capture-capacity.unit.spec.mjs` |
| 7 | 66.2s | 0 | `node --test --test-concurrency=1 tests/deployment-admission.unit.spec.mjs` |
| 6 | 48.5s | 0 | `node --test --test-concurrency=1 tests/investor-access.unit.spec.mjs tests/member-access-experience.unit.spec.mjs tests/audience-auth-recovery.unit.spec.mjs tests/session-lock-rotation.unit.spec.mjs` |
| 2 | 33.3s | 0 | `node --test --test-concurrency=1 tests/pathways-footer-roundtrip.unit.spec.mjs tests/news-footer-roundtrip.unit.spec.mjs tests/served-accessibility-audit.unit.spec.mjs tests/vault-cta-session.unit.spec.mjs tests/games-catalog-titles-browser.unit.spec.mjs tests/registry-style-roundtrip.unit.spec.mjs tests/publisher-cas-contract.unit.spec.mjs` |
| 5 | 29.7s | 0 | `node --test --test-concurrency=1 tests/member-registration-completion.unit.spec.mjs tests/open-member-enrollment.unit.spec.mjs` |
| 14 | 7.0s | 0 | `node --test --test-concurrency=1 tests/s371-release-maintenance.unit.spec.mjs tests/s372-redirect-chains.unit.spec.mjs tests/s373-guards.unit.spec.mjs tests/s373-pages-redirects.unit.spec.mjs` |
| 4 | 6.4s | 0 | `node --test --test-concurrency=1 tests/og-template-fit.unit.spec.mjs tests/contact-share-draft.unit.spec.mjs` |
| 12 | 1.1s | 0 | `node --test --test-concurrency=1 tests/tt-storage.unit.spec.mjs` |
| 18 | 0.9s | 0 | `node scripts/desk-art-autopilot.mjs --self-test` |

## Failures

- Step 27: `node scripts/check-startup-context-budget.mjs` exited 1
