#!/usr/bin/env node
// check-critical-shell-geometry.mjs — guards first-paint geometry that prevents
// async stylesheet CLS regressions on desktop/tablet/mobile shells.
//
// S356: also guards The Desk wire strip — a fixed 44px slot rendered as the last
// child of .site-header by propagate-nav buildNav. Its height, fixed label basis,
// flexible headline and compact phone label must exist in both the critical shell and
// style.css, the drawer must be offset below it, and buildNav must still render
// the static slot. Any one of those missing turns a zero-CLS strip into a shift.

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const SELF_TEST = process.argv.includes('--self-test');
// Keeps every primary link on one row when the visitor's system font is wide.
const NAV_SIZE = '@media(min-width:1025px){.nav{gap:.8rem}.nav-center{gap:.25rem}.nav-right{gap:.45rem}.nav-center>a,.nav-center>.nav-item>a{display:inline-flex;align-items:center;min-height:44px;padding-inline:.6rem}}';
const PHONE_DESK = '@media(max-width:640px){.desk-wire__inner{gap:.5rem}.desk-wire__brand,.desk-wire__label{flex-basis:5rem}.desk-wire__short{display:inline}.desk-wire__label [data-desk-wire-label],.desk-wire__cta,.desk-wire__long{display:none}.desk-wire__link,.desk-wire__subscribe{font-size:.8125rem}.desk-wire__button{gap:.3rem;padding-inline:.55rem}}';
const ROW_CONTRACT = '.site-header .container{width:min(calc(100% - 2rem),1520px)}.site-header .nav-center{min-width:0;max-width:54rem;justify-content:space-evenly;flex-wrap:wrap}.site-header .nav-center>a:not(.nav-discovery),.site-header .nav-center>.nav-item>a{padding-inline:.35rem}.site-header .nav-center>.nav-item>a{gap:.26rem}.site-header .nav-center .caret{font-size:.57rem}';
const WIDE_HEADER_CONTRACT = '@media(min-width:1451px){.site-header .nav-center a{font-size:1rem}.site-header .brand small{display:block}.site-header .brand .brand-suffix{display:inline}}';
const normalizeCss = value => String(value || '').replace(/\s+/g, '').replace(/;}/g, '}');

function hasPhoneDesk(css) {
  const normalized = normalizeCss(css);
  return normalized.includes(normalizeCss(PHONE_DESK)) &&
    !/\.desk-wire\{[^}]*display:none|--desk-wire-height:0(?:px)?[;}]/.test(normalized);
}

function paletteCompactRule(source = '') {
  const match = source.match(/@media\s*\(min-width:\s*1025px\)\s*and\s*\(max-width:\s*1450px\)/);
  if (!match) return '';
  const start = source.indexOf('{', match.index); let depth = 0;
  if (start < 0) return '';
  for (let i = start; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(match.index, i + 1);
  }
  return '';
}

