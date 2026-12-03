# Proof Surface Diagnostics

Generated: 2026-12-03T08:52:30.840Z
Receipt: `c115e0b218f0c992e268bbd4` · coverage 109/109

Latest: **109/109** passed · blocking 92/92 · advisory findings 0/17 · total 37.4s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 37 | blocking | 1.5s | 0 | `node scripts/build-news-desk.mjs --check` |
| 78 | blocking | 1.5s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 88 | blocking | 1.4s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 49 | blocking | 1.3s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 65 | blocking | 1.2s | 0 | `node scripts/check-content-coherence.mjs` |
| 38 | blocking | 1.2s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 90 | blocking | 1.2s | 0 | `node scripts/check-visual-qa-retention.mjs --check` |
| 22 | blocking | 1.0s | 0 | `node scripts/check-schema-coverage.mjs` |
| 92 | blocking | 0.7s | 0 | `node scripts/generate-sitemap.mjs --check` |
| 35 | blocking | 0.7s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |

## Failures

- None.
