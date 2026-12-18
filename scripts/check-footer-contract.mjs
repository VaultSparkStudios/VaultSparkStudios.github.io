#!/usr/bin/env node
/** Source-derived footer completeness contract for the canonical homepage shell. */
import fs from 'node:fs';
import path from 'node:path';
import { verifyFooterCompleteness } from './lib/footer-completeness.mjs';

const ROOT = process.cwd();
const INDEX = path.join(ROOT, 'index.html');
const OUT = path.join(ROOT, 'config', 'footer-manifest.json');
const WRITE = process.argv.includes('--write');
const SELF_TEST = process.argv.includes('--self-test');

export function linkKey(raw) {
  let value = String(raw || '').trim();
  if (!value || /^(mailto:|tel:|https?:\/\/)/i.test(value)) return '';
  value = value.replace(/[?#].*$/, '');
  if (value.length > 1) value = value.replace(/\/+$/, '');
  return value.toLowerCase();
}

function section(html, re, label) {
  const match = html.match(re);
  if (!match) throw new Error(`${label} section missing`);
  return match[0];
}

export function hrefs(html) {
  return [...html.matchAll(/\bhref=["']([^"']+)["']/gi)]
    .map((match) => match[1])
    .filter((href) => linkKey(href))
    .filter((href, index, all) => all.findIndex((candidate) => linkKey(candidate) === linkKey(href)) === index);
}

export function deriveManifest(html) {
  const header = section(html, /<nav class="nav-center"[\s\S]*?<\/nav>/i, 'primary nav');
  const footer = section(html, /<footer class="site-footer"[\s\S]*?<\/footer>/i, 'footer');
  const footerLinks = hrefs(footer);
  const legalPages = ['/privacy/', '/cookies/', '/terms/', '/data-deletion/', '/contact/'];
  return {
    schemaVersion: '1.0',
    source: 'index.html canonical shell',
    headerLinks: hrefs(header),
    footerLinks,
    footerOnly: footerLinks.filter((href) => !hrefs(header).some((candidate) => linkKey(candidate) === linkKey(href))),
    legalPages,
  };
}

export function verify(manifest) {
  const footer = new Set((manifest.footerLinks || []).map(linkKey).filter(Boolean));
  const required = [...(manifest.headerLinks || []), ...(manifest.footerOnly || []), ...(manifest.legalPages || [])]
    .map(linkKey).filter(Boolean);
  const missing = [...new Set(required)].filter((key) => !footer.has(key));
  return { ok: missing.length === 0, missing };
}

const ORIGIN = 'https://vaultsparkstudios.com';
const localHrefs = (html) => [...new Set([...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map((m) => m[1].replace(/&amp;/g, '&')).filter((h) => /^\/(?!\/)/.test(h) || h.startsWith(ORIGIN)))];
const routeOf = (href) => new URL(href, ORIGIN).pathname;

/**
 * CANON-042 inventory. publicPages comes from sitemap.xml, which the footer
 * generator never reads, so a page nobody linked is a failure here. A page not
 * linked directly must be linked by an index the footer links directly:
 * stories by /news/archive/, everything else by /sitemap-page/.
 * Pages marked noindex (sign-in, portals, admin, offline) are not public pages.
 */
export function deriveInventory({ shell, sitemap, readPage }) {
  const header = localHrefs(section(shell, /<nav class="nav-center"[\s\S]*?<\/nav>/i, 'primary nav'));
  const footer = localHrefs(section(shell, /<footer class="site-footer"[\s\S]*?<\/footer>/i, 'footer'));
  const direct = new Set(footer.filter((h) => !/[?#]/.test(h)).map(routeOf));
  const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => routeOf(m[1]));
  const indexOf = (route) => (/^\/news\/\d{4}-\d{2}-\d{2}\//.test(route) ? '/news/archive/' : '/sitemap-page/');
  const publicPages = routes.map((href) => (direct.has(href) ? { href } : { href, index: indexOf(href) }));
  const known = new Set(routes);
  const resourceIndexes = ['/sitemap-page/', '/news/archive/'].map((href) => {
    const body = readPage(href).replace(/<(header|footer)\b[\s\S]*?<\/\1>/gi, '');
    return { href, linkedPages: [...new Set(localHrefs(body).map(routeOf))].filter((r) => known.has(r) && r !== href) };
  });
  return { siteOrigin: ORIGIN, headerLinks: header, footerLinks: footer, legalPages: ['/privacy/', '/cookies/', '/terms/', '/data-deletion/', '/contact/', '/dmca/', '/subscription-terms/'], publicPages, resourceIndexes };
}

if (SELF_TEST) {
  const fixture = '<nav class="nav-center"><a href="/a/#x">A</a></nav><footer class="site-footer"><a href="/a/">A</a><a href="/privacy/">Privacy</a><a href="/cookies/">Cookies</a><a href="/terms/">Terms</a><a href="/data-deletion/">Data</a><a href="/contact/">Contact</a></footer>';
  const manifest = deriveManifest(fixture);
  const bad = { ...manifest, footerLinks: ['/privacy/'] };
  const cases = [
    ['hash and slash normalize', linkKey('/a/#x') === '/a'],
    ['complete fixture passes', verify(manifest).ok],
    ['missing header link fails', !verify(bad).ok && verify(bad).missing.includes('/a')],
    ['a sitemap page no index links fails', (() => {
      const legal = ['/privacy/', '/cookies/', '/terms/', '/data-deletion/', '/contact/', '/dmca/', '/subscription-terms/'];
      const shell = `<nav class="nav-center"><a href="/a/#x">A</a></nav><footer class="site-footer">${['/a/#x', '/sitemap-page/', '/news/archive/', ...legal].map((h) => `<a href="${h}">x</a>`).join('')}</footer>`;
      const sitemap = ['/sitemap-page/', '/news/archive/', ...legal, '/b/', '/news/2026-01-01/s/'].map((r) => `<loc>${ORIGIN}${r}</loc>`).join('');
      const pages = { '/sitemap-page/': '<a href="/b/">b</a>', '/news/archive/': '<a href="/news/2026-01-01/s/">s</a>' };
      const run = (p) => verifyFooterCompleteness(deriveInventory({ shell, sitemap, readPage: (r) => p[r] }));
      return run(pages).ok && run({ ...pages, '/sitemap-page/': '<a href="/privacy/">p</a>' }).missingPublicPages.includes('/b');
    })()],
  ];
  cases.forEach(([name, ok]) => console.log(`  ${ok ? 'ok' : 'fail'} ${name}`));
  process.exit(cases.every(([, ok]) => ok) ? 0 : 1);
}

const derived = deriveManifest(fs.readFileSync(INDEX, 'utf8'));
const result = verify(derived);
const inventoryInput = deriveInventory({
  shell: fs.readFileSync(INDEX, 'utf8'),
  sitemap: fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'),
  readPage: (route) => fs.readFileSync(path.join(ROOT, route, 'index.html'), 'utf8'),
});
// The shared studio checker reads this file in the next build step. It changes
// with every published story, so it is rebuilt on each run and never committed.
fs.mkdirSync(path.join(ROOT, '.cache'), { recursive: true });
fs.writeFileSync(path.join(ROOT, '.cache', 'footer-inventory.json'), `${JSON.stringify(inventoryInput)}\n`);
const inventory = verifyFooterCompleteness(inventoryInput);
if (!inventory.ok) {
  console.error(`check-footer-contract: ${inventory.detail}`);
  process.exit(1);
}
console.log(`check-footer-contract: ${inventory.detail} (${inventory.indexedPageCount} through an index)`);
if (WRITE) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(derived, null, 2)}\n`, 'utf8');
}
if (!result.ok) {
  console.error(`check-footer-contract: footer missing ${result.missing.length}: ${result.missing.join(', ')}`);
  process.exit(1);
}
if (!WRITE) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== `${JSON.stringify(derived, null, 2)}\n`) {
    console.error('check-footer-contract: manifest drift; run --write');
    process.exit(1);
  }
}
console.log(`check-footer-contract: ok (${derived.headerLinks.length} header · ${derived.footerLinks.length} footer)`);
