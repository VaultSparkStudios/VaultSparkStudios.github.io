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

test('the book name opens every book and takes any reference', async ({ page }) => {
  await page.goto('/faith/bible/revelation/');
  const open = page.getByRole('button', { name: /^Revelation\. Choose/ });
  await open.click();
  await expect(page.locator('.sr-go-books a')).toHaveCount(66);
  await page.keyboard.press('Escape');
  await expect(page.locator('.sr-go')).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await page.locator('.sr-go input').fill('rev 21:4');
  await page.keyboard.press('Enter');
  await expect(page.locator('.sr-tools strong')).toHaveText('Revelation 21:4');
  await open.click();
  await page.locator('.sr-go input').fill('Jude 3');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/faith\/bible\/jude\/#1-3$/);
});

test('chapter steps and the chapter menu work again after scrolling away', async ({ page }) => {
  await page.goto('/faith/bible/john/');
  const near = id => expect.poll(() => page.locator('[id="' + id + '"]').evaluate(node => Math.abs(node.getBoundingClientRect().top))).toBeLessThan(250);
  const next = page.locator('[data-step="1"]');
  await next.click();
  await near(2);
  await page.evaluate(() => document.getElementById('1').scrollIntoView());
  await expect(next).toHaveAttribute('aria-label', 'Next chapter: John 2');
  await next.click();
  await near(2);
  await page.evaluate(() => document.getElementById('1').scrollIntoView());
  await expect(page.locator('.sr-pick select')).toHaveValue('1');
  await page.locator('.sr-pick select').selectOption('2');
  await near(2);
});

test('a saved verse and the reading place wait on the Bible page', async ({ page }) => {
  await page.goto('/faith/bible/jude/#1-24');
  await page.locator('[data-act="save"]').click();
  await expect(page.locator('[data-act="save"]')).toHaveText('Saved');
  await page.goto('/faith/bible/');
  await expect(page.locator('[data-resume]')).toHaveText('Continue: Jude 1');
  await expect(page.locator('#saved li a')).toHaveAttribute('href', '/faith/bible/jude/#1-24');
  await page.getByRole('button', { name: 'Remove Jude 1:24' }).click();
  await expect(page.locator('#saved li')).toHaveCount(0);
});

test('the cite page makes credits, checks a quote and makes an image', async ({ page }) => {
  await page.goto('/faith/cite/?ref=Revelation+1:1-20');
  await expect(page.locator('.fc-list pre').first()).toHaveText('Scripture: Revelation 1:1–20, World English Bible Classic (public domain). Read along: https://vaultsparkstudios.com/faith/bible/revelation/#1-1-20');
  const quote = page.locator('[name=quote]'), check = page.getByRole('button', { name: 'Check', exact: true }), verdict = page.locator('.fc-verdict');
  await quote.fill('This is the Revelation of Jesus Christ, which God gave him');
  await check.click();
  await expect(verdict).toHaveText('Exact match. These are the words of Revelation 1:1–20.');
  await quote.fill('This is the Revelation of Jesus Christ, which the Lord gave him');
  await check.click();
  await expect(page.locator('.fc-marks ins')).toHaveText('God');
  await expect(page.locator('.fc-marks del')).toHaveText('the Lord');
  await expect(verdict).toHaveText('The words differ from Revelation 1:1–20. Missing: God. Not in the passage: the Lord.');
  await page.locator('.ft-search input').fill('John 3:16');
  await page.getByRole('button', { name: 'Get credit' }).click();
  await expect(page.locator('[data-verse-image]')).toHaveAttribute('aria-label', /John 3:16, World English Bible Classic\. Background: City at dawn$/);
  await expect(page.locator('.fc-key')).toBeHidden();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download image' }).click()]);
  expect(file.suggestedFilename()).toBe('john-3-16-1080x1080.png');
});

test('the cite page never credits part of a request as the whole', async ({ page }) => {
  const answer = page.locator('[data-cite-say]'), credit = page.locator('.fc-list pre').first();
  await page.goto('/faith/cite/?ref=Isaiah+52:13-53:12');
  await expect(answer).toHaveText('A credit covers one chapter. Get one for Isaiah 52 and another for Isaiah 53.');
  await expect(credit).toContainText('Scripture: Revelation 1:8,');
  const ask = async typed => { await page.locator('.ft-search input').fill(typed); await page.getByRole('button', { name: 'Get credit' }).click(); };
  await ask('Jude');
  await expect(answer).toHaveText('Jude 1:1–25 is ready.');
  await expect(credit).toContainText('/faith/bible/jude/#1-1-25');
});

test('every cite tool still works when a passage cannot load', async ({ page }) => {
  await page.route('**/api/bible-JHN.json', route => route.abort());
  for (const [asked, told] of [['<img src=x onerror=alert(1)>', /^We could not find that reference/], ['John 3:16', /^The passage did not load/]]) {
    await page.goto('/faith/cite/?ref=' + encodeURIComponent(asked));
    await expect(page.locator('[data-cite-say]')).toHaveText(told);
    await page.locator('[name=quote]').fill('I am the Alpha and the Omega');
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.locator('.fc-verdict')).toHaveText('Exact match. These are the words of Revelation 1:8.');
    await expect(page.locator('[data-verse-image]')).toHaveAttribute('aria-label', /Revelation 1:8, World English Bible Classic\. Background: City at dawn$/);
  }
});
