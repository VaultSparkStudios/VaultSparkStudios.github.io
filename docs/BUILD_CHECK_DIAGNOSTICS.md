# Build Check Diagnostics

Generated: 2026-12-08T02:37:53.502Z
Receipt: `4e3c1e750be4260e24dca309` · coverage 565/565 from step 1

Latest: **565/565** passed · failed 0 · total 2993.4s
Concentration: **29.5%** in step 560 · ratchet clear (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 560 | 883.5s | 0 | `node --test --test-concurrency=1 tests/provider-journey-credential.unit.spec.mjs tests/production-postflight.unit.spec.mjs tests/content-baseline.unit.spec.mjs tests/checkout-renewal-disclosure.unit.spec.mjs tests/desk-publication-boundary.unit.spec.mjs` |
| 132 | 603.6s | 0 | `node --test --test-concurrency=1 tests/provision-desk-turnstile.unit.spec.js tests/desk-signup-route.unit.spec.js tests/desk-confirmation-email.unit.spec.js tests/deploy-desk-dispatch.unit.spec.js tests/founder-presence-absent.unit.spec.js tests/worker.unit.spec.js tests/public-form-rate-limit.unit.spec.js tests/obelisk-auth.unit.spec.js tests/tt-report-only.unit.spec.js tests/resync-derived.unit.spec.js tests/local-preview.unit.spec.js tests/studio-pulse.unit.spec.js tests/desk-wire.unit.spec.js tests/desk-comments.unit.spec.js tests/consent-analytics.unit.spec.js tests/theme-toggle.unit.spec.js tests/nav-toggle.unit.spec.js tests/csrf-token.unit.spec.js tests/turnstile.unit.spec.js tests/after-paint.unit.spec.js tests/page-feedback-payload.unit.spec.js tests/desk-presence.unit.spec.js tests/public-contract-libs.unit.spec.js tests/shell-assets.unit.spec.js tests/s368-wave0-security.unit.spec.mjs tests/s368-noai-scope.unit.spec.mjs tests/s368-agent-action-scope.unit.spec.mjs tests/membership-tiers.unit.spec.mjs tests/s368-membership-checkout.unit.spec.mjs tests/portal-logic.unit.spec.mjs tests/s368-ask-vault.unit.spec.mjs tests/css-transport.unit.spec.mjs tests/recent-ships.unit.spec.js tests/local-audit-adapters.unit.spec.mjs tests/browser-collection.unit.spec.mjs tests/rank-report-integrity.unit.spec.mjs tests/theme-capture-receipt.unit.spec.mjs tests/oracle-context.unit.spec.mjs` |
| 3 | 277.6s | 0 | `node --test --test-concurrency=1 tests/served-binary-parity.unit.spec.mjs tests/operational-admission.unit.spec.mjs tests/moderation-admission.unit.spec.mjs tests/public-rest-canary.unit.spec.mjs tests/metadata-backfill.unit.spec.mjs tests/heartbeat-snapshot.unit.spec.mjs tests/rollback-archive.unit.spec.mjs tests/diagnostic-help.unit.spec.mjs tests/writeback-history.unit.spec.mjs tests/git-capture-capacity.unit.spec.mjs` |
| 1 | 201.5s | 0 | `node --test --test-concurrency=1 tests/ledger-rotation.unit.spec.mjs tests/staging-archive.unit.spec.mjs tests/offline-recovery.unit.spec.mjs tests/offline-navigation.unit.spec.mjs tests/deploy-parity.unit.spec.mjs tests/news-article-css.unit.spec.mjs tests/news-kicker-clearance.unit.spec.mjs tests/page-sigil-scroll.unit.spec.mjs tests/website-supabase-probe-credential.unit.spec.mjs tests/served-parity.unit.spec.mjs tests/account-data.unit.spec.mjs tests/account-data-browser.unit.spec.mjs tests/contact-report.unit.spec.mjs tests/edge-ai-rate-limit.unit.spec.mjs tests/edge-remote-imports.unit.spec.mjs tests/public-mcp.unit.spec.mjs tests/account-kit-marketing.unit.spec.mjs tests/ignis-index-cache.unit.spec.mjs tests/account-data-transport.unit.spec.mjs tests/project-waitlist.unit.spec.mjs tests/project-waitlist-browser.unit.spec.mjs tests/inline-style-transaction.unit.spec.mjs tests/account-data-media.unit.spec.mjs tests/press-palette.unit.spec.mjs tests/availability-surfaces.unit.spec.mjs tests/active-availability.unit.spec.mjs` |
| 555 | 135.5s | 0 | `node --test --test-concurrency=1 tests/desk-email-art.unit.spec.mjs tests/desk-workers-ai.unit.spec.mjs tests/desk-workers-ai-author.unit.spec.mjs tests/retained-content-overlay.unit.spec.mjs tests/news-source-budget.unit.spec.mjs` |
| 173 | 98.3s | 0 | `node scripts/check-proof-surface.mjs` |
| 7 | 70.5s | 0 | `node --test --test-concurrency=1 tests/deployment-admission.unit.spec.mjs` |
| 2 | 57.6s | 0 | `node --test --test-concurrency=1 tests/pathways-footer-roundtrip.unit.spec.mjs tests/news-footer-roundtrip.unit.spec.mjs tests/served-accessibility-audit.unit.spec.mjs tests/vault-cta-session.unit.spec.mjs tests/games-catalog-titles-browser.unit.spec.mjs tests/registry-style-roundtrip.unit.spec.mjs tests/publisher-cas-contract.unit.spec.mjs` |
| 6 | 54.7s | 0 | `node --test --test-concurrency=1 tests/investor-access.unit.spec.mjs tests/member-access-experience.unit.spec.mjs tests/audience-auth-recovery.unit.spec.mjs tests/session-lock-rotation.unit.spec.mjs` |
| 292 | 34.5s | 0 | `node scripts/check-evidence-check-reachability.mjs` |

## Failures

- None.
