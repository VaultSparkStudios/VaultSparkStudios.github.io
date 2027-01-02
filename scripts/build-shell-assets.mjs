import crypto from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compactCssTransport } from './lib/css-transport.mjs';
import { newsArticleCss, assertArticleCssCoverage } from './lib/news-article-css.mjs';

const root = process.cwd();
const checkMode = process.argv.includes('--check');

const SHELL_ASSETS = [
  { key: 'accountChip', source: 'assets/account-chip.js', stem: 'account-chip.shell', attribute: 'src' },
  { key: 'accountChipLoader', source: 'assets/account-chip-loader.js', stem: 'account-chip-loader.shell', attribute: 'src' },
  { key: 'signedInState', source: 'assets/signed-in-state.js', stem: 'signed-in-state.shell', attribute: 'src' },
  { key: 'studioPagesStyle', source: 'assets/studio-pages.css', stem: 'studio-pages.shell', attribute: 'href' },
  { key: 'bibleReader', source: 'assets/bible-reader.js', stem: 'bible-reader.shell', attribute: 'src' },
  { key: 'faithPage', source: 'assets/faith-page.js', stem: 'faith-page.shell', attribute: 'src' },
  { key: 'faithCompare', source: 'assets/faith-compare.js', stem: 'faith-compare.shell', attribute: 'src' },
  { key: 'faithTools', source: 'assets/faith-tools.js', stem: 'faith-tools.shell', attribute: 'src' },
  { key: 'contentReport', source: 'assets/report-content.js', stem: 'report-content.shell', attribute: 'src' },
  { key: 'projectWaitlist', source: 'assets/notify-me.js', stem: 'notify-me.shell', attribute: 'src' },
  { key: 'projectWaitlistStyle', source: 'assets/project-waitlist.css', stem: 'project-waitlist.shell', attribute: 'href' },
  { key: 'projectWaitlistConfirm', source: 'assets/project-waitlist-confirm.js', stem: 'project-waitlist-confirm.shell', attribute: 'src' },
  { key: 'memberAccountData', source: 'vault-member/account-data.js', stem: 'account-data.shell', attribute: 'src' },
  { key: 'memberAccountDataStyle', source: 'vault-member/account-data.css', stem: 'account-data.shell', attribute: 'href' },
  { key: 'sparkCompanion', source: 'assets/spark-compass.js', stem: 'spark-compass.shell', attribute: 'src' },
  { key: 'sparkStyle', source: 'assets/spark-compass.css', stem: 'spark-compass.shell', attribute: 'href' },
  { key: 'pwaInstall', source: 'assets/pwa-install.js', stem: 'pwa-install.shell', attribute: 'src' },
  { key: 'style', source: 'assets/style.css', stem: 'style.shell', attribute: 'href' },
  { key: 'newsDeskStyle', source: 'assets/news-desk.css', stem: 'news-desk.shell', attribute: 'href' },
  { key: 'newsArticleStyle', source: 'assets/news-article.css', stem: 'news-article.shell', attribute: 'href' },
  { key: 'themeToggle', source: 'assets/theme-toggle.js', stem: 'theme-toggle.shell', attribute: 'src' },
  { key: 'navToggle', source: 'assets/nav-toggle.js', stem: 'nav-toggle.shell', attribute: 'src' },
  { key: 'shellHealth', source: 'assets/shell-health.js', stem: 'shell-health.shell', attribute: 'src' },
  { key: 'navSheet', source: 'assets/nav-sheet.js', stem: 'nav-sheet.shell', attribute: 'src' },
  // Authentication semantics are release-critical. Fingerprinting prevents a
  // week-old portal bridge from surviving an identity-plane deployment in a
  // browser or Worker asset cache.
  { key: 'supabaseClient', source: 'assets/supabase-client.js', stem: 'supabase-client.shell', attribute: 'src' },
  // Portal releases must reach browsers that still cache the mutable source
  // URLs for a week. Keep their existing execution order and publish new keys.
  { key: 'memberPortalLogic', source: 'vault-member/portal-logic.js', stem: 'portal-logic.shell', attribute: 'src' },
  { key: 'memberPortalCore', source: 'vault-member/portal-core.js', stem: 'portal-core.shell', attribute: 'src' },
  { key: 'memberPortalLoop', source: 'vault-member/portal-loop.js', stem: 'portal-loop.shell', attribute: 'src' },
  { key: 'memberPortalChallenges', source: 'vault-member/portal-challenges.js', stem: 'portal-challenges.shell', attribute: 'src' },
  { key: 'memberPortalFeatures', source: 'vault-member/portal-features.js', stem: 'portal-features.shell', attribute: 'src' },
  { key: 'memberPortalFeedback', source: 'vault-member/portal-feedback.js', stem: 'portal-feedback.shell', attribute: 'src' },
  { key: 'memberPortalDashboard', source: 'vault-member/portal-dashboard.js', stem: 'portal-dashboard.shell', attribute: 'src' },
  { key: 'memberPortalStyle', source: 'vault-member/portal.css', stem: 'portal.shell', attribute: 'href' },
  { key: 'seasonsRivals', source: 'assets/seasons-rivals.js', stem: 'seasons-rivals.shell', attribute: 'src' },
  { key: 'investorTheme', source: 'assets/investor-theme.css', stem: 'investor-theme.shell', attribute: 'href' },
  { key: 'investorExperience', source: 'assets/investor-experience.js', stem: 'investor-experience.shell', attribute: 'src' },
  // Account journeys must update for returning browsers as one consistent release.
  { key: 'memberAccessStyle', source: 'assets/member-access.css', stem: 'member-access.shell', attribute: 'href' },
  { key: 'accountEntry', source: 'assets/account-entry.js', stem: 'account-entry.shell', attribute: 'src' },
  { key: 'memberPortalSettings', source: 'vault-member/portal-settings.js', stem: 'portal-settings.shell', attribute: 'src' },
  { key: 'memberPortalAuth', source: 'vault-member/portal-auth.js', stem: 'portal-auth.shell', attribute: 'src' },
  { key: 'obeliskSealEntry', source: 'assets/obelisk-seal-entry.js', stem: 'obelisk-seal-entry.shell', attribute: 'src' },
  { key: 'investorAuth', source: 'assets/investor-auth.js', stem: 'investor-auth.shell', attribute: 'src' },
  { key: 'investorUi', source: 'assets/investor-ui.js', stem: 'investor-ui.shell', attribute: 'src' },
  { key: 'contactPage', source: 'assets/contact-page.js', stem: 'contact-page.shell', attribute: 'src' },
  // S423: 31 pages load inline-actions.js in place of inline handlers. The
  // content lane withholds plain executables and then refuses every page that
  // would point at the missing file, so the script ships under a hashed name.
  { key: 'inlineActions', source: 'assets/inline-actions.js', stem: 'inline-actions.shell', attribute: 'src' },
  { key: 'ignisProjectBlockStyle', source: 'assets/ignis-project-block.css', stem: 'ignis-project-block.shell', attribute: 'href' },
  // These fixes must reach browsers that still cache the mutable module URLs.
  { key: 'membershipInterview', source: 'assets/membership-interview.js', stem: 'membership-interview.shell', attribute: 'src' },
  { key: 'membershipIdleLoader', source: 'assets/membership-idle-loader.js', stem: 'membership-idle-loader.shell', attribute: 'src' },
  { key: 'ignisPlatform', source: 'assets/ignis-platform.js', stem: 'ignis-platform.shell', attribute: 'src' },
  { key: 'sentryInit', source: 'assets/sentry-init.js', stem: 'sentry-init.shell', attribute: 'src' },
  // The homepage idle loader imports this module dynamically. A query-string
  // revision still shares a mutable cache key at some edge layers and the
  // content lane withholds plain executable assets. Fingerprint the child
  // before the loader so both can travel through the safe content lane.
  { key: 'vaultPulse', source: 'assets/vault-pulse.js', stem: 'vault-pulse.shell', attribute: 'src' },
  { key: 'recentShips', source: 'assets/recent-ships.js', stem: 'recent-ships.shell', attribute: 'src' },
  // Directory fixes must reach returning visitors whose mutable asset URL
  // is still fresh in the browser's week-long cache.
  { key: 'membersDirectory', source: 'assets/members-directory.js', stem: 'members-directory.shell', attribute: 'src' },
  { key: 'homeIdleLoader', source: 'assets/home-idle-loader.js', stem: 'home-idle-loader.shell', attribute: 'src' },
  // S136 speed sprint: ambient scripts concatenated into hashed bundles.
  // S175 stable-core split: core (rarely changes - hash survives feature
  // sessions, visitors keep their cached copy) + feature (small, rotates
  // freely). Both defer -> execution order preserved (core first).
  { key: 'ambientCore', source: 'assets/ambient-core.bundle.js', stem: 'ambient-core.shell', attribute: 'src' },
  { key: 'ambientFeature', source: 'assets/ambient-feature.bundle.js', stem: 'ambient-feature.shell', attribute: 'src' },
  // S304: /proof verifier — content-addressed so the page + exact script bytes
  // can ride the content lane together (the hotfix gate's executable exception
  // is precisely hash-named shell assets).
  { key: 'proofVerify', source: 'assets/proof-verify.js', stem: 'proof-verify.shell', attribute: 'src' },
  // S310: The Desk's reader reactions. Same reason as proofVerify — a plain
  // assets/desk-reactions.js is withheld by the content lane (only hash-named
  // shell assets are promotable), and the reference resolver then correctly
  // refuses to publish story pages that would point at a 404. Content-addressing
  // is what lets the pages and their script ship in the same lane.
  // S439: the Dispatches page and its reader script travel together.
  { key: 'dispatchesPage', source: 'assets/dispatches-page.js', stem: 'dispatches-page.shell', attribute: 'src' },
  { key: 'deskReactions', source: 'assets/desk-reactions.js', stem: 'desk-reactions.shell', attribute: 'src' },
  { key: 'deskPresence', source: 'assets/desk-presence.js', stem: 'desk-presence.shell', attribute: 'src' },
  { key: 'deskComments', source: 'assets/desk-comments.js', stem: 'desk-comments.shell', attribute: 'src' },
  { key: 'turnstile', source: 'assets/turnstile.js', stem: 'turnstile.shell', attribute: 'src' },
  // S374: activates the scripts a page parks in <template data-after-paint>.
  // Desk articles and the homepage reference it, so it rides the content lane
  // with them under a fingerprinted name.
  { key: 'afterPaint', source: 'assets/after-paint.js', stem: 'after-paint.shell', attribute: 'src' },
  { key: 'heroTicker', source: 'assets/hero-ticker.js', stem: 'hero-ticker.shell', attribute: 'src' },
  // S357 — caught by the release ceremony's staging browser gate, not by review.
  // S356 retired a public presence feed for privacy (CANON-028) and removed the
  // fetch from this file, but the file is loaded UNHASHED, so staging kept
  // serving the previous bytes — which still called the retired endpoint — and
  // the gate recorded a 404 on chromium and webkit. Production only looked clean
  // because it still serves the pre-removal deploy. Promoting without this would
  // have moved the 404 to production rather than fixing it. A fingerprinted name
  // cannot be served stale: new bytes ship under a new URL.
  //
  // The retired path is deliberately NOT named here: tests/founder-presence-absent
  // forbids it in any tracked shipped file, and it caught this very comment.
  { key: 'publicIntelligence', source: 'assets/public-intelligence.js', stem: 'public-intelligence.shell', attribute: 'src' },
  // studio-now.js is the ACTUAL caller of the retired endpoint —
  // public-intelligence.js is only the fetch membrane its call passes through,
  // which is why a stack trace was needed to find it. Same unhashed staleness,
  // same fix. Measured at the same time: 27 of 171 unhashed client scripts are
  // serving pre-S356 bytes on staging, so this class is wider than these two.
  { key: 'studioNow', source: 'assets/studio-now.js', stem: 'studio-now.shell', attribute: 'src' },
  { key: 'statsSurface', source: 'assets/stats-surface.js', stem: 'stats-surface.shell', attribute: 'src' },
  { key: 'ecosystemStats', source: 'assets/ecosystem-stats.js', stem: 'ecosystem-stats.shell', attribute: 'src' },
  { key: 'heroChoiceTracking', source: 'assets/hero-choice-tracking.js', stem: 'hero-choice-tracking.shell', attribute: 'src' },
  // S317: journey-conductor is predicate-loaded from ambient-loader.js, not from
  // an HTML src, so it never had an HTML reference to hash. That left it the one
  // unhashed ambient script the content lane could not promote — and because the
  // full-site lane has been held since S306, it 404'd on EVERY page for weeks
  // (its 38 predicate-loaded siblings all serve fine; they predate the hold).
  // Content-addressing makes it promotable; build-ambient-bundle rewrites the
  // loader's reference to this hashed path at bundle time.
  { key: 'journeyConductor', source: 'assets/journey-conductor.js', stem: 'journey-conductor.shell', attribute: 'src' },
  // The legacy progress keeper must ship exact bytes, so stale plain assets
  // cannot restore its retired corner guide on staging or production.
  { key: 'constellationTracker', source: 'assets/constellation-tracker.js', stem: 'constellation-tracker.shell', attribute: 'src' },
  // S356: The Desk wire strip. Predicate-loaded from ambient-loader.js (like
  // journeyConductor), so it must be content-addressed to be promotable through
  // the content lane.
  { key: 'deskWire', source: 'assets/desk-wire.js', stem: 'desk-wire.shell', attribute: 'src' },
  // S358 — the rest of the class S357 measured. `check-lane-held-asset-drift`
  // against production found these 17 client scripts still LOADED by a page tag
  // or a loader entry while serving pre-S356 bytes: the content lane holds
  // unhashed .js by design, so none of them could ever change without a full
  // deploy. Fingerprinting moves each onto the path the lane promotes. The five
  // loader-only entries are also in build-ambient-bundle's
  // CONTENT_ADDRESSED_PREDICATE_SRCS; trustDepth is also rewritten inside
  // homeIdleLoader (see NESTED_SHELL_REFERENCES — buildManifest hashes children
  // before parents, so array position does not matter).
  { key: 'changelogReactions', source: 'assets/changelog-reactions.js', stem: 'changelog-reactions.shell', attribute: 'src' },
  { key: 'countdown', source: 'assets/countdown.js', stem: 'countdown.shell', attribute: 'src' },
  { key: 'exitIntent', source: 'assets/exit-intent.js', stem: 'exit-intent.shell', attribute: 'src' },
  { key: 'faqToggle', source: 'assets/faq-toggle.js', stem: 'faq-toggle.shell', attribute: 'src' },
  { key: 'githubStream', source: 'assets/github-stream.js', stem: 'github-stream.shell', attribute: 'src' },
  { key: 'honestTractionScoreboard', source: 'assets/honest-traction-scoreboard.js', stem: 'honest-traction-scoreboard.shell', attribute: 'src' },
  { key: 'ignisLens', source: 'assets/ignis-lens.js', stem: 'ignis-lens.shell', attribute: 'src' },
  { key: 'ignisProjectBlock', source: 'assets/ignis-project-block.js', stem: 'ignis-project-block.shell', attribute: 'src' },
  { key: 'oracleExtra', source: 'assets/oracle-extra.js', stem: 'oracle-extra.shell', attribute: 'src' },
  { key: 'oracleInsightsCompute', source: 'assets/oracle-insights-compute.js', stem: 'oracle-insights-compute.shell', attribute: 'src' },
  { key: 'proofCard', source: 'assets/proof-card.js', stem: 'proof-card.shell', attribute: 'src' },
  { key: 'pwaNav', source: 'assets/pwa-nav.js', stem: 'pwa-nav.shell', attribute: 'src' },
  { key: 'ratePage', source: 'assets/rate-page.js', stem: 'rate-page.shell', attribute: 'src' },
  { key: 'schemaInjector', source: 'assets/schema-injector.js', stem: 'schema-injector.shell', attribute: 'src' },
  { key: 'securityPosture', source: 'assets/security-posture.js', stem: 'security-posture.shell', attribute: 'src' },
  { key: 'studioPulseLive', source: 'assets/studio-pulse-live.js', stem: 'studio-pulse-live.shell', attribute: 'src' },
  { key: 'trustDepth', source: 'assets/trust-depth.js', stem: 'trust-depth.shell', attribute: 'src' },
  // S358: now reads the reader changelog instead of commit sentences, and the
  // content lane could not have shipped that change to an unhashed name.
  { key: 'returningSignalStrip', source: 'assets/returning-signal-strip.js', stem: 'returning-signal-strip.shell', attribute: 'src' },
  // Audit vault-door-hero (2026-10-02): homepage Vault Door enhancer + /universe/ constellation.
  // Plain executable assets are withheld by the content lane, so both are content-addressed.
  { key: 'vaultDoor', source: 'assets/vault-door.js', stem: 'vault-door.shell', attribute: 'src' },
  { key: 'universeMap', source: 'assets/universe-map.js', stem: 'universe-map.shell', attribute: 'src' },
];

