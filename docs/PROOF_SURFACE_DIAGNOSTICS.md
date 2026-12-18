# Proof Surface Diagnostics

Generated: 2026-12-18T00:32:24.199Z
Receipt: `d3e117e3daa6e1c0d10ce1b8` · coverage 109/109

Latest: **108/109** passed · blocking 92/92 · advisory findings 1/17 · total 56.1s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 4.2s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 38 | blocking | 3.6s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 49 | blocking | 2.5s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 37 | blocking | 2.2s | 0 | `node scripts/build-news-desk.mjs --check` |
| 78 | blocking | 1.9s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 65 | blocking | 1.8s | 0 | `node scripts/check-content-coherence.mjs` |
| 90 | blocking | 1.5s | 0 | `node scripts/check-visual-qa-retention.mjs --check` |
| 101 | advisory | 1.1s | 0 | `node scripts/build-cta-state.mjs --check` |
| 22 | blocking | 1.0s | 0 | `node scripts/check-schema-coverage.mjs` |
| 92 | blocking | 0.9s | 0 | `node scripts/generate-sitemap.mjs --check` |

## Failures

- Step 96 [advisory]: `node scripts/check-public-note-freshness.mjs` exited 1 — self/freshness
