# Proof Surface Diagnostics

Generated: 2026-12-24T06:17:32.396Z
Receipt: `7a32df63e48fe72fc8ba0289` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 39.6s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 7.4s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 78 | blocking | 3.9s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 38 | blocking | 3.1s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 37 | blocking | 2.6s | 0 | `node scripts/build-news-desk.mjs --check` |
| 49 | blocking | 2.1s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 65 | blocking | 1.8s | 0 | `node scripts/check-content-coherence.mjs` |
| 22 | blocking | 1.6s | 0 | `node scripts/check-schema-coverage.mjs` |
| 46 | blocking | 1.0s | 0 | `node scripts/derive-game-nav.mjs --check` |
| 35 | blocking | 1.0s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |
| 11 | blocking | 0.9s | 0 | `node scripts/check-og-images.mjs` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
