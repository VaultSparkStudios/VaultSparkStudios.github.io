# Proof Surface Diagnostics

Generated: 2026-12-01T21:28:30.874Z
Receipt: `8b991eb9000f291da1f16536` · coverage 109/109

Latest: **109/109** passed · blocking 92/92 · advisory findings 0/17 · total 32.3s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 88 | blocking | 3.6s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 78 | blocking | 1.3s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 37 | blocking | 1.2s | 0 | `node scripts/build-news-desk.mjs --check` |
| 38 | blocking | 1.0s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 90 | blocking | 0.9s | 0 | `node scripts/check-visual-qa-retention.mjs --check` |
| 49 | blocking | 0.9s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 65 | blocking | 0.8s | 0 | `node scripts/check-content-coherence.mjs` |
| 92 | blocking | 0.7s | 0 | `node scripts/generate-sitemap.mjs --check` |
| 106 | advisory | 0.6s | 0 | `node scripts/generate-build-sha.mjs --check` |
| 22 | blocking | 0.6s | 0 | `node scripts/check-schema-coverage.mjs` |

## Failures

- None.
