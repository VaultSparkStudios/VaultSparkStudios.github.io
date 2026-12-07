# Build Check Diagnostics

Generated: 2026-12-07T07:50:23.859Z
Receipt: `cc830ec8b8907b7a2315f5a1` · coverage 393/565 from step 173

Latest: **393/393** passed · failed 0 · total 899.0s
Concentration: **45.6%** in step 560 · ratchet BREACHED (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 560 | 409.6s | 0 | `node --test --test-concurrency=1 tests/provider-journey-credential.unit.spec.mjs tests/production-postflight.unit.spec.mjs tests/content-baseline.unit.spec.mjs tests/checkout-renewal-disclosure.unit.spec.mjs tests/desk-publication-boundary.unit.spec.mjs` |
| 173 | 98.7s | 0 | `node scripts/check-proof-surface.mjs` |
| 555 | 81.8s | 0 | `node --test --test-concurrency=1 tests/desk-email-art.unit.spec.mjs` |
| 292 | 25.1s | 0 | `node scripts/check-evidence-check-reachability.mjs` |
| 565 | 18.9s | 0 | `node --test --test-concurrency=1 tests/account-chip-layout.unit.spec.mjs` |
| 525 | 15.3s | 0 | `node scripts/ingest-news-art.mjs --self-test` |
| 556 | 14.7s | 0 | `node --test --test-concurrency=1 tests/visual-capture-source.unit.spec.mjs tests/theme-scroll-tiles.unit.spec.mjs tests/vault-pulse.unit.spec.mjs` |
| 422 | 14.0s | 0 | `node scripts/check-postbuild-ordering.mjs --self-test` |
| 271 | 8.3s | 0 | `node scripts/preflight-content-lane.mjs --warn-only` |
| 554 | 5.9s | 0 | `node --test --test-concurrency=1 tests/oracle-stream.unit.spec.mjs` |

## Failures

- None.
