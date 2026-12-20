# Proof Surface Diagnostics

Generated: 2026-12-20T08:41:47.035Z
Receipt: `44496e19afd7035b2a5e1bcf` · coverage 71/109

Latest: **70/71** passed · blocking 70/71 · advisory findings 0/0 · total 27.5s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 38 | blocking | 4.1s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 37 | blocking | 3.4s | 0 | `node scripts/build-news-desk.mjs --check` |
| 65 | blocking | 1.9s | 0 | `node scripts/check-content-coherence.mjs` |
| 49 | blocking | 1.8s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 22 | blocking | 1.4s | 0 | `node scripts/check-schema-coverage.mjs` |
| 46 | blocking | 1.4s | 0 | `node scripts/derive-game-nav.mjs --check` |
| 11 | blocking | 1.3s | 0 | `node scripts/check-og-images.mjs` |
| 35 | blocking | 1.1s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |
| 36 | blocking | 0.7s | 0 | `node scripts/build-news-desk.mjs --self-test` |
| 14 | blocking | 0.5s | 0 | `node scripts/build-og-cards.mjs --self-test` |

## Failures

- Step 71 [blocking]: `node scripts/check-project-status-coherence.mjs` exited 1 — self/contract
