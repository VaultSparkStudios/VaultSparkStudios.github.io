# Proof Surface Diagnostics

Generated: 2026-12-10T06:30:02.856Z
Receipt: `cc528622c038cb63e46cbe6c` · coverage 109/109

Latest: **108/109** passed · blocking 92/92 · advisory findings 1/17 · total 398.1s

## Slowest Substeps

| Step | Class | Duration | Status | Command |
|---:|---|---:|---:|---|
| 37 | blocking | 33.5s | 0 | `node scripts/build-news-desk.mjs --check` |
| 49 | blocking | 27.6s | 0 | `node scripts/clean-stale-shells.mjs --check` |
| 90 | blocking | 27.4s | 0 | `node scripts/check-visual-qa-retention.mjs --check` |
| 78 | blocking | 19.6s | 0 | `node scripts/build-news-visual-receipts.mjs --check` |
| 38 | blocking | 17.1s | 0 | `node scripts/generate-news-pages.mjs --check` |
| 36 | blocking | 14.9s | 0 | `node scripts/build-news-desk.mjs --self-test` |
| 88 | blocking | 8.5s | 0 | `node scripts/check-receipt-ordering.mjs` |
| 14 | blocking | 8.1s | 0 | `node scripts/build-og-cards.mjs --self-test` |
| 24 | blocking | 7.5s | 0 | `node scripts/check-game-playability-coherence.mjs` |
| 18 | blocking | 7.4s | 0 | `node scripts/check-videogame-schema.mjs` |

## Failures

- Step 106 [advisory]: `node scripts/generate-build-sha.mjs --check` exited 1 — self/freshness
