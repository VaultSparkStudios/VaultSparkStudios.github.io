# Proof Surface Diagnostics

Generated: 2026-12-07T23:15:52.750Z
Receipt: `9abda102373eecfccac9583e` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 78.7s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 10.5s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 49 | blocking | 3.1s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 78 | blocking | 3.0s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 87 | blocking | 2.7s | 0 | `node scripts/check-receipt-ordering.mjs --self-test` |
| 24 | blocking | 2.5s | 0 | `node scripts/check-game-playability-coherence.mjs` |
| 65 | blocking | 2.4s | 0 | `node scripts/check-content-coherence.mjs` |
| 22 | blocking | 2.2s | 0 | `node scripts/check-schema-coverage.mjs` |
| 38 | blocking | 2.0s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 37 | blocking | 1.9s | 0 | `node scripts/build-news-desk.mjs --check` |
| 35 | blocking | 1.7s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
