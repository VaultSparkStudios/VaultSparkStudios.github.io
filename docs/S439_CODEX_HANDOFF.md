# Session 439 handoff for Codex or Gemini

Start from the [latest handoff](../context/LATEST_HANDOFF.md). This page covers the last release of the session, the Faith reading tools: full-screen reading, buttons that choose a verse, verse images and the FAITH series page.

The release tag is `release-s439-reading-75621ed`. The application is unchanged at bf81f8159b.

## Check whether the release finished

1. Run `gh run list --branch release-s439-reading-75621ed`. The browser suite, screenshots and accessibility runs must all pass. The browser suite includes the full project check of 582 steps.
2. Run `node scripts/release-status.mjs --live`. Both sites should show content 75621ed2eb.
3. If production shows older content and the checks passed, confirm that the tag is in main's history. Then start the release:

   `gh workflow run pages-deploy.yml --ref release-s439-reading-75621ed -f confirm_production=false -f confirm_content=true -f baseline_sha=bf81f8159b8e6f1baffa59b7838b150e277476a5`

A later News edition may show a newer content commit. That is correct when the reading tools are still live at `/faith/series/`.

## Rules for the next change

- Edit `scripts/lib/faith/`, run `node scripts/build-faith.mjs`, then the normal build. Never edit verses by hand.
- Verse addresses appear in films. Keep them working.
- Add a film in `scripts/lib/faith/series.mjs`. Publish only what is already public on the channel.
- Push main before a content release, and merge instead of rebasing. The News release stops when the live commit is missing from main.
- Get an independent review of new reader tools before release.

## Open items

- The production account check is still incomplete from Session 438. The owner runs it when they choose. Do not ask for a sign-in, and keep the release on hold.
- Old release files under `.cache` take about 107 GB. Ask the owner before clearing any of them.
- The remaining work is on the [task board](../context/TASK_BOARD.md).
