# Build Check Diagnostics

Generated: 2026-12-07T23:15:52.902Z
Receipt: `075513205f40d8d411a330b2` · coverage 173/565 from step 1

Latest: **172/173** passed · failed 1 · total 1334.7s
Concentration: **27.8%** in step 132 · ratchet clear (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 132 | 371.2s | 0 | `node --test --test-concurrency=1 tests/provision-desk-turnstile.unit.spec.js tests/desk-signup-route.unit.spec.js tests/desk-confirmation-email.unit.spec.js tests/deploy-desk-dispatch.unit.spec.js tests/founder-presence-absent.unit.spec.js tests/worker.unit.spec.js tests/public-form-rate-limit.unit.spec.js tests/obelisk-auth.unit.spec.js tests/tt-report-only.unit.spec.js tests/resync-derived.unit.spec.js tests/local-preview.unit.spec.js tests/studio-pulse.unit.spec.js tests/desk-wire.unit.spec.js tests/desk-comments.unit.spec.js tests/consent-analytics.unit.spec.js tests/theme-toggle.unit.spec.js tests/nav-toggle.unit.spec.js tests/csrf-token.unit.spec.js tests/turnstile.unit.spec.js tests/after-paint.unit.spec.js tests/page-feedback-payload.unit.spec.js tests/desk-presence.unit.spec.js tests/public-contract-libs.unit.spec.js tests/shell-assets.unit.spec.js tests/s368-wave0-security.unit.spec.mjs tests/s368-noai-scope.unit.spec.mjs tests/s368-agent-action-scope.unit.spec.mjs tests/membership-tiers.unit.spec.mjs tests/s368-membership-checkout.unit.spec.mjs tests/portal-logic.unit.spec.mjs tests/s368-ask-vault.unit.spec.mjs tests/css-transport.unit.spec.mjs tests/recent-ships.unit.spec.js tests/local-audit-adapters.unit.spec.mjs tests/browser-collection.unit.spec.mjs tests/rank-report-integrity.unit.spec.mjs tests/theme-capture-receipt.unit.spec.mjs tests/oracle-context.unit.spec.mjs` |
| 1 | 283.5s | 0 | `node --test --test-concurrency=1 tests/ledger-rotation.unit.spec.mjs tests/staging-archive.unit.spec.mjs tests/offline-recovery.unit.spec.mjs tests/offline-navigation.unit.spec.mjs tests/deploy-parity.unit.spec.mjs tests/news-article-css.unit.spec.mjs tests/news-kicker-clearance.unit.spec.mjs tests/page-sigil-scroll.unit.spec.mjs tests/website-supabase-probe-credential.unit.spec.mjs tests/served-parity.unit.spec.mjs tests/account-data.unit.spec.mjs tests/account-data-browser.unit.spec.mjs tests/contact-report.unit.spec.mjs tests/edge-ai-rate-limit.unit.spec.mjs tests/edge-remote-imports.unit.spec.mjs tests/public-mcp.unit.spec.mjs tests/account-kit-marketing.unit.spec.mjs tests/ignis-index-cache.unit.spec.mjs tests/account-data-transport.unit.spec.mjs tests/project-waitlist.unit.spec.mjs tests/project-waitlist-browser.unit.spec.mjs tests/inline-style-transaction.unit.spec.mjs tests/account-data-media.unit.spec.mjs tests/press-palette.unit.spec.mjs tests/availability-surfaces.unit.spec.mjs tests/active-availability.unit.spec.mjs` |
| 3 | 222.0s | 0 | `node --test --test-concurrency=1 tests/served-binary-parity.unit.spec.mjs tests/operational-admission.unit.spec.mjs tests/moderation-admission.unit.spec.mjs tests/public-rest-canary.unit.spec.mjs tests/metadata-backfill.unit.spec.mjs tests/heartbeat-snapshot.unit.spec.mjs tests/rollback-archive.unit.spec.mjs tests/diagnostic-help.unit.spec.mjs tests/writeback-history.unit.spec.mjs tests/git-capture-capacity.unit.spec.mjs` |
| 7 | 80.3s | 0 | `node --test --test-concurrency=1 tests/deployment-admission.unit.spec.mjs` |
| 173 | 79.1s | 1 | `node scripts/check-proof-surface.mjs` |
| 6 | 45.8s | 0 | `node --test --test-concurrency=1 tests/investor-access.unit.spec.mjs tests/member-access-experience.unit.spec.mjs tests/audience-auth-recovery.unit.spec.mjs tests/session-lock-rotation.unit.spec.mjs` |
| 2 | 29.7s | 0 | `node --test --test-concurrency=1 tests/pathways-footer-roundtrip.unit.spec.mjs tests/news-footer-roundtrip.unit.spec.mjs tests/served-accessibility-audit.unit.spec.mjs tests/vault-cta-session.unit.spec.mjs tests/games-catalog-titles-browser.unit.spec.mjs tests/registry-style-roundtrip.unit.spec.mjs tests/publisher-cas-contract.unit.spec.mjs` |
| 5 | 25.9s | 0 | `node --test --test-concurrency=1 tests/member-registration-completion.unit.spec.mjs tests/open-member-enrollment.unit.spec.mjs` |
| 82 | 22.3s | 0 | `node scripts/smoke-startup-scripts.mjs` |
| 127 | 18.8s | 0 | `node scripts/check-orphan-assets.mjs --strict` |

## Failures

- Step 173: `node scripts/check-proof-surface.mjs` exited 1
