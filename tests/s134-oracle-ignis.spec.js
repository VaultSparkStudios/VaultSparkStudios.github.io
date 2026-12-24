// tests/s134-oracle-ignis.spec.js — browser tests for the IGNIS project block
// widget and the /oracle/ ecosystem page. Runs against BASE_URL (defaults to
// the local preview server when not set; live URL otherwise).

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const IS_LOCAL = /localhost|127\.0\.0\.1/.test(BASE);

// The widget reads the committed public feed (api/ecosystem-state.json), so
// these tests do too. They need no private IGNIS output and run wherever the
// repository is checked out. (They used to read ignis/output/project-voices.json,
// which is gitignored: hosted runs skipped all seven and nothing tested the card.)
const FEED = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'api', 'ecosystem-state.json'), 'utf8'));
const feedRow = (slug) => FEED.projects.find((p) => p.slug === slug) || null;
// The card rewrites a few studio words before display; compare on the opening
// words of the reading, which that rewrite leaves alone in every published row.
const opening = (text) => String(text || '').split(/\s+/).slice(0, 4).join(' ');
const STATUS_LABEL = { sparked: /Sparked/, forge: /In The Forge/, vaulted: /Vaulted/ };

async function openCard(page, url) {
  await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
  const block = page.locator('.ignis-project-block').first();
  await expect(block).toBeVisible();
  await expect(block.locator('.ignis-block-quote p')).toBeVisible({ timeout: 8000 });
  return block;
}

