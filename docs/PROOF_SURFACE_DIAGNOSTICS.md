# Proof Surface Diagnostics

Generated: 2026-12-18T23:11:23.232Z
Receipt: `15352e95d40606f1296bdd1e` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 46.6s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 4.6s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 38 | blocking | 2.4s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 78 | blocking | 2.2s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 37 | blocking | 2.1s | 0 | `node scripts/build-news-desk.mjs --check` |
| 49 | blocking | 1.7s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 65 | blocking | 1.6s | 0 | `node scripts/check-content-coherence.mjs` |
| 22 | blocking | 1.0s | 0 | `node scripts/check-schema-coverage.mjs` |
| 20 | blocking | 0.9s | 0 | `node scripts/enrich-projects-schema.mjs --check` |
| 46 | blocking | 0.9s | 0 | `node scripts/derive-game-nav.mjs --check` |
| 35 | blocking | 0.9s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
