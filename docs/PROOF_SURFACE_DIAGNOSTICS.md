# Proof Surface Diagnostics

Generated: 2026-12-11T10:51:17.980Z
Receipt: `9fcc1e50fdbdd3c74f44aafc` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 62.4s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 6.7s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 37 | blocking | 1.9s | 0 | `node scripts/build-news-desk.mjs --check` |
| 78 | blocking | 1.7s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 49 | blocking | 1.7s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 65 | blocking | 1.6s | 0 | `node scripts/check-content-coherence.mjs` |
| 13 | blocking | 1.4s | 0 | `node scripts/build-og-coverage.mjs --check` |
| 18 | blocking | 1.4s | 0 | `node scripts/check-videogame-schema.mjs` |
| 87 | blocking | 1.4s | 0 | `node scripts/check-receipt-ordering.mjs --self-test` |
| 38 | blocking | 1.3s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 82 | blocking | 1.3s | 0 | `node scripts/build-route-consolidation.mjs --check` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
