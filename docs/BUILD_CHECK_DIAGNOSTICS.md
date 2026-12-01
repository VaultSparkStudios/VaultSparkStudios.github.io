# Build Check Diagnostics

Generated: 2026-12-01T21:35:59.965Z
Receipt: `b0904720d5825e754b60307e` · coverage 433/565 from step 133

Latest: **433/433** passed · failed 0 · total 585.8s
Concentration: **33.0%** in step 560 · ratchet BREACHED (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 560 | 193.2s | 0 | `node --test --test-concurrency=1 tests/provider-journey-credential.unit.spec.mjs tests/production-postflight.unit.spec.mjs tests/content-baseline.unit.spec.mjs tests/checkout-renewal-disclosure.unit.spec.mjs tests/desk-publication-boundary.unit.spec.mjs` |
| 149 | 88.7s | 0 | `node scripts/csp-audit.mjs` |
| 555 | 45.3s | 0 | `node --test --test-concurrency=1 tests/desk-email-art.unit.spec.mjs` |
| 173 | 32.6s | 0 | `node scripts/check-proof-surface.mjs` |
| 565 | 25.7s | 0 | `node --test --test-concurrency=1 tests/account-chip-layout.unit.spec.mjs` |
| 525 | 17.1s | 0 | `node scripts/ingest-news-art.mjs --self-test` |
| 556 | 12.0s | 0 | `node --test --test-concurrency=1 tests/visual-capture-source.unit.spec.mjs tests/theme-scroll-tiles.unit.spec.mjs tests/vault-pulse.unit.spec.mjs` |
| 292 | 9.4s | 0 | `node scripts/check-evidence-check-reachability.mjs` |
| 333 | 9.0s | 0 | `node scripts/check-audit-staleness.mjs --self-test` |
| 422 | 5.4s | 0 | `node scripts/check-postbuild-ordering.mjs --self-test` |

## Failures

- None.
