# Latest handoff — Session 439

## Where We Left Off (Session 439)

Deploy: deployed the Faith area and its new tools to staging and production as content 7ca4adfae1. The application is unchanged at [bf81f8159b](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/commit/bf81f8159b8e6f1baffa59b7838b150e277476a5).

The Faith area is live on staging and production. It holds all 66 books and 31,103 verses of the World English Bible Classic, with search, a reading plan, citations, listening and open data files. Each verse has its own address. Both sites first received it as content 83de180055 on application bf81f8159b.

On January 1 the cite page, quote check, verse images, saved verses, chapter steps and book menu followed as content 7ca4adfae1. [Production release 53198710380](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53198710380) passed. Every live verse matched the signed source before and after it.

The first release also replaced six reports that describe the deployed application. The next News edition would have stopped. The second release restored the originals, and general content releases now leave them alone.

[First release 53077685134](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53077685134) · [Report fix 53082295925](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53082295925) · [Final release 53088883009](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/53088883009) · [Session 439 record](../audits/2026-12-31-S439.json)

## Session Intent

Run a fresh Arc, push to main, and deploy to staging and production. During the session the owner asked for the full Bible in an immersive reader, the best possible Faith pages, and easy ways for people and AI agents to cite and reuse the text. The owner also asked which address to use in the TMS FAITH series, the Book of Revelation series and its first episode.

- Episode 1, Revelation 1:1–20: https://vaultsparkstudios.com/faith/bible/revelation/#1-1-20 (the earlier link ending in #1 also works)
- Credits for any episode: https://vaultsparkstudios.com/faith/cite/
- Book of Revelation series: https://vaultsparkstudios.com/faith/bible/revelation/
- TMS FAITH series: https://vaultsparkstudios.com/faith/

These addresses may appear in films. Keep them working.

## Verification

The full local release check passed all 582 steps on the tested candidate. The published commit adds only automated data to it.

The hosted browser run on the release tag passed 820 tests and failed one. GitHub's browser can draw regular text on either of two pixel rows from the same source. Some approved images covered only one of them. Recording the visual review added an item to the public build ledger. That changed the API page after its own review, so the project check stopped at step 179.

Both faults are fixed. Games and Membership have genuine, independently reviewed second images where a text shift alone exceeds the limit. Review commits no longer enter the ledger. The full hosted run 53136347634 then passed on commit e32aabd0c0: 823 browser tests, 48 skipped, 215 mobile checks and all 582 project steps. A separate screenshot run, 53136351305, also passed.

The live check compared 141 Faith and data files with Git on both sites and found no differences. Revelation 1 matched the signed source verse by verse. Review covered 112 desktop and mobile images in seven themes. The mobile audit passed 215 checks.

An independent review found no reason to hold the release. It found three faults in the Bible tools, one in the staging tool and five smaller points. An address past the end of a chapter froze the page. All nine are fixed. New tests cover the reader in Chromium, Firefox and WebKit.

A rehearsal of the next News edition against live production kept all 362 earlier content files. The same rehearsal had failed before the repair. The first live edition after the repair published on January 1. It reached production at 08:11 UTC and kept the Bible section.

## Continue without prompting

Edit the Faith area in `scripts/lib/faith/`, then run `node scripts/build-faith.mjs` and the normal build. Never edit verses by hand. After a general content release, confirm that the six application reports still match the published originals.

## Continue in Claude or Gemini

Read D-S439.1 to D-S439.6 in the decisions file first. Staging content goes out with `node scripts/deploy-staging-content.mjs --baseline bf81f8159b8e6f1baffa59b7838b150e277476a5`. Production content goes out from a tag through the Pages workflow with `confirm_content`. A change to any of the eight shared scripts that staging compiles needs a full staging installation.

## Remaining checks

1. Production account verification is still incomplete from Session 438. Keep the account hold and the recovery site.
2. The public release check passed at 08:22 UTC on January 1, with 524 addresses. It had failed after the general content releases because it reads only News editions. It also needs a current copy of main, or it refuses a new story. The attended account check is still incomplete.

3. The session does not wait for the account check (D-S439.9).
4. The full project check passed in one run on commit d6b6a904e7 (tag check-s439-d6b6a90), locally and on GitHub. Main contains that commit. Its screenshot receipts belong to that commit, so step 179 needs a new capture for the next candidate.
5. Obelisk now offers two shared staging test accounts. They have no email address, so the website cannot use them. Keep website-staging-test.

## Local evidence

Session evidence is in the ignored `.cache/s439` folder. The release tags are `release-s439-faith-3a1cfff`, `release-s439-reports-6aa78b8` and `release-s439-reader-83de180`.

[Previous handoff](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/blob/ab6b332124/context/LATEST_HANDOFF.md)
