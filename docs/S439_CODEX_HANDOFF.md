# Session 439 · Faith reading release completed

On January 2, 2027, [production run 53292036980](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53292036980) published **release-s439-reading-478a6c8** after staging verification and a merge to main. Both sites served content `478a6c8f89` on application `bf81f8159b`. The [FAITH series](https://vaultsparkstudios.com/faith/series/) links the film to seven passages in Revelation 1.

[Browser and compliance](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53288902062) passed all 582 project steps and 875 browser tests, with 48 skips and no failures or retries. [Visual regression](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53288905967), [accessibility](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53288910931) and [Lighthouse](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53288914708) passed on that same tag. The local review covered 182 captures across seven themes, 215 mobile checks, 42 unit tests and 81 browser passes with three skips. Each site matched all 623 checked Faith files, comparing the main text on pages and exact bytes for data and assets.

**Keep the application on hold.** The production account check from Session 438 is incomplete. Keep the recovery site and leave attended checks off. The separate public verifier stopped at `isolated-staging:unsupported-prior-overlay` because this content release lacks the News receipt it expects. Direct checks confirmed 534 matching sitemap addresses, a null anonymous identity and HTTP 401 for anonymous sessions on both sites. All six application reports matched their respective originals. The application workflow’s earlier account failure remains separate from this successful content deployment.

The local closeout build on main (dc8f392664) stopped at step 179 of 582. The generated public intelligence file and the landing commit differ from the reviewed evidence. Following D-S421.4 and D-S438.7, the closeout preserves the tagged receipts. The full 582-step pass applies to release-s439-reading-478a6c8.

## Do not deploy either superseded tag

- `release-s439-reading-75621ed` reached staging only. [Accessibility](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53279584943) failed on seven verse links. [Compliance](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53279571848) also caught a missing organization identifier. The links now use their visible names, and the series references the shared studio entity.
- `release-s439-reading-820bc6b` stopped at [step 268](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53285325654). The final candidate includes the missing AVIF copy of the Revelation film still.

## Rules for the next change

- Edit `scripts/lib/faith/`, run `node scripts/build-faith.mjs`, then the normal build. Never edit verses by hand.
- Verse addresses appear in films. Keep them working.
- Add a film in `scripts/lib/faith/series.mjs`. Publish only what is already public on the channel.
- Push main before a content release, and merge instead of rebasing. The News release stops when the live commit is missing from main.
- Get an independent review of new reader tools before release.

## Site notes for 2027

The Reddit profile is [u/VaultSpark](https://www.reddit.com/user/VaultSpark/). The existing subreddit is a separate community. Sora is inactive. Update the shared social links in the next sitewide change and preserve historical film credits. The shared footer still renders 2026. Make the year advance automatically and review the separate Privacy notice. Keep founding dates, article dates and policy revision dates accurate.

[Session handoff](../context/LATEST_HANDOFF.md) · [Task board](../context/TASK_BOARD.md)