// Parent shell assets whose SOURCE names a child shell asset by its plain path.
// The child is rewritten to its fingerprint before the parent is hashed, so a
// child change rotates the parent too and both ride the content lane together.
const NESTED_SHELL_REFERENCES = {
  accountChipLoader: ['accountChip'],
  homeIdleLoader: ['vaultPulse', 'trustDepth', 'recentShips'],
  membershipIdleLoader: ['membershipInterview'],
};

const HTML_SKIP_DIRS = new Set([
  '.ai',
  '.cache',
  '.ops-cache',
  '.claude',
  '.git',
  '.well-known',
  'node_modules',
  'playwright-report',
  'scripts',
  'test-results',
]);
const REDIRECT_STUB_PATHS = new Set(
  JSON.parse(fs.readFileSync(path.join(root, 'config', 'route-consolidation.json'), 'utf8'))
    .redirects
    .map((rule) => rule.from.replace(/^\//, '') + 'index.html')
);

function shortHash(content) {
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 10);
}

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function readShellAssetContent(filePath) {
  const source = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  return Buffer.from(filePath.endsWith('.css') ? compactCssTransport(source) + '\n' : source, 'utf8');
}

/** Pure over two texts, so it can be exercised with fixtures. */
export function predicatesMissingShellAsset(ambientBundleSource, shellSources) {
  const block = /const CONTENT_ADDRESSED_PREDICATE_SRCS = \[([\s\S]*?)\];/.exec(ambientBundleSource);
  if (!block) return ['(CONTENT_ADDRESSED_PREDICATE_SRCS not found in build-ambient-bundle.mjs)'];
  const listed = [...block[1].replace(/\/\/[^\n]*/g, '').matchAll(/'([^']+\.js)'/g)].map((m) => m[1]);
  const shell = new Set(shellSources);
  return listed.filter((src) => !shell.has(src));
}

function contentAddressedPredicatesMissingShellAsset() {
  const bundleScript = path.join(root, 'scripts', 'build-ambient-bundle.mjs');
  return predicatesMissingShellAsset(fs.readFileSync(bundleScript, 'utf8'), SHELL_ASSETS.map((asset) => asset.source));
}

function rewriteNestedShellReferences(asset, content, assets) {
  const children = NESTED_SHELL_REFERENCES[asset.key];
  if (!children) return content;
  let next = content.toString('utf8');
  for (const childKey of children) {
    const child = assets[childKey];
    if (!child) throw new Error(`${childKey} must be fingerprinted before ${asset.key}`);
    const basename = path.basename(child.source, '.js').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    next = next.replace(
      new RegExp(`\\/assets\\/${basename}(?:\\.shell-[a-f0-9]{10})?\\.js(?:\\?[^'"]*)?`, 'g'),
      '/' + child.path
    );
  }
  return Buffer.from(next, 'utf8');
}

function writeIfChanged(filePath, next) {
  const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
  if (current === next) return false;
  fs.writeFileSync(filePath, next);
  return true;
}

export function findHtmlFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!HTML_SKIP_DIRS.has(entry.name)) {
        findHtmlFiles(path.join(dir, entry.name), files);
      }
      continue;
    }

    if (entry.name.endsWith('.html')) {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

function normalizeRelativeUrl(relativePrefix, targetRelPath) {
  if (relativePrefix.startsWith('/')) {
    return `/${targetRelPath.replace(/\\/g, '/')}`;
  }
  return `${relativePrefix}${targetRelPath.replace(/\\/g, '/')}`;
}

const CRITICAL_SHELL_CSS = ':root{--max:1200px;--nav-height:72px;--bg:#07080f;--bg-soft:#0c0e18;--text:#eef2ff;--muted:#a8b4d0;--dim:#6e7fb0;--gold:#ffc400;--page-bg:#07080f;--header-bg:rgba(7,8,16,.90);--header-border:rgba(255,255,255,.05);--radius:24px;--shadow:0 18px 60px rgba(0,0,0,.55);color-scheme:dark}*{box-sizing:border-box}body{margin:0;position:relative;color:var(--text);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:var(--page-bg);line-height:1.55;overflow-x:clip}a{color:inherit;text-decoration:none}.skip-link{position:absolute;top:-100%;left:1rem;z-index:9999}.skip-link:focus{top:0}img,video{max-width:100%;display:block}h1,h2,h3,h4,h5,h6{margin:0;line-height:1.1}h1,h2{font-family:Georgia,"Times New Roman",serif;letter-spacing:0}p{margin:0}.container{width:min(calc(100% - 2rem),var(--max));margin:0 auto}.site-header{position:sticky;top:0;z-index:100;border-bottom:1px solid var(--header-border);background:var(--header-bg)}.nav{min-height:var(--nav-height);display:flex;align-items:center;justify-content:space-between;gap:1rem}.brand{display:inline-flex;align-items:center;gap:.85rem;font-weight:700;flex-shrink:0}.brand img{width:44px;height:44px;object-fit:contain}.brand>span{display:block;line-height:1.15;font-size:1rem;white-space:nowrap}.brand small{display:block;color:var(--muted);font-size:.72rem;letter-spacing:.09em;text-transform:uppercase;margin-top:.16rem}.nav-center{display:flex;align-items:center;gap:.15rem;flex:1;justify-content:center}.nav-center a{color:var(--muted);font-size:.91rem;font-weight:500;padding:.44rem .8rem;border-radius:8px;white-space:nowrap}.nav-item{position:relative;display:flex;align-items:center}.nav-item>a{display:flex;align-items:center;gap:.3rem}.nav-dropdown{display:none}.mobile-nav-footer{display:none}.nav-icon-link{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:8px;color:var(--muted);flex-shrink:0}.nav-signin{color:var(--muted);font-size:.88rem;font-weight:600;padding:.44rem .8rem;border-radius:8px;white-space:nowrap}.nav-right{display:flex;align-items:center;gap:.6rem;flex-shrink:0;justify-content:flex-end;min-width:292px}.nav-right::after{content:"";display:block;flex:0 0 92px;height:34px;order:20}.nav-right:has(.theme-picker)::after{display:none}.theme-picker{position:relative;flex:0 0 92px;min-width:0}.theme-picker-btn{display:flex;width:100%;align-items:center;gap:.42rem;padding:.38rem .64rem;min-height:44px;min-width:92px;border-radius:10px;border:1px solid var(--header-border);background:var(--header-bg);color:var(--text);font:600 .8rem/1 Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;white-space:nowrap}.theme-picker-swatch{width:11px;height:11px;border-radius:50%;flex-shrink:0}.theme-picker-label{font-size:.78rem;font-weight:600}.theme-picker-arrow{font-size:.48rem;margin-left:.05rem}.theme-picker-dropdown{position:absolute;top:calc(100% + 8px);right:0;width:228px;opacity:0;visibility:hidden;pointer-events:none}.button,.button-secondary,.button-ghost{display:inline-flex;align-items:center;justify-content:center;gap:.55rem;min-height:48px;padding:0 1.3rem;border-radius:999px;font-weight:700;font-size:.94rem;font-family:inherit;border:1px solid transparent;text-decoration:none;white-space:nowrap}.button-sm{min-height:44px;min-width:44px;padding:0 1rem;font-size:.86rem}.hamburger{display:none}.hero{position:relative;padding:6.5rem 0 4rem;overflow:clip}.hero::before{content:"";position:absolute;inset:0;pointer-events:none}.hero-center{position:relative;z-index:1;text-align:center}.hero-chamber{position:absolute;inset:0;pointer-events:none;z-index:0}.hero-glow{position:absolute;border-radius:50%;pointer-events:none;will-change:transform}.hero-glow.blue{width:45vw;height:45vw;max-width:640px;max-height:640px;left:-10%;top:-20%}.hero-glow.orange{width:40vw;height:40vw;max-width:560px;max-height:560px;right:-8%;top:-10%}.hero-glow.gold{width:30vw;height:30vw;max-width:380px;max-height:380px;left:30%;top:40%}.forge-wordmark{margin:0;font-family:Georgia,"Times New Roman",serif;line-height:1;text-align:center}.forge-line{display:block}.forge-line-1{font-size:clamp(2.6rem,13vw,9rem);font-weight:700;letter-spacing:0}.forge-line-2{font-size:clamp(1.7rem,8.4vw,5.8rem);font-weight:400;letter-spacing:.1em;margin-top:.04em}.forge-letter{opacity:1}.hero-tagline{margin:.65rem 0 0;font-family:Georgia,"Times New Roman",serif;font-size:clamp(1.45rem,3.2vw,2.6rem);line-height:1.1;letter-spacing:0;font-style:italic}.hero-sub{max-width:54ch;margin:0 auto;color:var(--muted);font-size:1.1rem;line-height:1.68}.hero-ticker{min-height:42px;display:flex;align-items:center;justify-content:center}section{padding:1.6rem 0 4.2rem}@media(max-width:980px){.nav-center{display:none}.hamburger{display:flex}.nav-right{min-width:0}.nav-right::after{display:none}.nav-right .nav-signin,.nav-right .button.button-sm,.nav-right .nav-icon-link{display:none}}@media(min-width:641px) and (max-width:980px){.container{padding-left:1.5rem;padding-right:1.5rem}}@media(max-width:768px){.brand small,.brand .brand-suffix{display:none}.brand>span{font-size:.85rem;letter-spacing:0}.brand{gap:.45rem}.brand img{width:32px;height:32px}}@media(max-width:640px){section{padding:1.4rem 0 3rem}.hero{padding:5rem 0 2.8rem}.theme-picker{display:none}.button:not(.nav-right .button),.button-secondary,.button-ghost{width:100%;justify-content:center}}@media(max-width:430px){.brand>span{font-size:.78rem;letter-spacing:0}.brand img{width:30px;height:30px}} .desk-wire{height:44px;overflow:hidden;box-shadow:inset 0 1px var(--header-border)}.desk-wire__inner{height:100%;display:flex;align-items:center;gap:.75rem}.desk-wire__brand,.desk-wire__link,.desk-wire__subscribe{display:flex;align-items:center;height:100%;color:var(--text);text-decoration:none}.desk-wire__brand{flex:0 0 9.5rem}.desk-wire__label{flex:0 0 9.5rem;display:inline-flex;align-items:center;gap:.45rem;font-size:.75rem;font-weight:750;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;color:var(--muted)}.desk-wire__short{display:none}.desk-wire__link{gap:.75rem;flex:1 1 auto;min-width:0;font-size:.9rem}.desk-wire__subscribe{flex:none;font-size:.85rem;font-weight:700;white-space:nowrap}.desk-wire__button{display:inline-flex;align-items:center;justify-content:center;gap:.45rem;min-height:32px;padding-inline:.8rem;border:1px solid color-mix(in srgb,var(--gold) 52%,transparent);border-radius:999px;background:color-mix(in srgb,var(--gold) 9%,transparent)}.desk-wire__dot{flex:0 0 auto;width:7px;height:7px;border-radius:50%;background:var(--gold)}.desk-wire__headline{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.desk-wire__cta{flex:0 0 auto;font-size:.78rem;white-space:nowrap}:root{--desk-wire-height:44px}body:has(.site-header .desk-wire){--desk-wire-offset:var(--desk-wire-height)}@media(max-width:1024px){:root{--nav-height:64px}body:has(.site-header .desk-wire) .nav-center.open{top:calc(var(--nav-height) + var(--desk-wire-height))}}@media(max-width:640px){.desk-wire__inner{gap:.5rem}.desk-wire__brand,.desk-wire__label{flex-basis:5rem}.desk-wire__short{display:inline}.desk-wire__label [data-desk-wire-label],.desk-wire__cta,.desk-wire__long{display:none}.desk-wire__link,.desk-wire__subscribe{font-size:.8125rem}.desk-wire__button{gap:.3rem;padding-inline:.55rem}}@media(max-width:360px){.desk-wire__button svg{display:none}}.nav-right .vs-palette-loader-trigger{flex:0 0 86px}@media(max-width:640px){.nav-right{min-width:139.6px}}@media(min-width:641px) and (max-width:720px){.nav-right{min-width:241.2px}}@media(min-width:721px) and (max-width:1024px){.nav-right{min-width:145.6px}}@media(min-width:1025px){.nav{gap:.8rem}.nav-center{gap:.25rem}.nav-right{gap:.45rem}.nav-center>a,.nav-center>.nav-item>a{display:inline-flex;align-items:center;min-height:44px;padding-inline:.6rem}}';

const RANK_THEME_CSS = '.site-header .vs-rank-orb-anon::before{border-color:var(--muted,#a8b4d0)}.site-header .vs-rank-orb-anon .vs-rank-orb-num{color:var(--muted,#a8b4d0)}.site-header .vs-rank-orb-tip{background:var(--bg-soft,#0c0e18);color:var(--text,#eef2ff);border-color:var(--header-border)}';

const DESKTOP_BRAND_CSS = '@media(min-width:1025px){.site-header .brand small,.site-header .brand .brand-suffix{display:none}}@media(min-width:1025px) and (max-width:1450px){.site-header .brand{gap:.5rem}.site-header .brand img{width:36px;height:36px}.site-header .brand>span{font-size:.96rem}.site-header .nav{gap:.6rem}.site-header .nav-center a{font-size:.9375rem}.site-header .nav-right{gap:.4rem}.site-header .nav-signin{padding-inline:.4rem}}@media(min-width:1232px){.site-header .container{width:min(calc(100% - 2rem),1520px)}.site-header .nav-center{min-width:0;max-width:54rem;justify-content:space-evenly;flex-wrap:wrap}.site-header .nav-center>a:not(.nav-discovery),.site-header .nav-center>.nav-item>a{padding-inline:.35rem}.site-header .nav-center>.nav-item>a{gap:.26rem}.site-header .nav-center .caret{font-size:.57rem}}@media(min-width:1451px){.site-header .nav-center a{font-size:1rem}.site-header .brand small{display:block}.site-header .brand .brand-suffix{display:inline}}';

const DISCOVERY_NAV_CSS =
  '#nav-menu>a.nav-discovery{display:inline-flex;align-items:center;justify-content:center;gap:.42rem;min-height:44px;padding:0 .56rem;border:1px solid #59b7b0;border-radius:10px;background:#10282c;color:#e7fffb;font-size:.84rem;font-weight:750;letter-spacing:.045em;text-transform:uppercase}' +
  '#nav-menu>a.nav-discovery::before{content:"";width:.42rem;height:.42rem;flex:none;background:currentColor;transform:rotate(45deg)}' +
  '@media(min-width:1025px) and (max-width:1231px){:root{--nav-height:114px}.site-header .container.nav{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:58px 44px;align-content:center;gap:.25rem .8rem}.site-header .brand{grid-area:1/1}.site-header .nav-right{grid-area:1/2}#nav-menu{grid-area:2/1/3/-1}}' +
  '@media(min-width:1232px) and (max-width:1359px){.site-header .nav-center>a:not(.nav-discovery),.site-header .nav-center>.nav-item>a{font-size:.9rem;padding-inline:.28rem}.site-header .nav-right .button.button-sm{padding-inline:.65rem}}@media(min-width:1232px) and (max-width:1300px),(min-width:1451px) and (max-width:1520px){.site-header .container.nav{gap:.45rem}.site-header .nav-right .button.button-sm{padding-inline:.55rem}.site-header .nav-right .nav-signin{padding-inline:.35rem}#nav-menu>a.nav-discovery{padding-inline:.35rem;gap:.35rem;font-size:.8rem;letter-spacing:.02em}}@media(min-width:1232px) and (max-width:1263px){.site-header .nav-center>a:not(.nav-discovery),.site-header .nav-center>.nav-item>a{padding-inline:.23rem}.site-header .nav-center>.nav-item>a{gap:.2rem}}@media(min-width:1232px) and (max-width:1359px),(min-width:1451px) and (max-width:1520px){.site-header .nav-right .vs-palette-loader-trigger{flex-basis:44px;padding:0;justify-content:center}.site-header .nav-right .vs-palette-loader-trigger>.spark-mini+span{display:none}}@media(max-width:360px){.site-header .nav{width:calc(100% - 1rem)}.site-header .nav:has(.vs-account-chip) .brand{gap:.25rem}}' +
  '@media(min-width:1232px){.site-header .container.nav{font-size-adjust:ch-width .55}#nav-menu>a.nav-discovery{letter-spacing:.005em;font-size:.875rem;text-transform:none}.site-header .nav-dropdown,.site-header .vs-account-menu,.site-header .theme-picker-dropdown{font-size-adjust:none}}@media(min-width:1392px){.site-header .container.nav{font-size-adjust:ch-width .56}}@media(min-width:1451px){#nav-menu>a.nav-discovery{font-size:.9375rem}}@media(min-width:1552px){.site-header .container.nav{font-size-adjust:ch-width .57}}';

const RESPONSIVE_CRITICAL_SHELL_CSS = (CRITICAL_SHELL_CSS + RANK_THEME_CSS + DESKTOP_BRAND_CSS + DISCOVERY_NAV_CSS)
  .replace('.brand{display:inline-flex;align-items:center;gap:.85rem;font-weight:700;flex-shrink:0}', '.brand{display:inline-flex;align-items:center;gap:.85rem;font-weight:700;flex-shrink:0;min-height:44px}')
  .replace('.hamburger{display:none}', '.hamburger{display:none;flex-direction:column;justify-content:center;align-items:center;gap:5px;width:44px;height:44px;border:0;background:transparent;padding:0}')
  .replace('.hero-ticker{min-height:42px;', '.hero-ticker{min-height:44px;')
  .replace('@media(max-width:980px){.nav-center', '@media(max-width:1024px){.nav-center')
  .replace('@media(min-width:641px) and (max-width:980px){.container', '@media(min-width:641px) and (max-width:1024px){.container');

function toAsyncStylesheetBlock(indent, href) {
  return [
    `${indent}<style data-vs-critical-shell>${RESPONSIVE_CRITICAL_SHELL_CSS}</style>`,
    `${indent}<link rel="preload" href="${href}" as="style" data-vs-css-preload />`,
    `${indent}<link rel="stylesheet" href="${href}" media="print" data-vs-async-css />`,
    `${indent}<script>!function(){function a(){var s=document.querySelectorAll('link[data-vs-async-css][media="print"]');for(var i=0;i<s.length;i++)s[i].media='all'}'requestAnimationFrame'in window?requestAnimationFrame(a):setTimeout(a,0)}();</script>`,
    `${indent}<noscript><link rel="stylesheet" href="${href}" /></noscript>`,
  ].join('\n') + '\n';
}

// S275 CLS root-fix: the media=print → rAF swap paints every route BEFORE the
// full stylesheet applies. The homepage carries a fold-complete critical-CSS
// contract (check-home-critical-css-contract) so the swap is safe there; every
// other route only has the generic shell inline, so the swap produced a huge
// post-paint reflow (field CLS p75 0.24–0.64 on /games/ /oracle/ /changelog/
// /studio-pulse/). Content routes now load the stylesheet render-blocking —
// zero CLS by construction; repeat visits hit the SW-precached sheet anyway.
// /status/ carries a route-complete critical shell and is continuously measured
// across desktop/mobile. Keeping it async avoids a network-bound LCP regression
// while the receipt gate protects against any future CLS drift.
const ASYNC_CSS_PAGES = new Set(['index.html', 'status/index.html']);

function toBlockingStylesheetBlock(indent, href) {
  return [
    `${indent}<style data-vs-critical-shell>${RESPONSIVE_CRITICAL_SHELL_CSS}</style>`,
    `${indent}<link rel="stylesheet" href="${href}" />`,
  ].join('\n') + '\n';
}

function normalizeAsyncStylesheet(html, relPath) {
  const useAsync = ASYNC_CSS_PAGES.has((relPath || '').replace(/\\/g, '/'));
  const builder = useAsync ? toAsyncStylesheetBlock : toBlockingStylesheetBlock;
  let next = html.replace(
    /(^[ \t]*)(?:<style\s+data-vs-critical-shell>[\s\S]*?<\/style>\s*)?(?:<link\s+rel=["']preload["']\s+href=["']([^"']*?assets\/style(?:\.shell-[a-f0-9]{10})?\.css)["']\s+as=["']style["'][^>]*>\s*)?<link\s+rel=["']stylesheet["']\s+href=["']([^"']*?assets\/style(?:\.shell-[a-f0-9]{10})?\.css)["'][^>]*>\s*(?:<script>!function\(\)\{[\s\S]*?data-vs-async-css[\s\S]*?<\/script>\s*)?(?:<noscript><link\s+rel=["']stylesheet["']\s+href=["'][^"']*?assets\/style(?:\.shell-[a-f0-9]{10})?\.css["'][^>]*><\/noscript>)?\s*/gm,
    (_match, indent, preloadHref, stylesheetHref) => builder(indent, preloadHref || stylesheetHref)
  );

  // Older generated heads can retain a standalone critical block followed by
  // a theme bootstrap and a noscript-only stylesheet. Normalize the inline
  // bytes unconditionally, then restore a blocking stylesheet for content
  // routes so first paint and runtime never diverge.
  next = next.replace(
    /<style\s+data-vs-critical-shell>[\s\S]*?<\/style>/i,
    `<style data-vs-critical-shell>${RESPONSIVE_CRITICAL_SHELL_CSS}</style>`
  );
  const withoutNoscript = next.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');
  const hasActiveStylesheet = /<link\s+rel=["']stylesheet["'][^>]+assets\/style(?:\.shell-[a-f0-9]{10})?\.css/i.test(withoutNoscript);
  if (!useAsync && !hasActiveStylesheet) {
    const fallbackHref = next.match(/<noscript><link\s+rel=["']stylesheet["']\s+href=["']([^"']*?assets\/style(?:\.shell-[a-f0-9]{10})?\.css)["'][^>]*><\/noscript>/i)?.[1];
    if (fallbackHref) {
      next = next.replace(
        /(<style\s+data-vs-critical-shell>[\s\S]*?<\/style>)/i,
        `$1\n  <link rel="stylesheet" href="${fallbackHref}" />`
      );
    }
  }
  return next;
}

function normalizeThemeBootstrap(html) {
  // S303: `remove.apply` must be invoked WITH THE DOMTokenList as `this` — the
  // element as `this` throws `Illegal invocation`, the boot's try/catch ate it,
  // and every page silently booted dark until theme-toggle.js repaired it after
  // paint (pages without theme-toggle, like /atlas/, never themed at all).
  const resetThemeClasses = "var r=['dark-mode','light-mode','ambient-mode','warm-mode','cool-mode','lava-mode','high-contrast-mode'];document.documentElement.classList.remove.apply(document.documentElement.classList,r);document.body.classList.remove.apply(document.body.classList,r);";
  let next = html.replace(
    /var t=localStorage\.getItem\('vs_theme'\)(?:\|\|'dark')?,m=\{dark:'dark-mode',light:'light-mode',ambient:'ambient-mode',warm:'warm-mode',cool:'cool-mode',lava:'lava-mode','high-contrast':'high-contrast-mode'\};if\((?:t&&m\[t\]|m\[t\])\)\{(?!(?:var r=\['dark-mode','light-mode','ambient-mode','warm-mode','cool-mode','lava-mode','high-contrast-mode'\];))/g,
    `var t=localStorage.getItem('vs_theme')||'dark',m={dark:'dark-mode',light:'light-mode',ambient:'ambient-mode',warm:'warm-mode',cool:'cool-mode',lava:'lava-mode','high-contrast':'high-contrast-mode'};if(m[t]){${resetThemeClasses}`
  );

  next = next.replace(
    /if\(m\[t\]\)\{(?:var r=\['dark-mode','light-mode','ambient-mode','warm-mode','cool-mode','lava-mode','high-contrast-mode'\];document\.documentElement\.classList\.remove\.apply\(document\.documentElement(?:\.classList)?,r\);document\.body\.classList\.remove\.apply\(document\.body(?:\.classList)?,r\);)+var c=m\[t\];/g,
    `if(m[t]){${resetThemeClasses}var c=m[t];`
  );

  next = next.replace(/<html\b([^>]*)>/i, (_match, attrs) => {
    if (/\bdata-theme=/i.test(attrs)) return `<html${attrs}>`;
    const withClass = /\bclass=["']([^"']*)["']/i.test(attrs)
      ? attrs.replace(/\bclass=["']([^"']*)["']/i, (_classMatch, classes) => {
        const nextClasses = /\bdark-mode\b/.test(classes) ? classes : `${classes} dark-mode`.trim();
        return `class="${nextClasses}"`;
      })
      : `${attrs} class="dark-mode"`;
    return `<html${withClass} data-theme="dark">`;
  });

  next = next.replace(/<body\b([^>]*)>/i, (_match, attrs) => {
    if (/\bdata-theme=/i.test(attrs)) return `<body${attrs}>`;
    const withClass = /\bclass=["']([^"']*)["']/i.test(attrs)
      ? attrs.replace(/\bclass=["']([^"']*)["']/i, (_classMatch, classes) => {
        const nextClasses = /\bdark-mode\b/.test(classes) ? classes : `${classes} dark-mode`.trim();
        return `class="${nextClasses}"`;
      })
      : `${attrs} class="dark-mode"`;
    return `<body${withClass} data-theme="dark">`;
  });

  return next;
}

export function updateHtmlReferences(html, manifest, relPath) {
  let next = html;

  for (const asset of SHELL_ASSETS) {
    const source = asset.source.replace(/\\/g, '/');
    const ext = path.extname(source);
    const basename = path.basename(source, ext).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stemBasename = path.basename(asset.stem).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const assetNamePattern = `(?:${basename}(?:\\.shell-[a-f0-9]{10})?|${stemBasename}(?:-[a-f0-9]{10})?)`;
    if (!source.startsWith('assets/')) {
      const directory = path.posix.dirname(source).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const registeredPath = new RegExp(`^/${directory}/${assetNamePattern}\\${ext}$`);
      const pageUrl = new URL(String(relPath || 'index.html').replace(/\\/g, '/'), 'https://shell.invalid/');
      const reference = new RegExp(`(${asset.attribute}=["'])([^"']+)(["'])`, 'g');
      next = next.replace(reference, (match, prefix, value, suffix) => {
        // Only local references to this registered resource belong to us.
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return match;
        let resolved;
        try { resolved = new URL(value, pageUrl); } catch { return match; }
        if (resolved.origin !== pageUrl.origin || !registeredPath.test(resolved.pathname)) return match;
        return `${prefix}/${manifest.assets[asset.key].path}${suffix}`;
      });
      continue;
    }
    const pattern = new RegExp(
      `(${asset.attribute}=["'])([^"']*?)assets\\/${assetNamePattern}\\${ext}(?:\\?[^"']*)?(["'])`,
      'g'
    );

    next = next.replace(pattern, (_match, prefix, relativePrefix, suffix) => {
      return `${prefix}${normalizeRelativeUrl(relativePrefix, manifest.assets[asset.key].path)}${suffix}`;
    });
  }

  // The legacy edge adapter retains its own older guide manifest. Bind this
  // content-addressed entry point to its bytes so it preserves the candidate
  // reference instead of substituting the retired guide bundle.
  const core = manifest.assets.ambientCore;
  // A new hash has not been written yet: derive integrity from the same
  // candidate bytes that main() will publish, never yesterday's disk asset.
  const candidateCore = manifest.generatedFiles.find(file => file.outputRelPath === core.path);
  if (!candidateCore) throw new Error('Ambient core candidate bytes are missing from the shell manifest');
  const integrity = 'sha384-' + crypto.createHash('sha384')
    .update(candidateCore.content).digest('base64');
  next = next.replace(/<script\b[^>]*\bsrc=["'][^"']*assets\/ambient-core\.shell-[a-f0-9]{10}\.js["'][^>]*>/g,
    tag => tag.replace(/\s+(?:integrity|crossorigin)=["'][^"']*["']/g, '')
      .replace(/>$/, ` integrity="${integrity}" crossorigin="anonymous">`));

  next = normalizeAsyncStylesheet(next, relPath);
  next = normalizeThemeBootstrap(next);

  // The sheet is a canary-selected alternate navigation surface. Load its
  // fingerprinted source on every public page; it exits immediately when a
  // page has no shared hamburger or the cohort is not selected.
  const navSheetPath = manifest.assets.navSheet.path.replace(/\\/g, '/');
  const navSheetRe = /<script[^>]+assets\/nav-sheet(?:\.shell-[a-f0-9]{10})?\.js[^>]*><\/script>/i;
  if (!navSheetRe.test(next)) {
    next = next.replace(/(\s*)<\/body>/i, `$1<script src="/${navSheetPath}" defer></script>$1</body>`);
  }
  // Every shared hamburger needs the default drawer. The opt-in sheet
  // intercepts clicks only for its own cohort. Portal core owns its drawer.
  const hasToggle = /<script\b[^>]*\bsrc=["'][^"']*(?:assets\/nav-toggle|vault-member\/portal-core)(?:\.shell-[a-f0-9]{10})?\.js(?:[?#][^"']*)?["']/i;
  if (/\bid=["']hamburger["']/.test(next) && /\bid=["']nav-menu["']/.test(next) && !hasToggle.test(next)) {
    const togglePath = manifest.assets.navToggle.path.replace(/\\/g, '/');
    next = next.replace(navSheetRe, tag => `<script src="/${togglePath}" defer></script>\n${tag}`);
  }
  return next;
}

function updateServiceWorker(swSource, manifest) {
  let next = swSource;

  next = next.replace(
    /const CACHE_NAME = '[^']+';/,
    `const CACHE_NAME = '${manifest.cacheName}';`
  );

  for (const asset of SHELL_ASSETS) {
    const source = asset.source.replace(/\\/g, '/');
    const ext = path.extname(source);
    const basename = path.basename(source, ext).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stemBasename = path.basename(asset.stem).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const replacement = `'/` + manifest.assets[asset.key].path.replace(/\\/g, '/') + `'`;
    const pattern = new RegExp(
      `'/assets/(?:${basename}(?:\\.shell-[a-f0-9]{10})?|${stemBasename}-[a-f0-9]{10})\\${ext}(?:\\?[^']*)?'`,
      'g'
    );
    next = next.replace(pattern, replacement);
  }

  next = next.replace(
    /const FINGERPRINTED_SHELL_ASSETS = \[[\s\S]*?\];/,
    `const FINGERPRINTED_SHELL_ASSETS = [\n${SHELL_ASSETS.map((asset) => `  '/${manifest.assets[asset.key].path.replace(/\\/g, '/')}',`).join('\n')}\n];`
  );

  next = next.replace(
    /const NON_CACHEABLE_SHELL_SOURCES = \[[\s\S]*?\];/,
    `const NON_CACHEABLE_SHELL_SOURCES = [\n${SHELL_ASSETS.map((asset) => `  '/${asset.source.replace(/\\/g, '/')}',`).join('\n')}\n];`
  );

  return next;
}

function cleanupOldFingerprintedFiles(asset, keepBasename) {
  const assetDir = path.join(root, path.dirname(asset.source));
  const ext = path.extname(asset.source);
  // S350: this was `\\${ext...}` — the backslash escaped the `$`, so the extension
  // was never interpolated and the pattern matched no file on disk. Every rotation
  // since the cleanup was written left its superseded shell tracked and servable.
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stemPattern = new RegExp(`^${escape(asset.stem)}-[a-f0-9]{10}${escape(ext)}$`);

  for (const entry of fs.readdirSync(assetDir)) {
    if (!stemPattern.test(entry)) continue;
    if (entry === keepBasename) continue;

    fs.unlinkSync(path.join(assetDir, entry));
  }
}

function buildManifest() {
  const assets = {};
  const generatedFiles = [];

  // Children before parents, so a parent's nested references resolve regardless
  // of where either sits in SHELL_ASSETS. Every other asset keeps its order.
  const buildOrder = [
    ...SHELL_ASSETS.filter((asset) => !NESTED_SHELL_REFERENCES[asset.key]),
    ...SHELL_ASSETS.filter((asset) => NESTED_SHELL_REFERENCES[asset.key]),
  ];
  for (const asset of buildOrder) {
    const sourcePath = path.join(root, asset.source);
    const content = rewriteNestedShellReferences(asset, readShellAssetContent(sourcePath), assets);
    const hash = shortHash(content);
    const ext = path.extname(asset.source);
    const generatedName = `${asset.stem}-${hash}${ext}`;
    const generatedPath = path.join(path.dirname(asset.source), generatedName).replace(/\\/g, '/');

    assets[asset.key] = {
      source: asset.source.replace(/\\/g, '/'),
      path: generatedPath,
      hash,
    };

    generatedFiles.push({
      asset,
      outputPath: path.join(root, generatedPath),
      outputRelPath: generatedPath,
      outputName: generatedName,
      content,
    });
  }

  return {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    version: SHELL_ASSETS.map((asset) => assets[asset.key].hash).join('-'),
    // S335: the cache name used to concatenate every shell hash (17 segments,
    // one more per shell asset added) and was shipped inside sw.js to every
    // visitor. A composite digest is just as unique per rotation and does not
    // grow. Any change to any shell hash still yields a new name.
    cacheName: `vaultspark-shell-${crypto.createHash('sha256').update(SHELL_ASSETS.map((asset) => assets[asset.key].hash).join('-')).digest('hex').slice(0, 16)}`,
    assets,
    generatedFiles,
  };
}

function writeManifestIfChanged(filePath, expected) {
  if (fs.existsSync(filePath)) {
    try {
      const currentPayload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const expectedPayload = JSON.parse(expected);
      const stamp = currentPayload.generatedAt;
      const validStamp = typeof stamp === 'string' && new Date(stamp).toISOString() === stamp;
      delete currentPayload.generatedAt;
      delete expectedPayload.generatedAt;
      if (validStamp && isDeepStrictEqual(currentPayload, expectedPayload)) return false;
    } catch { /* Malformed existing output must be regenerated. */ }
  }
  return writeIfChanged(filePath, expected);
}

function checkFileContent(filePath, expected) {
  if (!fs.existsSync(filePath)) return false;
  const current = fs.readFileSync(filePath, 'utf8');

  try {
    const currentJson = JSON.parse(current);
    const expectedJson = JSON.parse(expected);

    delete currentJson.generatedAt;
    delete expectedJson.generatedAt;

    return JSON.stringify(currentJson) === JSON.stringify(expectedJson);
  } catch {
    return current === expected;
  }
}

function checkBufferContent(filePath, expected) {
  if (!fs.existsSync(filePath)) return false;
  return fs.readFileSync(filePath).equals(expected);
}

function main() {
  const articlePath=path.join(root,'assets/news-article.css'),articleContent=newsArticleCss(root);
  if(checkMode&&!checkFileContent(articlePath,articleContent))throw Error('Article CSS source drift; run build-shell-assets');
  if(!checkMode)writeIfChanged(articlePath,articleContent);
  const manifest = buildManifest();
  const manifestOutput = JSON.stringify({
    schemaVersion: manifest.schemaVersion,
    generatedAt: manifest.generatedAt,
    version: manifest.version,
    cacheName: manifest.cacheName,
    assets: manifest.assets,
  }, null, 2) + '\n';

  const htmlFiles = findHtmlFiles(root);
  const swPath = path.join(root, 'sw.js');
  const swNext = updateServiceWorker(read(swPath), manifest);
  const manifestPath = path.join(root, 'assets', 'shell-manifest.json');

  const htmlChanges = [];
  for (const htmlPath of htmlFiles) {
    const relativeHtmlPath = path.relative(root, htmlPath).replace(/\\/g, '/');
    if (REDIRECT_STUB_PATHS.has(relativeHtmlPath)) continue;
    const current = read(htmlPath);
    if(/^news\/\d{4}-\d{2}-\d{2}\/[^/]+\/index\.html$/.test(relativeHtmlPath))assertArticleCssCoverage(current,read(path.join(root,'assets/news-desk.css')));
    const next = updateHtmlReferences(current, manifest, relativeHtmlPath);
    if (next !== current) {
      htmlChanges.push({ path: htmlPath, next });
    }
  }

  // S359: build-ambient-bundle rewrites each CONTENT_ADDRESSED_PREDICATE_SRCS
  // entry to `<stem>.shell-<hash>.js` — a file only THIS script generates. An
  // entry missing from SHELL_ASSETS ships a loader that points at a 404. The two
  // lists were kept in sync by hand; now a mismatch fails both write and check.
  const predicateMissing = contentAddressedPredicatesMissingShellAsset();
  if (predicateMissing.length) {
    console.error(`Content-addressed loader predicate(s) with no shell asset (would 404):\n${predicateMissing.map((item) => `- ${item}`).join('\n')}\nAdd each to SHELL_ASSETS in scripts/build-shell-assets.mjs.`);
    process.exit(1);
  }

  if (checkMode) {
    const stale = [];

    for (const generated of manifest.generatedFiles) {
      if (!checkBufferContent(generated.outputPath, generated.content)) {
        stale.push(generated.outputRelPath);
      }
    }

    if (!checkFileContent(manifestPath, manifestOutput)) {
      stale.push('assets/shell-manifest.json');
    }

    if (!checkFileContent(swPath, swNext)) {
      stale.push('sw.js');
    }

    for (const htmlChange of htmlChanges) {
      stale.push(path.relative(root, htmlChange.path).replace(/\\/g, '/'));
    }

    if (stale.length) {
      console.error(`Shell asset drift detected:\n${Array.from(new Set(stale)).map((item) => `- ${item}`).join('\n')}`);
      process.exit(1);
    }

    console.log('Shell asset manifest and references are in sync.');
    return;
  }

  for (const generated of manifest.generatedFiles) {
    fs.writeFileSync(generated.outputPath, generated.content);
    cleanupOldFingerprintedFiles(generated.asset, generated.outputName);
  }

  writeManifestIfChanged(manifestPath, manifestOutput);
  writeIfChanged(swPath, swNext);

  for (const htmlChange of htmlChanges) {
    writeIfChanged(htmlChange.path, htmlChange.next);
  }

  console.log(`Generated shell assets (${manifest.version})`);
  manifest.generatedFiles.forEach((generated) => {
    console.log(`- ${generated.outputRelPath}`);
  });
  console.log(`Updated ${htmlChanges.length} HTML files`);
}

// Import-safe (S360): importing this module used to run the whole build and
// rewrite every page, which is why its pure helpers could carry no self-test.
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) main();
