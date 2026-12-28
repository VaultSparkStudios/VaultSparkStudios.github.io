// Presentation fixture only: no Obelisk authentication or authorization proof.
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOT, launchBrowser, openFixture } from './fixtures/browser-harness.mjs';

for (const width of [390, 1366]) for (const route of ['/vault-member/', '/investor-portal/', '/investor-portal/profile/', '/investor-portal/updates/', '/investor-portal/documents/', '/investor-portal/message/', '/investor-portal/admin/', '/investor-portal/apply/', '/investor-portal/login/']) {
  test(`actual portal header exposes the account menu on ${route} at ${width}px`, async () => {
    const browser = await launchBrowser();
    // Isolate the real header and its real account scripts from dashboard data.
    const source = fs.readFileSync(path.join(ROOT, route, 'index.html'), 'utf8');
    const page = source.replace(/<script\b[\s\S]*?<\/script>/gi, tag => /src=["'][^"']*(?:signed-in-state|account-chip-loader)(?:\.shell-[a-f0-9]+)?\.js["']/.test(tag) ? tag : '');
    const fixture = await openFixture(browser, {
      pages: { [route]: page },
      contextOptions: { viewport: { width, height: 844 } },
      initScripts: [() => {
        window.VSSupabase = {
          auth: { getSession: async () => ({ data: { session: { user: { id: 'fixture-member', email: 'member@example.test' } } } }) },
          from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
        };
      }],
    });
    try {
      await fixture.goto(route);
      await fixture.page.locator('.vs-account-chip').waitFor({ timeout: 2500 });
      assert.equal(await fixture.page.locator('.nav-right .nav-signin').isVisible(), false);
      assert.equal(await fixture.page.locator('.nav-right [data-vs-join]').isVisible(), false);
      await fixture.page.locator('.vs-account-chip').click();
      const menuBox = await fixture.page.locator('.vs-account-menu').boundingBox();
      assert.ok(menuBox.height > 100, 'open account menu has usable visible height');
      assert.ok(menuBox.x >= 0 && menuBox.x + menuBox.width <= width + 1, 'menu fits the viewport horizontally');
      for (const selector of ['.brand', '.inv-nav-brand', '.inv-entry-brand', '.vs-account-chip']) {
        const element = fixture.page.locator(selector).first();
        if (!await element.count()) continue;
        const box = await element.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width + 1, `${selector} fits the header: ${JSON.stringify(box)}`);
      }
      assert.equal(await fixture.page.getByRole('menuitem', { name: 'Sign out', exact: true }).isVisible(), true);
      assert.equal(await fixture.page.locator('.vs-account-chip button, .vs-account-chip a').count(), 0, 'interactive actions are siblings of the account button');
      await fixture.page.getByRole('menuitem', { name: 'Manage Obelisk account' }).focus();
      await fixture.page.keyboard.press('End');
      assert.equal(await fixture.page.locator('[data-vs-signout]').evaluate(n => n === document.activeElement), true);
      await fixture.page.keyboard.press('Escape');
      assert.equal(await fixture.page.locator('.vs-account-chip').getAttribute('aria-expanded'), 'false');
      if (route === '/vault-member/') await checkReleaseDuringAccountUse(fixture.page);
      assert.deepEqual(fixture.log.errors, []);
    } finally { await fixture.close(); await browser.close(); }
  });
}

// Exercise the real release reader and modal against a response held until
// the account menu has focus. All network traffic stays in the fixture.
async function checkReleaseDuringAccountUse(page) {
  const release = { date: '2026-12-27', title: 'Release for a local menu test' };
  let sendRelease;
  const pending = new Promise(resolve => { sendRelease = resolve; });
  await page.route('**/api/changelog-narrative.json', async route => {
    await pending;
    await route.fulfill({ json: { entries: [release] } });
  });
  await page.evaluate(() => {
    document.getElementById('auth-view').style.display = 'none';
    document.getElementById('dashboard-view').style.display = 'block';
  });
  for (const file of ['portal-logic.js', 'portal-auth.js', 'portal-dashboard.js']) {
    await page.addScriptTag({ path: path.join(ROOT, 'vault-member', file) });
  }

  const chip = page.locator('.vs-account-chip');
  const close = page.locator('#whats-new-close-btn');
  const open = page.locator('#member-updates-open');
  const request = page.waitForRequest('**/api/changelog-narrative.json');
  await page.evaluate(() => { window.pendingUpdate = checkWhatsNew(); });
  await request;
  await chip.click();
  const signout = page.locator('.vs-account-menu [data-vs-signout]');
  await signout.waitFor();
  await signout.focus();
  assert.ok(await signout.evaluate(el => el === document.activeElement));
  sendRelease();
  await page.evaluate(() => window.pendingUpdate);
  assert.equal(await page.locator('#member-release-title').textContent(), release.title);
  assert.equal(await chip.getAttribute('aria-expanded'), 'true');
  assert.ok(await signout.evaluate(el => el === document.activeElement));
  assert.equal(await close.count(), 0);
  assert.equal(await page.evaluate(() => VSPortalAttention.current()), '');
  assert.equal(await page.evaluate(() => localStorage.getItem('vs_portal_release_seen')), null);

  // Escape returns focus to the chip. An automatic check still must not interrupt it.
  await page.keyboard.press('Escape');
  await page.evaluate(() => checkWhatsNew());
  assert.ok(await chip.evaluate(el => el === document.activeElement));
  assert.equal(await close.count(), 0);
  await open.click();
  await close.waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await open.evaluate(el => el === document.activeElement));
  assert.ok(await page.evaluate(() => localStorage.getItem('vs_portal_release_seen')));
  await page.evaluate(() => checkWhatsNew());
  assert.equal(await close.count(), 0);

  // Some pointer activations open the menu without moving focus to its button.
  await page.evaluate(() => {
    localStorage.removeItem('vs_portal_release_seen');
    document.querySelector('.vs-account-chip').click();
    return checkWhatsNew();
  });
  assert.equal(await chip.getAttribute('aria-expanded'), 'true');
  assert.ok(await open.evaluate(el => el === document.activeElement));
  assert.equal(await close.count(), 0);
  assert.equal(await page.evaluate(() => VSPortalAttention.current()), '');
  await page.keyboard.press('Escape');

  // A different visit without account interaction still gets the normal notice.
  await page.evaluate(() => {
    document.activeElement.blur();
    return checkWhatsNew();
  });
  assert.equal(await page.evaluate(() => VSPortalAttention.current()), 'whats-new');
  assert.ok(await close.isVisible());
  await close.click();
}