test.describe('IGNIS project block widget', () => {
  test('shows the published reading and status on /games/solara/', async ({ page }) => {
    const row = feedRow('solara');
    expect(row, 'the public feed lists Solara').toBeTruthy();
    const block = await openCard(page, '/games/solara/');
    await expect(block.locator('.ignis-block-quote p')).toContainText(opening(row.voice));
    await expect(block.locator('.ignis-block-pill')).toContainText(STATUS_LABEL[String(row.vaultStatus).toLowerCase()]);
    await expect(block.locator('.ignis-block-quote footer')).toContainText('IGNIS');
  });

  test('a page named differently from the feed still gets its own row', async ({ page }) => {
    // "The Scriptorium" on the page is "Scriptorium" in the feed; "Living Protocol"
    // on the page is "The Living Protocol" in the feed, under another slug.
    for (const [url, slug] of [['/projects/scriptorium/', 'scriptorium'], ['/projects/the-living-protocol/', 'living-protocol']]) {
      const row = feedRow(slug);
      expect(row, `the public feed lists ${slug}`).toBeTruthy();
      const block = await openCard(page, url);
      await expect(block.locator('.ignis-block-quote p'), url).toContainText(opening(row.voice));
      await expect(block.locator('.ignis-block-pill'), url).toContainText(STATUS_LABEL[String(row.vaultStatus).toLowerCase()]);
    }
  });

  test('a project the feed leaves out shows no status and says so plainly', async ({ page }) => {
    // The public feed omits some projects on purpose. Their cards must not
    // present a guessed status as an IGNIS reading.
    test.skip(Boolean(feedRow('ideaforge')), 'the feed now lists IdeaForge; the reading tests cover it');
    const block = await openCard(page, '/projects/ideaforge/');
    await expect(block.locator('.ignis-block-pill')).toHaveCount(0);
    await expect(block.locator('.ignis-block-quote p')).toHaveText('IGNIS has not published a reading for IdeaForge yet.');
  });

  test('/projects/ideaforge/ exposes a canonical Visit-live link', async ({ page }) => {
    const block = await openCard(page, '/projects/ideaforge/');
    const live = block.locator('.ignis-block-live');
    await expect(live).toHaveCount(1);
    const href = await live.first().getAttribute('href');
    expect(href).toMatch(/^https:\/\//);
    expect(href).not.toMatch(/app-dun-six-76\.vercel\.app/);
  });

  test('no migrated vercel host appears anywhere on /projects/ideaforge/', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto(`${BASE}/projects/ideaforge/`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    const html = await page.content();
    expect(html).not.toContain('app-dun-six-76.vercel.app');
  });

  test('no /vorn/ or /velaxis/ dead internal CTA appears', async ({ page }) => {
    for (const slug of ['vorn', 'velaxis']) {
      await page.goto(`${BASE}/projects/${slug}/`, { waitUntil: 'domcontentloaded' });
      const ctas = page.locator(`a[href="/${slug}/"]`);
      await expect(ctas).toHaveCount(0);
    }
  });

  test('readings on three project pages are the feed’s and carry no studio jargon', async ({ page }) => {
    test.setTimeout(120_000);
    for (const [url, slug] of [['/games/mindframe/', 'mindframe'], ['/games/vaultfront/', 'vaultfront'], ['/projects/vorn/', 'vorn']]) {
      const row = feedRow(slug);
      expect(row, `the public feed lists ${slug}`).toBeTruthy();
      const block = await openCard(page, url);
      const quote = await block.locator('.ignis-block-quote p').textContent();
      expect(quote, url).toContain(opening(row.voice));
      expect(quote.length, url).toBeGreaterThan(30);
      expect(quote, url).not.toMatch(/regime|surprise score|coverage \d+%|\bcycle\b|cohort|pillar authority|\bcommits?\b|\bblockers?\b/i);
    }
  });
});

test.describe('Oracle page', () => {
  test('renders headline + stats panel populates', async ({ page }) => {
    await page.goto(`${BASE}/oracle/`, { waitUntil: 'load' });
    await expect(page).toHaveURL(url => url.pathname === '/ignis/' && url.hash === '#oracle');
    await expect(page.getByRole('heading', { name: 'The Oracle.', exact: true })).toBeVisible();
    await expect(page.locator('#oracle-stat-total')).not.toHaveText('—', { timeout: 6000 });
    await expect(page.locator('#oracle-stat-green')).not.toHaveText('—');
  });

  test('feed renders one or more IGNIS blocks', async ({ page }) => {
    await page.goto(`${BASE}/oracle/`, { waitUntil: 'load' });
    const blocks = page.locator('#oracle-feed .ignis-project-block');
    await expect(blocks.first()).toBeVisible({ timeout: 8000 });
    const count = await blocks.count();
    expect(count).toBeGreaterThan(5);
  });

  test('velocity chart renders with populated stats', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto(`${BASE}/oracle/`, { waitUntil: 'load', timeout: 60_000 });
    const chart = page.locator('#oracle-velocity-chart');
    await expect(chart).toBeVisible({ timeout: 15_000 });
    // wait for population
    await expect(page.locator('#vel-commits')).not.toHaveText('—', { timeout: 15_000 });
    await expect(page.locator('#vel-repos')).not.toHaveText('—', { timeout: 5_000 });
    // Public-safe daily feeds intentionally omit private cognition history.
    // The chart must still render commit bars + the derived active-repo line;
    // the IGNIS line is asserted only when that optional series is present.
    await expect.poll(async () => {
      return page.locator('#vel-commit-bars rect').count();
    }, { timeout: 10_000 }).toBeGreaterThan(0);
    await expect.poll(async () => {
      const d = await page.locator('#vel-active-line').getAttribute('d');
      return d?.length || 0;
    }, { timeout: 10_000 }).toBeGreaterThan(20);
  });

  test('filter buttons toggle aria-pressed', async ({ page }) => {
    await page.goto(`${BASE}/oracle/`, { waitUntil: 'load' });
    const greenBtn = page.locator('.oracle-filter[data-filter="green"]');
    await greenBtn.click();
    await expect(greenBtn).toHaveAttribute('aria-pressed', 'true');
    const allBtn = page.locator('.oracle-filter[data-filter="all"]');
    await allBtn.click();
    await expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(greenBtn).toHaveAttribute('aria-pressed', 'false');
  });

  test('canonical IGNIS score populates without the retired duplicate gauge', async ({ page }) => {
    await page.goto(`${BASE}/oracle/`, { waitUntil: 'load' });
    await expect(page.locator('#ignis-live-score')).not.toHaveText('—');
    await expect(page.locator('#ignis-live-score')).toHaveText(/[\d,]+/);
    await expect(page.locator('#ignis-live-tier')).toContainText(/tier/i);
    await expect(page.locator('.oracle-ignis-card')).toHaveCount(0);
  });

  test('comparison share link is present and keeps the canonical destination', async ({ page }) => {
    await page.goto(`${BASE}/oracle/`, { waitUntil: 'load' });
    const shareBtn = page.getByRole('link', { name: 'Share this read', exact: true });
    await expect(shareBtn).toBeVisible();
    await expect(shareBtn).toHaveAttribute('href', /^\/ignis\/\?compare=/);
  });
});

test.describe('Navigation discoverability', () => {
  // Oracle should be linked from any page that carries the propagated nav.
  test('Studio dropdown links to the canonical IGNIS destination', async ({ page }) => {
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    const link = page.locator('.site-header .nav-dropdown a[href="/ignis/"]').first();
    await expect(link).toHaveText('IGNIS');
    await link.locator('xpath=ancestor::*[contains(@class, "has-dropdown")][1]').hover();
    await link.click();
    await expect(page).toHaveURL(url => url.pathname === '/ignis/');
    await expect(page.getByRole('heading', { name: 'The Oracle.', exact: true })).toBeAttached();
  });

  test('Footer intelligence column links directly to IGNIS', async ({ page }) => {
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    const footerOracle = page.locator('footer.site-footer a[href="/ignis/"]');
    await expect(footerOracle.first()).toHaveText('IGNIS');
  });
});
