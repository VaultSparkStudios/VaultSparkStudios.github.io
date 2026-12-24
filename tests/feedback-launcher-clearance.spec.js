// The floating Feedback launcher must never sit on a control a visitor came to
// press. Session 436: on a 390 by 844 phone the Invite page opened with the
// launcher over the start of "Sign in to your account".
const { test, expect } = require('@playwright/test');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(BASE);
const PHONES = [[320, 568], [360, 640], [375, 667], [390, 844], [428, 926]];
const PENDING = 'the served Feedback script predates the step-aside behavior (application release pending)';

async function openInvite(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => localStorage.setItem('vs_cookie_consent', 'declined'));
  await page.goto(`${BASE}/invite/`, { waitUntil: 'load' });
  const toggle = page.locator('[data-micro-feedback-root] .micro-feedback-toggle');
  await toggle.waitFor({ state: 'attached', timeout: 15000 });
  const stepsAside = await page.evaluate(() => Boolean(window.VSFeedback && window.VSFeedback.stepsAside));
  // A local preview serves this checkout, so the behavior must be there. Only a
  // deployed site may still carry the older script.
  if (LOCAL) expect(stepsAside, 'the local Feedback script steps aside').toBe(true);
  // Late placement passes run up to four seconds after load; wait for the page to settle.
  await page.waitForTimeout(1800);
  return { toggle, stepsAside };
}

// Put a control's middle row on the launcher's resting row, or as near as the
// page allows, then report which element a tap would reach at five points across it.
async function tapTargetsUnderLauncher(page, label) {
  await page.evaluate((text) => {
    const control = [...document.querySelectorAll('a,button')].find((el) => el.textContent.trim() === text);
    const root = document.querySelector('[data-micro-feedback-root]');
    const toggle = root && root.querySelector('.micro-feedback-toggle');
    if (!control || !toggle) return;
    const rest = root.getBoundingClientRect().top + toggle.offsetTop + toggle.offsetHeight / 2;
    const box = control.getBoundingClientRect();
    window.scrollTo(0, Math.max(0, window.scrollY + box.top + box.height / 2 - rest));
  }, label);
  await page.waitForTimeout(600);
  return page.evaluate((text) => {
    const control = [...document.querySelectorAll('a,button')].find((el) => el.textContent.trim() === text);
    if (!control) return { found: false };
    const box = control.getBoundingClientRect();
    const y = box.top + box.height / 2;
    const hits = [0.06, 0.25, 0.5, 0.75, 0.94].map((f) => {
      const el = document.elementFromPoint(box.left + box.width * f, y);
      return Boolean(el && (el === control || control.contains(el)));
    });
    return { found: true, inView: y > 0 && y < window.innerHeight, hits };
  }, label);
}

// Scroll a little at a time until nothing interactive is under the resting place.
async function scrollUntilReturned(page) {
  const root = page.locator('[data-micro-feedback-root]');
  for (let i = 0; i < 40; i++) {
    if ((await root.getAttribute('data-yield')) === null) return true;
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(350);
  }
  return (await root.getAttribute('data-yield')) === null;
}

async function backToTop(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
}

