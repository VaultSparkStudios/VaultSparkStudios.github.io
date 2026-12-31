# How the studio measures page speed

One method for every project, so the same page gets the same answer whoever measures it. The limits are the ones the public page standard already set. This page adds how to judge them. Written in S477 after Vorn asked why each project measured differently (Ark 01KALVLPQNC617F8E204C9F7F9).

```
node scripts/measure-page-speed.mjs --url https://example.com/ --release <commit> --record <file.ndjson>
```

Leave out `--release` and `--record` for a quick look. Only a recorded run is the result of a release, and it always covers both screen sizes.

It needs Chrome or Edge on the computer and installs nothing.

## The limits

| What is measured | Limit | In words |
| --- | --- | --- |
| Largest paint (LCP) | under 1,800 ms | when the biggest thing on the first screen appears |
| Layout shift (CLS) | 0.1 or less | how much the page jumps while it loads |
| Click | 200 ms or less | how long one real click takes to show a result |

The script has no option that changes a limit. Changing one is a decision for the Studio Owner.

## The method

1. **Five fresh loads** for each screen size, phone (390 by 844) and desktop (1440 by 900). The **75th percentile** decides. With five loads that is the fourth fastest, so one slow moment does not fail a release and two do. More loads are allowed, fewer are not.
2. **A fresh load is a new browser with an empty profile.** A new tab or a new context in an open browser keeps connections and cached files, so it does not count. Each new browser first opens an empty page from the computer itself. Without that, the browser's own start is charged to the site: it added about 700 ms on the studio workstation.
3. **A slow route is not a slow site.** Two checks tell them apart. Each load reports how long it took to get connected, and a load that needed 450 ms or more, a quarter of the paint limit, gives no paint reading. Three direct connections are also timed before the loads and three after. If the middle one of either set takes 150 ms or more, the paint result is **unmeasured**. It is not a failure of the site and it is not a pass. If the route is slow at the start, no loads are made.
4. **A failed run can be repeated once**, for the same page and release, with a written reason. Both runs stay in the record, and the repeat names the run it repeats. After a failure the script refuses a plain new run of the same release, and after a second failure it refuses any. A release that passes on the repeat says so. An unmeasured run is not a failure, so measuring again later is not a repeat.
5. **It runs on any computer whose route passes the test.** Say where with `--from workstation`, `server` or `runner`. The computer's name is never written down.

## The three answers

| Answer | Exit code | What a release does |
| --- | --- | --- |
| pass | 0 | goes on |
| fail | 1 | stops |
| unmeasured | 3 | waits, and measures again when the route is clear or from another computer |

A load that did not finish, that answered with an error, that was sent to another address or that loaded itself again gives no reading. The run still passes or fails if the missing loads could not have changed the answer. Otherwise it is unmeasured.

The time to the first byte is shown beside each result and has no limit. A long one points at the server or the route. A short one with a late paint points at the page.

## What this does not tell you

- It measures one page on one computer at one time. It is no substitute for readings from real visitors.
- The largest paint must stand still for three seconds after the page has loaded. Anything that appears later than that is not seen.
- A network that becomes slow only after the page is connected is not told apart from a slow page. When a result surprises you, compare the connection time and the first byte of each load in the record.
- It does not slow the network or the processor to imitate a phone. The phone size changes the layout only.
- The click is one click on plain text, or on an open spot when the first screen has no text. It does not prove that every button is quick. A page that is all drawing area, such as some games, has no such spot: its click stays unmeasured and the script says so.
- A VPN or a proxy can answer the test connection itself, close to the computer, and hide a slow route behind it. When the first byte is slow and the connection is fast, check from another network before blaming the site.
- A page that loads itself again on every first visit is always unmeasured, and waiting does not help. The usual cause is a service worker that reloads the page when it takes control. Reload only when `navigator.serviceWorker.controller` was already set. A first-time visitor then no longer waits for two loads either.
- A page behind a sign-in cannot be measured this way yet.

## Moving to it

Each project keeps its own script until its release calls this one, and decides when. A project that needs more, such as its own signed-in pages, adds that beside this check and does not replace the rules above. Studio Ops owns the method and the script. Report a problem through the Ark.
