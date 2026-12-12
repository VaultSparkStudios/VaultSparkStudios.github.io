# Build Check Diagnostics

Generated: 2026-12-12T03:20:19.629Z
Receipt: `948a7976a064efad5673d2ec` · coverage 147/566 from step 420

Latest: **147/147** passed · failed 0 · total 375.8s
Concentration: **21.9%** in step 561 · ratchet clear (>30% and ≥45s)

## Slowest Steps

| Step | Duration | Status | Command |
|---:|---:|---:|---|
| 561 | 82.4s | 0 | `node --test --test-concurrency=1 tests/provider-journey-credential.unit.spec.mjs tests/production-postflight.unit.spec.mjs tests/content-baseline.unit.spec.mjs tests/checkout-renewal-disclosure.unit.spec.mjs tests/desk-publication-boundary.unit.spec.mjs` |
| 437 | 42.1s | 0 | `node scripts/check-build-gate-reachability.mjs` |
| 556 | 34.4s | 0 | `node --test --test-concurrency=1 tests/desk-email-art.unit.spec.mjs tests/desk-workers-ai.unit.spec.mjs tests/desk-workers-ai-author.unit.spec.mjs tests/retained-content-overlay.unit.spec.mjs tests/news-source-budget.unit.spec.mjs` |
| 526 | 22.1s | 0 | `node scripts/ingest-news-art.mjs --self-test` |
| 566 | 20.4s | 0 | `node --test --test-concurrency=1 tests/account-chip-layout.unit.spec.mjs` |
| 423 | 18.9s | 0 | `node scripts/check-postbuild-ordering.mjs --self-test` |
| 557 | 14.2s | 0 | `node --test --test-concurrency=1 tests/visual-capture-source.unit.spec.mjs tests/theme-scroll-tiles.unit.spec.mjs tests/vault-pulse.unit.spec.mjs` |
| 421 | 11.7s | 0 | `node scripts/check-workflow-git-depth.mjs --check` |
| 447 | 9.9s | 0 | `node scripts/check-site-integrity.mjs` |
| 432 | 8.2s | 0 | `node scripts/check-windows-hide.mjs` |

## Failures

- None.
