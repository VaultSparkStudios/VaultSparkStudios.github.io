# Proof Surface Diagnostics

Generated: 2026-12-24T02:25:18.906Z
Receipt: `b185d2c4942158e66e6201ae` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 39.0s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 78 | blocking | 5.0s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 88 | blocking | 4.4s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 38 | blocking | 3.9s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 65 | blocking | 2.8s | 0 | `node scripts/check-content-coherence.mjs` |
| 49 | blocking | 2.0s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 37 | blocking | 1.9s | 0 | `node scripts/build-news-desk.mjs --check` |
| 22 | blocking | 1.4s | 0 | `node scripts/check-schema-coverage.mjs` |
| 35 | blocking | 1.1s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |
| 11 | blocking | 1.0s | 0 | `node scripts/check-og-images.mjs` |
| 46 | blocking | 1.0s | 0 | `node scripts/derive-game-nav.mjs --check` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
