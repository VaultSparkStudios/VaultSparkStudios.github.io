// @ts-check
const { test, expect } = require('@playwright/test');

test('two versions sit side by side for a whole book, with the different words marked', async ({ page }) => {
  await page.goto('/faith/compare/?book=john&in=WEB,KJV#3-16');
  const row = page.locator('[id="3-16"]');
  await expect(row.locator('[data-in="KJV"]')).toContainText('that he gave his only begotten Son');
  await expect(row.locator('[data-in="WEB"]')).toContainText('For God so loved the world');
  await expect(row).toBeInViewport(); await expect(row).toHaveClass(/is-on/);
  await expect(row.locator('[data-in="KJV"] mark').first()).toBeVisible();
  await expect(page.locator('.fv-c')).toHaveCount(21);
  await page.getByRole('checkbox', { name: 'Mark differences' }).uncheck();
  await expect(page.locator('.fv-t mark')).toHaveCount(0); await expect(row).toBeVisible();
});
test('a link into the longest book opens exactly there, and a change of versions keeps the place', async ({ page }) => {
  const top = async id => Math.round(await page.locator('[id="' + id + '"]').evaluate(n => n.getBoundingClientRect().top - document.querySelector('.fv-bar').getBoundingClientRect().bottom));
  await page.goto('/faith/compare/?book=psalms&in=WEB,KJV,YLT#119-105');
  await expect.poll(() => top('119-105')).toBeGreaterThan(-5); expect(await top('119-105')).toBeLessThan(140);
  await page.getByRole('button', { name: 'Versions' }).click(); await page.getByRole('checkbox', { name: 'Darby Translation' }).check();
  await expect(page.locator('.fv')).toHaveAttribute('data-columns', '4');
  await expect.poll(async () => Math.abs(await top('119-105')) < 260).toBe(true);
  await page.goto('/faith/compare/?book=psalms&in=KJV#23'); await expect.poll(async () => Math.abs(await top('23')) < 140).toBe(true);
});
test('the reader picks versions, and one version reads on its own', async ({ page }) => {
  await page.goto('/faith/compare/');
  await page.getByRole('checkbox', { name: 'World English Bible Classic' }).uncheck();
  await expect(page.locator('.fv')).toHaveAttribute('data-columns', 'one');
  await expect(page.locator('[id="1-1"]')).toContainText('In the beginning was the Word');
  await page.getByRole('checkbox', { name: 'King James Version' }).click();
  await expect(page.getByRole('checkbox', { name: 'King James Version' })).toBeChecked(); await expect(page.locator('[data-say]')).toHaveText('Keep at least one version.');
  await page.getByRole('combobox', { name: 'Book' }).selectOption('REV'); await page.getByRole('combobox', { name: 'Chapter' }).selectOption('22');
  await expect(page.locator('[id="22-21"]')).toContainText('The grace of our Lord Jesus Christ be with you all.');
  expect(new URL(page.url()).search).toBe('?book=revelation&in=KJV'); await expect(page.locator('.fv-c[id="22"]')).toBeInViewport();
  await page.goto('/faith/compare/'); await expect(page.getByRole('checkbox', { name: 'World English Bible Classic' })).not.toBeChecked();
});
test('a verse number opens that verse in all seven versions', async ({ page }) => {
  await page.goto('/faith/compare/?ref=Romans+14:24&in=WEB,KJV');
  const row = page.locator('[id="14-24"]'); await expect(row.locator('[data-in="KJV"]')).toContainText('16:25');
  await row.locator('.fv-n').click(); await expect(row.locator('.fv-all li')).toHaveCount(7);
  await expect(row.locator('.fv-all li').nth(1)).toContainText('King James Version, 16:25'); await expect(row.locator('.fv-n')).toHaveAttribute('aria-expanded', 'true');
  await row.locator('.fv-n').click(); await expect(row.locator('.fv-all')).toHaveCount(0);
});
test('the reader opens a chosen verse in the compare page', async ({ page }) => {
  await page.goto('/faith/bible/jude/#1-3'); await page.locator('[data-act="compare"]').click();
  await expect(page).toHaveURL(/faith\/compare\/\?book=jude&in=[A-Z,]+#1-3$/); await expect(page.locator('[id="1-3"]')).toHaveClass(/is-on/);
});
test('a credit and a quote check name the version the words came from', async ({ page }) => {
  await page.goto('/faith/cite/?ref=John+3:16');
  await expect(page.locator('.fc-words')).toContainText('For God so loved');
  await page.getByRole('textbox', { name: 'Words to check' }).fill('whosoever believeth in him should not perish, but have everlasting life');
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.locator('.fc-other')).toContainText('Your words match the King James Version');
  await page.getByRole('button', { name: 'Credit the King James Version' }).click();
  await expect(page.locator('.fc-list')).toContainText('Scripture: John 3:16, King James Version (public domain)'); await expect(page.locator('.fc-list')).toContainText('/faith/compare/?book=john&in=KJV#3-16');
  await page.getByRole('button', { name: 'Check', exact: true }).click(); await expect(page.locator('.fc-verdict')).toContainText('Exact match');
});
test('search finds older wording in the version that has it', async ({ page }) => {
  await page.goto('/faith/bible/?q=' + encodeURIComponent('"valley of the shadow of death"') + '&in=KJV');
  await expect(page.locator('.ft-hits li').first()).toContainText('Psalms 23:4'); await expect(page.locator('.ft-hits a').first()).toHaveAttribute('href', '/faith/compare/?book=psalms&in=KJV#23-4');
});
test('a book that cannot load says so, and a later choice works', async ({ page }) => {
  await page.goto('/faith/compare/'); await expect(page.locator('.fv-c')).toHaveCount(21);
  await page.route('**/api/bible-ASV-JHN.json', r => r.abort());
  await page.getByRole('checkbox', { name: 'American Standard Version' }).click(); await expect(page.locator('[data-say]')).toContainText('did not load');
  await expect(page.getByRole('checkbox', { name: 'American Standard Version' })).not.toBeChecked();
  await page.unroute('**/api/bible-ASV-JHN.json'); await page.getByRole('checkbox', { name: 'Darby Translation' }).check();
  await expect(page.locator('.fv')).toHaveAttribute('data-columns', '3');
});

