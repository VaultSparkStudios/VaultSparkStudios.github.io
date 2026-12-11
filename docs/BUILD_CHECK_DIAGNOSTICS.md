# Build Check Diagnostics

Generated: 2026-12-10T08:18:13.587Z
Receipt: `3e4d9f0f38b8d668353dd6d1` · coverage 6/566 from step 561

Latest: **6/6** passed · failed 0 · total 939.5s
Concentration: **93.0%** in step 561 · ratchet BREACHED (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 561 | 873.8s | 0 | `node --test --test-concurrency=1 tests/provider-journey-credential.unit.spec.mjs tests/production-postflight.unit.spec.mjs tests/content-baseline.unit.spec.mjs tests/checkout-renewal-disclosure.unit.spec.mjs tests/desk-publication-boundary.unit.spec.mjs` |
| 566 | 60.3s | 0 | `node --test --test-concurrency=1 tests/account-chip-layout.unit.spec.mjs` |
| 562 | 1.7s | 0 | `node scripts/test/safe-inline-json.mjs` |
| 563 | 1.7s | 0 | `node scripts/test/served-surface-boundary.mjs` |
| 565 | 1.2s | 0 | `node scripts/build-project-waitlists.mjs --check` |
| 564 | 0.8s | 0 | `node scripts/test/age-screen.mjs` |

## Failures

- None.
