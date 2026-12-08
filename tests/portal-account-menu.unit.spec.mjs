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
      assert.deepEqual(fixture.log.errors, []);
    } finally { await fixture.close(); await browser.close(); }
  });
}
