// The browser fixture intercepts all requests, including the existing RUM events.
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOT, ORIGIN, launchBrowser, openFixture, html } from './fixtures/browser-harness.mjs';

const title = 'A clearer studio, from the Vault to the investor room';
const published = Date.parse('2026-10-28');
const home = html({
  head: '<link rel="stylesheet" href="/assets/style.css">',
  body: '<header class="site-header"><a href="/news/" data-desk-wire>The Desk</a></header>' +
    '<main><a href="/games/">Games</a></main><script src="/assets/returning-signal-strip.js"></script>',
});
// Use the published article and the site's own permalink generator.
const article = readFileSync(ROOT + '/changelog/index.html', 'utf8')
  .match(/<article [^>]*data-cl-date="2026-10-28"[^>]*>[\s\S]*?<\/article>/)?.[0];
const changelog = html({
  body: '<div class="cl-timeline">' + article + '</div><script src="/assets/changelog-time-machine.js"></script>',
});
let browser;
before(async () => { browser = await launchBrowser(); });
after(async () => { await browser?.close(); });

async function fixture(t, { blockWrites = false } = {}) {
  const f = await openFixture(browser, {
    pages: { '/': home, '/games/': home, '/changelog/': changelog },
    initScripts: [{ arg: blockWrites, fn: block => {
      localStorage.setItem('vs_visit_count', '2');
      localStorage.setItem('vs_prev_visit_ts', String(Date.parse('2026-10-27')));
      if (block) Storage.prototype.setItem = () => { throw new DOMException('Storage is full', 'QuotaExceededError'); };
    } }],
  });
  t.after(async () => {
    await f.close();
    assert.deepEqual(f.log.errors, []);
    assert.ok(!f.log.requests.some(r => r.url.includes('/api/recent-ships.json')));
  });
  return f;
}

test('one wrapping homepage link and a separate 44px X leave The Desk intact across visits', async t => {
  const f = await fixture(t);
  const { page } = f;
  await f.goto('/');
  const notice = page.locator('.vs-signal-strip');
  const link = notice.getByRole('link');
  const close = notice.getByRole('button', { name: 'Dismiss studio update' });
  assert.equal(await notice.count(), 1);
  assert.equal(await notice.textContent(), title + '×');
  assert.equal(await link.textContent(), title);
  for (const width of [1366, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const row = await notice.boundingBox();
    const a = await link.boundingBox();
    const x = await close.boundingBox();
    assert.ok(row.x > 0 && row.x + row.width < width && row.width <= 1200);
    assert.ok(a.height >= 44 && x.height >= 44 && x.width >= 44);
    assert.ok(a.x + a.width <= x.x && x.x + x.width <= row.x + row.width);
    assert.ok(await link.evaluate(el => el.scrollWidth <= el.clientWidth));
  }
  await link.focus();
  await page.keyboard.press('Tab');
  assert.ok(await close.evaluate(el => el === document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await notice.count(), 0);
  assert.equal(await page.locator('header [data-desk-wire]').textContent(), 'The Desk');

  const next = await f.context.newPage();
  await next.goto(ORIGIN + '/');
  assert.equal(await next.evaluate(() => sessionStorage.getItem('vs_signal_strip_session')), null);
  assert.equal(await next.locator('.vs-signal-strip').count(), 0, 'dismissal survives a fresh session');
  assert.equal(await next.locator('header [data-desk-wire]').textContent(), 'The Desk');
});

test('the headline opens the published October entry and stays read on return', async t => {
  const f = await fixture(t);
  await f.goto('/');
  await f.page.locator('.vs-signal-strip a').click();
  await f.page.waitForURL('**/changelog/#entry-*');
  const entry = f.page.locator('article[data-cl-date="2026-10-28"]');
  assert.equal(await entry.locator('.cl-phase-title').textContent(), title);
  assert.equal(new URL(f.page.url()).hash, '#' + await entry.getAttribute('id'));
  await f.page.evaluate(() => sessionStorage.clear());
  await f.goto('/');
  assert.equal(await f.page.locator('.vs-signal-strip').count(), 0);
});

test('first visits, invalid or newer baselines, other pages and same-session reloads stay quiet', async t => {
  const f = await fixture(t);
  const { page } = f;
  await f.goto('/games/');
  const notice = page.locator('.vs-signal-strip');
  assert.equal(await notice.count(), 0);
  await page.evaluate(() => history.replaceState(null, '', '/'));
  for (const [count, previous] of [[1, published - 1], [2, null], [2, 'bad'], [2, published], [2, Date.parse('2026-12-25')]]) {
    await page.evaluate(([count, previous]) => {
      localStorage.setItem('vs_visit_count', String(count));
      if (previous === null) localStorage.removeItem('vs_prev_visit_ts');
      else localStorage.setItem('vs_prev_visit_ts', String(previous));
    }, [count, previous]);
    await page.addScriptTag({ url: '/assets/returning-signal-strip.js' });
    assert.equal(await notice.count(), 0);
  }
  await f.goto('/');
  assert.equal(await notice.count(), 1);
  await page.reload();
  assert.equal(await notice.count(), 0);
});

test('the ambient loader honors a prior visit without enabling the digest or advancing counters', async t => {
  const fixturePage = home.replace('returning-signal-strip.js', 'ambient-loader.js');
  const f = await openFixture(browser, {
    pages: { '/': fixturePage },
    handlers: [{
      match: url => url.pathname.endsWith('.js') && !/\/(?:returning-signal-strip|ambient-loader)\.js$/.test(url.pathname),
      handle: route => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
    }],
    initScripts: [() => {
      localStorage.setItem('vs_visit_count', '1');
      localStorage.setItem('vs_last_visit_ts', String(Date.parse('2026-10-27')));
      window.requestIdleCallback = cb => queueMicrotask(cb);
    }],
  });
  t.after(() => f.close());
  await f.goto('/');
  await f.page.keyboard.press('Shift');
  await f.page.waitForSelector('.vs-signal-strip', { timeout: 5000 });
  assert.equal(await f.page.locator('.vs-signal-strip a').textContent(), title);
  assert.equal(await f.page.evaluate(() => localStorage.getItem('vs_visit_count')), '1');
  assert.ok(!f.log.requests.some(r => r.url.includes('returning-visitor-digest')));
  await f.page.evaluate(() => {
    document.querySelector('.vs-signal-strip').remove();
    sessionStorage.clear();
    localStorage.setItem('vs_visit_count', '3');
    localStorage.setItem('vs_prev_visit_ts', String(Date.parse('2026-10-27')));
    localStorage.setItem('vs_last_visit_ts', String(Date.parse('2026-12-29')));
  });
  await f.page.addScriptTag({ url: '/assets/returning-signal-strip.js' });
  assert.equal(await f.page.locator('.vs-signal-strip').count(), 0);
  assert.deepEqual(f.log.errors, []);
});

test('dismissal still works when storage writes fail', async t => {
  const f = await fixture(t, { blockWrites: true });
  await f.goto('/');
  await f.page.locator('.vs-signal-strip button').click();
  assert.equal(await f.page.locator('.vs-signal-strip').count(), 0);
});
