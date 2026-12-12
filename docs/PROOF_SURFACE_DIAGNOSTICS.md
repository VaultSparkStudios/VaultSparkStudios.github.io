# Proof Surface Diagnostics

Generated: 2026-12-12T03:08:21.097Z
Receipt: `81c4c3a2fa03641984ea5c4f` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 25.5s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 2.1s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 78 | blocking | 2.1s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 37 | blocking | 2.1s | 0 | `node scripts/build-news-desk.mjs --check` |
| 38 | blocking | 1.9s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 65 | blocking | 1.2s | 0 | `node scripts/check-content-coherence.mjs` |
| 49 | blocking | 1.0s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 11 | blocking | 0.9s | 0 | `node scripts/check-og-images.mjs` |
| 22 | blocking | 0.9s | 0 | `node scripts/check-schema-coverage.mjs` |
| 46 | blocking | 0.8s | 0 | `node scripts/derive-game-nav.mjs --check` |
| 35 | blocking | 0.6s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