test.describe('Feedback launcher clearance on phones', () => {
  for (const [width, height] of PHONES) {
    test(`Invite at ${width}x${height}: both account buttons receive every tap under the launcher's row`, async ({ page }) => {
      const { stepsAside } = await openInvite(page, width, height);
      test.skip(!stepsAside, PENDING);
      for (const label of ['Sign in to your account', 'Create your Studio account']) {
        const result = await tapTargetsUnderLauncher(page, label);
        expect(result.found, `${label} exists`).toBe(true);
        expect(result.inView, `${label} is in the window at ${width}x${height}`).toBe(true);
        expect(result.hits, `${label} at ${width}x${height}`).toEqual([true, true, true, true, true]);
      }
    });
  }

  test('the launcher steps aside on first view and returns when its place is clear', async ({ page }) => {
    const { toggle, stepsAside } = await openInvite(page, 390, 844);
    test.skip(!stepsAside, PENDING);
    // At this size the resting place is over the sign-in button on first view.
    const root = page.locator('[data-micro-feedback-root]');
    await expect(root).toHaveAttribute('data-yield', 'hidden');
    expect(await scrollUntilReturned(page), 'the launcher came back within 2,400 pixels of scrolling').toBe(true);
    const reachable = await toggle.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return Boolean(top && (top === el || el.contains(top)));
    });
    expect(reachable).toBe(true);
    await toggle.click();
    await expect(page.locator('[data-micro-feedback-root] .micro-feedback-shell')).toBeVisible();
  });

  test('keyboard focus brings a hidden launcher back', async ({ page }) => {
    const { toggle, stepsAside } = await openInvite(page, 390, 844);
    test.skip(!stepsAside, PENDING);
    const root = page.locator('[data-micro-feedback-root]');
    await expect(root).toHaveAttribute('data-yield', 'hidden');
    // Arrive with the Tab key, as a keyboard user does: start on the control just
    // before the launcher in the page and press Tab.
    await toggle.evaluate((el) => {
      const tabbable = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
        .filter((node) => node.tabIndex >= 0 && !node.disabled && node.getClientRects().length > 0);
      const before = tabbable[tabbable.indexOf(el) - 1];
      if (before) before.focus({ preventScroll: true });
    });
    let focused = false;
    for (let i = 0; i < 6 && !focused; i++) {
      await page.keyboard.press('Tab');
      focused = await toggle.evaluate((el) => document.activeElement === el);
    }
    expect(focused, 'the launcher is reachable with the keyboard while hidden').toBe(true);
    await page.waitForTimeout(400);
    await expect(root).not.toHaveAttribute('data-yield', 'hidden');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-micro-feedback-root] .micro-feedback-shell')).toBeVisible();
  });

  test('opening and closing with a tap does not pin the launcher over a button', async ({ page }) => {
    const { toggle, stepsAside } = await openInvite(page, 390, 844);
    test.skip(!stepsAside, PENDING);
    const root = page.locator('[data-micro-feedback-root]');
    expect(await scrollUntilReturned(page)).toBe(true);
    await toggle.click();
    await expect(root.locator('.micro-feedback-shell')).toBeVisible();
    await toggle.click();
    await expect(root.locator('.micro-feedback-shell')).toBeHidden();
    // The tap left focus on the launcher. It must still give way to the sign-in button.
    await backToTop(page);
    await expect(root).toHaveAttribute('data-yield', 'hidden');
  });

  test('after feedback is saved the launcher steps aside again', async ({ page }) => {
    // Nothing leaves this computer: the anonymous vote is not sent from a test.
    await page.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
    const { toggle, stepsAside } = await openInvite(page, 390, 844);
    test.skip(!stepsAside, PENDING);
    const root = page.locator('[data-micro-feedback-root]');
    expect(await scrollUntilReturned(page)).toBe(true);
    await toggle.click();
    const groups = root.locator('.micro-feedback-form .micro-feedback-group');
    const count = await groups.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) await groups.nth(i).locator('.micro-feedback-option').first().click();
    await root.locator('.micro-feedback-form button[type="submit"]').click();
    // The launcher is rebuilt closed shortly after the save.
    await expect(root.locator('.micro-feedback-shell')).toBeHidden({ timeout: 3000 });
    await backToTop(page);
    await expect(root).toHaveAttribute('data-yield', 'hidden');
  });

  test('a link narrower than a quarter of the launcher is still cleared', async ({ page }) => {
    const { stepsAside } = await openInvite(page, 390, 844);
    test.skip(!stepsAside, PENDING);
    const root = page.locator('[data-micro-feedback-root]');
    expect(await scrollUntilReturned(page)).toBe(true);
    // A 24-pixel link placed between the points a three-column grid would sample.
    await page.evaluate(() => {
      const host = document.querySelector('[data-micro-feedback-root]');
      const toggle = host.querySelector('.micro-feedback-toggle');
      const box = host.getBoundingClientRect();
      const link = document.createElement('a');
      link.href = '#narrow';
      link.textContent = 'FAQ';
      link.id = 'narrow-test-link';
      link.style.cssText = `position:fixed;left:${box.left + toggle.offsetLeft + 20}px;top:${box.top + toggle.offsetTop + 12}px;width:24px;height:18px;overflow:hidden;z-index:1;background:#fff;`;
      document.body.appendChild(link);
      window.dispatchEvent(new Event('scroll'));
    });
    await page.waitForTimeout(500);
    await expect(root).toHaveAttribute('data-yield', 'hidden');
    const reaches = await page.evaluate(() => {
      const link = document.getElementById('narrow-test-link');
      const box = link.getBoundingClientRect();
      return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === link;
    });
    expect(reaches, 'a tap on the narrow link reaches the link').toBe(true);
  });
});
