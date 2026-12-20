// The Projects page filter: every button shows only its own status, without a script error.
import { test, expect } from '@playwright/test';

test('each project filter shows only the matching cards', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/projects/', { waitUntil: 'load' });

  const cards = page.locator('#projects-grid .project-card');
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);
  const statuses = await cards.evaluateAll((list) => list.map((card) => card.dataset.status));

  for (const status of ['sparked', 'forge', 'vaulted']) {
    const button = page.locator(`.filter-btn[data-filter="${status}"]`);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    const expected = statuses.filter((value) => value === status).length;
    await expect(cards.filter({ visible: true })).toHaveCount(expected);
    await expect(page.locator(`#projects-grid .project-card[data-status="${status}"]`).filter({ visible: true })).toHaveCount(expected);
    await expect(page.locator('#projects-empty')).toBeVisible({ visible: expected === 0 });
  }

  await page.locator('.filter-btn[data-filter="all"]').click();
  await expect(cards.filter({ visible: true })).toHaveCount(total);
  expect(errors).toEqual([]);
});
