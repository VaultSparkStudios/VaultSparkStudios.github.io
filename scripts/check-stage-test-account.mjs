#!/usr/bin/env node
// @verification-scope operator-preflight
/**
 * check-stage-test-account.mjs — can the staging test account finish a sign-in today?
 *
 * WHY (S435). Session 434 found inside a release window that the account stops at "verify
 * your email", so a finished candidate waited on a person. Run this before opening a window.
 *
 * It signs in on the Obelisk STAGING service only, with the staging-only test account from
 * the secrets gateway, and stops at the return address: the browser never opens the
 * website's callback, so no session, member record or test data is created on staging.
 * The account name, codes and return parameters are never printed.
 *
 *   node scripts/check-stage-test-account.mjs [--json]
 *   node scripts/check-stage-test-account.mjs --self-test
 *
 * Exit 0: sign-in completes. Exit 1: it stops; the output names where. Exit 2: not measured.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { printHelpIfRequested } from './lib/cli-contract.mjs';

const WEBSITE = 'https://website.staging.vaultsparkstudios.com';
const ISSUER = 'https://staging.obeliskgate.com';
const NEXT = {
  ready: 'The account can sign in. A release window can open.',
  'email-unverified': `The Studio Owner verifies the address once, in the browser that holds the passkey: ${ISSUER}/auth/email`,
  'code-refused': 'Check the stored authenticator secret for website.stage-test-account.',
  'consent-needed': 'The account must approve the website once on the staging service.',
  'stopped-elsewhere': 'Open the staging sign-in page and look at the step after the code.',
};

/** Decide the outcome from facts only; page text is reduced to booleans before it gets here. */
export function classifyAccountState({ submitStatus, returned, asksEmail, asksConsent }) {
  if (returned) return 'ready';
  if (submitStatus !== 200) return 'code-refused';
  if (asksEmail) return 'email-unverified';
  if (asksConsent) return 'consent-needed';
  return 'stopped-elsewhere';
}

/** The website's callback, and nothing else on the website. */
export function isWebsiteCallback(url) {
  let u; try { u = new URL(url); } catch { return false; }
  return u.origin === WEBSITE && u.searchParams.has('code') && u.searchParams.has('state');
}

function selfTest() {
  const cases = [
    ['a return with a code means ready', classifyAccountState({ submitStatus: 200, returned: true, asksEmail: true }) === 'ready'],
    ['an email request is named', classifyAccountState({ submitStatus: 200, returned: false, asksEmail: true, asksConsent: true }) === 'email-unverified'],
    ['a refused code is not mistaken for an email stop', classifyAccountState({ submitStatus: 401, returned: false, asksEmail: true }) === 'code-refused'],
    ['a consent page is named', classifyAccountState({ submitStatus: 200, returned: false, asksConsent: true }) === 'consent-needed'],
    ['an unknown page never passes', classifyAccountState({ submitStatus: 200, returned: false }) === 'stopped-elsewhere'],
    ['only the website callback is recognised', isWebsiteCallback(`${WEBSITE}/callback?code=a&state=b`) && !isWebsiteCallback(`${WEBSITE}/login`) && !isWebsiteCallback('https://example.com/?code=a&state=b')],
    ['every outcome has a next step', ['ready', 'email-unverified', 'code-refused', 'consent-needed', 'stopped-elsewhere'].every((state) => NEXT[state])],
  ];
  for (const [name, ok] of cases) console.log(`  ${ok ? '✓' : '✗'} ${name}`);
  console.log(`check-stage-test-account --self-test: ${cases.filter(([, ok]) => ok).length}/${cases.length}`);
  return cases.every(([, ok]) => ok) ? 0 : 1;
}

async function measure() {
  const { chromium } = await import('playwright');
  const { openManualTotpSignin, isOrdinaryTotpSubmit } = await import('./lib/current-stage-native-entry.mjs');
  const { plan } = await import('./lib/current-stage-native-observer.mjs');
  const { CAPABILITY, NAME_KEY, SECRET_KEY } = await import('./stage-test-account-signin.mjs');
  const { base32Decode, freshStep, hotp } = await import('./lib/stage-test-account-totp.mjs');
  const { getSecret } = await import('./lib/secrets.mjs');
  const name = getSecret(NAME_KEY, CAPABILITY), secret = getSecret(SECRET_KEY, CAPABILITY);
  if (!name || !secret) throw Error('account credentials unavailable');
  const key = base32Decode(secret);
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ acceptDownloads: false });
    let returned = false;
    // Stop at the return address. The unused code expires on the staging service.
    await context.route((url) => isWebsiteCallback(url.href), (route) => { returned = true; return route.abort(); });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    await page.goto(WEBSITE + plan('member', 'signin').entry, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    const decline = page.locator('.vs-cookie-banner #cookieDecline');
    if (await decline.isVisible()) await decline.click();
    await page.locator('#obelisk-sign-in').click();
    await page.waitForURL((url) => url.origin === ISSUER, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    const form = await openManualTotpSignin(page, ISSUER);
    if (new URL(form).origin !== ISSUER) throw Error('unexpected sign-in address');
    const { step, waitMs } = freshStep(Date.now());
    if (waitMs) await page.waitForTimeout(waitMs);
    if (page.url() !== form) throw Error('sign-in page changed');
    await page.locator('[data-user]').fill(name);
    await page.locator('[data-totp]').fill(hotp(key, step));
    const [response] = await Promise.all([
      page.waitForResponse((r) => isOrdinaryTotpSubmit(r, ISSUER), { timeout: 30_000 }),
      page.locator('[data-action="totp-signin"]').click(),
    ]);
    const facts = { submitStatus: response.status(), returned: false, asksEmail: false, asksConsent: false };
    for (let i = 0; i < 15 && !returned; i += 1) {
      await page.waitForTimeout(1000);
      const seen = await page.evaluate(() => {
        const text = document.body.innerText.toLowerCase();
        return { asksEmail: /verify your (email|address)|confirm your email/.test(text), asksConsent: /\b(allow|approve|continue as)\b/.test(text) };
      }).catch(() => null);
      if (seen) Object.assign(facts, seen);
      if (facts.asksEmail && i >= 3) break;
    }
    return classifyAccountState({ ...facts, returned });
  } finally {
    key.fill(0);
    await browser.close();
  }
}

async function main(args) {
  if (printHelpIfRequested(args, 'Usage: node scripts/check-stage-test-account.mjs [--json | --self-test | --help]\nSigns in on the staging identity service with the test account and names where it stops.')) return 0;
  if (args.includes('--self-test')) return selfTest();
  let state, reason;
  try { state = await measure(); }
  catch (error) { state = 'not-measured'; reason = error.name === 'TimeoutError' ? 'timeout' : String(error.message).split('\n')[0].replace(/https?:\S+/g, '[address]').slice(0, 120); }
  const result = { check: 'stage-test-account', state, checkedAt: new Date().toISOString(), next: NEXT[state] ?? 'Run the check again.', ...(reason ? { reason } : {}) };
  console.log(args.includes('--json') ? JSON.stringify(result) : `${state === 'ready' ? '✓' : '⛔'} staging test account: ${state}\n  ${result.next}${reason ? `\n  ${reason}` : ''}`);
  return state === 'ready' ? 0 : state === 'not-measured' ? 2 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
