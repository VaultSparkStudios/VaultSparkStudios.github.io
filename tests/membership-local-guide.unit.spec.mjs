import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { launchBrowser, openFixture, html } from './fixtures/browser-harness.mjs';

const catalog = JSON.parse(fs.readFileSync('api/membership-tiers.json', 'utf8'));
for (const choice of [
  { usage: 'No AI access needed', budget: 'Keep it Free', plan: 'free' },
  { usage: 'Up to 40 questions a month', budget: 'Up to $4.99 a month', plan: 'vault_sparked' },
  { usage: 'More than 40 questions a month', budget: 'Up to $29.99 a month', plan: 'vault_sparked_pro' },
  { usage: 'More than 40 questions a month', budget: 'Keep it Free', plan: 'free' },
  { interest: 'Studio updates', usage: 'No AI access needed', budget: 'Up to $4.99 a month', plan: 'vault_sparked' },
]) test(`local plan guide respects ${choice.budget} with ${choice.usage}`, async () => {
  const browser = await launchBrowser();
  const fixture = await openFixture(browser, {
    pages: { '/': html({ body: '<div id="mem-interview-mount"></div><script src="/assets/membership-interview.js" defer></script>' }) },
    handlers: [{ match: u => u.pathname === '/api/membership-tiers.json', handle: r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(catalog) }) }],
  });
  try {
    await fixture.goto('/');
    await fixture.page.getByRole('button', { name: 'Start the plan guide' }).click();
    await fixture.page.getByRole('button', { name: choice.interest || 'Games and progress', exact: true }).click();
    await fixture.page.getByRole('button', { name: choice.usage, exact: true }).click();
    await fixture.page.getByRole('button', { name: choice.budget, exact: true }).click();
    const selected = catalog.tiers.find(t => t.planCode === choice.plan);
    await fixture.page.getByRole('link', { name: 'Open ' + selected.name }).waitFor();
    assert.equal(await fixture.page.locator('.mem-interview-prompt').textContent().then(s => s.includes(selected.price.display)), true);
    assert.equal(await fixture.page.locator('.mem-interview-final-cta').getAttribute('href'), selected.cta.url);
    assert.deepEqual(fixture.log.requests.filter(r => r.method !== 'GET'), []);
    assert.deepEqual(fixture.log.blocked, []);
    assert.equal(fixture.log.requests.some(r => /ask-ignis|auth\/session/.test(r.url)), false);
    assert.deepEqual(fixture.log.errors, []);
  } finally { await fixture.close(); await browser.close(); }
});
