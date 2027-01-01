// What a reader of the Bible pages relies on: an address always opens something
// sensible, the keyboard reaches every tool, and a reading plan keeps its place.
const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block' });

test('an address past the end of a chapter opens the chapter instead of freezing', async ({ page }) => {
  await page.goto('/faith/bible/john/?long#3-16-999999999');
  await expect(page.locator('.sr-tools strong')).toHaveText('John 3:16–36');
});

test('a verse that does not exist says how many the chapter has', async ({ page }) => {
  await page.goto('/faith/bible/john/?missing#3-99');
  await expect(page.locator('[data-status]')).toHaveText('John 3 has 36 verses.');
  await expect(page.locator('.sr-tools')).toBeHidden();
});

test('the keyboard reaches the verse tools and returns to the verse', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari leaves links out of the Tab order by default');
  await page.goto('/faith/bible/genesis/');
  const verse = page.locator('a.sv-n[href="#1-1"]'), copy = page.locator('.sr-tools [data-act="copy"]');
  await verse.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-status]')).toHaveText(/^Genesis 1:1 selected/);
  // One other control at most may come between the verse and its tools.
  await page.keyboard.press('Tab');
  if (!await copy.evaluate(node => node === document.activeElement)) await page.keyboard.press('Tab');
  await expect(copy).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(verse).toBeFocused();
  await expect(page.locator('.sr-tools')).toBeHidden();
});

test('a reading plan is not cleared without asking', async ({ page }) => {
  await page.goto('/faith/plan/');
  const days = page.locator('[name=days]'), make = page.getByRole('button', { name: 'Make my plan' }), told = page.locator('[data-plan-say]');
  await page.selectOption('[name=what]', 'gospels');
  await days.fill('30');
  await make.click();
  await page.locator('.ft-days input').first().check();
  await make.click();
  await expect(told).toHaveText('1 of 30 days done');
  page.once('dialog', dialog => dialog.dismiss());
  await days.fill('60');
  await make.click();
  await expect(told).toHaveText('1 of 30 days done');
  await expect(days).toHaveValue('30');
  page.once('dialog', dialog => dialog.accept());
  await days.fill('365');
  await make.click();
  await expect(told).toHaveText('0 of 89 days done. At one chapter a day, this plan takes 89 days.');
});