const REQUIRED_CRITICAL_PATTERNS = [
  {
    id: 'tablet-container-padding',
    pattern: /@media\(min-width:641px\) and \(max-width:1024px\)\{\.container\{padding-left:1\.5rem;padding-right:1\.5rem\}\}/,
  },
  {
    id: 'mobile-brand-collapse',
    pattern: /@media\(max-width:768px\)\{\.brand small,\.brand \.brand-suffix\{display:none\}[\s\S]*?\.brand img\{width:32px;height:32px\}\}/,
  },
  {
    id: 'mobile-nav-collapse',
    pattern: /@media\(max-width:1024px\)\{\.nav-center\{display:none\}[\s\S]*?\.nav-right \.nav-icon-link\{display:none\}\}/,
  },
  {
    id: 'hero-ticker-reservation',
    pattern: /\.hero-ticker\{min-height:44px;display:flex;align-items:center;justify-content:center\}/,
  },
  {
    id: 'theme-picker-critical-slot',
    pattern: /\.theme-picker\{position:relative;flex:0 0 92px;min-width:0\}[\s\S]*?\.theme-picker-btn\{[\s\S]*?min-width:92px[\s\S]*?\}/,
  },
  { id: 'theme-picker-button-fill', pattern: /\.theme-picker-btn\{[^}]*width:100%;[^}]*min-width:92px/ },
  {
    id: 'homepage-visible-wordmark-lcp',
    pattern: /\.forge-letter\{opacity:1\}/,
  },
  // S358 nav-right reservation. `.nav-signin` and `.nav-icon-link` had no
  // critical geometry at all, so on the two async-CSS routes (/ and /status/)
  // they resized at the stylesheet swap — the icon 18x24.8 -> 34x34 and the
  // sign-in link 48.5 -> 69.8 wide — moving `.nav-right`. The palette trigger
  // and the three min-width bands reserve the two JS-injected controls; drop
  // any one of them and the ~0.0021 shift returns on every route.
  { id: 'nav-signin-critical-geometry', pattern: /\.nav-signin\{color:var\(--muted\);font-size:\.88rem;font-weight:600;padding:\.44rem \.8rem;border-radius:8px;white-space:nowrap\}/ },
  { id: 'nav-icon-link-critical-geometry', pattern: /\.nav-icon-link\{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;/ },
  { id: 'palette-trigger-critical-pin', pattern: /\.nav-right \.vs-palette-loader-trigger\{flex:0 0 86px\}/ },
  { id: 'nav-right-phone-reservation', pattern: /@media\(max-width:640px\)\{\.nav-right\{min-width:139\.6px\}\}/ },
  { id: 'nav-right-small-tablet-reservation', pattern: /@media\(min-width:641px\) and \(max-width:720px\)\{\.nav-right\{min-width:241\.2px\}\}/ },
  { id: 'nav-right-tablet-reservation', pattern: /@media\(min-width:721px\) and \(max-width:1024px\)\{\.nav-right\{min-width:145\.6px\}\}/ },
  // The desktop compaction block (style.css `@media (min-width: 1025px)`) was
  // missing from the critical shell, so at first paint every nav-center link
  // was 14.4-18px wider and the two .nav gaps 6.4px wider. .nav-center then
  // overflowed and pushed .nav-right 71.1px right of its settled x — measured
  // on the async-CSS routes (/ and /status/) as a ~0.0021 shift naming
  // .nav-right as a source even though its own width never changed.
  { id: 'desktop-nav-compaction', pattern: { test: value => value.includes(NAV_SIZE) } },
  { id: 'desktop-brand-fit', pattern: /@media\(min-width:1025px\)\{\.site-header \.brand small,\.site-header \.brand \.brand-suffix\{display:none\}\}/ },
  { id: 'desk-wire-height-reservation', pattern: /\.desk-wire\{height:44px;overflow:hidden;/ },
  { id: 'desk-wire-label-fixed-basis', pattern: /\.desk-wire__label\{flex:0 0 9\.5rem;/ },
  { id: 'desk-wire-headline-flex-ellipsis', pattern: /\.desk-wire__headline\{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\}/ },
  { id: 'desk-wire-compact-row', pattern: { test: hasPhoneDesk } },
];

const REQUIRED_STYLE_PATTERNS = [
  {
    id: 'hero-ticker-full-css',
    pattern: /\.hero-ticker\s*\{[\s\S]*?min-height:\s*44px;[\s\S]*?display:\s*flex;[\s\S]*?align-items:\s*center;[\s\S]*?justify-content:\s*center;[\s\S]*?\}/,
  },
  { id: 'desk-wire-height-full-css', pattern: /\.desk-wire\s*\{[^}]*?height:\s*44px;[^}]*?overflow:\s*hidden;/ },
  { id: 'desk-wire-label-basis-full-css', pattern: /\.desk-wire__label\s*\{[^}]*?flex:\s*0 0 9\.5rem;/ },
  { id: 'desk-wire-compact-row-full-css', pattern: { test: hasPhoneDesk } },
  { id: 'desk-wire-drawer-offset', pattern: /body:has\(\.site-header \.desk-wire\) \.nav-center\.open\s*\{\s*top:\s*calc\(var\(--nav-height\) \+ var\(--desk-wire-height\)\);/ },
  // S358. `.theme-picker` must claim the same 92px that `.nav-right::after`
  // reserves. style.css declared no basis, so routes generated without a
  // critical block (/news/) rendered an 81px picker into the 92px hole.
  { id: 'theme-picker-slot-full-css', pattern: /\.theme-picker\s*\{[^}]*flex:\s*0 0 92px;[^}]*min-width:\s*0;/ },
  { id: 'theme-picker-button-fill-full-css', pattern: /\.theme-picker-btn\s*\{[^}]*width:\s*100%;[^}]*min-width:\s*92px;/ },
  { id: 'palette-trigger-pin-full-css', pattern: /\.nav-right \.vs-palette-loader-trigger\s*\{[^}]*flex:\s*0 0 86px;/ },
  { id: 'nav-right-phone-reservation-full-css', pattern: /@media \(max-width: 640px\)\s*\{\s*\.nav-right\s*\{\s*min-width:\s*139\.6px;/ },
  { id: 'nav-right-small-tablet-reservation-full-css', pattern: /@media \(min-width: 641px\) and \(max-width: 720px\)\s*\{\s*\.nav-right\s*\{\s*min-width:\s*241\.2px;/ },
  { id: 'nav-right-tablet-reservation-full-css', pattern: /@media \(min-width: 721px\) and \(max-width: 1024px\)\s*\{\s*\.nav-right\s*\{\s*min-width:\s*145\.6px;/ },
  // The critical shell mirrors this block verbatim; if it is edited here and
  // not there, first paint diverges from the stylesheet again.
  { id: 'desktop-nav-compaction-full-css', pattern: { test: value => normalizeCss(value).includes(normalizeCss(NAV_SIZE)) } },
  { id: 'desktop-brand-fit-full-css', pattern: /@media \(min-width: 1025px\)\s*\{\s*\.site-header \.brand small, \.site-header \.brand \.brand-suffix \{ display: none; \}\s*\}/ },
];

const REQUIRED_NAV_PATTERNS = [
  { id: 'desk-wire-static-slot', pattern: /<div class="desk-wire" data-desk-wire>[\s\S]{0,1500}?<\/div>\n {4}<\/div>\n {2}<\/header>`;/ },
  { id: 'desk-wire-no-js-fallback-link', pattern: /<a class="desk-wire__link" href="\/news\/" data-desk-wire-link/ },
  { id: 'desk-wire-subscribe', pattern: /<a class="desk-wire__subscribe" href="\/dispatch\/#dispatch-h-dispatch-page" aria-label="Subscribe to The Desk">/ },
];

const REQUIRED_MATRIX_PATTERNS = [
  { id: 'tablet-profile', pattern: /'tablet:768x1024:dark:2200(?::\d+)?'/ },
  { id: 'tablet-light-profile', pattern: /'tablet-light:768x1024:light:2400(?::\d+)?'/ },
  { id: 'batch-size-flag', pattern: /valueFor\('--batch-size'\)/ },
  { id: 'disk-preflight-flag', pattern: /valueFor\('--min-disk-mb'\)/ },
];

// Shell filenames are accepted only through the producer's manifest identity.
// The loader embeds the fingerprinted interview path, so compare its actual
// bytes with the normalized source plus that one verified child substitution.
function membershipFailures(membershipSource, shellManifest, readAsset) {
  const failures = [];
  const rawLoader = 'assets/membership-idle-loader.js';
  const scripts = [...membershipSource.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/g)];
  const loaders = scripts.filter((match) => match[1].startsWith('/assets/membership-idle-loader'));
  let expectedPath = rawLoader;
  if (loaders.some((match) => match[1] !== '/' + rawLoader)) {
    try {
      const verifyEntry = (key, source, expectedText = null) => {
        const entry = shellManifest?.assets?.[key];
        if (!entry || entry.source !== source || !/^[a-f0-9]{10}$/.test(entry.hash || '')
            || entry.path !== source.slice(0, -3) + '.shell-' + entry.hash + '.js') {
          throw new Error('invalid shell mapping');
        }
        const bytes = Buffer.from(readAsset(entry.path));
        if (createHash('sha256').update(bytes).digest('hex').slice(0, 10) !== entry.hash) {
          throw new Error('stale shell hash');
        }
        const expected = expectedText ?? Buffer.from(readAsset(source)).toString('utf8').replace(/\r\n/g, '\n');
        if (!bytes.equals(Buffer.from(expected, 'utf8'))) throw new Error('shell bytes differ from source');
        return entry;
      };
      const child = verifyEntry('membershipInterview', 'assets/membership-interview.js');
      const expectedLoader = Buffer.from(readAsset(rawLoader)).toString('utf8').replace(/\r\n/g, '\n')
        .replace(/\/assets\/membership-interview(?:\.shell-[a-f0-9]{10})?\.js(?:\?[^'"]*)?/g, '/' + child.path);
      expectedPath = verifyEntry('membershipIdleLoader', rawLoader, expectedLoader).path;
    } catch {
      failures.push('membership/index.html: invalid membership-idle-loader-manifest');
      expectedPath = null;
    }
  }
  if (loaders.length !== 1 || !expectedPath
      || loaders[0][0] !== '<script src="/' + expectedPath + '" defer></script>') {
    failures.push('membership/index.html: missing membership-idle-loader-script');
  }
  // Direct rank scripts defeat idle loading, regardless of defer/attribute order.
  if (scripts.some((match) => /^\/assets\/rank-projector(?:\.shell-[a-f0-9]{10})?\.js(?:[?#].*)?$/.test(match[1]))) {
    failures.push('membership/index.html: unexpected membership-no-eager-rank-projector');
  }
  return failures;
}

function extractCriticalShell(source) {
  const match = source.match(/const CRITICAL_SHELL_CSS = '([\s\S]*?)';/);
  const brand = source.match(/const DESKTOP_BRAND_CSS = '([^']*)';/);
  const consumesBrand = /const RESPONSIVE_CRITICAL_SHELL_CSS = \(CRITICAL_SHELL_CSS \+ RANK_THEME_CSS \+ DESKTOP_BRAND_CSS(?: \+ DISCOVERY_NAV_CSS)?\)/.test(source);
  return match ? (match[1] + (brand && consumesBrand ? brand[1] : ''))
    .replace('.brand{display:inline-flex;align-items:center;gap:.85rem;font-weight:700;flex-shrink:0}', '.brand{display:inline-flex;align-items:center;gap:.85rem;font-weight:700;flex-shrink:0;min-height:44px}')
    .replace('.hamburger{display:none}', '.hamburger{display:none;flex-direction:column;justify-content:center;align-items:center;gap:5px;width:44px;height:44px;border:0;background:transparent;padding:0}')
    .replace('.hero-ticker{min-height:42px;', '.hero-ticker{min-height:44px;')
    .replace('@media(max-width:980px){.nav-center', '@media(max-width:1024px){.nav-center')
    .replace('@media(min-width:641px) and (max-width:980px){.container', '@media(min-width:641px) and (max-width:1024px){.container') : '';
}

function collectFailures({ shellSource, styleSource, perfSource, membershipSource, navSource, paletteSource, shellManifest, readAsset }) {
  const critical = extractCriticalShell(shellSource);
  const failures = [];

  if (!critical) failures.push('critical-shell: CRITICAL_SHELL_CSS not found');
  const consumers = [...shellSource.matchAll(/<style data-vs-critical-shell>\$\{([^}]+)\}<\/style>/g)];
  if (!consumers.length || consumers.some(match => match[1] !== 'RESPONSIVE_CRITICAL_SHELL_CSS')) {
    failures.push('critical-shell: composed CSS not consumed by every style emission');
  }
  for (const check of REQUIRED_CRITICAL_PATTERNS) {
    if (!check.pattern.test(critical)) failures.push(`critical-shell: missing ${check.id}`);
  }
  for (const check of REQUIRED_STYLE_PATTERNS) {
    if (!check.pattern.test(styleSource)) failures.push(`style.css: missing ${check.id}`);
  }
  const compact = paletteCompactRule(paletteSource);
  if (!compact) failures.push('palette loader: compact header authority missing');
  else {
    if (!normalizeCss(critical).includes(normalizeCss(compact))) failures.push('critical-shell: palette header compaction diverges');
    if (!normalizeCss(styleSource).includes(normalizeCss(compact))) failures.push('style.css: palette header compaction diverges');
  }
  if (!normalizeCss(critical).includes(normalizeCss(WIDE_HEADER_CONTRACT))) failures.push('critical-shell: wide header contract missing');
  if (!normalizeCss(styleSource).includes(normalizeCss(WIDE_HEADER_CONTRACT))) failures.push('style.css: wide header contract missing');
  if (!normalizeCss(critical).includes(normalizeCss(ROW_CONTRACT))) failures.push('critical-shell: one-row header contract missing');
  if (!normalizeCss(styleSource).includes(normalizeCss(ROW_CONTRACT))) failures.push('style.css: one-row header contract missing');
  for (const check of REQUIRED_NAV_PATTERNS) {
    if (!check.pattern.test(navSource)) failures.push(`propagate-nav buildNav: missing ${check.id}`);
  }
  for (const check of REQUIRED_MATRIX_PATTERNS) {
    if (!check.pattern.test(perfSource)) failures.push(`measure-page-performance: missing ${check.id}`);
  }
  failures.push(...membershipFailures(membershipSource, shellManifest, readAsset));

  return failures;
}

function runSelfTest() {
  const compactHeaderCritical = "@media(min-width:1025px) and (max-width:1450px){.site-header .brand{gap:.5rem}.site-header .brand img{width:36px;height:36px}.site-header .brand>span{font-size:.96rem}.site-header .nav{gap:.6rem}.site-header .nav-center a{font-size:.9375rem}.site-header .nav-right{gap:.4rem}.site-header .nav-signin{padding-inline:.4rem}}";
  const wideHeaderCritical = WIDE_HEADER_CONTRACT;
  const rowCritical = ROW_CONTRACT;
  const deskCritical = '.desk-wire{height:44px;overflow:hidden;border-top:1px solid var(--header-border)}.desk-wire__label{flex:0 0 9.5rem;display:inline-flex}.desk-wire__headline{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + PHONE_DESK;
  const navRightCritical = '.nav-icon-link{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:8px;color:var(--muted);flex-shrink:0}.nav-signin{color:var(--muted);font-size:.88rem;font-weight:600;padding:.44rem .8rem;border-radius:8px;white-space:nowrap}.nav-right .vs-palette-loader-trigger{flex:0 0 86px}@media(max-width:640px){.nav-right{min-width:139.6px}}@media(min-width:641px) and (max-width:720px){.nav-right{min-width:241.2px}}@media(min-width:721px) and (max-width:1024px){.nav-right{min-width:145.6px}}' + NAV_SIZE + '@media(min-width:1025px){.site-header .brand small,.site-header .brand .brand-suffix{display:none}}';
  const goodShell = "const CRITICAL_SHELL_CSS = '@media(max-width:1024px){.nav-center{display:none}.hamburger{display:flex}.nav-right{min-width:0}.nav-right::after{display:none}.nav-right .nav-signin,.nav-right .button.button-sm,.nav-right .nav-icon-link{display:none}}@media(min-width:641px) and (max-width:1024px){.container{padding-left:1.5rem;padding-right:1.5rem}}@media(max-width:768px){.brand small,.brand .brand-suffix{display:none}.brand>span{font-size:.85rem;letter-spacing:-.01em}.brand{gap:.45rem}.brand img{width:32px;height:32px}}.hero-ticker{min-height:44px;display:flex;align-items:center;justify-content:center}.theme-picker{position:relative;flex:0 0 92px;min-width:0}.theme-picker-btn{display:flex;width:100%;min-width:92px}.forge-letter{opacity:1}" + deskCritical + navRightCritical + compactHeaderCritical + rowCritical + wideHeaderCritical + "';\nconst emitted = `<style data-vs-critical-shell>${RESPONSIVE_CRITICAL_SHELL_CSS}</style>`;";
  const goodStyle = [
    '.hero-ticker { min-height: 44px; display: flex; align-items: center; justify-content: center; }',
    '.desk-wire { height: 44px; overflow: hidden; }',
    '.desk-wire__label { flex: 0 0 9.5rem; }',
    '@media (max-width: 1024px) { body:has(.site-header .desk-wire) .nav-center.open { top: calc(var(--nav-height) + var(--desk-wire-height)); } }',
    PHONE_DESK,
    '.theme-picker { position: relative; flex: 0 0 92px; min-width: 0; }',
    '.theme-picker-btn { width: 100%; min-width: 92px; }',
    '.nav-right .vs-palette-loader-trigger { flex: 0 0 86px; }',
    '@media (max-width: 640px) { .nav-right { min-width: 139.6px; } }',
    '@media (min-width: 641px) and (max-width: 720px) { .nav-right { min-width: 241.2px; } }',
    '@media (min-width: 721px) and (max-width: 1024px) { .nav-right { min-width: 145.6px; } }',
    NAV_SIZE,
    '@media (min-width: 1025px) { .site-header .brand small, .site-header .brand .brand-suffix { display: none; } }',
    compactHeaderCritical, rowCritical, wideHeaderCritical,
  ].join('\n');
  const goodNav = 'return `<header class="site-header">\n    <div class="container nav"></div>\n    <div class="desk-wire" data-desk-wire>\n      <div class="container desk-wire__inner">\n        <a class="desk-wire__link" href="/news/" data-desk-wire-link>x</a><a class="desk-wire__subscribe" href="/dispatch/#dispatch-h-dispatch-page" aria-label="Subscribe to The Desk">Subscribe</a>\n      </div>\n    </div>\n  </header>`;';
  const goodPerf = "const MATRIX_PROFILES = ['tablet:768x1024:dark:2200:250', 'tablet-light:768x1024:light:2400:250']; valueFor('--batch-size'); valueFor('--min-disk-mb');";
  const goodMembership = '<script src="/assets/membership-idle-loader.js" defer></script>';
  const badShell = "const CRITICAL_SHELL_CSS = '.hero-ticker{min-height:0}';";
  const base = { shellSource: goodShell, styleSource: goodStyle, perfSource: goodPerf, membershipSource: goodMembership, navSource: goodNav, paletteSource: compactHeaderCritical };

  const goodFailures = collectFailures(base);
  const badFailures = collectFailures({ ...base, shellSource: badShell });
  const noDeskShell = collectFailures({ ...base, shellSource: goodShell.replace('.desk-wire{height:44px;', '.desk-wire{') });
  const noDrawerOffset = collectFailures({ ...base, styleSource: goodStyle.replace('+ var(--desk-wire-height)', '+ 0px') });
  const hiddenNews = collectFailures({ ...base, styleSource: goodStyle + '@media (max-width: 430px){ .desk-wire{ display: none; } }' });
  const hiddenBeforePaint = collectFailures({ ...base, shellSource: goodShell.replace(PHONE_DESK, '') });
  const wrongForm = collectFailures({ ...base, navSource: goodNav.replace('#dispatch-h-dispatch-page', '#other') });
  if (!wrongForm.includes('propagate-nav buildNav: missing desk-wire-subscribe')) throw new Error('self-test accepted a link to a different form');
  if (!hiddenNews.includes('style.css: missing desk-wire-compact-row-full-css') || !hiddenBeforePaint.includes('critical-shell: missing desk-wire-compact-row')) throw new Error('self-test accepted hidden mobile news');
  const noSlot = collectFailures({ ...base, navSource: goodNav.replace('data-desk-wire>', '>') });
  const fallbackToOtherRoute = collectFailures({ ...base, navSource: goodNav.replace('href="/news/"', 'href="#"') });

  if (goodFailures.length) throw new Error(`self-test good fixture failed: ${goodFailures.join('; ')}`);
  if (!badFailures.includes('critical-shell: missing tablet-container-padding')) {
    throw new Error('self-test bad fixture did not catch missing tablet container padding');
  }
  if (!noDeskShell.includes('critical-shell: missing desk-wire-height-reservation')) throw new Error('self-test did not catch a missing desk-wire height reservation');
  if (!noDrawerOffset.includes('style.css: missing desk-wire-drawer-offset')) throw new Error('self-test did not catch a drawer that would sit under the desk wire');
  if (!noSlot.includes('propagate-nav buildNav: missing desk-wire-static-slot')) throw new Error('self-test did not catch a missing static desk-wire slot');
  if (!fallbackToOtherRoute.includes('propagate-nav buildNav: missing desk-wire-no-js-fallback-link')) throw new Error('self-test did not catch a broken no-JS fallback link');
  // S358 nav-right reservation — each half of the contract must be catchable.
  const noTriggerPin = collectFailures({ ...base, shellSource: goodShell.replace('.nav-right .vs-palette-loader-trigger{flex:0 0 86px}', '') });
  const noPhoneBand = collectFailures({ ...base, styleSource: goodStyle.replace('min-width: 139.6px', 'min-width: 0') });
  const noPickerSlot = collectFailures({ ...base, styleSource: goodStyle.replace('flex: 0 0 92px', 'flex: 0 0 auto') });
  const noSigninCritical = collectFailures({ ...base, shellSource: goodShell.replace(/\.nav-signin\{[^}]*\}/, '') });
  if (!noTriggerPin.includes('critical-shell: missing palette-trigger-critical-pin')) throw new Error('self-test did not catch an unpinned palette trigger');
  if (!noPhoneBand.includes('style.css: missing nav-right-phone-reservation-full-css')) throw new Error('self-test did not catch a missing phone nav-right reservation');
  if (!noPickerSlot.includes('style.css: missing theme-picker-slot-full-css')) throw new Error('self-test did not catch a theme picker that no longer fills its reserved 92px slot');
  if (!noSigninCritical.includes('critical-shell: missing nav-signin-critical-geometry')) throw new Error('self-test did not catch missing critical .nav-signin geometry');
  const uncappedPicker = collectFailures({ ...base, shellSource: goodShell.replace('.theme-picker{position:relative;flex:0 0 92px;min-width:0}', '.theme-picker{position:relative;flex:0 0 92px;min-width:auto}') });
  const unfilledPicker = collectFailures({ ...base, shellSource: goodShell.replace('.theme-picker-btn{display:flex;width:100%;min-width:92px}', '.theme-picker-btn{display:flex;width:auto;min-width:92px}') });
  const uncappedPickerStyle = collectFailures({ ...base, styleSource: goodStyle.replace('.theme-picker { position: relative; flex: 0 0 92px; min-width: 0; }', '.theme-picker { position: relative; flex: 0 0 92px; min-width: auto; }') });
  const unfilledPickerStyle = collectFailures({ ...base, styleSource: goodStyle.replace('.theme-picker-btn { width: 100%; min-width: 92px; }', '.theme-picker-btn { width: auto; min-width: 92px; }') });
  if (!uncappedPicker.includes('critical-shell: missing theme-picker-critical-slot') || !unfilledPicker.includes('critical-shell: missing theme-picker-button-fill')) throw new Error('self-test accepted an uncapped or unfilled critical theme slot');
  if (!uncappedPickerStyle.includes('style.css: missing theme-picker-slot-full-css') || !unfilledPickerStyle.includes('style.css: missing theme-picker-button-fill-full-css')) throw new Error('self-test accepted an uncapped or unfilled full theme slot');
  const noCompaction = collectFailures({ ...base, shellSource: goodShell.replace(NAV_SIZE, '') });
  const noCompactionStyle = collectFailures({ ...base, styleSource: goodStyle.replace('padding-inline:.6rem', 'padding-inline: 0.8rem') });
  if (!noCompaction.includes('critical-shell: missing desktop-nav-compaction')) throw new Error('self-test did not catch a critical shell missing the desktop nav compaction block');
  if (!noCompactionStyle.includes('style.css: missing desktop-nav-compaction-full-css')) throw new Error('self-test did not catch style.css losing the desktop nav compaction block');
  const noDesktopBrand = collectFailures({ ...base, shellSource: goodShell.replace('@media(min-width:1025px){.site-header .brand small,.site-header .brand .brand-suffix{display:none}}', '') });
  const noDesktopBrandStyle = collectFailures({ ...base, styleSource: goodStyle.replace('.site-header .brand small, .site-header .brand .brand-suffix { display: none; }', '.site-header .brand .brand-suffix { display: inline; }') });
  if (!noDesktopBrand.includes('critical-shell: missing desktop-brand-fit')) throw new Error('self-test did not catch missing critical desktop brand fit');
  if (!noDesktopBrandStyle.includes('style.css: missing desktop-brand-fit-full-css')) throw new Error('self-test did not catch missing full stylesheet desktop brand fit');
  const brandRule = '@media(min-width:1025px){.site-header .brand small,.site-header .brand .brand-suffix{display:none}}';
  const composedBrandShell = goodShell.replace(brandRule, '') + "\nconst DESKTOP_BRAND_CSS = '" + brandRule + "';\nconst RESPONSIVE_CRITICAL_SHELL_CSS = (CRITICAL_SHELL_CSS + RANK_THEME_CSS + DESKTOP_BRAND_CSS)";
  if (collectFailures({ ...base, shellSource: composedBrandShell }).length) throw new Error('self-test rejected consumed desktop brand CSS');
  const unusedBrand = collectFailures({ ...base, shellSource: composedBrandShell.replace(' + DESKTOP_BRAND_CSS)', ')') });
  if (!unusedBrand.includes('critical-shell: missing desktop-brand-fit')) throw new Error('self-test accepted unconsumed desktop brand CSS');
  const noCaption = collectFailures({ ...base, shellSource: goodShell.replace(brandRule, brandRule.replace('.site-header .brand small,', '')) });
  const noSuffix = collectFailures({ ...base, shellSource: goodShell.replace(brandRule, brandRule.replace(',.site-header .brand .brand-suffix', '')) });
  if (!noCaption.includes('critical-shell: missing desktop-brand-fit') || !noSuffix.includes('critical-shell: missing desktop-brand-fit')) throw new Error('self-test accepted a partial compact brand rule');
  const baseOnlyEmission = collectFailures({ ...base, shellSource: goodShell.replaceAll('${RESPONSIVE_CRITICAL_SHELL_CSS}', '${CRITICAL_SHELL_CSS}') });
  if (!baseOnlyEmission.includes('critical-shell: composed CSS not consumed by every style emission')) throw new Error('self-test accepted base-only HTML style emission');
  const lateOnlyCompact = collectFailures({ ...base, shellSource: goodShell.replace(compactHeaderCritical, '') });
  const changedCompactStyle = collectFailures({ ...base, styleSource: goodStyle.replace(compactHeaderCritical, compactHeaderCritical.replace('font-size:.9375rem', 'font-size:.9rem')) });
  const changedPaletteAuthority = collectFailures({ ...base, paletteSource: compactHeaderCritical.replace('font-size:.9375rem', 'font-size:.9rem') });
  if (!lateOnlyCompact.includes('critical-shell: palette header compaction diverges') || !changedCompactStyle.includes('style.css: palette header compaction diverges')) throw new Error('self-test accepted first-paint compaction drift');
  if (!changedPaletteAuthority.includes('critical-shell: palette header compaction diverges') || !changedPaletteAuthority.includes('style.css: palette header compaction diverges')) throw new Error('self-test ignored changed palette header authority');
  const noRowShell = collectFailures({ ...base, shellSource: goodShell.replace(rowCritical, '') });
  const narrowRowStyle = collectFailures({ ...base, styleSource: goodStyle.replace(rowCritical, rowCritical.replace('1520px', '1200px')) });
  if (!noRowShell.includes('critical-shell: one-row header contract missing') || !narrowRowStyle.includes('style.css: one-row header contract missing')) throw new Error('self-test accepted a missing or narrowed one-row header');
  const noWideShell = collectFailures({ ...base, shellSource: goodShell.replace(wideHeaderCritical, '') });
  const narrowWideStyle = collectFailures({ ...base, styleSource: goodStyle.replace(wideHeaderCritical, wideHeaderCritical.replace('1rem', '.91rem')) });
  const noWideBrandStyle = collectFailures({ ...base, styleSource: goodStyle.replace(wideHeaderCritical, wideHeaderCritical.replace('display:block', 'display:none')) });
  if (!noWideShell.includes('critical-shell: wide header contract missing') || !narrowWideStyle.includes('style.css: wide header contract missing') || !noWideBrandStyle.includes('style.css: wide header contract missing')) throw new Error('self-test accepted a missing or narrowed wide header variant');
  // Use producer-shaped fixtures; arbitrary fingerprint-looking URLs must fail.
  const childSource = 'window.interviewFixture = true;\n';
  const loaderSource = "load('/assets/membership-interview.js');\n";
  const shortHash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);
  const childHash = shortHash(childSource);
  const childPath = 'assets/membership-interview.shell-' + childHash + '.js';
  const loaderBytes = loaderSource.replace('/assets/membership-interview.js', '/' + childPath);
  const loaderHash = shortHash(loaderBytes);
  const loaderPath = 'assets/membership-idle-loader.shell-' + loaderHash + '.js';
  const fixtureManifest = { assets: {
    membershipInterview: { source: 'assets/membership-interview.js', path: childPath, hash: childHash },
    membershipIdleLoader: { source: 'assets/membership-idle-loader.js', path: loaderPath, hash: loaderHash },
  } };
  const fixtureFiles = new Map([
    ['assets/membership-interview.js', childSource], [childPath, childSource],
    ['assets/membership-idle-loader.js', loaderSource], [loaderPath, loaderBytes],
  ]);
  const fixtureRead = (file) => {
    if (!fixtureFiles.has(file)) throw new Error('missing fixture asset');
    return Buffer.from(fixtureFiles.get(file));
  };
  const hashedTag = '<script src="/' + loaderPath + '" defer></script>';
  const hashed = { ...base, membershipSource: hashedTag, shellManifest: fixtureManifest, readAsset: fixtureRead };
  const checks = [
    ['valid manifest-resolved alias', collectFailures(hashed).length === 0],
    ['missing manifest', collectFailures({ ...hashed, shellManifest: null }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['malformed manifest entry', collectFailures({ ...hashed, shellManifest: { assets: { ...fixtureManifest.assets, membershipIdleLoader: { ...fixtureManifest.assets.membershipIdleLoader, hash: 'not-a-hash' } } } }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['unknown alias', collectFailures({ ...hashed, membershipSource: hashedTag.replace(loaderHash, '0000000000') }).some((x) => x.includes('missing membership-idle-loader-script'))],
    ['missing alias bytes', collectFailures({ ...hashed, readAsset: (file) => { if (file === loaderPath) throw new Error('missing'); return fixtureRead(file); } }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['stale alias bytes', collectFailures({ ...hashed, readAsset: (file) => file === loaderPath ? Buffer.from(loaderBytes + '// stale') : fixtureRead(file) }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['wrong source mapping', collectFailures({ ...hashed, shellManifest: { assets: { ...fixtureManifest.assets, membershipIdleLoader: { ...fixtureManifest.assets.membershipIdleLoader, source: 'assets/other.js' } } } }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['wrong path mapping', collectFailures({ ...hashed, shellManifest: { assets: { ...fixtureManifest.assets, membershipIdleLoader: { ...fixtureManifest.assets.membershipIdleLoader, path: '../' + loaderPath } } } }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['changed raw source', collectFailures({ ...hashed, readAsset: (file) => file === 'assets/membership-idle-loader.js' ? Buffer.from(loaderSource + '// changed') : fixtureRead(file) }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['stale child bytes', collectFailures({ ...hashed, readAsset: (file) => file === childPath ? Buffer.from(childSource + '// stale') : fixtureRead(file) }).some((x) => x.includes('invalid membership-idle-loader-manifest'))],
    ['missing defer', collectFailures({ ...hashed, membershipSource: hashedTag.replace(' defer', '') }).some((x) => x.includes('missing membership-idle-loader-script'))],
    ['async instead of defer', collectFailures({ ...hashed, membershipSource: hashedTag.replace(' defer', ' async') }).some((x) => x.includes('missing membership-idle-loader-script'))],
    ['missing loader', collectFailures({ ...hashed, membershipSource: '' }).some((x) => x.includes('missing membership-idle-loader-script'))],
    ['duplicate loader', collectFailures({ ...hashed, membershipSource: hashedTag + hashedTag }).some((x) => x.includes('missing membership-idle-loader-script'))],
    ['eager raw rank', collectFailures({ ...hashed, membershipSource: hashedTag + '<script src="/assets/rank-projector.js" defer></script>' }).some((x) => x.includes('unexpected membership-no-eager-rank-projector'))],
    ['eager rank without defer', collectFailures({ ...hashed, membershipSource: hashedTag + '<script src="/assets/rank-projector.js"></script>' }).some((x) => x.includes('unexpected membership-no-eager-rank-projector'))],
    ['eager hashed rank', collectFailures({ ...hashed, membershipSource: hashedTag + '<script src="/assets/rank-projector.shell-aaaaaaaaaa.js" defer></script>' }).some((x) => x.includes('unexpected membership-no-eager-rank-projector'))],
  ];
  for (const [name, ok] of checks) if (!ok) throw new Error('self-test membership alias: ' + name);
  console.log('critical-shell-geometry self-test passed');
}

function main() {
  if (SELF_TEST) {
    runSelfTest();
    return;
  }

  const shellSource = readFileSync(resolve(ROOT, 'scripts/build-shell-assets.mjs'), 'utf8');
  const styleSource = readFileSync(resolve(ROOT, 'assets/style.css'), 'utf8');
  const perfSource = readFileSync(resolve(ROOT, 'scripts/measure-page-performance.mjs'), 'utf8');
  const membershipSource = readFileSync(resolve(ROOT, 'membership/index.html'), 'utf8');
  const navSource = readFileSync(resolve(ROOT, 'scripts/propagate-nav.mjs'), 'utf8');
  const paletteSource = readFileSync(resolve(ROOT, 'assets/command-palette-loader.js'), 'utf8');
  let shellManifest = null;
  try { shellManifest = JSON.parse(readFileSync(resolve(ROOT, 'assets/shell-manifest.json'), 'utf8')); } catch { /* alias validation fails closed */ }
  const readAsset = (relative) => readFileSync(resolve(ROOT, relative));
  const failures = collectFailures({ shellSource, styleSource, perfSource, membershipSource, navSource, paletteSource, shellManifest, readAsset });

  if (failures.length) {
    console.error('check-critical-shell-geometry failed:');
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }

  console.log('critical-shell geometry ✓');
}

main();
