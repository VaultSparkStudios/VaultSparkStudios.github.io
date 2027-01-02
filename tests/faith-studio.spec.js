// @ts-check
// Full-screen reading, reading options, choosing a verse with buttons, verse images and the FAITH series.
const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block' });
const step = (page, name) => page.locator(`[data-picker] [data-step="${name}"]`);
const pick = (page, value) => page.locator(`.fq-panel [data-value="${value}"]`).click();

test('full screen leaves only the Scripture, keeps the place, and holds from book to book', async ({ page }) => {
  await page.goto('/faith/bible/john/#3-16');
  const verse = page.locator('[id="3-16"]'), top = () => verse.evaluate(n => n.getBoundingClientRect().top - /** @type {Element} */ (document.querySelector('.sr-bar')).getBoundingClientRect().bottom), before = await top();
  await page.getByRole('button', { name: 'Full screen' }).click();
  await expect(page.locator('.site-header')).toBeHidden(); await expect(page.locator('.site-footer')).toBeHidden(); await expect(page.locator('.sr-hero')).toBeHidden();
  await expect(verse).toBeInViewport(); await expect.poll(async () => Math.abs(await top() - before)).toBeLessThan(90);
  await page.goto('/faith/bible/acts/'); await expect(page.locator('.site-header')).toBeHidden();
  await page.getByRole('button', { name: 'Exit full screen' }).click(); await expect(page.locator('.site-header')).toBeVisible();
  await page.goto('/faith/bible/mark/'); await expect(page.locator('.site-header')).toBeVisible();
});
test('leaving full screen keeps the chapter being read, not the one where it began', async ({ page }) => {
  await page.goto('/faith/bible/john/#3-16'); await page.getByRole('button', { name: 'Full screen' }).click(); await expect(page.locator('.site-header')).toBeHidden();
  // Give the browser time to change its own window before reading on.
  await page.waitForTimeout(900); await page.evaluate(() => document.getElementById('9-5')?.scrollIntoView()); await expect(page.locator('[id="9-5"]')).toBeInViewport();
  await page.evaluate(() => document.fullscreenElement ? document.exitFullscreen() : undefined); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await expect(page.locator('.site-header')).toBeVisible(); await page.waitForTimeout(900); await expect(page.locator('[id="9-5"]')).toBeInViewport();
});
test('in full screen the controls leave while reading down and come back', async ({ page }) => {
  await page.goto('/faith/bible/john/'); await page.getByRole('button', { name: 'Full screen' }).click();
  const bar = page.locator('.sr-bar'); await page.evaluate(() => { const on = document.activeElement; if (on instanceof HTMLElement) on.blur(); });
  // Give the browser time to change its own window. Moving sooner is covered by the next test.
  await page.waitForTimeout(900); await page.evaluate(() => window.scrollTo(0, 1500)); await expect(bar).toHaveClass(/is-away/);
  await page.evaluate(() => window.scrollTo(0, 1300)); await expect(bar).not.toHaveClass(/is-away/);
  await page.evaluate(() => window.scrollTo(0, 2400)); await expect(bar).toHaveClass(/is-away/);
  await page.keyboard.press('Shift+Tab'); await expect.poll(() => page.evaluate(() => { const on = document.activeElement; return !on || on === document.body || on.getBoundingClientRect().top >= 0; })).toBe(true);
});
test('a reader who moves at once is not pulled back when the window changes late', async ({ page, browserName, isMobile }) => {
  test.skip(isMobile || browserName === 'webkit', 'Needs a mouse wheel'); await page.goto('/faith/bible/john/'); await page.getByRole('button', { name: 'Full screen' }).click(); await expect(page.locator('.site-header')).toBeHidden();
  await page.mouse.move(600, 400); await page.mouse.wheel(0, 1500); await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await page.evaluate(() => { document.dispatchEvent(new Event('fullscreenchange')); return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); }); expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
});
test('full screen works for versions side by side, with the versions still in reach', async ({ page }) => {
  await page.goto('/faith/compare/?book=john&in=WEB,KJV#3-16'); await expect(page.locator('[data-say]')).toHaveAttribute('data-ready', '');
  await page.getByRole('button', { name: 'Full screen' }).click(); await expect(page.locator('.site-header')).toBeHidden(); await expect(page.locator('.fv-pick')).toBeHidden(); await expect(page.locator('[id="3-16"]')).toBeInViewport();
  await page.getByRole('button', { name: 'Versions' }).click(); await page.getByRole('checkbox', { name: 'Darby Translation' }).check(); await expect(page.locator('.fv')).toHaveAttribute('data-columns', '3');
});
test('the books are listed in Bible order under each testament, with this book’s chapters first', async ({ page }) => {
  await page.goto('/faith/bible/john/'); await page.locator('.sr-open').click();
  const names = await page.locator('.sr-go-books a').allTextContents();
  expect(names).toHaveLength(66); expect([names[0], names[38], names[39], names[65]]).toEqual(['Genesis', 'Malachi', 'Matthew', 'Revelation']);
  await expect(page.locator('.sr-go-shelf h2')).toHaveText(['Old Testament', 'New Testament']);
  await page.getByRole('link', { name: 'John 14', exact: true }).click(); await expect(page.locator('.sr-go')).toBeHidden(); await expect(page.locator('[id="14"]')).toBeInViewport();
  await page.goto('/faith/'); await expect(page.locator('.fa-shelf > h3')).toHaveText(['Old Testament 39 books', 'New Testament 27 books']); await expect(page.locator('.fa-books a')).toHaveCount(66);
});
test('reading options change the page and are kept', async ({ page }) => {
  await page.goto('/faith/bible/jude/'); await page.getByRole('button', { name: /^Aa/ }).click();
  await page.getByRole('radio', { name: 'Sepia' }).check({ force: true }); await page.getByRole('checkbox', { name: 'Hide verse numbers and notes' }).check(); await page.getByRole('checkbox', { name: 'Each verse on its own line' }).check();
  await expect(page.locator('a.sv-n').first()).toBeHidden(); await expect(page.locator('.sr')).toHaveCSS('background-color', 'rgb(239, 225, 198)');
  await page.keyboard.press('Escape'); await expect(page.locator('#sr-look')).toBeHidden(); await expect(page.getByRole('button', { name: /^Aa/ })).toBeFocused();
  await page.reload(); await expect(page.locator('.sr')).toHaveAttribute('data-page', 'sepia'); await expect(page.locator('[id="1-2"]')).toHaveCSS('display', 'block'); await expect(page.locator('a.sv-n').first()).toBeHidden();
});
test('the arrow keys turn chapters, but not while typing', async ({ page }) => {
  await page.goto('/faith/bible/john/#4'); await expect(page.locator('.sr-pick select')).toHaveValue('4');
  await page.keyboard.press('ArrowRight'); await expect(page.locator('[id="5"]')).toBeInViewport(); await expect(page.locator('.sr-pick select')).toHaveValue('5');
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('.sr-pick select')).toHaveValue('4');
  await page.locator('.sr-open').click(); await page.locator('.sr-go input').fill('Psalm 23'); await page.keyboard.press('ArrowLeft'); await expect(page.locator('.sr-pick select')).toHaveValue('4'); await expect(page.locator('.sr-go')).toBeVisible();
});
test('buttons choose any verse in any version, and the words appear with their credit', async ({ page }) => {
  await page.goto('/faith/cite/'); const words = page.locator('.fc-words');
  await step(page, 'book').click(); await expect(page.locator('.fq-books button')).toHaveCount(66); await pick(page, 'JHN'); await pick(page, 3); await pick(page, 16);
  await expect(page.locator('.fq-panel')).toBeHidden(); await expect(words).toContainText('For God so loved the world'); await expect(words).toContainText('John 3:16'); await expect(step(page, 'from')).toBeFocused();
  await step(page, 'to').click(); await pick(page, 18); await expect(words).toContainText('John 3:16–18'); await expect(step(page, 'to')).toHaveText('to verse 18');
  await step(page, 'code').click(); await pick(page, 'KJV'); await expect(words).toContainText('only begotten Son'); await expect(words).toContainText('King James Version');
  await expect(page.locator('.fc-list pre').first()).toHaveText('Scripture: John 3:16–18, King James Version (public domain). Read along: https://vaultsparkstudios.com/faith/compare/?book=john&in=KJV#3-16-18');
  expect(new URL(page.url()).search).toBe('?ref=John%203%3A16-18&in=KJV');
  await step(page, 'from').click(); await pick(page, 'all'); await expect(words).toContainText('John 3,'); await expect(step(page, 'to')).toBeDisabled();
  await page.getByRole('button', { name: 'Today’s verse' }).click(); await expect(words).not.toContainText('John 3,');
});
test('a verse that a version does not have cannot be chosen, and one-chapter books go straight to verses', async ({ page }) => {
  await page.goto('/faith/cite/?ref=Acts+8:36'); await expect(page.locator('.fc-words')).toContainText('Acts 8:36');
  await step(page, 'from').click(); await expect(page.getByRole('button', { name: 'Acts 8:37, no words in this version' })).toBeDisabled(); await page.keyboard.press('Escape'); await expect(page.locator('.fq-panel')).toBeHidden(); await expect(step(page, 'from')).toBeFocused();
  await step(page, 'book').click(); await pick(page, 'JUD'); await expect(page.locator('.fq-grid button')).toHaveCount(25); await pick(page, 24); await expect(page.locator('.fc-words')).toContainText('Jude 1:24');
});
test('the Faith page quotes any verse too, and hands it to the image maker', async ({ page }) => {
  await page.goto('/faith/'); await step(page, 'book').click(); await pick(page, 'PSA'); await pick(page, 23); await pick(page, 1);
  await expect(page.locator('.fa-quote')).toContainText('Yahweh is my shepherd'); await expect(page.locator('#fa-code')).toContainText('/faith/bible/psalms/#23-1');
  await page.getByRole('tab', { name: 'MLA' }).click(); await step(page, 'code').click(); await pick(page, 'KJV'); await expect(page.locator('#fa-code')).toContainText('King James Version. eBible.org.');
  await page.getByRole('link', { name: 'Put it on a background' }).click(); await expect(page.locator('[data-verse-image]')).toHaveAttribute('aria-label', /Psalm 23:1, King James Version\. Background: City at dawn$/); await expect(page.locator('#c-image')).toBeInViewport();
});
test('every background draws, stays readable, and the choice is kept', async ({ page }) => {
  await page.goto('/faith/cite/?ref=Romans+8:38-39'); await expect(page.locator('.fc-words')).toContainText('Romans 8:38');
  const canvas = page.locator('[data-verse-image]'), seen = new Set(), all = page.locator('[name="scene"]'); await expect(all).toHaveCount(12);
  for (const shape of ['1080x1080', '1920x1080']) { await page.getByRole('combobox', { name: 'Shape' }).selectOption(shape); for (const input of await all.all()) { await input.check({ force: true }); seen.add(await canvas.evaluate(n => /** @type {HTMLCanvasElement} */ (n).toDataURL('image/jpeg', 0.3).length + ':' + n.getAttribute('aria-label'))); } }
  expect(seen.size).toBe(24);
  await page.getByRole('radio', { name: 'Still waters' }).check({ force: true }); await page.reload(); await expect(page.getByRole('radio', { name: 'Still waters' })).toBeChecked(); await expect(canvas).toHaveAttribute('aria-label', /Romans 8:38–39, World English Bible Classic\. Background: Still waters$/);
});
test('the film and its passages link to each other', async ({ page }) => {
  await page.goto('/faith/series/'); await expect(page.locator('.fs-guide li')).toHaveCount(7);
  await expect(page.getByRole('link', { name: 'Watch from 2:42: Among the golden lamp stands' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=16puwwoul9c&t=162s');
  const passages = page.locator('.fs-guide a[href^="/faith/bible/"]');
  await expect(passages).toHaveCount(7);
  for (const link of await passages.all()) await expect(link).toHaveAccessibleName(await link.innerText());
  await page.getByRole('link', { name: 'Verses 12–16', exact: true }).click(); await expect(page.locator('.sr-tools strong')).toHaveText('Revelation 1:12–16');
  await expect(page.locator('[data-watch]')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=16puwwoul9c&t=162s'); await page.goto('/faith/bible/revelation/#2-1'); await expect(page.locator('.sr-tools')).toBeVisible(); await expect(page.locator('[data-watch]')).toBeHidden();
});

// Found by an independent review on January 2, 2027.
const slow = (page, file, ms) => page.route('**/api/' + file, async r => { await new Promise(done => setTimeout(done, ms)); await r.continue(); });
test('verses that load late do not take the keyboard from someone who is typing', async ({ page }) => {
  await slow(page, 'bible-LUK.json', 900); await page.goto('/faith/cite/'); await step(page, 'book').click(); await pick(page, 'LUK'); await pick(page, 3);
  const box = page.locator('.ft-search input'); await box.click(); await box.fill('Psalm'); await expect(page.locator('.fq-grid button')).toHaveCount(39); await page.keyboard.type(' 23'); await expect(box).toBeFocused(); await expect(box).toHaveValue('Psalm 23');
});
test('a quick second choice builds on the one still loading', async ({ page }) => {
  await page.goto('/faith/cite/?ref=John+3:16'); const words = page.locator('.fc-words'); await expect(words).toContainText('John 3:16'); await slow(page, 'bible-KJV-JHN.json', 900); await slow(page, 'bible-PSA.json', 900);
  await step(page, 'code').click(); await pick(page, 'KJV'); await expect(step(page, 'code')).toHaveText('King James Version'); await step(page, 'to').click(); await pick(page, 18);
  await expect(words).toContainText('John 3:16–18, King James Version'); await expect(words).toContainText('only begotten Son');
  await step(page, 'code').click(); await pick(page, 'WEB'); await expect(words).toContainText('World English Bible Classic');
  await page.locator('.ft-search input').fill('Psalm 23:1'); await page.keyboard.press('Enter'); await step(page, 'code').click(); await pick(page, 'ASV'); await expect(words).toContainText('Psalm 23:1, American Standard Version');
});
test('an open list closes when another passage is typed', async ({ page }) => {
  await page.goto('/faith/cite/'); await step(page, 'from').click(); await expect(page.locator('.fq-grid')).toBeVisible();
  await page.locator('.ft-search input').fill('John 3:16'); await page.keyboard.press('Enter'); await expect(page.locator('.fc-words')).toContainText('John 3:16'); await expect(page.locator('.fq-panel')).toBeHidden(); await expect(step(page, 'book')).toHaveText('John');
});
test('a list that cannot load says so and Escape still closes it', async ({ page }) => {
  await page.goto('/faith/cite/'); await page.route('**/api/bible-JHN.json', r => r.abort()); await step(page, 'book').click(); await pick(page, 'JHN'); await pick(page, 3);
  await expect(page.locator('.fq-title')).toContainText('The verses did not load.'); await page.keyboard.press('Escape'); await expect(page.locator('.fq-panel')).toBeHidden(); await expect(step(page, 'from')).toBeFocused(); await expect(step(page, 'book')).toHaveText('Revelation');
});
test('a long list opens at the chosen verse on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/faith/cite/?ref=Psalm+119:160'); await expect(page.locator('.fc-words')).toContainText('Psalm 119:160'); await step(page, 'from').click();
  const inside = () => page.evaluate(() => { const on = document.activeElement, panel = document.querySelector('.fq-panel'); if (!on || !panel) return false; const a = on.getBoundingClientRect(), b = panel.getBoundingClientRect(); return on.textContent === '160' && a.top >= b.top && a.bottom <= b.bottom; }); await expect.poll(inside).toBe(true);
});
test('leaving full screen after the last verse stays at the end of the book', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 }); await page.goto('/faith/bible/mark/'); await page.getByRole('button', { name: 'Full screen' }).click(); await expect(page.locator('.site-header')).toBeHidden(); await page.waitForTimeout(900);
  await page.evaluate(() => { const all = document.querySelectorAll('.sc-notes'), last = all[all.length - 1]; if (last instanceof HTMLDetailsElement) last.open = true; last.scrollIntoView(); window.scrollBy(0, 200); }); await page.waitForTimeout(200);
  await page.evaluate(() => { const b = document.querySelector('[data-full]'); if (b instanceof HTMLElement) b.click(); }); await expect(page.locator('.site-header')).toBeVisible(); await page.waitForTimeout(900); expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(5000);
});
test('listening reads the next chapter from its first verse, and skips a verse without words', async ({ page }) => {
  await page.addInitScript(() => {
    const said = []; Object.assign(window, { said, SpeechSynthesisUtterance: class { constructor(text) { Object.assign(this, { text }); } } });
    Object.defineProperty(window, 'speechSynthesis', { value: { cancel() {}, speak(u) { said.push(u.text); if (said.length < 46) setTimeout(() => u.onend(), 0); } } });
  });
  const said = () => page.evaluate(() => /** @type {any} */ (window).said);
  await page.goto('/faith/bible/acts/#8-36'); await page.locator('[data-listen="8"]').click(); await expect.poll(async () => (await said()).length).toBe(46);
  const heard = await said(); expect(heard).not.toContain(''); expect(heard[4]).toMatch(/^But Saul, still breathing threats/);
});
test('copying says when a verse is only a note, without a double space', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test read the clipboard'); await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/faith/bible/acts/#8-36-38'); await page.locator('[data-act="copy"]').click(); await expect(page.locator('[data-status]')).toHaveText('Copied. This translation gives verse 37 only as a note, so it is not in these words.'); expect(await page.evaluate(() => navigator.clipboard.readText())).not.toContain('  ');
});
test('very tall windows step through short chapters one at a time', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1900 }); await page.goto('/faith/bible/psalms/#116'); await expect(page.locator('.sr-pick select')).toHaveValue('116');
  for (const n of ['117', '118', '119']) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); await expect(page.locator('.sr-pick select')).toHaveValue(n); }
  await page.goto('/faith/bible/psalms/#150'); await expect(page.locator('.sr-pick select')).toHaveValue('150');
  await page.goto('/faith/bible/psalms/#149'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); await expect(page.locator('.sr-pick select')).toHaveValue('150');
});
test('damaged settings do not disable the reading options', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('once')) { localStorage.setItem('vs_bible_look', '5'); sessionStorage.setItem('once', '1'); } });
  await page.goto('/faith/bible/jude/'); await page.getByRole('button', { name: /^Aa/ }).click(); await page.getByRole('radio', { name: 'Sepia' }).check({ force: true }); await expect(page.locator('.sr')).toHaveAttribute('data-page', 'sepia');
});
