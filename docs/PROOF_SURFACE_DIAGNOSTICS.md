# Proof Surface Diagnostics

Generated: 2026-12-17T23:09:24.483Z
Receipt: `590e962658bfaf724845cd2f` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 51.1s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 38 | blocking | 3.7s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 88 | blocking | 3.5s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 78 | blocking | 2.9s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 37 | blocking | 2.5s | 0 | `node scripts/build-news-desk.mjs --check` |
| 11 | blocking | 2.2s | 0 | `node scripts/check-og-images.mjs` |
| 65 | blocking | 1.9s | 0 | `node scripts/check-content-coherence.mjs` |
| 49 | blocking | 1.6s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 22 | blocking | 1.2s | 0 | `node scripts/check-schema-coverage.mjs` |
| 42 | blocking | 1.1s | 0 | `node scripts/check-intelligence-hydration.mjs` |
| 87 | blocking | 1.1s | 0 | `node scripts/check-receipt-ordering.mjs --self-test` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
