# Proof Surface Diagnostics

Generated: 2026-12-07T23:40:22.058Z
Receipt: `214c657fb8e29aa6d08232cc` · coverage 90/109

Latest: **89/90** passed · blocking 89/90 · advisory findings 0/0 · total 139.3s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 78 | blocking | 20.2s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 88 | blocking | 15.2s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 90 | blocking | 6.8s | 1 | `node scripts/check-visual-qa-retention.mjs --check` |
| 37 | blocking | 5.2s | 0 | `node scripts/build-news-desk.mjs --check` |
| 65 | blocking | 4.7s | 0 | `node scripts/check-content-coherence.mjs` |
| 35 | blocking | 3.3s | 0 | `node scripts/inject-breadcrumb-jsonld.mjs --check` |
| 49 | blocking | 3.1s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 82 | blocking | 2.8s | 0 | `node scripts/build-route-consolidation.mjs --check` |
| 87 | blocking | 2.7s | 0 | `node scripts/check-receipt-ordering.mjs --self-test` |
| 73 | blocking | 2.3s | 0 | `node scripts/check-phantom-carries.mjs` |

## Failures

- Step 90 [blocking]: `node scripts/check-visual-qa-retention.mjs --check` exited 1 — self/contract
