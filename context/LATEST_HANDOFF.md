# Latest handoff — Session 439

## Where We Left Off (Session 439)

Deploy: deployed the Faith area, seven Bible versions and the reading tools to staging and production as content 478a6c8f89. The application is unchanged at [bf81f8159b](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/commit/bf81f8159b8e6f1baffa59b7838b150e277476a5).

The Faith area is live on staging and production. It holds all 66 books and 31,103 verses of the World English Bible Classic, with search, a reading plan, citations, listening and open data files. Each verse has its own address. Both sites first received it as content 83de180055 on application bf81f8159b.

On January 1 the cite page, quote check, verse images, saved verses, chapter steps and book menu followed as content 7ca4adfae1. [Production release 53198710380](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53198710380) passed. Every live verse matched the signed source before and after it.

The first release also replaced six reports that describe the deployed application. The next News edition would have stopped. The second release restored the originals, and general content releases now leave them alone.

[First release 53077685134](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53077685134) · [Report fix 53082295925](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53082295925) · [Final release 53088883009](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53088883009) · [Session 439 record](../audits/2026-12-31-S439.json)

On January 2, the credits, translations and full-screen reader updates followed. Both sites now serve Faith content 478a6c8f89 on application bf81f8159b. Readers can choose among seven public domain Bible versions and compare them side by side. They can hide the site's menu and read in full screen. Buttons choose any book, chapter, verse, range and version, ready to copy with the credit. A verse can go on one of twelve backgrounds. A new page presents the FAITH film series and links each passage of Revelation 1 to its moment in the film.

The translations release went live from a tag before its commit was on main. The News release refuses to run when the live content is missing from main's history, so one edition's artwork release stopped at 08:27 UTC on January 2. Pushing main fixed the cause. The next [News release](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53277328702) published successfully at 09:17 UTC on January 2.

[Translations release 53265796141](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53265796141) · [Reading tools release 53292036980](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53292036980)

## Session Intent

Run a fresh Arc, push to main, and deploy to staging and production. During the session the owner asked for the full Bible in an immersive reader, the best possible Faith pages, and easy ways for people and AI agents to cite and reuse the text. The owner also asked which address to use in the TMS FAITH series, the Book of Revelation series and its first episode.

- Episode 1, Revelation 1:1–20: https://vaultsparkstudios.com/faith/bible/revelation/#1-1-20 (the earlier link ending in #1 also works)
- Credits for any episode: https://vaultsparkstudios.com/faith/cite/
- Book of Revelation series: https://vaultsparkstudios.com/faith/bible/revelation/
- TMS FAITH series: https://vaultsparkstudios.com/faith/series/ for the films, https://vaultsparkstudios.com/faith/ for the text
- Compare versions: https://vaultsparkstudios.com/faith/compare/

These addresses may appear in films. Keep them working.

## Verification of the earlier December and January 1 releases

The full local release check passed all 582 steps on the tested candidate. The published commit adds only automated data to it.

The hosted browser run on the release tag passed 820 tests and failed one. GitHub's browser can draw regular text on either of two pixel rows from the same source. Some approved images covered only one of them. Recording the visual review added an item to the public build ledger. That changed the API page after its own review, so the project check stopped at step 179.

Both faults are fixed. Games and Membership have genuine, independently reviewed second images where a text shift alone exceeds the limit. Review commits no longer enter the ledger. The full hosted run 53136347634 then passed on commit e32aabd0c0: 823 browser tests, 48 skipped, 215 mobile checks and all 582 project steps. A separate screenshot run, 53136351305, also passed.

The live check compared 141 Faith and data files with Git on both sites and found no differences. Revelation 1 matched the signed source verse by verse. Review covered 112 desktop and mobile images in seven themes. The mobile audit passed 215 checks.

An independent review found no reason to hold the release. It found three faults in the Bible tools, one in the staging tool and five smaller points. An address past the end of a chapter froze the page. All nine are fixed. New tests cover the reader in Chromium, Firefox and WebKit.

A rehearsal of the next News edition against live production kept all 362 earlier content files. The same rehearsal had failed before the repair. The first live edition after the repair published on January 1. It reached production at 08:11 UTC and kept the Bible section.

## January 2 reading release

The first reading tag, **release-s439-reading-75621ed**, reached staging but failed [accessibility run 53279584943](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53279584943). It never reached production. Seven verse links in the film guide had accessible names that differed from their visible wording. Removing the redundant labels lets screen readers use the visible verse ranges. The same tag’s [E2E run](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53279571848) also caught a missing studio identifier in the series metadata. The page now references the shared organization, and the browser test checks each verse link against its visible text. The next candidate, **release-s439-reading-820bc6b**, passed browser, accessibility, screenshot and Lighthouse tests. Its [compliance job](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53285325654) stopped at step 268 because the Revelation still lacked its AVIF copy. It was never deployed. The final candidate includes the image. **release-s439-reading-478a6c8** passed [accessibility](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53288910931).

All 582 project checks passed on GitHub for the released commit. The hosted browser suite recorded 875 passes, 0 flaky tests and 48 skips. On each site, 623 files matched Git when compared by main text for pages and by bytes for data and assets. An independent reviewer compared 217,700 verses in all seven versions with the signed sources and found no difference.

## Continue without prompting

To add a film, add an entry to `EPISODES` and one to `UPDATES` in `scripts/lib/faith/series.mjs`, then build. Publish only what is already public on the channel. Push main before or together with a content release, and merge instead of rebasing, so the live commit stays in main's history.

Edit the Faith area in `scripts/lib/faith/`, then run `node scripts/build-faith.mjs` and the normal build. Never edit verses by hand. After a general content release, confirm that the six application reports still match the published originals.

## Continue in Claude or Gemini

Read D-S439.1 to D-S439.15 in the decisions file first. Staging content goes out with `node scripts/deploy-staging-content.mjs --baseline bf81f8159b8e6f1baffa59b7838b150e277476a5`. Production content goes out from a tag through the Pages workflow with `confirm_content`. A change to any of the eight shared scripts that staging compiles needs a full staging installation.

## Remaining checks

Keep the account hold and the recovery site. The production account check from Session 438 is incomplete. Leave attended checks off. The separate public verifier stopped at `isolated-staging:unsupported-prior-overlay` because this content release lacks the News receipt it expects. Direct checks confirmed 534 matching sitemap addresses, a null anonymous identity and HTTP 401 for anonymous sessions on both sites. All six application reports matched their respective originals. The application workflow’s earlier account failure remains separate from this successful content deployment.

## Site notes for 2027

The Reddit profile is [u/VaultSpark](https://www.reddit.com/user/VaultSpark/). The existing subreddit is a separate community. Sora is inactive. Update the shared social links in the next sitewide change and preserve historical film credits. The shared footer still renders 2026. Make the year advance automatically and review the separate Privacy notice. Keep founding dates, article dates and policy revision dates accurate.

## Release evidence

The local closeout build on main (dc8f392664) stopped at step 179 of 582. The generated public intelligence file and the landing commit differ from the reviewed evidence. Following D-S421.4 and D-S438.7, the closeout preserves the tagged receipts. The full 582-step pass applies to release-s439-reading-478a6c8.

The final tag is `release-s439-reading-478a6c8`. See the [release handoff](../docs/S439_CODEX_HANDOFF.md) for all four passing workflow runs, both rejected candidates and the live comparison. A future candidate needs its own visual evidence.

[Previous handoff](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/blob/ab6b332124/context/LATEST_HANDOFF.md)
