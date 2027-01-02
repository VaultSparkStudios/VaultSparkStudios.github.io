# Proof Surface Diagnostics

Generated: 2027-01-02T07:20:39.428Z
Receipt: `09db27844a72a2f55e8515c5` · coverage 88/109

Latest: **87/88** passed · blocking 87/88 · advisory findings 0/0 · total 102.6s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 78 | blocking | 14.1s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 88 | blocking | 11.4s | 1 | `node scripts/check-receipt-ordering.mjs` |
| 65 | blocking | 9.1s | 0 | `node scripts/check-content-coherence.mjs` |
| 69 | blocking | 3.3s | 0 | `node scripts/check-worker-rewriter-safety.mjs` |
| 37 | blocking | 2.8s | 0 | `node scripts/build-news-desk.mjs --check` |
| 71 | blocking | 2.7s | 0 | `node scripts/check-project-status-coherence.mjs` |
| 68 | blocking | 2.2s | 0 | `node scripts/check-worker-rewriter-safety.mjs --self-test` |
| 38 | blocking | 2.2s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 82 | blocking | 2.1s | 0 | `node scripts/build-route-consolidation.mjs --check` |
| 87 | blocking | 1.9s | 0 | `node scripts/check-receipt-ordering.mjs --self-test` |

## Failures

- Step 88 [blocking]: `node scripts/check-receipt-ordering.mjs` exited 1 — self/contract
