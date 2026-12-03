# Proof Surface Diagnostics

Generated: 2026-12-03T08:18:01.702Z
Receipt: `c5095828f9b91bef7163620f` · coverage 109/109

Latest: **109/109** passed · blocking 92/92 · advisory findings 0/17 · total 35.6s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 78 | blocking | 1.5s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 37 | blocking | 1.4s | 0 | `node scripts/build-news-desk.mjs --check` |
| 88 | blocking | 1.2s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 49 | blocking | 1.2s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 38 | blocking | 1.1s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 65 | blocking | 1.0s | 0 | `node scripts/check-content-coherence.mjs` |
| 90 | blocking | 1.0s | 0 | `node scripts/check-visual-qa-retention.mjs --check` |
| 22 | blocking | 0.8s | 0 | `node scripts/check-schema-coverage.mjs` |
| 46 | blocking | 0.7s | 0 | `node scripts/derive-game-nav.mjs --check` |
| 35 | blocking | 0.7s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |

## Failures

- None.
