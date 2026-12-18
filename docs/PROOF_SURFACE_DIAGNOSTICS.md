# Proof Surface Diagnostics

Generated: 2026-12-18T02:25:03.823Z
Receipt: `c23faa198f83324c54925cf6` · coverage 109/109

Latest: **108/109** passed · blocking 92/92 · advisory findings 1/17 · total 56.0s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 8.5s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 38 | blocking | 2.3s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 37 | blocking | 2.0s | 0 | `node scripts/build-news-desk.mjs --check` |
| 78 | blocking | 1.8s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 49 | blocking | 1.6s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 90 | blocking | 1.4s | 0 | `node scripts/check-visual-qa-retention.mjs --check` |
| 65 | blocking | 1.3s | 0 | `node scripts/check-content-coherence.mjs` |
| 92 | blocking | 1.2s | 0 | `node scripts/generate-sitemap.mjs --check` |
| 87 | blocking | 1.2s | 0 | `node scripts/check-receipt-ordering.mjs --self-test` |
| 22 | blocking | 0.9s | 0 | `node scripts/check-schema-coverage.mjs` |

## Failures

- Step 96 [advisory]: `node scripts/check-public-note-freshness.mjs` exited 1 — self/freshness