// Found by an independent review on January 2, 2027.
const ready = page => expect(page.locator('[data-say]')).toHaveAttribute('data-ready', '');
test('an address with a zero in front or an endless range opens normally', async ({ page }) => {
  await page.goto('/faith/compare/?book=john&in=WEB,KJV#03-16'); await ready(page); await expect(page.locator('[id="3-16"]')).toHaveClass(/is-on/); await expect(page.locator('.fv-c')).toHaveCount(21);
  await page.goto('/faith/compare/?book=mark&in=WEB,KJV#3-16-9999999999'); await ready(page); await expect(page.locator('[id="3-35"]')).toHaveClass(/is-on/);
  await page.goto('/faith/compare/?book=luke&in=WEB,KJV#99'); await expect(page.locator('[data-say]')).toHaveText('Luke has 24 chapters.');
});
test('a credit says which verses a version leaves out, and where it numbers them differently', async ({ page }) => {
  const words = page.locator('.fc-words'), gap = page.locator('.fc-gap');
  await page.goto('/faith/cite/?ref=Acts+8:36-38&in=ASV'); await expect(words).toContainText('Acts 8:36–38'); await expect(gap).toHaveText('The American Standard Version gives verse 37 only as a note, so it is not in these words.');
  await page.goto('/faith/cite/?ref=Acts+8:36-38&in=DBY'); await expect(gap).toHaveText('The Darby Translation leaves out verse 37, so it is not in these words.');
  await page.goto('/faith/cite/?ref=Matthew+23:13&in=WEB'); await expect(gap).toContainText('numbers the verses here differently');
  await page.goto('/faith/cite/?ref=John+3:16&in=KJV'); await expect(words).toContainText('only begotten Son'); await expect(gap).toHaveText('');
});
test('the closing praise of Romans can be cited from either number', async ({ page }) => {
  const words = page.locator('.fc-words'), gap = page.locator('.fc-gap');
  await page.goto('/faith/cite/?ref=Romans+16:25-27'); await expect(words).toContainText('Romans 14:24–26'); await expect(gap).toHaveText('The World English Bible Classic prints these words at Romans 14:24–26.');
  await page.goto('/faith/cite/?ref=Romans+16:24-25'); await expect(page.locator('[data-cite-say]')).toContainText('prints part of that passage in another chapter'); await expect(words).toContainText('Revelation 1:8');
  await page.goto('/faith/compare/?book=romans&in=KJV#14-24'); await page.locator('[id="14-24"] .fv-n').click(); await page.getByRole('link', { name: 'Cite this verse or make an image' }).click();
  await expect(words).toContainText('Romans 16:25'); await expect(words).toContainText('stablish you');
});
test('a quote match is cleared when the passage changes', async ({ page }) => {
  await page.goto('/faith/cite/?ref=John+3:16'); await expect(page.locator('.fc-words')).toContainText('For God so loved');
  await page.getByRole('textbox', { name: 'Words to check' }).fill('his only begotten Son'); await page.getByRole('button', { name: 'Check', exact: true }).click(); await expect(page.locator('.fc-other button')).toBeVisible();
  await page.locator('.ft-search input').fill('Genesis 1:1'); await page.getByRole('button', { name: 'Get credit' }).click();
  await expect(page.locator('.fc-words')).toContainText('In the beginning'); await expect(page.locator('.fc-other')).toHaveText('');
});
test('a translation that lacks the verse does not leave a wrong name in the list', async ({ page }) => {
  await page.goto('/faith/cite/?ref=Acts+8:37&in=KJV'); await expect(page.locator('.fc-words')).toContainText('If thou believest');
  const version = page.locator('[data-step="code"]'); await version.click(); await page.locator('.fq-panel [data-value="DBY"]').click(); await expect(page.locator('[data-cite-say]')).toHaveText('The Darby Translation has no words at that verse.');
  await expect(version).toHaveText('King James Version'); await expect(page.locator('.fc-words')).toContainText('King James Version');
});
test('a change at the top of the page offers the way back, and Escape closes the versions', async ({ page }) => {
  await page.goto('/faith/compare/?book=john&in=WEB,KJV#15-5'); await ready(page); await expect(page.locator('.fv-c')).toHaveCount(21);
  await page.getByRole('button', { name: 'Versions' }).click(); await expect(page.locator('#fv-panel')).toBeVisible(); await expect(page.getByRole('checkbox', { name: 'World English Bible Classic' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('#fv-panel')).toBeHidden(); await expect(page.getByRole('button', { name: 'Versions' })).toBeFocused();
  await page.getByRole('checkbox', { name: 'American Standard Version' }).check();
  await page.getByRole('link', { name: 'Go back to John 15:5' }).click(); await expect(page.locator('[id="15-5"]')).toBeInViewport(); await expect(page.locator('.fv')).toHaveAttribute('data-columns', '3');
  expect(new URL(page.url()).hash).toBe('#15-5');
});
test('Compare opens two versions even after one was read alone', async ({ page }) => {
  await page.goto('/faith/compare/'); await page.getByRole('checkbox', { name: 'World English Bible Classic' }).uncheck(); await expect(page.locator('.fv')).toHaveAttribute('data-columns', 'one');
  await page.goto('/faith/compare/?ref=John+3:16'); await ready(page); await expect(page.locator('.fv')).toHaveAttribute('data-columns', '2'); await expect(page.locator('[id="3-16"]')).toBeInViewport();
});
test('a book that fails to load never lends its name to the old text', async ({ page }) => {
  await page.goto('/faith/compare/?book=john&in=WEB,KJV#3-16'); await ready(page); await page.route('**/api/bible-KJV-ROM.json', r => r.abort());
  await page.getByRole('combobox', { name: 'Book' }).selectOption('ROM'); await expect(page.locator('[data-say]')).toContainText('Romans did not load, so this page has not changed.');
  await expect(page.getByRole('combobox', { name: 'Book' })).toHaveValue('JHN'); await page.locator('[id="3-16"] .fv-n').click(); await expect(page.locator('.fv-all h3')).toHaveText('John 3:16 in every version');
  expect(new URL(page.url()).search).toContain('book=john');
});
test('a version we do not have is named, not swapped in silence', async ({ page }) => {
  await page.goto('/faith/compare/?book=john&in=ESV'); await expect(page.locator('[data-say]')).toHaveText('We do not have ESV. This is the World English Bible Classic and the King James Version.');
});
test('the translation list in search can be used from the keyboard with a reference typed', async ({ page }) => {
  await page.goto('/faith/bible/'); await page.locator('.ft-search input').fill('John 3:16'); await page.getByRole('combobox', { name: 'Translation' }).selectOption('ASV');
  await page.waitForTimeout(400); expect(new URL(page.url()).pathname).toBe('/faith/bible/'); await page.getByRole('button', { name: 'Search' }).click(); await expect(page).toHaveURL(/compare\/\?book=john&in=ASV#3-16$/);
});
