# Build Check Diagnostics

Generated: 2026-12-17T20:49:20.912Z
Receipt: `ec864ff10ddd9dcf050e25bd` · coverage 2/569 from step 1

Latest: **1/2** passed · failed 1 · total 395.6s
Concentration: **90.3%** in step 1 · ratchet BREACHED (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 1 | 357.3s | 0 | `node --test --test-concurrency=1 tests/staging-isolated-data.unit.spec.mjs tests/desk-report.unit.spec.mjs tests/staging-immutable.unit.spec.mjs tests/account-chip-authority.unit.spec.mjs tests/free-search-answers.unit.spec.mjs tests/portal-plan-state.unit.spec.mjs tests/portal-account-menu.unit.spec.mjs tests/free-plan-inference.unit.spec.mjs tests/membership-local-guide.unit.spec.mjs tests/ledger-rotation.unit.spec.mjs tests/staging-archive.unit.spec.mjs tests/offline-recovery.unit.spec.mjs tests/offline-navigation.unit.spec.mjs tests/deploy-parity.unit.spec.mjs tests/news-article-css.unit.spec.mjs tests/news-kicker-clearance.unit.spec.mjs tests/page-sigil-scroll.unit.spec.mjs tests/website-supabase-probe-credential.unit.spec.mjs tests/served-parity.unit.spec.mjs tests/account-data.unit.spec.mjs tests/account-data-browser.unit.spec.mjs tests/contact-report.unit.spec.mjs tests/edge-ai-rate-limit.unit.spec.mjs tests/eternal-inference-boundary.unit.spec.mjs tests/edge-remote-imports.unit.spec.mjs tests/public-mcp.unit.spec.mjs tests/account-kit-marketing.unit.spec.mjs tests/ignis-index-cache.unit.spec.mjs tests/account-data-transport.unit.spec.mjs tests/project-waitlist.unit.spec.mjs tests/project-waitlist-browser.unit.spec.mjs tests/inline-style-transaction.unit.spec.mjs tests/account-data-media.unit.spec.mjs tests/press-palette.unit.spec.mjs tests/availability-surfaces.unit.spec.mjs tests/active-availability.unit.spec.mjs tests/current-production-projection.unit.spec.mjs tests/current-production-result.unit.spec.mjs tests/current-stage-admission.unit.spec.mjs tests/current-stage-archive-owner.unit.spec.mjs tests/current-stage-install.unit.spec.mjs tests/current-stage-native-contract.unit.spec.mjs tests/current-stage-native-controls.unit.spec.mjs tests/current-stage-native-observer.unit.spec.mjs tests/current-stage-native-production.unit.spec.mjs tests/current-stage-manual-bridge.unit.spec.mjs tests/staging-archive-retention.unit.spec.mjs` |
| 2 | 38.3s | 1 | `node --test --test-concurrency=1 tests/pathways-footer-roundtrip.unit.spec.mjs tests/news-footer-roundtrip.unit.spec.mjs tests/desk-picture-refs.unit.spec.mjs tests/signin-readiness.unit.spec.mjs tests/served-accessibility-audit.unit.spec.mjs tests/vault-cta-session.unit.spec.mjs tests/games-catalog-titles-browser.unit.spec.mjs tests/registry-style-roundtrip.unit.spec.mjs tests/publisher-cas-contract.unit.spec.mjs` |

## Failures

- Step 2: `node --test --test-concurrency=1 tests/pathways-footer-roundtrip.unit.spec.mjs tests/news-footer-roundtrip.unit.spec.mjs tests/desk-picture-refs.unit.spec.mjs tests/signin-readiness.unit.spec.mjs tests/served-accessibility-audit.unit.spec.mjs tests/vault-cta-session.unit.spec.mjs tests/games-catalog-titles-browser.unit.spec.mjs tests/registry-style-roundtrip.unit.spec.mjs tests/publisher-cas-contract.unit.spec.mjs` exited 1
