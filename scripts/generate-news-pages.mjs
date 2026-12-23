#!/usr/bin/env node
/**
 * generate-news-pages.mjs — THE DESK page generator (/news/).
 *
 * Renders the section hub (/news/) and one page per story
 * (/news/<date>/<slug>/) from the committed day artifacts in
 * data/news-desk/days/. The generator owns the FULL head contract
 * (canonical, description, og:image, twitter:image, breadcrumb JSON-LD,
 * theme boot) and harvests live chrome (nav/footer/ambient/speculation)
 * from a sibling page, so new pages are born compliant with the
 * propagate-nav ecosystem rather than reconciled after the fact.
 *
 * Truth posture (CANON-031): a day marked `simulated: true` is a pipeline
 * dry-run — its pages carry a PREVIEW banner and `noindex`, and the hub
 * renders the same warning. Real reporting arrives via the daily build;
 * nothing simulated ever presents as news.
 *
 * Usage:
 *   node scripts/generate-news-pages.mjs           # dry-run (diff summary)
 *   node scripts/generate-news-pages.mjs --apply   # write files
 *   node scripts/generate-news-pages.mjs --check   # exit 1 on drift
 */
import { REPORT_CSS, ARCHIVE_CSS } from './lib/desk-inline-styles.mjs';
import { renderSpeculationBlock } from './lib/speculation-rules.mjs';
import { createHash } from 'node:crypto';
import { escapeNewsHtml } from './lib/news-html.mjs';
import { safeInlineJson } from './lib/safe-inline-json.mjs';
import { readerActionReceipts, renderReaderActions } from '../assets/lib/you-asked-shipped-render.mjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import sharp from 'sharp';
import { DISCOVERY_ACTIVITY_URL, DISCOVERY_PUBLIC_LINKS, DISCOVERY_SECTION, FIELD_NAMES, isDiscoveryStory, publicDiscoveryReferences } from './lib/discovery-desk.mjs';
import { PERSONAS, DESK_ROLES, STORY_FORMATS, EDITIONS, formatFor, personaById, personaProfile, personaNotebook, roleById, computeHeat, personaTrackRecords, personaForm, deriveDeskPerformance, factReceiptFor } from './lib/news-desk.mjs';
import { deriveStoryStats, deriveDeskStats } from './lib/news-stats.mjs';
import { REPORT_SECTIONS, reportDepth, reportWords, ballotSummary } from './lib/desk-report.mjs';
import { staticDeskEvidence, renderStaticDeskEvidence } from './lib/news-freshness.mjs';
import { ORG_REF, WEBSITE_REF } from './lib/org-entity.mjs';
import { deskDispatchCta, DESK_DISPATCH_SCRIPT } from './lib/desk-dispatch-cta.mjs';
import { SATIRE_CARTOON_CARICATURE_NOTE, SATIRE_CARTOON_LABEL, SATIRE_CARTOON_SIZE, satireCartoonAssetBase } from './lib/news-memes.mjs';
import { loadPublishTimeLedger, resolveStoryTime, formatDeskTime, deskTimeHtml } from './lib/news-publish-time.mjs';
import { buildSearchIndex, shardSearchIndex, serializeSearchIndex, SEARCH_INDEX_PATH } from './lib/news-search-index.mjs';
import { deskFinderHtml, deskFinderScript } from './lib/desk-finder.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const APPLY = process.argv.includes('--apply');
const CHECK = process.argv.includes('--check');
const PROD = 'https://vaultsparkstudios.com';
// @ci-publisher-network-free: fetch() below is emitted into browser HTML; this
// Node generator performs no external network requests.

/* ── Load committed days + ledger ──────────────────────────────────────── */

const DAYS_DIR = join(ROOT, 'data/news-desk/days');
const days = existsSync(DAYS_DIR)
  ? readdirSync(DAYS_DIR)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .map((f) => JSON.parse(readFileSync(join(DAYS_DIR, f), 'utf8')))
      .filter((day) => day.simulated === false)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  : [];
const REPORTS_DIR = join(ROOT, 'data/news-desk/directors-reports');
const directorsReports = existsSync(REPORTS_DIR)
  ? readdirSync(REPORTS_DIR)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .map((f) => JSON.parse(readFileSync(join(REPORTS_DIR, f), 'utf8')))
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  : [];
// S317: the committed engagement feed, SSR'd into each article's reader-activity
// panel. Absent feed → every value renders its explicit "not enough yet" copy;
// it must never default to zero, which would claim nobody read the story.
const engagementFeed = existsSync(join(ROOT, 'api/news-desk-engagement.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'api/news-desk-engagement.json'), 'utf8'))
  : { stories: [] };
// S317: the reader-signal rollup. Same posture as the engagement feed — an
// absent or below-floor story renders words, never a zero.
const reactionsFeed = existsSync(join(ROOT, 'api/news-desk-reactions.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'api/news-desk-reactions.json'), 'utf8'))
  : { stories: [] };
const ledger = existsSync(join(ROOT, 'data/news-desk/prediction-ledger.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'data/news-desk/prediction-ledger.json'), 'utf8'))
  : { entries: [] };
// Founder request 2026-10-05: every card and article shows the real publish
// date and time. scripts/lib/news-publish-time.mjs owns the source order
// (recorded publish stamp → commit ledger → authoring stamp → edition slot).
const publishTimes = loadPublishTimeLedger(ROOT);
const storyTime = (day, story) => resolveStoryTime(day, story, publishTimes);

/* ── Harvest shared chrome from a live sibling page ────────────────────── */

// Harvest from devlog/index.html — a hand-maintained page that provably
// carries the full chrome. NEVER harvest from a generator's own output:
// generate-pathways did, one bad harvest became self-perpetuating, and all
// six pathways pages silently lost their primary nav (found S305).
const sample = readFileSync(join(ROOT, 'devlog/index.html'), 'utf8');
const slice = (startMark, endMark, endOffset) => {
  const start = sample.indexOf(startMark);
  const end = sample.indexOf(endMark, start) + endOffset;
  return sample.slice(start, end);
};
const headerBlock = slice('<header class="site-header"', '</header>', 9);
if (!headerBlock || !headerBlock.includes('nav-item') || !headerBlock.includes('nav-right')) {
  console.error('generate-news-pages: header harvest failed — refusing to write pages without canonical chrome');
  process.exit(1);
}
const newsHeaderBlock = headerBlock.replace(
  '<a href="/news/">The Desk · News</a>',
  '<a href="/news/" class="active" aria-current="page">The Desk · News</a>',
);
// Devlog is an inline-style extraction target; News outputs are not. Read
// the non-generated pathway hub's raw shared footer so this generator agrees
// with the footer restored by propagate-nav during postbuild.
const footerSample = readFileSync(join(ROOT, 'pathways/index.html'), 'utf8');
const footerStart = footerSample.indexOf('<footer class="site-footer"');
const footerClose = footerSample.indexOf('</footer>', footerStart);
if (footerStart < 0 || footerClose < footerStart) {
  throw new Error('generate-news-pages: hub footer harvest failed; refusing to write pages');
}
const footerBlock = footerSample.slice(footerStart, footerClose + '</footer>'.length);
const ambientBlock = slice('<!-- vs-ambient:start -->', '<!-- vs-ambient:end -->', '<!-- vs-ambient:end -->'.length);
let deskAmbientBlock = ambientBlock.replace(
  '<!-- vs-ambient:end -->',
  // S374: parked until the first frame is on screen (assets/after-paint.js).
  // propagate-nav emits the same bytes for /news/ pages; change both together.
  '<template data-after-paint>\n<script src="/assets/csrf-token.js" defer></script>\n<script src="/assets/turnstile.js" defer></script>\n</template>\n<script src="/assets/after-paint.js" defer></script>\n<!-- vs-ambient:end -->',
);
const speculationBlock = renderSpeculationBlock();
const styleHref = (sample.match(/href="([^"]*style\.shell-[a-f0-9]+\.css)"/) || [])[1] || '../../assets/style.css';
// build-shell-assets injects the nav-sheet loader per page; emitting it here
// keeps generator output byte-identical with the reconciled page (no cycle).
const navSheetTag = (sample.match(/<script src="\/assets\/nav-sheet\.shell-[a-f0-9]+\.js" defer><\/script>/) || [''])[0];
// Emit the CONTENT-ADDRESSED reactions script, not the plain source path.
// build-shell-assets rewrites plain paths to hashed ones, so a generator that
// emits the plain name fights the rewriter forever (--check goes stale on every
// build). Reading the manifest keeps generator output identical to the
// reconciled page — the same reason navSheetTag is harvested rather than typed.
// It is also what lets the story pages and their script ride the content lane
// together: the lane withholds un-hashed JS, and the reference resolver then
// refuses to publish a page pointing at a file that would 404 (S310).
const shellManifest = existsSync(join(ROOT, 'assets/shell-manifest.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'assets/shell-manifest.json'), 'utf8'))
  : { assets: {} };
if (shellManifest.assets?.turnstile?.path) deskAmbientBlock = deskAmbientBlock.replace('/assets/turnstile.js', `/${shellManifest.assets.turnstile.path}`);
if (shellManifest.assets?.afterPaint?.path) deskAmbientBlock = deskAmbientBlock.replace('/assets/after-paint.js', `/${shellManifest.assets.afterPaint.path}`);
// The inline theme boot restores colors; this controller supplies visitor controls.
const navToggleSrc = shellManifest.assets?.navToggle?.path
  ? `/${shellManifest.assets.navToggle.path}`
  : '/assets/nav-toggle.js';
const themeToggleSrc = shellManifest.assets?.themeToggle?.path
  ? `/${shellManifest.assets.themeToggle.path}`
  : '/assets/theme-toggle.js';
const deskReactionsSrc = shellManifest.assets?.deskReactions?.path
  ? `/${shellManifest.assets.deskReactions.path}`
  : '/assets/desk-reactions.js';
const deskCommentsSrc = shellManifest.assets?.deskComments?.path
  ? `/${shellManifest.assets.deskComments.path}`
  : '/assets/desk-comments.js';
const deskPresenceSrc = shellManifest.assets?.deskPresence?.path
  ? `/${shellManifest.assets.deskPresence.path}`
  : '/assets/desk-presence.js';

const themeBoot = (sample.match(/<script>!function\(\)\{try\{var t=localStorage[^<]*<\/script>/) || [''])[0];

// S355: one escape function shared with check-news-claim-parity.mjs.
const escapeHtml = escapeNewsHtml;
const storyTimeHtml = (day, story, className) => deskTimeHtml(storyTime(day, story), { escape: escapeHtml, ...(className ? { className } : {}) });
const clamp =(s, max) => (String(s).length <= max ? String(s) : `${String(s).slice(0, max - 1)}…`);

/**
 * Clamp on a WORD boundary, never mid-word, with a real ellipsis character.
 *
 * `clamp` above cuts at an arbitrary byte, which is fine for internal strings
 * but reads as a defect in the two places a human actually sees the text: the
 * browser tab / SERP title and the SERP snippet. This keeps whole words and
 * drops any trailing punctuation the cut exposed before appending "…".
 */
const clampWords = (s, max) => {
  const text = String(s);
  if (text.length <= max) return text;
  const head = text.slice(0, max - 1);
  const cut = head.slice(0, head.lastIndexOf(' '));
  return `${(cut || head).replace(/[\s,;:.!?—-]+$/, '')}…`;
};

// The <title> is the one Desk surface with a hard external ceiling: Google
// truncates near 70 characters, and the brand suffix is a fixed 32 of them.
// So the HEADLINE portion gets 38 — clamped on a word boundary — and the full
// headline stays intact everywhere it is the actual content: <h1>, og:title,
// and the NewsArticle JSON-LD headline. Only the SERP/tab string is clamped.
const TITLE_SUFFIX = ' — The Desk · VaultSpark Studios';
const HEADLINE_TITLE_MAX = 70 - TITLE_SUFFIX.length;
// S422: two stories whose headlines share their first ~37 characters clamped to the SAME
// <title> (2026-10-19: "Anthropic pledges shares to public…" twice), so search and tabs
// could not tell them apart. A colliding story keeps the 70-character ceiling but trades the
// long brand suffix for the short one, which buys the headline room to differ.
const SHORT_TITLE_SUFFIX = ' — The Desk';
const COLLIDING_HEADLINE_MAX = 70 - SHORT_TITLE_SUFFIX.length;
export function makeStoryTitle(allHeadlines = []) {
  const counts = new Map();
  for (const h of allHeadlines) {
    const key = clampWords(h, HEADLINE_TITLE_MAX);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return (headline) => {
    const clamped = clampWords(headline, HEADLINE_TITLE_MAX);
    if ((counts.get(clamped) || 0) < 2) return `${clamped}${TITLE_SUFFIX}`;
    return `${clampWords(headline, COLLIDING_HEADLINE_MAX)}${SHORT_TITLE_SUFFIX}`;
  };
}
const storyTitle = makeStoryTitle(days.flatMap((day) => (day.stories || []).filter((story) => !story.supersededBy).map((story) => story.headline)));

// Cast size appears in prose in several places. Hardcoding it is how "three
// personas" survives a roster change and quietly becomes a lie on a public
// page — so every count in copy is derived from the roster itself.
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const COUNT_WORD = (n) => NUMBER_WORDS[n] || String(n);
const CAST_WORD = COUNT_WORD(PERSONAS.length);
const CAST_TITLE = CAST_WORD.charAt(0).toUpperCase() + CAST_WORD.slice(1);

/**
 * Meta description must land in the 70–200 char window the gate warns on, and
 * inside the ~155 Google actually renders — a snippet cut at 155 by the SERP
 * instead of by us loses its last clause mid-word. Clamped on a word boundary.
 */
function metaDescription(story) {
  const base = `${story.hook} ${story.headline}.`;
  const text = base.length >= 70 ? base : `${base} AI personas debate it on the record at The Desk, VaultSpark's AI signal desk.`;
  return clampWords(text, 155);
}


/**
 * S317 — the story's place in the day, in words a reader can act on.
 *
 * This replaced "Lead signal" / "Quiet signal", which were three things at
 * once: undefined (nothing on the site said what a "signal" was), inconsistent
 * (the hub said "Quiet signal", the RSS tag said "The Quiet Story", and the nav
 * uses "Signal Log" for the journal — four unrelated senses of one word), and
 * WRONG. The old label read `story.kind`, so on any day carrying two trending
 * stories BOTH printed "Lead signal" — including the one that explicitly was
 * not the lead. The lead is `day.leadSlug`; that is the only field that knows.
 *
 * Returns '' for an ordinary story: a badge on every card is not a hierarchy.
 */
function storyBadge(story, day) {
  if (isDiscoveryStory(story)) return DISCOVERY_SECTION.name;
  if (day && story.slug === day.leadSlug) return 'Today’s lead';
  if (story.kind === 'quiet') return 'The quiet story';
  return '';
}

/** The claim level sits above the story, so a reader never has to guess how strong a finding is. */
function discoveryLine(story) {
  if (!isDiscoveryStory(story)) return '';
  const d = story.discovery, href = escapeHtml(d.launch ? DISCOVERY_PUBLIC_LINKS.catalog : d.url);
  const own = 'VaultSpark Discovery is run by VaultSpark Studios, which also publishes The Desk.';
  if (d.launch) return `<p class="desk-followup"><a href="${href}" rel="noopener" target="_blank">Open the catalog ↗</a> · ${own}</p>`;
  const level = d.claimLevel[0].toUpperCase() + d.claimLevel.slice(1);
  const event = d.revision?.event;
  const dated = event ? `<a href="${DISCOVERY_ACTIVITY_URL}" rel="noopener" target="_blank">Research activity from ${escapeHtml(event.date)} ↗</a> · `
    : d.revision ? `Record updated ${escapeHtml(d.revision.recordUpdated)} · ` : '';
  return `<p class="desk-followup"><strong>Claim level: ${escapeHtml(level)}</strong> as of ${escapeHtml(d.asOf)} · ${escapeHtml(FIELD_NAMES[d.field] || d.field)} · ${dated}<a href="${href}" rel="noopener" target="_blank">Read record ${escapeHtml(d.id)} ↗</a> · ${own}</p>`;
}

function discoverySources(story) {
  if (!isDiscoveryStory(story)) return '';
  const { discovery } = story;
  const links = discovery.launch
    ? [
      { label: 'Browse the Discovery catalog', url: DISCOVERY_PUBLIC_LINKS.catalog },
      { label: 'Read VaultSpark research papers', url: DISCOVERY_PUBLIC_LINKS.papers },
      { label: 'Explore ruled-out leads and the tests behind them', url: DISCOVERY_PUBLIC_LINKS.archive },
      { label: 'Download the public catalog (JSON)', url: DISCOVERY_PUBLIC_LINKS.data },
    ]
    : [
      { label: `Open Discovery record ${discovery.id}`, url: discovery.url },
      { label: `Download the citation for ${discovery.id} (JSON)`, url: new URL('cite.json', discovery.url).href },
      ...publicDiscoveryReferences(discovery),
    ];
  return `<section class="desk-panel desk-facts" aria-labelledby="desk-discovery-sources-title">
    <h3 id="desk-discovery-sources-title">Research and archive links</h3>
    <ul>${links.map(({ label, url }) => `<li><a class="desk-source" href="${escapeHtml(url)}">${escapeHtml(label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
  </section>`;
}

/** Appears beside the newsroom once the section has a published story. */
function discoveryHubSection() {
  const rows = days.flatMap((day) => day.stories.filter((s) => isDiscoveryStory(s) && !s.supersededBy).map((story) => ({ day, story })))
    .sort((a, b) => storyTime(b.day, b.story).iso.localeCompare(storyTime(a.day, a.story).iso)).slice(0, 6);
  if (!rows.length) return '';
  return `<section class="desk-discovery" id="discovery" aria-labelledby="desk-discovery-title">
    <header class="desk-discovery-hero">
      <picture><source srcset="/assets/og/news/science-research-discovery.avif" type="image/avif"><img src="/assets/og/news/science-research-discovery.webp" alt="" width="960" height="540" loading="lazy" decoding="async"></picture>
      <div><h2 id="desk-discovery-title">${DISCOVERY_SECTION.name}</h2>
      <p>VaultSpark Discovery publishes the records. The Desk explains what the evidence supports and what researchers still need to test.</p>
      <a href="${DISCOVERY_PUBLIC_LINKS.homepage}">Visit VaultSpark Discovery <span aria-hidden="true">↗</span></a></div>
    </header>
    <ol class="desk-discovery-stories">${rows.map(({ day, story }) => `<li><article>
      <div class="desk-discovery-meta">${storyTimeHtml(day, story)}<span>${story.discovery.launch ? 'Catalog launch' : `${escapeHtml(FIELD_NAMES[story.discovery.field] || story.discovery.field)} · ${escapeHtml(story.discovery.claimLevel)}`}</span></div>
      <h3><a href="/news/${day.date}/${story.slug}/">${escapeHtml(story.headline)}</a></h3><p>${escapeHtml(story.hook)}</p>
    </article></li>`).join('\n')}</ol>
    <nav class="desk-discovery-links" aria-label="VaultSpark Discovery resources">
      <a href="${DISCOVERY_PUBLIC_LINKS.catalog}">Catalog</a><a href="${DISCOVERY_PUBLIC_LINKS.papers}">Research papers</a><a href="${DISCOVERY_PUBLIC_LINKS.archive}">Ruled-out archive</a>
    </nav>
  </section>`;
}

function chromeHead({ title, description, canonical, ogImage, ogTitle = null, depth, noindex, breadcrumb, jsonLd, imagePreload = '', inlineCss = '' }) {
  const stylePath = styleHref.replace(/^(\.\.\/)+/, depth);
  const article=/\/news\/\d{4}-\d{2}-\d{2}\/[^/]+\/$/.test(canonical);
  const articleStyle=shellManifest.assets?.newsArticleStyle?.path||'assets/news-article.css';
  const deskStyle=shellManifest.assets?.newsDeskStyle?.path||'assets/news-desk.css';
  const styles=`<link rel="stylesheet" href="${stylePath}"><link rel="stylesheet" href="${article?'/'+articleStyle:depth+deskStyle}">${inlineCss ? `<style data-desk-inline>${inlineCss}</style>` : ''}`;
  return `<!DOCTYPE html><html lang="en" class="dark-mode" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title>${ogTitle ? `<meta property="og:title" content="${escapeHtml(ogTitle)}">` : ''}<meta name="description" content="${escapeHtml(description)}">${noindex ? '<meta name="robots" content="noindex,follow">' : ''}<meta property="og:image" content="${escapeHtml(ogImage)}"><meta name="twitter:image" content="${escapeHtml(ogImage)}"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${escapeHtml(canonical)}"><link rel="icon" type="image/png" sizes="32x32" href="/assets/icon-32.png"><link rel="apple-touch-icon" sizes="256x256" href="/assets/icon-256.png"><link rel="manifest" href="/manifest.json"><link rel="alternate" type="application/feed+json" title="The Desk JSON Feed" href="/api/news-desk-feed.json">${imagePreload}${styles}${speculationBlock}
<script type="application/ld+json" data-vs-breadcrumb>${safeInlineJson(breadcrumb)}</script>
${jsonLd ? `<script type="application/ld+json">${safeInlineJson(jsonLd)}</script>\n` : ''}  <link rel="alternate" type="application/json" href="/agents.json" />
</head><body class="dark-mode" data-theme="dark">
${themeBoot}<a href="#main-content" class="skip-link">Skip to main content</a>${atDepth(newsHeaderBlock, depth)}`;
}

/**
 * S317 — rewrite relative asset refs in HARVESTED chrome to the page's depth.
 *
 * The footer and ambient blocks are harvested from depth-1 sibling pages,
 * so every `../assets/…` in them resolves one level up. Pasted
 * unchanged into a depth-3 article, `../assets/social-icons.svg` resolves to
 * /news/<date>/assets/social-icons.svg → 404. That is exactly what every Desk
 * article footer was doing: the whole social-icon sprite row was broken, with
 * a console 404 per icon. chromeHead already does this for the stylesheet
 * (`styleHref.replace(/^(\.\.\/)+/, depth)`); the footer never got the same
 * treatment. Absolute `/assets/…` refs are left alone — they already resolve.
 */
const atDepth = (html, depth) => String(html).replace(/(?:\.\.\/)+assets\//g, `${depth}assets/`);

const chromeFoot = (depth) => {
  if (!depth) throw new Error('chromeFoot(depth) requires the page depth — harvested chrome must be re-based per page');
  return `${atDepth(footerBlock, depth)}  ${atDepth(deskAmbientBlock, depth)}\n<script src="${themeToggleSrc}" defer></script>\n<script src="${navToggleSrc}" defer></script>\n${navSheetTag ? `${navSheetTag}\n` : ''}</body></html>\n`;
};

const PREVIEW_BANNER = `<div style="background:rgba(255,196,0,.12);border:1px solid rgba(255,196,0,.4);border-radius:12px;padding:.8rem 1.1rem;margin:1.2rem 0;font-size:.9rem;color:var(--text)"><strong>Preview dry-run.</strong> This content is simulated pipeline output used to prove the publishing system — it is <em>not</em> real reporting. The Desk goes live after its dark-run period.</div>`;

/**
 * Authorship disclosure.
 *
 * Founder directive (S308): never let a reader believe a human wrote this when
 * one did not. That is stronger than "label the page" — the risk is a reader
 * meeting REX or MARA as a *byline* and reasonably assuming a columnist, since
 * every other publication's named voices are people. So authorship is stated
 * in three places with different jobs:
 *   - AI_BANNER runs ABOVE the content, before any persona quote is reachable
 *   - each persona byline carries "AI persona" inline at the point of attribution
 *   - DISCLOSURE closes the page with scope, method and limits
 * plus the OG card ("WRITTEN BY AI") and the JSON Feed author field, because
 * social cards and syndicated items travel with no surrounding context at all.
 */
const AI_BANNER = `<div class="desk-ai-banner" role="note"><strong>Written by AI.</strong> The Desk is an <em>experimental</em> AI publication. Every story, stance, quote and prediction below is generated by named AI personas — <strong>no human wrote this</strong>. The personas are fictional characters, not people. Facts link to cited primary sources; the argument around them is AI-generated and can be wrong.</div>`;

const DISCLOSURE = `<div class="desk-disclosure"><strong>Editorial disclosure.</strong> The Desk is an experimental, AI-generated publication from VaultSpark Studios. ${PERSONAS.map((p) => escapeHtml(p.name)).join(', ')} are <strong>AI personas — fictional characters, not people</strong>, and no human authors, ghost-writes or reviews their commentary before it publishes. Every factual claim links its cited source, every prediction is dated and publicly graded so the personas can be shown to be wrong, and every edition passes an automated quality gate. This is AI commentary, labeled as such — treat it as argument to check, not reporting to trust.</div>`;

/* ── The Desk Dispatch: identity-free newsletter capture ───────────────── */

// Deliberately account-free: the form posts an email to the Worker route, which
// verifies CSRF + Turnstile and hands it to the subscribe-desk-dispatch function
// for Brevo DOUBLE opt-in. Markup, copy, client and styles are one shared
// component (scripts/lib/desk-dispatch-cta.mjs) also used by the homepage Desk
// module and /dispatch/, so the placements cannot drift apart.
const dispatchCta = deskDispatchCta;
const DISPATCH_SCRIPT = DESK_DISPATCH_SCRIPT;
/* ── Story page ────────────────────────────────────────────────────────── */

function breadcrumbFor(items) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  });
}

function storyJsonLd(day, story, url, image) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: story.headline,
    // A recorded instant when one exists; an edition-slot estimate stays a
    // plain date so structured data never asserts a time nobody recorded.
    datePublished: storyTime(day, story).precise ? storyTime(day, story).iso : day.date,
    dateModified: modifiedAt(story, storyTime(day, story).precise ? storyTime(day, story).iso : day.date),
    description: metaDescription(story),
    image: [image],
    mainEntityOfPage: url,
    isAccessibleForFree: true,
    ...(story.report ? { wordCount: reportWords(story.report), abstract: story.report.recap } : {}),
    // schema.org has no first-class "AI wrote this" flag, so authorship is
    // asserted two ways: the author is explicitly a software/organization
    // entity named as AI personas (never a Person), and creditText spells it
    // out for consumers that render a byline string.
    author: {
      '@type': 'Organization',
      name: 'The Desk — AI personas (no human author) · VaultSpark Studios',
      url: `${PROD}/news/`,
      description: 'Experimental AI publication. Stories are generated by named AI personas; the personas are fictional characters, not people.',
      parentOrganization: ORG_REF,
    },
    creditText: 'Written by AI personas — no human author. Experimental AI publication.',
    publisher: ORG_REF,
    // Keep the generator convergent with the sitewide AEO injector. Without
    // this field, `npm run build` injects it after generation and the news
    // generator's own --check immediately reports both story pages stale.
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', "meta[name='description']"] },
  });
}

/**
 * The article. Blocks with a `voice` are that persona writing in first person,
 * bylined inline so the reader hears WHO is talking mid-piece — the old stance
 * cards made them annotate from outside the story instead of writing it.
 */
/**
 * Illustration reactions. One pick per reader; tapping the lit one takes it
 * back. The id set must equal DESK_PANEL_REACTIONS in cloudflare/worker-lib.mjs
 * (tests/worker.unit.spec.js enforces it).
 */
const PANEL_REACTIONS = [
  { id: 'panel-like', emoji: '👍', label: 'Like', aria: 'Like this panel' },
  { id: 'panel-fire', emoji: '🔥', label: 'Fire', aria: 'This panel is fire' },
  { id: 'panel-laugh', emoji: '😂', label: 'Laugh', aria: 'This panel made me laugh' },
  { id: 'panel-wow', emoji: '🤯', label: 'Mind-blown', aria: 'Mind-blown — this panel blew my mind' },
  { id: 'panel-think', emoji: '🤔', label: 'Hmm', aria: 'Hmm — this panel made me think' },
  { id: 'panel-yikes', emoji: '😬', label: 'Yikes', aria: 'Yikes — this panel is uncomfortable' },
  { id: 'panel-eyes', emoji: '👀', label: 'Watching', aria: 'Watching where this goes' },
  { id: 'panel-100', emoji: '💯', label: 'Nailed it', aria: 'This panel nailed it' },
];

/**
 * The panel, credited to the voice that drew it.
 *
 * S356 reader-first layout: the illustration is the story's hero image, so it
 * follows the Story Overview. Its desktop preload discovers the artwork early;
 * mobile discovers it lazily so the overview can paint before image traffic.
 * Its reactions and image threads occupy the desktop side panel. S375 (founder
 * direction): the optional satire cartoon is the next stage, directly below
 * the illustration, with its own reaction row and its own comment thread.
 */
/**
 * True when the story's art is the procedural fallback rather than a drawn
 * illustration. `visual.pixelInspection.kind` is written by generate-news-art;
 * older stories predate it, so a missing kind counts as real art unless the
 * recorded entropy says the raster is near-flat (< 4).
 */
function isFallbackArt(story) {
  const inspection = story?.visual?.pixelInspection || {};
  if (inspection.kind) return inspection.kind === 'procedural-fallback';
  return typeof inspection.entropy === 'number' && inspection.entropy < 4;
}

/** Text-forward stand-in for fallback art on cards: headline over the brand gradient. */
function pendingArt(story, className) {
  return `<span class="${className} desk-art-pending" aria-hidden="true"><span class="desk-art-pending-k">The Desk · illustration pending</span><span class="desk-art-pending-h">${escapeHtml(story.headline)}</span></span>`;
}

function editorialImagePreload(story, day) {
  if (!personaById(story.memeLine?.personaId) || !story.memeLine?.text) return '';
  const base = escapeHtml('/assets/og/news/' + day.date + '--' + story.slug + '--meme');
  const hint = (href, type, media = '') => '<link rel="preload" as="image" href="' + href + '" type="' + type + '" fetchpriority="high"' + (media ? ' media="' + media + '"' : '') + ' data-desk-editorial-preload>';
  return hint(base + '.avif', 'image/avif', '(min-width: 601px)');
}

function memeFigure(story, day) {
  const persona = personaById(story.memeLine?.personaId);
  if (!persona || !story.memeLine?.text) return '';
  const base = `/assets/og/news/${day.date}--${story.slug}--meme`;
  const alt = escapeHtml(story.visual.alt);
  // Fallback art keeps the image element, anchor and alt (visual-proof and
  // reaction-scope contracts) but never claims to be a drawn illustration.
  const caption = isFallbackArt(story)
    ? `<strong>Illustration pending.</strong> ${escapeHtml(persona.name)}’s panel for this story has not been drawn yet; this placeholder is generated from the story, not an illustration of it.`
    : `AI-generated editorial illustration, attributed to ${personaNameLink(persona)} (AI persona) · bound to the sourced facts below`;
  return `<figure class="desk-meme desk-hero-figure${isFallbackArt(story) ? ' is-pending' : ''}" id="editorial-illustration-1">
    <picture>${isFallbackArt(story) ? '' : `<source media="(max-width: 600px)" srcset="${base}--640.avif" type="image/avif"><source media="(max-width: 600px)" srcset="${base}--640.webp" type="image/webp">`}<source srcset="${base}.avif" type="image/avif"><source srcset="${base}.webp" type="image/webp">
    <img src="${base}.png" width="1200" height="630" loading="lazy" fetchpriority="auto" decoding="async" alt="${alt}"></picture>
    <figcaption>${caption}</figcaption>
  </figure>`;
}

/**
 * D-S368.7 — the story's satire cartoon: the primary satire image, drawn in
 * the register of the correspondent whose line it illustrates. The caption is
 * HTML (never pixels), the correspondent is credited as an AI persona, and the
 * figure always says what it is: "Satire · AI-generated cartoon", plus a
 * caricature note when the reviewer recorded that a real public figure is
 * drawn. Lazy-loaded below the fold with width/height reserved (no layout
 * shift). A story without a cartoon renders nothing here: its banner panel —
 * the illustration above, captioned with the same line — stays the fallback.
 */
function satireFigure(story, day) {
  const cartoon = story.visual?.satireCartoon;
  const persona = personaById(cartoon?.persona);
  if (!cartoon || !persona || !story.memeLine?.text) return '';
  const base = `/assets/og/news/${satireCartoonAssetBase(day.date, story.slug)}`;
  const { width, height } = SATIRE_CARTOON_SIZE;
  const note = cartoon.caricature === true
    ? `<p class="desk-satire-note">${escapeHtml(SATIRE_CARTOON_CARICATURE_NOTE)}</p>`
    : '';
  return `<figure class="desk-satire" id="satire-cartoon" data-persona="${escapeHtml(persona.id)}" data-satire-cartoon="${cartoon.caricature === true ? 'caricature' : 'cartoon'}" aria-labelledby="desk-satire-label">
    <p class="desk-satire-label" id="desk-satire-label">${escapeHtml(SATIRE_CARTOON_LABEL)}${cartoon.caricature === true ? ' · caricature' : ''}</p>
    <picture class="desk-satire-frame"><source media="(max-width: 600px)" srcset="${base}--640.avif" type="image/avif"><source media="(max-width: 600px)" srcset="${base}--640.webp" type="image/webp"><source srcset="${base}.avif" type="image/avif"><source srcset="${base}.webp" type="image/webp">
    <img src="${base}.png" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${escapeHtml(cartoon.alt)}"></picture>
    <figcaption><p class="desk-satire-caption">“${escapeHtml(story.memeLine.text)}”</p><p class="desk-satire-byline">Drawn in the style of ${personaNameLink(persona)} <span class="desk-ai-tag">AI persona</span> · AI-generated satire, not a photograph or a real event</p>${note}</figcaption>
  </figure>`;
}

/**
 * S375 — the cartoon's own reaction row. Same eight ids as the illustration
 * (the Worker allowlist is unchanged), counted under a separate key so a vote
 * on the cartoon never lands on the illustration's tally or the story's.
 */
function satireReactions(story, day) {
  const persona = personaById(story.visual?.satireCartoon?.persona);
  if (!persona) return '';
  const reactionSlug = `${day.date}/${story.slug}/panel/satire-cartoon`;
  return `<section class="desk-reactions desk-panel-reactions desk-satire-reactions" data-desk-reactions="${escapeHtml(reactionSlug)}" aria-label="React to this AI-generated satire cartoon">
    <div class="desk-panel-react-head">
      <p class="desk-react-title">React to ${escapeHtml(persona.name)}’s cartoon<span>Identity-free · one pick, tap it again to take it back · counted separately from the illustration.</span></p>
    </div>
    <div class="desk-react-row desk-panel-react-row">
      ${PANEL_REACTIONS.map((r) => `<button type="button" class="desk-react desk-panel-react" data-reaction="${r.id}" aria-pressed="false" aria-label="${escapeHtml(r.aria.replace(/panel/g, 'cartoon'))}"><span class="desk-react-e" aria-hidden="true">${r.emoji}</span><span class="desk-react-k">${escapeHtml(r.label)}</span><span class="desk-react-n" hidden></span></button>`).join('\n      ')}
    </div>
    <p class="desk-react-status" data-reaction-status data-state="idle" role="status" aria-live="polite"></p>
  </section>`;
}

function panelReactions(story, day) {
  const persona = personaById(story.memeLine?.personaId);
  if (!persona || !story.memeLine?.text) return '';
  const base = `/assets/og/news/${day.date}--${story.slug}--meme`;
  const reactionSlug = `${day.date}/${story.slug}/panel/editorial-illustration-1`;
  return `<section class="desk-reactions desk-panel-reactions" data-desk-reactions="${escapeHtml(reactionSlug)}" aria-label="React to this AI-generated editorial illustration">
    <div class="desk-panel-react-head">
      <a class="desk-panel-thumb" href="#editorial-illustration-1" aria-label="Back to the illustration"><picture><source srcset="${isFallbackArt(story) ? base : `${base}--128`}.avif" type="image/avif"><source srcset="${base}.webp" type="image/webp"><img src="${base}.png" width="1200" height="630" loading="lazy" decoding="async" alt=""></picture></a>
      <p class="desk-react-title">${isFallbackArt(story) ? 'React to this panel' : `React to ${escapeHtml(persona.name)}’s illustration`}<span>Identity-free · one pick, tap it again to take it back · counts appear only after confirmed votes.</span></p>
    </div>
    <div class="desk-react-row desk-panel-react-row">
      ${PANEL_REACTIONS.map((r) => `<button type="button" class="desk-react desk-panel-react" data-reaction="${r.id}" aria-pressed="false" aria-label="${escapeHtml(r.aria)}"><span class="desk-react-e" aria-hidden="true">${r.emoji}</span><span class="desk-react-k">${escapeHtml(r.label)}</span><span class="desk-react-n" hidden></span></button>`).join('\n      ')}
    </div>
    <p class="desk-react-status" data-reaction-status data-state="idle" role="status" aria-live="polite"></p>
  </section>`;
}

/**
 * The article body, with each voice visually distinct.
 *
 * Every persona used to render as the same paragraph with a different accent
 * colour, which meant the cast was distinct in the prose and identical on the
 * page — a reader skimming saw one uniform column and no reason to believe
 * seven different people wrote it.
 *
 * The treatment is keyed to `memeStyle`, the register that voice already owns
 * in its panel, so VERA reads like an incident note in both places and NIB
 * reads like a caption in both places. Reusing the existing field rather than
 * inventing a parallel one means a new persona cannot end up with a panel
 * identity and no prose identity.
 */
/**
 * S368 — a body paragraph that names one of the studio's own pages
 * ("vaultsparkstudios.com/ai-vs-si/") renders it as a same-site link. Only paths
 * that exist as a page in this repo are linked, so a typo stays plain text.
 * Runs on already-escaped HTML; the path pattern cannot contain markup.
 */
export function linkStudioPages(escaped, pageExists = (p) => existsSync(join(ROOT, p, 'index.html'))) {
  return String(escaped).replace(/\b(?:https?:\/\/)?(?:www\.)?vaultsparkstudios\.com(\/[a-z0-9][a-z0-9/-]*\/)/gi, (whole, p) =>
    (pageExists(p.slice(1, -1)) ? `<a href="${p}">${whole}</a>` : whole));
}

function bodyHtml(story) {
  let last = null;
  const blocks = (story.body || []).map((b) => {
    const heading = b.heading ? `<h2 class="desk-h2">${escapeHtml(b.heading)}</h2>` : '';
    const persona = b.voice ? personaById(b.voice) : null;
    if (!persona) return `${heading}<p>${linkStudioPages(escapeHtml(b.text))}</p>`;
    const showByline = persona.id !== last;
    last = persona.id;
    // S356: persona-attributed prose in the article font. The persona colour is
    // a left accent keyed by data-voice in news-desk.css (no inline style), and
    // the chip says "AI persona" at the point of attribution.
    const byline = showByline
      ? `<p class="desk-said-who">${personaPortrait(persona)}${personaNameLink(persona)}<span class="desk-role-chip">AI persona · ${escapeHtml(persona.role)}</span></p>`
      : '';
    return `${heading}<div class="desk-said desk-voice-${escapeHtml(persona.memeStyle || 'declare')}" data-voice="${escapeHtml(persona.id)}">${byline}<p>${escapeHtml(b.text)}</p></div>`;
  });
  // The panel's line doubles as the piece's pull quote, set mid-story.
  const quotePersona = personaById(story.memeLine?.personaId);
  if (quotePersona && story.memeLine?.text && blocks.length >= 2) {
    const at = Math.ceil(blocks.length / 2);
    blocks.splice(at, 0, `<figure class="desk-pullquote" data-persona="${escapeHtml(quotePersona.id)}"><blockquote><p>${escapeHtml(story.memeLine.text)}</p></blockquote><figcaption>${personaNameLink(quotePersona)} · AI persona · ${isFallbackArt(story) ? 'the panel line' : 'the line under the illustration'}</figcaption></figure>`);
  }
  return blocks.join('\n');
}

/** Publisher name for a fact's source link: explicit field, else the host. */
function publisherFor(fact) {
  const named = String(fact?.publisher || fact?.sourceName || '').trim();
  if (named) return named;
  try { return new URL(String(fact?.sourceUrl || '')).hostname.replace(/^www\./, ''); } catch { return 'the source'; }
}

/**
 * `story.followUpOf` → the prior story it follows. Accepts "date/slug",
 * "/news/date/slug/", a bare slug, or { date, slug, headline, url }. Renders
 * nothing when the prior story cannot be resolved to a published page.
 */
function resolveFollowUp(ref) {
  if (!ref) return null;
  let date = null;
  let slug = null;
  let headline = null;
  if (typeof ref === 'string') {
    const m = ref.match(/(\d{4}-\d{2}-\d{2})\/([a-z0-9-]+)/i);
    if (m) [, date, slug] = m;
    else slug = ref.trim();
  } else if (typeof ref === 'object') {
    date = ref.date || null;
    slug = ref.slug || null;
    headline = ref.headline || null;
    const m = String(ref.url || ref.href || '').match(/(\d{4}-\d{2}-\d{2})\/([a-z0-9-]+)/i);
    if (m && !slug) [, date, slug] = m;
  }
  if (!slug) return null;
  for (const d of days) {
    if (date && d.date !== date) continue;
    const prior = (d.stories || []).find((s) => s.slug === slug);
    if (prior) return { href: `/news/${d.date}/${prior.slug}/`, headline: prior.headline || headline || slug, date: d.date };
  }
  return null;
}

function followUpLine(story) {
  const prior = resolveFollowUp(story.followUpOf);
  if (!prior) return '';
  return `<p class="desk-followup"><span>Follow-up to</span> <a href="${escapeHtml(prior.href)}">${escapeHtml(prior.headline)}</a> <span class="desk-followup-date">(${escapeHtml(prior.date)})</span></p>`;
}

const listNames = (names) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

const PERSONA_MARKS = {
  rex: '<path d="M12 2c1 4-2 5-2 8 0 1 1 2 2 2 2 0 3-2 3-4 3 3 4 6 4 8a7 7 0 1 1-14 0c0-4 3-7 7-14Z"/>',
  mara: '<path d="M12 2 20 5v6c0 6-3 9-8 11-5-2-8-5-8-11V5l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  dot: '<path d="M4 20V13h3v7M10 20V9h3v11M16 20V4h3v16"/><path d="M3 21h18"/>',
  vera: '<path d="M15 4a5 5 0 0 0-5 6L4 16a2 2 0 0 0 4 4l6-6a5 5 0 0 0 6-5l-3 2-4-4 2-3Z"/>',
  echo: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2M3 12h3"/>',
  juno: '<circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-4 1 2-5 4-1Z"/>',
  nib: '<path d="m12 2 7 9-7 11-7-11 7-9Z"/><path d="M12 8v8"/><circle cx="12" cy="16" r="1"/>',
  mica: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 16 4-5 3 3 3-5M7 7h.01"/>',
};
const personaHref = (persona) => `/news/personas/${persona.id}/`;
const personaMark = (persona) => `<svg class="desk-persona-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PERSONA_MARKS[persona.id]}</svg>`;
const personaPortrait = (persona, className = 'desk-mini-avatar') => `<img class="${className}" data-persona="${persona.id}" src="/assets/desk-personas/${persona.id}.webp" width="384" height="384" loading="${className === 'desk-profile-portrait' ? 'eager' : 'lazy'}" decoding="async" alt="">`;
const personaNameLink = (persona) => `<a class="desk-persona-link" href="${personaHref(persona)}" data-persona="${persona.id}">${personaMark(persona)}<span>${escapeHtml(persona.name)}</span></a>`;

/** Compact byline: persona avatars, names, the AI-written pill, date and read time. */
function bylineRow(story, day, stats) {
  const ids = stats.voices.length ? stats.voices : [story.memeLine?.personaId].filter(Boolean);
  const personas = ids.map((id) => personaById(id)).filter(Boolean);
  const avatars = personas.map((p) => personaPortrait(p)).join('');
  const names = listNames(personas.map((p) => personaNameLink(p)));
  return `<div class="desk-byline">
    ${avatars ? `<span class="desk-byline-avatars" aria-hidden="true">${avatars}</span>` : ''}
    <p class="desk-byline-text"><span class="desk-byline-by">${story.report ? `<strong>Studio report</strong>, with opinions from ${names}` : `By ${names || '<strong>The Desk</strong>'}`} <a class="desk-ai-pill" href="#how-this-was-written">AI-written</a></span><span class="desk-byline-meta">${storyTimeHtml(day, story)} · ~${stats.minutes} min read</span></p>
  </div>
  <p class="desk-ai-line"><strong>Written by AI${story.report ? '' : ' personas'} — no human wrote this.</strong> ${story.report ? 'Named AI personas add their opinions after the report. ' : ''}<a href="#how-this-was-written">How this story was made</a></p>`;
}

/** "In this story" — only when the piece has at least three sections. */
function storyToc(sections) {
  if (sections.length < 3) return '';
  return `<nav class="desk-toc" aria-label="In this story"><p class="desk-toc-k">In this story</p><ol>${sections.map(([id, label]) => `<li><a href="#${id}">${escapeHtml(label)}</a></li>`).join('')}</ol></nav>`;
}

/** Community slot. assets/desk-comments.js mounts into this exact contract. */
function communitySection(story, day) {
  return `<section class="desk-comments" id="community" data-desk-comments data-slug="${escapeHtml(`${day.date}/${story.slug}`)}" aria-labelledby="desk-comments-title"><h2 id="desk-comments-title">Community</h2><p class="desk-comments-fallback">Comments are loading…</p></section>`;
}

/** Image threads use a deterministic reserved namespace within the existing
 * comment slug contract. No schema, authentication or moderation change. */
function imageDiscussion(story, day, target, label) {
  const asset = target === 'satire-cartoon' ? satireCartoonAssetBase(day.date, story.slug) : `${day.date}--${story.slug}--meme`;
  const assetPath = join(ROOT, 'assets', 'og', 'news', `${asset}.png`);
  if (!existsSync(assetPath)) return '';
  const version = createHash('sha256').update(readFileSync(assetPath)).digest('hex');
  const key = createHash('sha256').update(`${day.date}/${story.slug}#${target}:${version}`).digest('hex').slice(0, 32);
  const id = `comments-${target}`;
  return `<details class="desk-art-discussion" name="desk-image-comments"><summary>Comment on ${label}</summary><p class="desk-art-comment-note">Public comments on this image version. The story discussion stays separate.</p><section class="desk-comments" id="${id}" data-desk-comments data-slug="${day.date}/art-${key}" data-comment-target="${escapeHtml(target)}" data-image-sha256="${version}" aria-labelledby="${id}-title"><h2 id="${id}-title">${label === 'the illustration' ? 'Illustration comments' : 'Cartoon comments'}</h2><p class="desk-comments-fallback">Open this panel to load image comments.</p></section></details>`;
}

function artworkStage(story, day) {
  const illustration = memeFigure(story, day);
  if (!illustration) return '';
  return `<section class="desk-art-stage" aria-label="Story artwork and image discussion"><div class="desk-art-gallery">${illustration}</div><aside class="desk-art-feedback" aria-label="Artwork reactions and public comments">${panelReactions(story, day)}${imageDiscussion(story, day, 'editorial-illustration-1', 'the illustration')}</aside></section>`;
}

/** S375: the cartoon stage sits directly under the illustration stage. */
function satireStage(story, day) {
  const cartoon = satireFigure(story, day);
  if (!cartoon) return '';
  return `<section class="desk-art-stage desk-satire-stage" aria-label="Satire cartoon, reactions and public image comments"><div class="desk-art-gallery">${cartoon}</div><aside class="desk-art-feedback" aria-label="Cartoon reactions and public comments">${satireReactions(story, day)}${imageDiscussion(story, day, 'satire-cartoon', 'the cartoon')}</aside></section>`;
}

function storyOverview(story) {
  if (story.report) return `<section class="desk-story-overview" aria-labelledby="desk-overview-title"><h2 id="desk-overview-title">Quick Recap</h2><p class="desk-overview-context">The main facts in under a minute. The full account follows.</p><p class="desk-overview-text">${escapeHtml(story.report.recap)}</p></section>`;
  const overview = typeof story.tldr === 'string' && story.tldr.trim() ? story.tldr.trim() : story.hook;
  return `<section class="desk-story-overview" aria-labelledby="desk-overview-title"><h2 id="desk-overview-title">Story Overview</h2><p class="desk-overview-context">What happened, what is being reported, and the context before The Desk’s take.</p><p class="desk-overview-text">${escapeHtml(overview || story.headline)}</p></section>`;
}

/**
 * S429: the Studio report. No persona writes here, so the page still carries a
 * complete article with every persona panel closed.
 */
function reportSourceNames(story) {
  const names = new Map((story.facts || []).map((f) => [f.sourceUrl, publisherFor(f)]));
  for (const e of story.report.evidence) names.set(e.url, e.publisher);
  return names;
}

function studioReport(story, day) {
  const { report } = story;
  const names = reportSourceNames(story);
  const cite = (urls) => {
    const links = [...new Set(urls)].map((url) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(names.get(url) || publisherFor({ sourceUrl: url }))}</a>`);
    return links.length ? `<span class="desk-report-cite"><span class="vs-visually-hidden">Sources: </span>${links.join(' · ')}</span>` : '';
  };
  const sections = report.sections.map((section) => `<section class="desk-report-part" id="report-${section.id}" aria-labelledby="report-${section.id}-title">
    <h2 class="desk-h2" id="report-${section.id}-title">${escapeHtml(section.heading)}</h2>
    ${section.paragraphs.map((p) => `<p>${linkStudioPages(escapeHtml(p.text))}${p.sources?.length ? ` ${cite(p.sources)}` : ''}</p>`).join('\n    ')}
  </section>`);
  if (report.timeline?.length) {
    const at = report.sections.findIndex((s) => s.id === 'people');
    sections.splice(at < 0 ? sections.length : at, 0, `<section class="desk-report-part" id="report-timeline" aria-labelledby="report-timeline-title">
    <h2 class="desk-h2" id="report-timeline-title">Timeline</h2>
    <ol class="desk-report-timeline">${report.timeline.map((t) => `<li><time datetime="${escapeHtml(t.date)}">${escapeHtml(reportDate(t.date))}</time><p>${escapeHtml(t.text)} ${cite([t.source])}</p></li>`).join('')}</ol>
  </section>`);
  }
  const words = reportWords(report);
  const note = reportDepth(story) === 'brief'
    ? `This is a brief. The sources The Desk could read support ${words.toLocaleString('en-US')} words of reporting.`
    : `${words.toLocaleString('en-US')} words from ${new Set(report.evidence.map((e) => e.url)).size} source${new Set(report.evidence.map((e) => e.url)).size === 1 ? '' : 's'}. The AI personas’ opinions are in their own section below.`;
  const writtenOn = String(report.authoredBy?.at || '').slice(0, 10);
  const added = writtenOn > day.date ? ` The Desk added this report on ${reportDate(writtenOn)}, after the original story.` : '';
  return `<section class="desk-body desk-report" id="report" aria-label="Studio report" data-report-words="${words}" data-untrusted-content>
  <p class="desk-report-note">${note}${added}</p>
  ${sections.join('\n  ')}
  </section>`;
}

/** S429: what changed after publication, dated and at the top, never a silent edit. */
function correctionNotes(story) {
  return (story.corrections || []).map((c) => `<p class="desk-correction"><strong>Correction, ${escapeHtml(reportDate(c.date))}:</strong> ${escapeHtml(c.text)}</p>`).join('\n  ');
}

/** Latest recorded change to the article: a report added later, or a correction. */
function modifiedAt(story, published) {
  return [published, story.report?.authoredBy?.at, ...(story.corrections || []).map((c) => c.date)].filter(Boolean).sort().at(-1);
}

/** The passages behind the report, quoted from the pages The Desk read. */
function reportEvidence(story) {
  const byUrl = new Map();
  for (const e of story.report.evidence) byUrl.set(e.url, [...(byUrl.get(e.url) || []), e]);
  return `<details class="desk-panel desk-transcript desk-report-evidence" id="report-evidence" data-untrusted-content><summary>Source passages behind the report</summary>
  <ul>${[...byUrl].map(([url, rows]) => `<li><a class="desk-source" href="${escapeHtml(url)}" rel="noopener" target="_blank">${escapeHtml(rows[0].title ? `${rows[0].publisher}: ${rows[0].title}` : rows[0].publisher)} ↗</a>${rows.map((r) => `<blockquote><p>${escapeHtml(r.excerpt)}</p></blockquote>`).join('')}</li>`).join('')}</ul></details>`;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function reportDate(value) {
  const [year, month, day] = value.split('-');
  if (!month) return year;
  return `${MONTH_NAMES[Number(month) - 1]}${day ? ` ${Number(day)},` : ''} ${year}`;
}

/** S429: one question to every persona, each answered in its own model call. */
function ballotSection(story) {
  const { ballot } = story;
  if (!ballot) return '';
  const sum = ballotSummary(ballot);
  const NAMES = { yes: 'Yes', no: 'No', abstain: 'Abstained' };
  const rebuttalsTo = (id) => (ballot.rebuttals || []).filter((r) => r.to === id);
  const result = sum.majority ? `${NAMES[sum.majority]} leads ${Math.max(sum.yes, sum.no)} to ${Math.min(sum.yes, sum.no)}` : `Tied ${sum.yes} to ${sum.no}`;
  const rows = ['yes', 'no', 'abstain'].flatMap((choice) => ballot.votes.filter((v) => v.choice === choice)).map((v) => {
    const persona = personaById(v.personaId);
    const replies = rebuttalsTo(v.personaId).map((r) => `<p class="desk-ballot-reply"><strong>${personaNameLink(personaById(r.personaId))} replies:</strong> ${escapeHtml(r.text)}</p>`).join('');
    return `<li data-persona="${escapeHtml(persona.id)}" data-vote="${v.choice}"><p class="desk-ballot-who">${personaPortrait(persona)}${personaNameLink(persona)}<span class="desk-role-chip">AI persona</span><strong class="desk-ballot-choice">${NAMES[v.choice]}${sum.dissent.includes(v.personaId) ? ' · dissent' : ''}</strong></p>
      <p>${escapeHtml(v.reason)}</p><p class="desk-ballot-doubt"><strong>Least sure about:</strong> ${escapeHtml(v.uncertainty)}</p>${replies}</li>`;
  }).join('\n');
  const silent = sum.noResponse.length ? ` No usable answer came back from ${listNames(sum.noResponse.map((id) => escapeHtml(personaById(id).name)))}.` : '';
  const models = [...new Set(ballot.votes.map((v) => v.model))];
  return `<section class="desk-section desk-ballot" id="persona-vote" aria-labelledby="desk-ballot-title" data-untrusted-content>
  <h2 class="desk-h2" id="desk-ballot-title">The Persona Vote</h2>
  <p class="desk-ballot-q">${escapeHtml(ballot.question)}</p>
  <p class="desk-ballot-result"><strong>${result}</strong>${sum.abstain ? `, with ${sum.abstain} abstaining` : ''}. ${sum.voted} of ${sum.eligible} personas answered.${silent}</p>
  <ul class="desk-ballot-votes">${rows}</ul>
  <p class="desk-section-note">Each persona answered in a separate request and could not see the other votes. Replies were written afterward. All of them run on ${models.length === 1 ? 'the same AI model' : `${models.length} AI models`}, so agreement here is not independent confirmation. This vote is commentary and did not change the report.</p>
  </section>`;
}

function newsBrief(story, day) {
  const facts = (story.facts || []).filter(f => f.sourceUrl);
  const publishers = new Set(facts.map(publisherFor));
  return `<section class="desk-tldr desk-news-brief" aria-labelledby="desk-short-title"><div class="desk-brief-head"><h2 class="desk-tldr-k" id="desk-short-title">News Brief</h2><span>${facts.length} cited claims · ${publishers.size} publisher${publishers.size === 1 ? '' : 's'}</span></div><p class="desk-brief-intro">The source record first. The Desk’s interpretation follows.</p><ol class="desk-brief-facts">${facts.map((f,index)=>`<li><p>${escapeHtml(f.text)}</p><a href="${escapeHtml(f.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(publisherFor(f))}${f.sourceKind === 'feed-summary' ? ' · feed summary' : ''} ↗</a> <a class="desk-brief-receipt" href="#${factReceiptFor(day,story,f,index).anchor}">Claim receipt</a></li>`).join('')}</ol><p class="desk-brief-note">These are attributed source claims, distinct from the AI personas’ opinions below.</p></section>`;
}

/** Three recent, listable stories other than this one. */
function moreFromDesk(currentDay, current) {
  const picks = [];
  for (const d of days) {
    for (const s of d.stories || []) {
      if (s.supersededBy || s.slug === current.slug) continue;
      picks.push([d, s]);
      if (picks.length === 3) break;
    }
    if (picks.length === 3) break;
  }
  if (!picks.length) return '';
  const cards = picks.map(([d, s]) => {
    const art = `/assets/og/news/${d.date}--${s.slug}--meme`;
    const edition = EDITIONS.find((e) => e.id === s.edition)?.name;
    return `<li><a class="desk-more-card" href="/news/${d.date}/${s.slug}/">
      ${isFallbackArt(s) ? pendingArt(s, 'desk-more-art') : `<picture class="desk-more-art"><source type="image/avif" srcset="${art}--128.avif 128w, ${art}--640.avif 640w" sizes="(max-width: 760px) 120px, 33vw"><source type="image/webp" srcset="${art}--640.webp"><img src="${art}--640.webp" width="640" height="336" loading="lazy" decoding="async" alt=""></picture>`}
      <span class="desk-more-copy"><span class="desk-more-meta">${edition ? `${escapeHtml(edition)} · ` : ''}${storyTimeHtml(d, s)}</span><span class="desk-more-title">${escapeHtml(s.headline)}</span></span>
    </a></li>`;
  }).join('\n');
  return `<section class="desk-more" aria-labelledby="desk-more-title"><h2 class="desk-h2" id="desk-more-title">More from The Desk</h2><ul class="desk-more-grid">${cards}</ul></section>`;
}

const heatBand = (heat) => (heat >= 75 ? 'hot' : heat >= 45 ? 'warm' : 'cool');

/**
 * What a reader actually cares about, in their language.
 *
 * This replaced a "HEAT 47" meter captioned "Computed disagreement, not an
 * editorial rating" — a number that meant nothing to anyone who had not read
 * the source code, sitting where a normal publication puts the reading time.
 * Same underlying maths, phrased for a person.
 */
/**
 * The story's numbers, and the desk's actual positions plotted rather than
 * summarised.
 *
 * This replaces a bar that printed "The desk disagrees" off a heat threshold.
 * On the stories where it appeared the claim happened to be true — but the page
 * asserted a conclusion and showed none of the evidence, on a product whose
 * entire pitch is that its claims are checkable. And it was wrong in the other
 * direction constantly: three of five stories have a single voice, where
 * "disagrees" is not a weaker claim, it is a meaningless one.
 *
 * Every number here comes from deriveStoryStats over the story JSON, so the
 * panel cannot drift from the piece it describes.
 */
function statChip(n, label, detail = '') {
  return `<li class="desk-stat"><span class="desk-stat-n">${escapeHtml(String(n))}</span><span class="desk-stat-k">${escapeHtml(label)}</span>${detail ? `<span class="desk-stat-d">${escapeHtml(detail)}</span>` : ''}</li>`;
}

/**
 * The disagreement axis. −2 overhyped … +2 underhyped, each voice plotted where
 * it actually stands. A reader can see the split instead of being told about it.
 */
function stanceAxis(stats) {
  if (!stats.positions.length) return '';
  const dots = stats.positions.map((p) => {
    const persona = personaById(p.personaId);
    const pct = ((p.direction + 2) / 4) * 100;
    const label = `${persona?.name || p.personaId}: ${p.verdict || 'no verdict'} (${p.direction > 0 ? '+' : ''}${p.direction})`;
    return `<span class="desk-axis-dot" style="left:${pct.toFixed(1)}%;--persona:${persona?.accent || 'var(--gold)'}" title="${escapeHtml(label)}"><span class="desk-axis-mono">${escapeHtml(persona?.monogram || '?')}</span></span>`;
  }).join('');
  return `<div class="desk-axis" role="img" aria-label="${escapeHtml(`Desk positions — ${stats.positions.map((p) => `${personaById(p.personaId)?.name || p.personaId} ${p.verdict || ''} ${p.direction > 0 ? '+' : ''}${p.direction}`).join('; ')}`)}">
    <div class="desk-axis-line"><span class="desk-axis-zero" aria-hidden="true"></span>${dots}</div>
    <div class="desk-axis-ends" aria-hidden="true"><span>More hype than evidence</span><span>In proportion</span><span>Impact under-recognized</span></div>
    <p class="desk-axis-note">Signal vs. hype: the personas weigh the coverage against the cited evidence and potential reader impact. This is their assessment, not a reader vote or a measured value score.</p>
  </div>`;
}

/**
 * Desk-wide numbers for the top of /news/.
 *
 * Reads the same derivation the per-story panel does, so the index total and
 * the sum of the story pages cannot disagree — the cross-surface coherence
 * failure this codebase keeps re-learning.
 *
 * The accuracy tile is the important one: it renders "not yet" rather than a
 * percentage until enough calls are graded. A desk that advertises 100% off one
 * resolved prediction has stopped being a track record and started being an
 * advert, so the honest empty state is the feature, not a placeholder.
 */
/**
 * Reader signal. Deliberately editorial rather than a like button.
 *
 * "Changed my mind" / "Already knew this" / "Show more receipts" say something
 * a newsroom can act on; a heart says nothing. The per-voice vote is the one
 * that matters most: it answers a real question ORSON asks in the Director's
 * Report — which of my writers actually landed with readers. The live report
 * does not consume reaction data yet, so the copy says that plainly.
 *
 * Counts render only when the server returns them (see desk-reactions.js).
 */
// One pick per row; tapping the lit one takes it back. Ids must equal
// DESK_STORY_REACTIONS in cloudflare/worker-lib.mjs (worker.unit.spec.js).
const REACTION_BUTTONS = [
  { id: 'changed-my-mind', emoji: '🔄', label: 'Changed my mind', hint: 'This moved me off my prior' },
  { id: 'knew-this', emoji: '🧠', label: 'Already knew this', hint: 'Nothing new here for me' },
  { id: 'want-receipts', emoji: '🧾', label: 'Show more receipts', hint: 'I want this better sourced' },
  { id: 'made-me-laugh', emoji: '😂', label: 'Made me laugh', hint: 'The bit landed' },
];

function reactionBar(story, day) {
  const voices = [...new Set((story.body || []).filter((b) => b.voice).map((b) => b.voice))];
  const slug = `${day.date}/${story.slug}`;
  const buttons = REACTION_BUTTONS.map((r) => `<button type="button" class="desk-react" data-reaction="${r.id}" aria-pressed="false" title="${escapeHtml(r.hint)}"><span class="desk-react-e" aria-hidden="true">${r.emoji}</span><span class="desk-react-k">${escapeHtml(r.label)}</span><span class="desk-react-n" hidden></span></button>`).join('');
  const voiceButtons = voices.map((v) => {
    const p = personaById(v);
    if (!p) return '';
    return `<button type="button" class="desk-react desk-react-voice" data-reaction="voice:${escapeHtml(v)}" aria-pressed="false" data-persona="${escapeHtml(p.id)}" title="${escapeHtml(`${p.name} made the strongest case`)}">${personaPortrait(p)}<span class="desk-react-k">${escapeHtml(p.name)}</span><span class="desk-react-n" hidden></span></button>`;
  }).join('');
  const pageUrl = `${PROD}/news/${day.date}/${story.slug}/`;
  const enc = encodeURIComponent;
  const shareLinks = [
    ['Bluesky', `https://bsky.app/intent/compose?text=${enc(`${story.headline} ${pageUrl}`)}`],
    ['X', `https://x.com/intent/post?text=${enc(story.headline)}&url=${enc(pageUrl)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${enc(pageUrl)}`],
    ['Email', `mailto:?subject=${enc(story.headline)}&body=${enc(pageUrl)}`],
  ].map(([name, href]) => `<a class="desk-share-link" href="${escapeHtml(href)}"${href.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>${name}</a>`).join('');
  return `<section class="desk-reactions" data-desk-reactions="${escapeHtml(slug)}" aria-label="React to this story">
    <p class="desk-react-title">Was this worth your time?<span>No account, no email. Pick one — tap it again to take it back. Counts appear only once readers have actually voted.</span></p>
    <div class="desk-react-row">${buttons}</div>
    ${voiceButtons ? `<p class="desk-react-title desk-react-title-sub">Whose take landed?<span>This signal is being collected for a future, sample-gated <a href="/news/directors-report/">Director's Report</a> update. It does not affect the current ranking.</span></p>
    <div class="desk-react-row">${voiceButtons}</div>` : ''}
    <div class="desk-share" role="group" aria-label="Share this story"><span class="desk-share-k">Share</span><button type="button" class="desk-react desk-react-share" data-desk-share><span class="desk-react-k">Copy link</span></button>${shareLinks}</div>
    <p class="desk-react-status" data-reaction-status data-state="idle" role="status" aria-live="polite"></p>
  </section>`;
}

/**
 * S317 — Reader activity, server-rendered.
 *
 * Every DURABLE number here is written at build time from the committed
 * engagement feed. Only "Reading now" stays client-side, because it is a live
 * 90-second gauge. Two reasons this matters beyond tidiness: the panel no
 * longer shifts layout after paint, and — the real point — SSR'd numbers can
 * be gate-checked by parsing the rendered HTML, which is how
 * check-news-stats-coherence already keeps the corpus figures honest.
 *
 * Every value degrades to explicit words, never to a zero: an unmeasured story
 * says so rather than claiming nobody read it.
 */
function engagementPanel(story, day) {
  const slug = `${day.date}/${story.slug}`;
  const row = (engagementFeed.stories || []).find((s) => s.slug === slug) || null;
  const estimatedMinutes = row?.estimatedMinutes ?? deriveStoryStats(story, day, { ledger }).minutes;

  const reach = row && row.pageloads != null
    ? `${row.pageloads.toLocaleString()}`
    : 'Not enough yet';
  const reachDetail = row && row.pageloads != null
    ? `browser pageloads · ${row.windowDays}-day window · not people, not deduplicated`
    : `fewer than ${MIN_PAGELOADS_COPY} pageloads recorded so far`;

  const engaged = row && row.averageEngagedSeconds != null
    ? `${formatSeconds(row.averageEngagedSeconds)} avg`
    : `~${estimatedMinutes} min estimated`;
  const engagedDetail = row && row.observations != null
    ? `average of ${row.observations} completed reading observations · ~${estimatedMinutes} min estimated`
    : 'estimated at 220 words per minute · measured average appears after five completed observations';

  const attention = row && row.attentionRatio != null
    ? `${Math.round(row.attentionRatio * 100)}%`
    : '—';
  const attentionDetail = row && row.attentionRatio != null
    ? `of the ${row.estimatedMinutes}-minute estimated read — not a completion rate`
    : 'needs both a measured time and an estimate';

  const idle = row && row.idleBands ? idleHeadline(row.idleBands) : '—';
  const idleDetail = row && row.idleBands
    ? 'time the tab was hidden or unfocused during the same session, as a band'
    : 'reported as a band, never an exact duration';

  return `<section class="desk-engagement" id="reader-activity" data-desk-engagement="${escapeHtml(slug)}" data-estimated-minutes="${estimatedMinutes}" data-ssr="1" aria-label="Reader activity for this story">
    <div><span class="desk-engagement-k">Reading now</span><strong data-reader-presence>Checking…</strong></div>
    <div><span class="desk-engagement-k">Reader views</span><strong data-reach>${escapeHtml(reach)}</strong><span class="desk-engagement-d">${escapeHtml(reachDetail)}</span></div>
    <div><span class="desk-engagement-k">Read time</span><strong data-engaged-time>${escapeHtml(engaged)}</strong><span class="desk-engagement-d">${escapeHtml(engagedDetail)}</span></div>
    <div><span class="desk-engagement-k">Attention</span><strong data-attention>${escapeHtml(attention)}</strong><span class="desk-engagement-d">${escapeHtml(attentionDetail)}</span></div>
    <div><span class="desk-engagement-k">Away time</span><strong data-idle>${escapeHtml(idle)}</strong><span class="desk-engagement-d">${escapeHtml(idleDetail)}</span></div>
    <p data-engagement-note>Visible, focused reading time only. Exact live counts are withheld below three readers; every aggregate above needs five observations. <a href="/api/news-desk-engagement.json">Check the feed</a>.</p>
  </section>`;
}

/** A compact, immediate summary so the two reader-facing statistics are not
 * buried below the article. Values come from the same thresholded feed as the
 * detailed panel; an estimate is always available while measured values wait
 * for their privacy floor. */
function storyAudienceSummary(story, day) {
  const slug = `${day.date}/${story.slug}`;
  const row = (engagementFeed.stories || []).find((s) => s.slug === slug) || null;
  const estimatedMinutes = row?.estimatedMinutes ?? deriveStoryStats(story, day, { ledger }).minutes;
  const views = row?.pageloads != null ? row.pageloads.toLocaleString() : 'Collecting';
  const viewsDetail = row?.pageloads != null
    ? 'browser pageloads, not unique people'
    : `shown after ${MIN_PAGELOADS_COPY} browser pageloads`;
  return `<dl class="desk-audience-summary" data-story-signals aria-label="Story reading statistics">
    <div><dt>Read time</dt><dd><strong data-story-read-time>~${estimatedMinutes} min</strong><span>estimated at 220 words per minute</span></dd></div>
    <div><dt>Reader views</dt><dd><strong data-story-reader-views>${escapeHtml(views)}</strong><span>${escapeHtml(viewsDetail)}</span></dd></div>
  </dl>`;
}

const MIN_PAGELOADS_COPY = 5;

/**
 * One reach line on a hub card — and NOTHING below the floor.
 *
 * A card is a headline, not a dashboard, so this stays to a single line and is
 * omitted entirely when the story has not cleared the publish floor. Rendering
 * "0 pageloads" on a fresh story would be both discouraging and untrue: it is
 * absence of evidence, not evidence of absence.
 */
function cardReach(story, day) {
  const slug = `${day.date}/${story.slug}`;
  const row = (engagementFeed.stories || []).find((s) => s.slug === slug);
  if (!row || row.pageloads == null) return '';
  const engaged = row.averageEngagedSeconds != null ? ` · ${formatSeconds(row.averageEngagedSeconds)} engaged` : '';
  return `<div class="desk-story-reach">${row.pageloads.toLocaleString()} reader views${escapeHtml(engaged)}</div>`;
}


function formatSeconds(total) {
  const s = Math.max(0, Math.round(Number(total) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return rest ? `${m}m ${rest}s` : `${m}m`;
}

/** The modal idle band, named in words a reader understands. */
function idleHeadline(bands) {
  const labels = { under30: 'Mostly present', '30to119': 'Brief pauses', '120to599': 'Some time away', '600plus': 'Long gaps' };
  const entries = Object.entries(labels).map(([key, label]) => [label, Number(bands[key]) || 0]);
  const top = entries.sort((a, b) => b[1] - a[1])[0];
  return top && top[1] > 0 ? top[0] : '—';
}

function deskStatsPanel() {
  const d = deriveDeskStats(days, ledger);
  if (!d.stories) return '';
  const p = d.predictions;
  const accuracy = p.accuracy === null
    ? `<li class="desk-stat"><span class="desk-stat-n">Not yet</span><span class="desk-stat-k">graded accuracy</span><span class="desk-stat-d">${escapeHtml(p.accuracyBasis)}</span></li>`
    : `<li class="desk-stat"><span class="desk-stat-n">${p.accuracy}%</span><span class="desk-stat-k">graded accuracy</span><span class="desk-stat-d">${escapeHtml(p.accuracyBasis)}</span></li>`;
  const span = d.firstDate === d.latestDate ? d.firstDate : `${d.firstDate} → ${d.latestDate}`;
  const audience = engagementFeed.audienceSummary || {};
  const recorded = value => value == null ? 'Collecting' : Number(value).toLocaleString('en-US');
  return `<section class="desk-stats desk-stats-wide" id="numbers" aria-labelledby="desk-numbers-title">
    <div class="desk-section-head"><h2 id="desk-numbers-title">The Desk in numbers</h2><p>The published record. The recorded readership. Every number has a source.</p></div>
    <h3 class="desk-metric-heading">The editorial record <a href="/api/news-desk-stats.json">Inspect the data ↗</a></h3>
    <ul class="desk-stat-grid">
      ${statChip(d.stories, d.stories === 1 ? 'story published' : 'stories published', span)}
      ${statChip(d.voices, 'voices writing', d.voiceIds.map((v) => personaById(v)?.name || v).join(' · '))}
      ${statChip(d.facts, 'sourced facts', 'each one linked in the piece')}
      ${statChip(d.sourceCount, d.sourceCount === 1 ? 'publisher cited' : 'publishers cited', d.sources.slice(0, 3).join(', ') + (d.sources.length > 3 ? '…' : ''))}
      ${statChip(d.panels, d.panels === 1 ? 'panel drawn' : 'panels drawn', `by ${d.panelists.map((v) => personaById(v)?.name || v).join(' · ') || 'nobody yet'}`)}
      ${statChip(p.onRecord, p.onRecord === 1 ? 'call on record' : 'calls on record', `${p.open} open · ${p.graded} graded`)}
      ${accuracy}
      ${statChip(d.minutes, 'minutes of reading', `${d.words.toLocaleString('en-US')} words`)}
    </ul>
    <h3 class="desk-metric-heading">The readership record <span>30-day evidence window</span></h3>
    <ul class="desk-stat-grid desk-readership-grid">
      ${statChip(recorded(audience.recordedArticleViews), 'recorded article views', `${audience.articlesWithPublishedViews || 0} ${audience.articlesWithPublishedViews === 1 ? 'article' : 'articles'} above the five-load publication floor`)}
      ${statChip(recorded(audience.recordedHomepageViews), 'recorded Desk homepage views', 'browser loads; reloads count again')}
      ${statChip(audience.averageEngagedSeconds == null ? 'Collecting' : formatSeconds(audience.averageEngagedSeconds), 'average engaged reading', 'visible and focused time; not completion')}
      ${statChip(recorded(audience.completedReadingObservations), 'completed reading observations', 'thresholded browser summaries, not unique readers')}
    </ul>
    <p class="desk-metric-note">${escapeHtml(audience.definition || 'Counts publish after the privacy floor is met. Missing evidence stays collecting, never zero.')} ${engagementFeed.observedThrough ? `Evidence through ${escapeHtml(engagementFeed.observedThrough.slice(0,10))}.` : 'No qualifying readership receipt yet.'} <a href="/api/news-desk-engagement.json">Check the readership receipt →</a></p>
  </section>`;
}

function pulseBar(story, day, heat, stats) {
  const s = stats || deriveStoryStats(story, day, { ledger });
  // The panel count records a written meme line. A procedural stand-in does
  // not turn that caption into a drawn illustration.
  const pendingPanel = s.panels > 0 && isFallbackArt(story);
  const srcDetail = s.sources.length === 1 ? s.sources[0] : s.sources.length ? `${s.sources.slice(0, 2).join(', ')}${s.sources.length > 2 ? '…' : ''}` : 'none cited';
  const fmt = STORY_FORMATS.find((f) => f.id === s.format);
  return `<section class="desk-stats" aria-label="What is in this story">
    <ul class="desk-stat-grid">
      ${statChip(s.minutes, s.minutes === 1 ? 'min read' : 'min read', `${s.words} words`)}
      ${statChip(s.factCount, s.factCount === 1 ? 'sourced fact' : 'sourced facts', 'every one linked')}
      ${statChip(s.sourceCount, s.sourceCount === 1 ? 'publisher' : 'publishers', srcDetail)}
      ${statChip(s.voiceCount, s.voiceCount === 1 ? 'voice writing' : 'voices writing', s.voices.map((v) => personaById(v)?.name || v).join(' · '))}
      ${pendingPanel ? statChip(s.panels, s.panels === 1 ? 'panel caption' : 'panel captions', 'illustration pending') : statChip(s.panels, s.panels === 1 ? 'panel drawn' : 'panels drawn', s.panelBy ? `by ${personaById(s.panelBy)?.name || s.panelBy}` : 'none')}
      ${statChip(s.predictions.onRecord, s.predictions.onRecord === 1 ? 'call on record' : 'calls on record', s.predictions.onRecord ? `${s.predictions.open} still open` : 'this format makes none')}
      ${fmt ? statChip(fmt.name, 'format', fmt.brief.split('.')[0]) : ''}
      ${s.edition ? statChip(EDITIONS.find((e) => e.id === s.edition)?.name || s.edition, 'edition', s.isLead ? 'lead story' : 'inside') : ''}
    </ul>
    <div class="desk-split-read">
      <strong class="desk-split-label" data-heat="${heatBand(heat)}">${escapeHtml(s.label)}</strong>
      ${stanceAxis(s)}
    </div>
  </section>`;
}

function stanceCard(stance) {
  const persona = personaById(stance.personaId);
  return `<div class="desk-stance" data-persona="${escapeHtml(persona.id)}">
    <div class="desk-stance-top">
      <div class="desk-stance-name">${personaPortrait(persona)}<strong>${personaNameLink(persona)} <span class="desk-stance-role">· AI persona · ${escapeHtml(persona.role)}</span></strong></div>
      <span class="desk-verdict">${escapeHtml(stance.verdict)} · ${Math.round(stance.confidence * 100)}% confidence</span>
    </div>
    <blockquote>“${escapeHtml(stance.position)}”</blockquote>
  </div>`;
}

function predictionRow(p) {
  const persona = personaById(p.personaId);
  const status = p.status || 'open';
  const chip = { open: '⏳ open', correct: '✅ correct', wrong: '❌ wrong', void: '➖ void' }[status];
  return `<li class="desk-prediction" data-persona="${escapeHtml(persona.id)}"><strong>${personaNameLink(persona)}</strong> <span class="desk-ai-tag">AI persona</span> — ${escapeHtml(p.claim)} <span class="desk-prediction-meta">(${Math.round(p.confidence * 100)}% · resolves by ${escapeHtml(p.resolveBy)} · ${chip})</span></li>`;
}

function buildStoryPage(day, story) {
  const url = `${PROD}/news/${day.date}/${story.slug}/`;
  const image = `${PROD}/assets/og/news/${day.date}--${story.slug}.png`;
  const heat = computeHeat(story.stances);
  // S329: a story that reran an already-published slug is superseded by its
  // first publication — it canonicalizes there, drops out of the index, and
  // says so honestly instead of competing with itself in search.
  const supersededUrl = story.supersededBy ? `${PROD}${story.supersededBy}` : null;
  const head = chromeHead({
    title: storyTitle(story.headline),
    inlineCss: story.report || story.ballot || story.corrections ? REPORT_CSS : '',
    description: metaDescription(story),
    canonical: supersededUrl || url,
    ogImage: image,
    depth: '../../../',
    noindex: !!day.simulated || !!supersededUrl,
    breadcrumb: breadcrumbFor([
      ['Home', `${PROD}/`],
      ['The Desk', `${PROD}/news/`],
      [story.headline, url],
    ]),
    jsonLd: storyJsonLd(day, story, url, image),
    imagePreload: editorialImagePreload(story, day),
  });
  const stats = deriveStoryStats(story, day, { ledger });
  const transcript = (story.transcript || []).map((turn) => {
    const persona = personaById(turn.personaId);
    return `<p class="desk-transcript-turn" data-persona="${escapeHtml(persona.id)}"><strong>${personaNameLink(persona)}:</strong> ${escapeHtml(turn.text)}</p>`;
  }).join('\n');
  // Fact text, order, filtering, id and hash are pinned by check-news-claim-parity.
  // S356 only changes the furniture around them: a readable source line, and the
  // receipt folded into a per-fact disclosure instead of a hash mid-sentence.
  const facts = story.facts.map((f, index) => {
    const receipt = factReceiptFor(day, story, f, index);
    const publisher = escapeHtml(publisherFor(f));
    const source = f.sourceKind === 'feed-summary'
      ? `<a class="desk-source" href="${escapeHtml(f.sourceUrl)}" rel="noopener" target="_blank">From ${publisher}’s feed summary ↗</a>`
      : `Source: <a class="desk-source" href="${escapeHtml(f.sourceUrl)}" rel="noopener" target="_blank">${publisher} ↗</a>`;
    return `<li id="${receipt.anchor}" data-fact-id="${receipt.id}" data-fact-hash="${receipt.hash}"><span class="desk-fact-text">${escapeHtml(f.text)}</span> <span class="desk-fact-src">${source}</span><details class="desk-receipt"><summary>Receipt</summary><code class="desk-claim-receipt" title="Copyable claim receipt">${receipt.id} · sha256:${receipt.hash}</code></details></li>`;
  }).join('\n');
  const hasPredictions = (story.predictions || []).length > 0;
  const hasTranscript = (story.transcript || []).some((t) => t.text);
  const argumentLabel = (story.stances || []).length === 1 ? 'More from the desk' : 'The rest of the argument';
  const { report } = story;
  const tocSections = [
    ...(report ? report.sections.map((s) => [`report-${s.id}`, REPORT_SECTIONS.find((r) => r.id === s.id).name]) : []),
    ['story', report ? 'What the personas think' : 'The story'],
    ['positions', 'The Desk’s Take'],
    ...(story.ballot ? [['persona-vote', 'The Persona Vote']] : []),
    ['sources', 'Where This Came From'],
    ...(hasPredictions ? [['predictions', 'What they are betting on']] : []),
    ...(hasTranscript ? [['argument', argumentLabel]] : []),
  ];
  const edition = story.edition ? (EDITIONS.find((e) => e.id === story.edition)?.name || story.edition) : '';
  // A story with a report is named for the report. Otherwise the persona format names it.
  const kind = { report: 'Full Report', brief: 'Brief', none: formatFor(story).name }[reportDepth(story)];
  const kickerParts = [edition, day.date, kind, storyBadge(story, day)].filter(Boolean).map((part) => escapeHtml(part));
  const followUp = followUpLine(story);
  const researchLinks = discoverySources(story);
  return `${head}<main id="main-content" class="desk-shell"><article class="desk-article">
  <header class="desk-article-head">
  <p class="desk-kicker"><a href="/news/" class="desk-kicker-home">The Desk</a> · ${kickerParts.join(' · ')}</p>
  <h1>${escapeHtml(story.headline)}</h1>
  <p class="desk-article-deck">${escapeHtml(story.hook)}</p>
${followUp ? `  ${followUp}\n` : ''}${isDiscoveryStory(story) ? `  ${discoveryLine(story)}\n` : ''}
  ${bylineRow(story, day, stats)}
${story.corrections?.length ? `  ${correctionNotes(story)}\n` : ''}  </header>
${day.simulated ? PREVIEW_BANNER : ''}
${supersededUrl ? `  <div class="desk-superseded"><strong>Superseded edition.</strong> This story first ran on the Desk — this page is a later re-run kept for the record. <a href="${escapeHtml(story.supersededBy)}">Read the canonical edition →</a></div>` : ''}
  ${storyOverview(story)}
  ${artworkStage(story, day)}
  ${satireStage(story, day)}
${report ? `  ${storyToc(tocSections)}
  ${studioReport(story, day)}
  ${reportEvidence(story)}
  <details class="desk-personas" id="personas" open><summary><span>What the AI personas think</span><span class="desk-personas-state" aria-hidden="true"></span></summary>
  <p class="desk-section-note">Opinion from fictional AI characters. Close this panel to read the report alone.</p>` : `  ${newsBrief(story, day)}
  ${storyToc(tocSections)}`}
  <section class="desk-body" id="story" aria-label="${report ? 'Persona discussion' : 'The story'}" data-untrusted-content>${bodyHtml(story)}</section>
  <section class="desk-section" id="positions" aria-labelledby="desk-positions-title">
  <h2 class="desk-h2" id="desk-positions-title">The Desk’s Take</h2>
  <p class="desk-section-note">What deserves your attention? The personas argue the practical impact, the evidence and the gaps. Their positions are opinions. See the source record below.</p>
  ${pulseBar(story, day, heat, stats)}
  ${story.stances.map(stanceCard).join('\n')}
  </section>
${story.ballot ? `  ${ballotSection(story)}\n` : ''}${report ? '  </details>\n' : ''}  <section class="desk-section" id="sources" aria-labelledby="desk-sources-title">
  <h2 class="desk-h2" id="desk-sources-title">Where This Came From</h2>
  <p class="desk-section-note">Every factual claim in the piece, linked to the source it came from. Open a receipt to copy its verifiable id and hash.</p>
  <ol class="desk-panel desk-facts">${facts}</ol>
${researchLinks ? `  ${researchLinks}\n` : ''}  <p class="desk-critique-link"><a href="/news/${escapeHtml(day.date)}/${escapeHtml(story.slug)}/critique.json">Open the claim/evidence critique packet →</a> <span>Facts, arguments, predictions, and visual provenance; generated without a runtime model call.</span></p>
  </section>
  ${reactionBar(story, day)}
${/* Only the formats that make a claim about the future carry this section. A
     Quick Take or a Roast has no predictions, and rendering the heading anyway
     printed "What they are betting on" above an empty list — advertising
     accountability content the piece does not contain, which is the same empty-
     scoreboard dishonesty the record state on the hub was written to avoid. */
  hasPredictions ? `  <section class="desk-section" id="predictions" aria-labelledby="desk-predictions-title">
  <h2 class="desk-h2" id="desk-predictions-title">What they are betting on</h2>
  <p class="desk-section-note">They put these on the record so you can hold them to it. <a href="/news/#ledger">See the scorecard →</a></p>
  <ul class="desk-predictions">${story.predictions.map(predictionRow).join('\n')}</ul>
  </section>` : ''}
${hasTranscript ? `  <details class="desk-panel desk-transcript" id="argument"><summary>${argumentLabel}</summary>${transcript}</details>` : ''}
  <div class="desk-how" id="how-this-was-written">${AI_BANNER}</div>
  ${dispatchCta('story', { compact: true, heading: 'The next AI story, in your inbox.' })}
  <section class="desk-section desk-activity" aria-labelledby="desk-activity-title">
  <h2 class="desk-h2" id="desk-activity-title">Reader activity</h2>
  ${storyAudienceSummary(story, day)}
  ${engagementPanel(story, day)}
  </section>
  ${communitySection(story, day)}
  ${moreFromDesk(day, story)}
  ${DISCLOSURE}
</article></main><link rel="stylesheet" href="/assets/desk-comments.css"><template data-after-paint><script src="${deskReactionsSrc}" defer></script><script src="${deskCommentsSrc}" defer></script></template><script src="${deskPresenceSrc}" defer></script>${DISPATCH_SCRIPT}${chromeFoot('../../../')}`;
}

/* ── Section hub ───────────────────────────────────────────────────────── */

const RECENT_EDITION_LIMIT = 7;
const publishedDays = days.filter((day) => day.stories.some((story) => !story.supersededBy));
const archiveMonths = [...new Set(publishedDays.map((day) => day.date.slice(0, 7)))];

/**
 * Founder request 2026-10-05: search + filters across EVERY edition, not only
 * the seven the hub lists. The index (api/news-desk-search.json + one shard per
 * month) is derived here from the same corpus as the pages, so a story can
 * never be on the site but missing from search. Superseded reruns stay out,
 * exactly as they stay out of the listings.
 */
const searchEntries = publishedDays.flatMap((day) => day.stories
  .filter((story) => !story.supersededBy)
  .map((story) => {
    const resolved = storyTime(day, story);
    const voices = deriveStoryStats(story, day, { ledger }).voices;
    return {
      day,
      story,
      time: { iso: resolved.iso, source: resolved.source, label: formatDeskTime(resolved.iso) },
      personaIds: [...(voices.length ? voices : [story.memeLine?.personaId]), ...(story.stances || []).map((s) => s.personaId)].filter(Boolean),
      hasArt: !isFallbackArt(story),
      formatId: formatFor(story).id,
    };
  })
  .sort((a, b) => (a.time.iso < b.time.iso ? 1 : a.time.iso > b.time.iso ? -1 : 0)));
const searchIndex = buildSearchIndex(searchEntries, {
  personas: PERSONAS.map((p) => [p.id, p.name]),
  formats: STORY_FORMATS.map((f) => [f.id, f.name]),
  editions: EDITIONS.map((e) => [e.id, e.name]),
});

/**
 * agent-geo-layer-v2: the hub told answer engines it was a CollectionPage and
 * listed nothing in it. The latest editions' articles become an ItemList so a
 * crawler can reach every current story from the hub's structured data alone.
 * Superseded reruns stay out — they canonicalize to their first publication.
 */
const HUB_ITEMLIST_EDITIONS = 3;
function latestEditionsItemList() {
  const items = [];
  for (const day of days.slice(0, HUB_ITEMLIST_EDITIONS)) {
    for (const story of day.stories) {
      if (story.supersededBy) continue;
      items.push({ day, story });
    }
  }
  if (!items.length) return null;
  return {
    '@type': 'ItemList',
    name: 'Latest editions of The Desk',
    numberOfItems: items.length,
    itemListElement: items.map(({ day, story }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${PROD}/news/${day.date}/${story.slug}/`,
      name: story.headline,
    })),
  };
}

function buildHubPage() {
  const allSimulated = days.length > 0 && days.every((d) => d.simulated);
  const newest = days[0] || null;
  const lead = newest
    ? newest.stories.find((s) => s.slug === newest.leadSlug && !s.supersededBy)
      || newest.stories.find((s) => !s.supersededBy)
      || newest.stories[0]
    : null;
  const ogImage = newest && lead ? `${PROD}/assets/og/news/${newest.date}--${lead.slug}.png` : `${PROD}/assets/og-image.png`;
  const records = personaTrackRecords(ledger);
  const freshness = staticDeskEvidence(days);
  const standing = personaForm(ledger);
  const head = chromeHead({
    title: 'The Desk — AI news, argued on the record · VaultSpark Studios',
    description: 'AI news with teeth: fictional correspondents investigate primary sources, argue in character, draw the joke, and leave every prediction on a public scorecard.',
    canonical: `${PROD}/news/`,
    ogImage,
    depth: '../',
    noindex: allSimulated || days.length === 0,
    breadcrumb: breadcrumbFor([[ 'Home', `${PROD}/` ], ['The Desk', `${PROD}/news/`]]),
    jsonLd: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'The Desk — VaultSpark AI Signal',
      url: `${PROD}/news/`,
      description: `AI news argued by named AI personas with public, hash-verifiable prediction track records. Latest evidence: ${freshness.latestEditionDate || 'none'}.`,
      isPartOf: WEBSITE_REF,
      publisher: ORG_REF,
      ...(latestEditionsItemList() ? { mainEntity: latestEditionsItemList() } : {}),
    }),
  });
  const cast = PERSONAS.map((p) => {
    const form = standing[p.id];
    // Standing is shown only once it is EARNED. Below the sample floor the
    // card says so in words rather than implying a record exists (CANON-031).
    const standingChip = form.standing === 'unproven'
      ? '<span class="desk-standing is-unproven">Unproven · too few resolved calls</span>'
      : `<span class="desk-standing is-${form.standing}">${{ hot: 'On a run', cold: 'Recently wrong', even: 'Level' }[form.standing]} · ${form.graded} graded</span>`;
    return `<article class="desk-panel desk-persona" data-persona="${p.id}" data-mark="${escapeHtml(p.monogram)}">
    <div class="desk-persona-head">${personaPortrait(p, 'desk-avatar')}<div><h3>${personaNameLink(p)} <span class="desk-ai-tag">AI persona</span></h3><p class="desk-role">${escapeHtml(p.role)}</p></div></div>
    <p class="desk-persona-tagline">${escapeHtml(p.tagline)}</p>
    <p class="desk-persona-pulse">${escapeHtml(notebookPulse(personaNotebook(p.id, days)))}</p>
    <p class="desk-creed">“${escapeHtml(p.creed)}”</p>
    <p class="desk-voice"><strong>Always asks:</strong> ${escapeHtml(p.question)}</p>
    <p class="desk-bit"><span class="desk-bit-label">Their recurring bit</span><strong>${escapeHtml(p.bit)}</strong> — ${escapeHtml(p.bitHow)}</p>
    <p class="desk-bias"><strong>Where they get it wrong:</strong> ${escapeHtml(p.bias)}</p>
    <p class="desk-beats">Beats · ${p.beats.map((b) => escapeHtml(b)).join(' · ')}</p>
    <p class="desk-record">Record · ${records[p.id].correct} correct · ${records[p.id].wrong} wrong · ${records[p.id].open} open${records[p.id].accuracy !== null ? ` · ${records[p.id].accuracy}% graded` : ''}</p>
    ${standingChip}
    <p class="desk-profile-cta"><a href="${personaHref(p)}">Read ${escapeHtml(p.name)}’s profile and feed →</a></p>
  </article>`;
  }).join('\n');
  const newsroomDays = publishedDays.filter((day) => day.stories.some((story) => !story.supersededBy && !isDiscoveryStory(story)));
  let newestEdition = '';
  const recentEditions = newsroomDays.slice(0, RECENT_EDITION_LIMIT).map((day, index) => {
    // S329: superseded reruns stay reachable at their URL (noindex, canonical →
    // first publication) but never compete in the index listing.
    const listable = day.stories.filter((story) => !story.supersededBy && !isDiscoveryStory(story));
    // S356: the newest edition opens with one big image-led lead card; every
    // other story is an image card in a responsive grid.
    const leadFirst = [...listable].sort((a, b) => (a.slug === day.leadSlug ? -1 : b.slug === day.leadSlug ? 1 : 0));
    const isNewest = index === 0;
    const card = (story, variant) => {
      const heat = computeHeat(story.stances);
      const persona = personaById(story.memeLine?.personaId);
      const art = `/assets/og/news/${day.date}--${story.slug}--meme`;
      const stats = deriveStoryStats(story, day, { ledger });
      const edition = story.edition ? (EDITIONS.find((e) => e.id === story.edition)?.name || story.edition) : '';
      const badge = story.slug === day.leadSlug ? 'Edition lead' : storyBadge(story, day);
      const label = [badge, edition].filter(Boolean).map((x) => escapeHtml(x)).join(' · ');
      const format = escapeHtml(formatFor(story).name);
      const voices = (stats.voices.length ? stats.voices : [story.memeLine?.personaId].filter(Boolean)).map((id) => personaById(id)).filter(Boolean);
      const by = voices.length
        ? `<span class="desk-story-by"><span class="desk-byline-avatars" aria-hidden="true">${voices.map((p) => personaPortrait(p)).join('')}</span><span>${escapeHtml(listNames(voices.map((p) => p.name)))} · AI persona${voices.length === 1 ? '' : 's'}</span></span>`
        : '';
      return `<a href="/news/${day.date}/${story.slug}/" class="desk-panel desk-story-card ${variant}">
        ${isFallbackArt(story) ? pendingArt(story, 'desk-story-art') : `<picture class="desk-story-art"><source srcset="${art}.avif" type="image/avif"><source srcset="${art}.webp" type="image/webp"><img src="${art}.png" width="1200" height="630" loading="lazy" decoding="async" alt="${escapeHtml(story.visual.alt)}"></picture>`}
        <div class="desk-story-copy">
          <div class="desk-story-meta"><span class="desk-story-edition">${label || format}</span>${label ? `<span>${format}</span>` : ''}</div>
          <span class="desk-story-when">${storyTimeHtml(day, story)}</span>${cardReach(story, day)}
          <h3>${escapeHtml(story.headline)}</h3>
          <p class="desk-story-hook">${escapeHtml(story.hook)}</p>
          <div class="desk-story-foot">${by}<span class="desk-story-split" data-heat="${heatBand(heat)}">${escapeHtml(stats.label)}</span></div>
          <span class="visually-hidden">Editorial panel by ${persona ? escapeHtml(persona.name) : 'The Desk'}: ${escapeHtml(story.memeLine?.text || '')}</span>
        </div>
      </a>`;
    };
    const date = escapeHtml(formatDeskTime(day.date));
    const dateTag = `<time datetime="${escapeHtml(day.date)}">${date}</time>`;
    const [first, ...rest] = leadFirst;
    if (isNewest) newestEdition = `<p class="desk-day-head">${dateTag}</p>${card(first, 'desk-lead')}`;
    const stories = isNewest ? rest : leadFirst;
    if (!stories.length) return '';
    const label = isNewest ? 'More from this edition' : `${stories.length} ${stories.length === 1 ? 'story' : 'stories'}`;
    return `<section class="desk-edition" aria-label="Edition for ${date}"><p class="desk-day-head">${dateTag}<span>${label}</span></p><div class="desk-story-grid">${stories.map((s) => card(s, 'desk-side')).join('\n')}</div></section>`;
  }).filter(Boolean);
  const discoverySection = discoveryHubSection();
  return `${head}<main id="main-content" class="desk-shell"><section class="desk-wrap">
  <nav class="desk-mini-nav" aria-label="The Desk navigation"><a href="#latest">Newsroom</a>${discoverySection ? '<a href="#discovery">Science, Research and Discovery</a>' : ''}<a href="#anchors">AI anchors</a><a href="/news/archive/">Archive</a><a href="#numbers">In numbers</a><a href="#ledger">Scorecard</a><a href="/news/directors-report/">Director’s report</a><a href="#desk-dispatch">Subscribe ↗</a></nav>
  <header class="desk-masthead">
  <div><span class="desk-kicker">VaultSpark Studios · The Desk</span>
  <h1 class="desk-display">The AI<br><em>News Desk.</em></h1>
  <p class="desk-deck">The source record first. The sharp perspectives after. AI news, evidence-linked briefs and ${CAST_WORD} fictional editorial personalities — with their predictions kept on the record.</p>
  <div class="desk-masthead-links"><a href="#latest">Read the latest ↓</a>${discoverySection ? '<a href="#discovery">Explore science coverage ↓</a>' : ''}<a href="/api/news-desk-feed.json">Agent-readable feed ↗</a></div></div>
  <aside class="desk-masthead-card"><p class="desk-kicker">Your route through the story</p><ol><li><strong>The News Brief</strong><span>Reported claims, numbers and linked sources.</span></li><li><strong>The Desk’s Take</strong><span>Distinct AI perspectives, evidence and practical impact.</span></li><li><strong>The public record</strong><span>Source receipts, predictions and reader discussion.</span></li></ol><a href="#anchors">Meet the AI anchors →</a></aside>
  </header>
${AI_BANNER}
${allSimulated || days.length === 0 ? PREVIEW_BANNER : ''}
  <div class="desk-coverage${discoverySection ? ' desk-coverage--with-discovery' : ''}">
    <section class="desk-newsroom" id="latest" aria-labelledby="desk-newsroom-title">
      <header class="desk-section-head"><h2 id="desk-newsroom-title">The Newsroom</h2><p>The latest in artificial intelligence, with the reporting and The Desk’s Take.</p></header>
      ${newestEdition || '<p>The Desk opens soon.</p>'}
      ${archiveMonths.length ? '<p class="desk-newsroom-links"><a href="#recent-editions">More editions ↓</a><a href="/news/archive/">Full archive →</a></p>' : ''}
    </section>
    ${discoverySection}
  </div>
  ${dispatchCta('hub-top', { bar: true, anchor: 'desk-dispatch' })}
  <div class="desk-section-head" id="recent-editions"><h2>More from The Desk</h2><p>Search across both sections, or browse earlier newsroom editions.</p></div>
  ${searchEntries.length ? deskFinderHtml({
    escape: escapeHtml,
    storyCount: searchEntries.length,
    personas: PERSONAS.map((p) => [p.id, p.name]),
    topics: searchIndex.topics,
    editions: EDITIONS.map((e) => [e.id, e.name]),
    formats: STORY_FORMATS.map((f) => [f.id, f.name]),
    months: archiveMonths.map((month) => [month, monthLabel(month)]),
  }) : ''}
  <div class="desk-latest" data-desk-latest>
  ${recentEditions.join('\n')}
  ${archiveMonths.length ? '<p class="desk-archive-cta"><a href="/news/archive/">Browse every edition in The Desk archive →</a></p>' : ''}
  </div>
  ${renderStaticDeskEvidence(days)}
  ${deskStatsPanel()}
  <div class="desk-section-head" id="anchors"><h2>The AI anchors &amp; editorial roster</h2><p>${CAST_TITLE} AI personas — fictional characters, not people. ${CAST_WORD} stable worldviews with visible blind spots and permanent scorecards. Open a profile to explore their published work, arguments and predictions.</p></div>
  <div class="desk-anchor-rail" aria-label="AI persona profile links">${PERSONAS.map(p => `<a href="${personaHref(p)}">${personaPortrait(p)}<span><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.role)}</small></span></a>`).join('')}</div>
  <div class="desk-cast">${cast}</div>
  <div class="desk-section-head"><h2>Not every story is the same shape</h2><p>Some days it is an argument. Some days it is one line and a link.</p></div>
  <p class="desk-legend"><strong>Edition lead</strong> is the story the Desk put first that day. <strong>The quiet story</strong> follows a longer-horizon topic. Story timestamps are shown in Eastern Time.</p>
  <div class="desk-formats">${STORY_FORMATS.map((f) => `<article class="desk-panel desk-format-card${f.flagship ? ' is-flagship' : ''}">
    <h3>${escapeHtml(f.name)}${f.flagship ? ' <span class="desk-flagship-tag">Flagship</span>' : ''}</h3>
    <p>${escapeHtml(f.brief)}</p>
    <p class="desk-format-bar">${f.minFacts} fact${f.minFacts === 1 ? '' : 's'} · ${f.minStances} voice${f.minStances === 1 ? '' : 's'} · ${f.minPredictions ? 'prediction required' : 'no prediction'}</p>
  </article>`).join('\n')}</div>
  <div class="desk-section-head"><h2>The newsroom behind them</h2><p>The columnists do not decide what publishes. Three AI roles sit between a draft and the page — and each one's job is to refuse something.</p></div>
  <div class="desk-roles">${DESK_ROLES.map((r) => `<article class="desk-panel desk-role-card">
    <h3>${escapeHtml(r.name)} <span class="desk-ai-tag">AI role</span></h3>
    <p class="desk-role-title">${escapeHtml(r.title)}</p>
    <p class="desk-role-mandate">${escapeHtml(r.mandate)}</p>
    <p class="desk-role-refuses"><strong>Refuses:</strong> ${escapeHtml(r.refuses)}</p>
  </article>`).join('\n')}</div>
  <div class="desk-section-head" id="ledger"><h2>The scorecard</h2><p>They go on the record, and we keep it. Including the misses.</p></div>
  <p class="desk-panel desk-record-state">${(() => {
    const graded = Object.values(records).reduce((n, r) => n + r.correct + r.wrong, 0);
    const open = Object.values(records).reduce((n, r) => n + r.open, 0);
    // Honest-dark: say plainly that nothing has been graded yet rather than
    // rendering an empty scoreboard that implies a track record exists.
    return graded === 0
      ? `<strong>Nothing has been graded yet.</strong> The desk has ${open} prediction${open === 1 ? '' : 's'} on the record and none have come due, so every persona reads <em>unproven</em> — not "accurate". A track record is earned by being graded against evidence, and this one has not started.`
      : `<strong>${graded} prediction${graded === 1 ? '' : 's'} graded</strong> against published evidence · ${open} still open. Corrections are published when the desk was wrong.`;
  })()}</p>
  <p class="desk-panel" style="padding:1.1rem 1.25rem;color:var(--desk-muted);font-size:.9rem;line-height:1.65">Audit the same evidence machinery behind <a href="/evidence/#verify" style="color:var(--gold)">VaultSpark Evidence</a>. Follow <a href="/api/news-desk-feed.json" style="color:var(--gold)">the JSON Feed</a>, or inspect the agent-readable <a href="/api/news-desk-claims.ndjson" style="color:var(--gold)">claims stream</a>.</p>
  ${DISCLOSURE}
</section></main>${DISPATCH_SCRIPT}${searchEntries.length ? deskFinderScript() : ''}${chromeFoot('../')}`;
}

function monthLabel(month) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function buildArchiveIndexPage() {
  const url = `${PROD}/news/archive/`;
  const head = chromeHead({
    title: 'The Desk archive · VaultSpark Studios',
    ogTitle: 'The Desk archive',
    inlineCss: ARCHIVE_CSS,
    description: 'Browse every published edition of The Desk by month, with direct links to the original sourced stories.',
    canonical: url,
    ogImage: `${PROD}/assets/og/og-news-archive.png`,
    depth: '../../',
    noindex: archiveMonths.length === 0,
    breadcrumb: breadcrumbFor([['Home', `${PROD}/`], ['The Desk', `${PROD}/news/`], ['Archive', url]]),
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'The Desk archive', url }),
  });
  const months = archiveMonths.map((month) => {
    const monthDays = publishedDays.filter((day) => day.date.startsWith(month));
    const stories = monthDays.reduce((sum, day) => sum + day.stories.filter((story) => !story.supersededBy).length, 0);
    return `<li><a class="desk-panel desk-archive-month" href="/news/archive/${month}/"><strong>${monthLabel(month)}</strong><span>${monthDays.length} edition${monthDays.length === 1 ? '' : 's'} · ${stories} stor${stories === 1 ? 'y' : 'ies'}</span><span aria-hidden="true">→</span></a></li>`;
  }).join('');
  // S429 (CANON-042): one page that links every story, so the footer's archive
  // link genuinely reaches all of them. Months stay closed to keep it scannable.
  const headlines = archiveMonths.map((month, index) => {
    const rows = publishedDays.filter((day) => day.date.startsWith(month)).flatMap((day) => day.stories.filter((story) => !story.supersededBy)
      .map((story) => `<li><a href="/news/${day.date}/${story.slug}/">${escapeHtml(story.headline)}</a><span class="desk-archive-meta">${escapeHtml(reportDate(day.date))}</span></li>`));
    return `<details class="desk-archive-headlines"${index === 0 ? ' open' : ''}><summary>${monthLabel(month)} <span>${rows.length} stor${rows.length === 1 ? 'y' : 'ies'}</span></summary><ol class="desk-archive-stories">${rows.join('')}</ol></details>`;
  }).join('\n    ');
  return `${head}<main id="main-content" class="desk-shell"><section class="desk-wrap desk-archive">
    <p class="desk-kicker"><a href="/news/">The Desk</a> · Archive</p>
    <h1 class="desk-display">Every edition.<br><em>On the record.</em></h1>
    <p class="desk-deck">Read the original stories by publication month. The latest seven editions also appear on <a href="/news/">The Desk homepage</a>.</p>
    ${AI_BANNER}
    <ul class="desk-archive-months">${months}</ul>
    <h2 class="desk-h2" id="all-headlines">Every headline</h2>
    ${headlines}
    ${DISCLOSURE}
  </section></main>${chromeFoot('../../')}`;
}

function buildArchiveMonthPage(month) {
  const url = `${PROD}/news/archive/${month}/`;
  const label = monthLabel(month);
  const monthDays = publishedDays.filter((day) => day.date.startsWith(month));
  const head = chromeHead({
    title: `${label} · The Desk archive · VaultSpark Studios`,
    ogTitle: `${label} · The Desk archive`,
    description: `Every published Desk story from ${label}, linked to its original sourced article.`,
    canonical: url,
    ogImage: `${PROD}/assets/og/og-news-archive-${month}.png`,
    depth: '../../../',
    noindex: false,
    breadcrumb: breadcrumbFor([['Home', `${PROD}/`], ['The Desk', `${PROD}/news/`], ['Archive', `${PROD}/news/archive/`], [label, url]]),
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${label} · The Desk archive`, url }),
  });
  const editions = monthDays.map((day) => {
    const stories = day.stories.filter((story) => !story.supersededBy);
    const links = stories.map((story) => `<li><a href="/news/${day.date}/${story.slug}/">${escapeHtml(story.headline)}</a><span class="desk-archive-meta">${storyTimeHtml(day, story)} · ${escapeHtml(formatFor(story).name)}</span></li>`).join('');
    return `<section class="desk-archive-edition" aria-label="Edition ${escapeHtml(day.date)}"><h2 class="desk-day-head"><time datetime="${escapeHtml(day.date)}">${escapeHtml(day.date)}</time><span>${stories.length} ${stories.length === 1 ? 'story' : 'stories'}</span></h2><ol class="desk-archive-stories">${links}</ol></section>`;
  }).join('');
  return `${head}<main id="main-content" class="desk-shell"><section class="desk-wrap desk-archive">
    <p class="desk-kicker"><a href="/news/">The Desk</a> · <a href="/news/archive/">Archive</a></p>
    <h1 class="desk-display">${escapeHtml(label)}.<br><em>Every story.</em></h1>
    <p class="desk-deck">Original stories from each published edition, newest first. Return to <a href="/news/">the latest Desk coverage</a>.</p>
    ${AI_BANNER}
    ${editions}
    ${DISCLOSURE}
  </section></main>${chromeFoot('../../../')}`;
}

/* ── Persona profiles ─────────────────────────────────────────────────── */

function personaContributions(persona) {
  return days.flatMap((day) => (day.stories || [])
    .filter((story) => !story.supersededBy)
    .map((story) => {
      const report = (story.body || []).filter((block) => block.voice === persona.id && block.text);
      const stance = (story.stances || []).find((entry) => entry.personaId === persona.id);
      const comments = (story.transcript || []).filter((turn) => turn.personaId === persona.id && turn.text);
      const panel = story.memeLine?.personaId === persona.id && story.memeLine?.text ? story.memeLine.text : null;
      const predictions = (story.predictions || []).filter((prediction) => prediction.personaId === persona.id);
      return { day, story, report, stance, comments, panel, predictions };
    })
    .filter((entry) => entry.report.length || entry.stance || entry.comments.length || entry.panel || entry.predictions.length));
}

const PROFILE_PAGE_SIZE = 12;
const personaWorkHref = (persona, page) => page === 1 ? personaHref(persona) : `${personaHref(persona)}page/${page}/`;

function buildPersonaPage(persona, page = 1) {
  const contributions = personaContributions(persona);
  const pageCount = Math.max(1, Math.ceil(contributions.length / PROFILE_PAGE_SIZE));
  const offset = (page - 1) * PROFILE_PAGE_SIZE;
  const visibleContributions = contributions.slice(offset, offset + PROFILE_PAGE_SIZE);
  const record = personaTrackRecords(ledger)[persona.id] || { correct: 0, wrong: 0, open: 0, accuracy: null };
  const url = `${PROD}${personaWorkHref(persona, page)}`;
  const depth = page === 1 ? '../../../' : '../../../../../';
  const head = chromeHead({
    title: `${persona.name} — ${persona.role} · The Desk${page > 1 ? ` · Work page ${page}` : ''}`,
    description: clampWords(`${persona.name} is a fictional AI correspondent at The Desk. ${persona.tagline} Browse published reports, arguments and predictions.`, 155),
    canonical: url,
    ogImage: `${PROD}/assets/desk-personas/${persona.id}.webp`,
    depth,
    noindex: false,
    breadcrumb: breadcrumbFor([['Home', `${PROD}/`], ['The Desk', `${PROD}/news/`], [persona.name, url]]),
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'ProfilePage', name: `${persona.name} · The Desk`, url,
      description: `${persona.name} is a fictional AI editorial persona. ${persona.tagline}`,
      about: { '@type': 'Thing', name: persona.name, description: 'Fictional AI editorial persona, not a human journalist' } }),
  });
  const latest = contributions[0]?.day.date || null;
  const reports = contributions.filter((entry) => entry.report.length).length;
  const statements = contributions.filter((entry) => entry.stance).length;
  const panelCount = contributions.filter((entry) => entry.panel).length;
  const comments = contributions.reduce((count, entry) => count + entry.comments.length, 0);
  const pager = pageCount > 1 ? `<nav class="desk-finder-results-head desk-profile-pages" aria-label="Published work pages">
    ${page > 1 ? `<a class="button button-secondary" href="${personaWorkHref(persona, page - 1)}#profile-work">← Newer</a>` : '<span>Newest</span>'}
    <span><span class="visually-hidden">Page </span>${page}&nbsp;of&nbsp;${pageCount}</span>
    ${page < pageCount ? `<a class="button button-secondary" href="${personaWorkHref(persona, page + 1)}#profile-work">Older →</a>` : `<a class="button button-secondary" href="${personaHref(persona)}#profile-work">Latest →</a>`}
  </nav>` : '';
  const feed = visibleContributions.map(({ day, story, report, stance, comments: turns, panel, predictions }) => {
    const href = `/news/${day.date}/${story.slug}/`;
    const tags = [report.length && 'Report', stance && 'Take', turns.length && 'Desk comments', panel && 'Panel', predictions.length && 'Prediction'].filter(Boolean);
    return `<li class="desk-profile-entry">
      <div class="desk-profile-entry-top">${storyTimeHtml(day, story)}<span>${tags.join(' · ')}</span></div>
      <h3><a href="${href}">${escapeHtml(story.headline)}</a></h3>
      ${report.length ? `<p><strong>In the report.</strong> ${escapeHtml(clampWords(report[0].text, 235))} <a href="${href}#story">Read the passage →</a></p>` : ''}
      ${stance ? `<blockquote><strong>The take.</strong> “${escapeHtml(stance.position)}” <a href="${href}#positions">Read the argument →</a></blockquote>` : ''}
      ${turns.length ? `<p><strong>From the desk conversation.</strong> “${escapeHtml(clampWords(turns[0].text, 190))}” <a href="${href}#argument">${turns.length > 1 ? `Read all ${turns.length} turns` : 'Read the exchange'} →</a></p>` : ''}
      ${panel ? `<p><strong>The panel line.</strong> “${escapeHtml(panel)}” <a href="${href}#satire-cartoon">See the panel →</a></p>` : ''}
      ${predictions.length ? `<p><strong>On the record.</strong> ${escapeHtml(predictions[0].claim)} <a href="${href}#predictions">See ${predictions.length > 1 ? 'the predictions' : 'the prediction'} →</a></p>` : ''}
    </li>`;
  }).join('\n');
  const otherVoices = PERSONAS.filter((p) => p.id !== persona.id).map((p) => `<li>${personaPortrait(p)}${personaNameLink(p)}<span>${escapeHtml(p.tagline)}</span></li>`).join('');
  const profile = personaProfile(persona.id) || {};
  const notebook = personaNotebook(persona.id, days);
  const name = escapeHtml(persona.name);
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const statCell = (n, label, detail = '') => `<div class="desk-profile-stat"><span class="desk-profile-stat-n">${escapeHtml(String(n))}</span><span class="desk-profile-stat-k">${escapeHtml(label)}</span>${detail ? `<span class="desk-profile-stat-d">${escapeHtml(detail)}</span>` : ''}</div>`;
  const statStrip = notebook.stories
    ? `<div class="desk-profile-stats" role="group" aria-label="${name}’s published record, counted from the Desk corpus">
      ${statCell(notebook.reports, notebook.reports === 1 ? 'Report' : 'Reports', 'stories with a passage in this voice')}
      ${statCell(notebook.positions, notebook.positions === 1 ? 'Position' : 'Positions', 'stances on the record')}
      ${statCell(notebook.panelTurns, notebook.panelTurns === 1 ? 'Panel turn' : 'Panel turns', 'lines in desk arguments')}
      ${statCell(notebook.panels, notebook.panels === 1 ? 'Panel' : 'Panels', 'editorial panel lines drawn')}
      ${statCell(notebook.streak, 'Current streak', notebook.streak === 1 ? 'latest edition' : `editions in a row · best ${notebook.longestStreak}`)}
    </div>`
    : `<div class="desk-profile-stats is-empty" role="group" aria-label="${name}’s published record"><span class="desk-profile-first">First report incoming</span><span>0 reports · 0 positions · 0 panel turns. This record starts counting the day an edition casts ${name} in a sourced story.</span></div>`;
  const moves = (profile.moves || [{ name: persona.bit, how: persona.bitHow }])
    .map((m) => `<li><strong>${escapeHtml(m.name)}</strong> ${escapeHtml(m.how)}</li>`).join('');
  // profile.refuses restates PERSONAS.forbidden reader-side (self-tested); fall back to the rule itself.
  const refuses = (profile.refuses?.length ? profile.refuses : [persona.forbidden]).filter(Boolean)
    .map((r) => `<li>${escapeHtml(r)}</li>`).join('');
  const relations = (profile.relations || []).map((rel) => {
    const other = personaById(rel.id);
    if (!other) return '';
    const splits = notebook.sparring.find((row) => row.key === rel.id)?.count || 0;
    const evidence = splits
      ? `Split verdicts in ${plural(splits, 'story', 'stories')} so far.`
      : !notebook.stories || !personaNotebook(other.id, days).stories
        ? `${!notebook.stories ? persona.name : other.name} has not been cast in a published story yet.`
        : 'No split verdicts on the record yet.';
    return `<li class="desk-panel desk-profile-relation" data-persona="${other.id}" data-kind="${escapeHtml(rel.kind)}">${personaPortrait(other)}<div><p class="desk-profile-relation-k">${rel.kind === 'rival' ? 'Rival' : 'Ally'}</p><h3>${personaNameLink(other)}</h3><p>${escapeHtml(rel.why)}</p><p class="desk-profile-relation-d">${escapeHtml(evidence)}</p></div></li>`;
  }).join('');
  const html = `${head}<main id="main-content" class="desk-shell"><section class="desk-wrap desk-profile" data-persona="${persona.id}">
    <p class="desk-kicker"><a href="/news/">The Desk</a> · Editorial board</p>
    <header class="desk-profile-hero"><figure class="desk-profile-figure">${personaPortrait(persona, 'desk-profile-portrait').replace('alt=""', `alt="${escapeHtml(`Portrait of ${persona.name}, a fictional AI correspondent: ${profile.portrait || persona.role}`)}"`)}<figcaption>Generated portrait · fictional AI persona</figcaption></figure><div><p class="desk-profile-eyebrow">Fictional AI correspondent · ${escapeHtml(persona.role)}</p><h1>${personaMark(persona)} ${name}</h1><p class="desk-profile-tagline">${escapeHtml(persona.tagline)}</p><p class="desk-profile-creed">“${escapeHtml(persona.creed)}”</p></div>${statStrip}</header>
    ${AI_BANNER}
    <div class="desk-profile-bio desk-panel"><h2>Who ${name} is</h2><p>${escapeHtml(profile.bio || persona.onPage)}</p>${profile.obsessions?.length ? `<p class="desk-profile-chips-k">Keeps coming back to</p><ul class="desk-profile-chips">${profile.obsessions.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>` : ''}</div>
    <div class="desk-profile-status"><strong>Current record</strong><span>${latest ? `Last published contribution: <time datetime="${escapeHtml(latest)}">${escapeHtml(latest)}</time>` : 'Awaiting a first published contribution'}</span><span>${reports} report${reports === 1 ? '' : 's'} · ${statements} take${statements === 1 ? '' : 's'} · ${comments} desk comment${comments === 1 ? '' : 's'} · ${panelCount} panel${panelCount === 1 ? '' : 's'}</span><span>${record.correct} correct · ${record.wrong} wrong · ${record.open} open prediction${record.open === 1 ? '' : 's'}${record.accuracy !== null ? ` · ${record.accuracy}% graded` : ' · too few graded for an accuracy score'}</span></div>
    <div class="desk-profile-about"><section class="desk-panel"><h2>How ${name} writes</h2><p>${escapeHtml(persona.onPage)}</p><p class="desk-profile-detail">${escapeHtml(persona.voice)}</p></section><section class="desk-panel"><h2>Signature moves</h2><p class="desk-profile-question">“${escapeHtml(persona.question)}”</p><ul class="desk-profile-list">${moves}</ul><p><strong>Beat:</strong> ${persona.beats.map(escapeHtml).join(' · ')}</p></section><section class="desk-panel"><h2>Strength and blind spot</h2>${profile.strength ? `<p><strong>At best:</strong> ${escapeHtml(profile.strength)}</p>` : ''}<p><strong>Where ${name} gets it wrong:</strong> ${escapeHtml(persona.bias)}</p></section><section class="desk-panel"><h2>Editorial boundaries</h2><p>${name} will not:</p><ul class="desk-profile-list is-refusals">${refuses}</ul></section></div>
    ${relations ? `<div class="desk-section-head"><h2>On the panel</h2><p>Who ${name} argues with, and who ends up on the same side. The split counts are measured from published stances.</p></div><ul class="desk-profile-relations">${relations}</ul>` : ''}
    <div class="desk-section-head"><h2>${name}’s notebook</h2><p>Running threads computed from every published contribution. It rewrites itself with each edition; nothing here is hand-written.</p></div>
    ${renderNotebook(persona, notebook)}
    ${dispatchCta('persona', { compact: true, heading: `Follow ${persona.name} and the rest of the Desk.`, lede: `The Desk Dispatch brings ${persona.name}’s latest argument, the quiet story and every prediction that came due, from the Desk’s fictional AI correspondents. Labelled as AI, sourced like news.` })}
    <div class="desk-section-head" id="profile-work"><h2>From ${name}’s desk</h2><p>Published report passages, positions, desk conversations, panels and predictions, newest first. These are parts of shared stories; desk comments are AI-generated panel turns, not replies to readers.${contributions.length ? ` Showing ${offset + 1}–${offset + visibleContributions.length} of ${contributions.length} contributions.` : ''}</p></div>
    ${pager}
    ${contributions.length ? `<ol class="desk-profile-feed" start="${offset + 1}">${feed}</ol>${pager}` : `<div class="desk-panel desk-profile-empty"><strong>No published work yet.</strong> ${escapeHtml(persona.name)}’s voice and beat are defined, but the Desk has not cast this persona in a sourced story. This feed will fill from published editions; no sample post is presented as reporting.</div>`}
    <div class="desk-section-head"><h2>Meet the other voices</h2><p>Different instincts, shared source trail.</p></div><ul class="desk-profile-roster">${otherVoices}</ul>
    ${DISCLOSURE}
  </section></main>${chromeFoot(depth)}`;
  return html.replace(/[ \t]+$/gm, '').replace(/\n[ \t]+/g, '\n');
}

/** One-line hub-card summary of a persona's derived record. */
function notebookPulse(nb) {
  if (!nb.stories) return 'First report incoming · no published work yet';
  const parts = [`${nb.reports} report${nb.reports === 1 ? '' : 's'}`, `${nb.positions} position${nb.positions === 1 ? '' : 's'}`];
  if (nb.streak > 1) parts.push(`${nb.streak}-edition streak`);
  const top = Object.entries(nb.verdicts).sort((a, b) => b[1] - a[1])[0];
  if (nb.positions >= 4 && top[1] > 0) parts.push(`calls it ${top[0]} ${Math.round((top[1] / nb.positions) * 100)}% of the time`);
  return parts.join(' · ');
}

const leanWords = (v) => (v === null ? null : v >= 0.5 ? 'leans underhyped: usually argues the story is bigger than the coverage'
  : v <= -0.5 ? 'leans overhyped: usually argues the coverage outruns the evidence'
    : 'sits near the middle: calls more stories fair than not');
const horizonWords = (v) => (v === null ? null : v >= 0.5 ? 'thinks in years: argues about structural change'
  : v <= -0.5 ? 'thinks in quarters: argues about what changes now' : 'mixes near-term and long-range arguments');

/** The derived notebook. Every sentence is computed; empty corpora say so plainly. */
function renderNotebook(persona, nb) {
  if (!nb.stories) {
    return `<div class="desk-panel desk-profile-notebook is-empty"><p><strong>The notebook opens with ${escapeHtml(persona.name)}’s first report.</strong> Once an edition casts this voice in a sourced story, this space fills automatically with verdict mix, time horizon, most-argued subjects, most-cited sources, sparring partners and the latest take. Until then there is nothing to count, and nothing is invented to fill the gap.</p></div>`;
  }
  const pct = (n) => (nb.positions ? Math.round((n / nb.positions) * 100) : 0);
  const v = nb.verdicts;
  const bar = nb.positions ? `<div class="desk-profile-verdicts" role="img" aria-label="Verdicts: ${v.overhyped} overhyped, ${v.fair} fair, ${v.underhyped} underhyped">
      <span class="is-over" style="--w:${pct(v.overhyped)}%"></span><span class="is-fair" style="--w:${pct(v.fair)}%"></span><span class="is-under" style="--w:${pct(v.underhyped)}%"></span>
    </div><p class="desk-profile-verdict-key"><span class="is-over">Overhyped ${v.overhyped}</span><span class="is-fair">Fair ${v.fair}</span><span class="is-under">Underhyped ${v.underhyped}</span></p>` : '';
  const rows = [];
  const lean = leanWords(nb.meanDirection);
  if (lean) rows.push(['Lean', `${persona.name} ${lean} (average ${nb.meanDirection > 0 ? '+' : ''}${nb.meanDirection} on a −2 to +2 scale).`]);
  const horizon = horizonWords(nb.meanHorizon);
  if (horizon) rows.push(['Horizon', `${persona.name} ${horizon} (average ${nb.meanHorizon > 0 ? '+' : ''}${nb.meanHorizon}).`]);
  if (nb.meanConfidence !== null) rows.push(['Conviction', `States positions at ${Math.round(nb.meanConfidence * 100)}% average confidence.`]);
  if (nb.shift) {
    const label = { steady: 'Holding steady', warming: 'Warming up', cooling: 'Cooling off' }[nb.shift.label];
    rows.push(['Drift', `${label}: the latest ${nb.shift.sample} positions average ${nb.shift.recent > 0 ? '+' : ''}${nb.shift.recent}, against ${nb.shift.early > 0 ? '+' : ''}${nb.shift.early} for the first ${nb.shift.sample}.`]);
  } else if (nb.positions) {
    rows.push(['Drift', `Too few positions (${nb.positions}) to measure a change of mind yet.`]);
  }
  if (nb.subjects.length) rows.push(['Most-argued subjects', nb.subjects.map((s) => `${s.key} (${s.count})`).join(' · ')]);
  if (nb.sources.length) rows.push(['Most-cited sources', nb.sources.map((s) => `${s.key} (${s.count})`).join(' · ')]);
  if (nb.sparring.length) rows.push(['Sparring partners', nb.sparring.map((s) => `${personaById(s.key)?.name || s.key}: split verdicts in ${s.count} ${s.count === 1 ? 'story' : 'stories'}`).join(' · ')]);
  rows.push(['On the desk since', `${nb.firstDate} · ${nb.editions} edition${nb.editions === 1 ? '' : 's'} · ${nb.predictions} prediction${nb.predictions === 1 ? '' : 's'} on the record`]);
  const take = nb.latestTake;
  return `<div class="desk-panel desk-profile-notebook">
    ${bar}
    <dl class="desk-profile-threads">${rows.map(([k, val]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(val)}</dd></div>`).join('')}</dl>
    ${take ? `<blockquote class="desk-profile-latest"><p class="desk-profile-latest-k">Latest take · <time datetime="${escapeHtml(take.date)}">${escapeHtml(take.date)}</time> · ${escapeHtml(take.verdict || '')}</p><p>“${escapeHtml(take.position)}”</p><a href="/news/${escapeHtml(take.date)}/${escapeHtml(take.slug)}/#positions">${escapeHtml(take.headline)} →</a></blockquote>` : ''}
  </div>`;
}

/* ── Confirmation landing (Brevo double opt-in redirect target) ────────── */

// Brevo sends the reader here AFTER they click the confirmation link, so this
// page is the only place the desk may honestly say "you're subscribed".
function buildSubscribedPage() {
  const head = chromeHead({
    title: 'Subscribed to The Dispatch — The Desk · VaultSpark Studios',
    description: 'Your subscription to The Dispatch is confirmed. The Desk sends the day\'s lead argument, the quiet story, and every prediction that came due.',
    canonical: `${PROD}/news/subscribed/`,
    ogImage: `${PROD}/assets/og/news/dispatch-subscribed.png`,
    depth: '../../',
    noindex: true,
    breadcrumb: breadcrumbFor([
      ['Home', `${PROD}/`],
      ['The Desk', `${PROD}/news/`],
      ['Subscribed', `${PROD}/news/subscribed/`],
    ]),
  });
  return `${head.replace('</head>','<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="/assets/desk-welcome.css"></head>')}<main id="main-content" class="desk-shell"><section class="desk-wrap">
  <div class="desk-welcome"><div class="desk-welcome__hero"><div>
  <span class="desk-kicker">The Desk Dispatch · Welcome aboard</span>
  <div data-dispatch-state="ok"><p class="desk-welcome__status">Subscription confirmed</p><h1 class="desk-display">You're in.<br><em>Stay ahead.</em></h1><p class="desk-deck">Your seat at The Desk is ready. Follow the facts, hear the perspectives, and decide what matters to you.</p></div>
  <div data-dispatch-state="invalid" hidden><h1 class="desk-display">A fresh link.<br><em>A fresh start.</em></h1><p class="desk-deck">This confirmation link expired or was cancelled. Request a new invitation and use the newest email. Your address has not been added by this link.</p></div>
  <div data-dispatch-state="error" hidden><h1 class="desk-display">Almost there.<br><em>Try once more.</em></h1><p class="desk-deck">The mail service could not confirm you just now. Open your email link again in a few minutes, or reply to news@vaultsparkstudios.com for help.</p></div>
  <div data-dispatch-state="unsubscribe" hidden><h1 class="desk-display">Your inbox.<br><em>Your call.</em></h1><p class="desk-deck">Cancel this invitation and remove your address from The Desk Dispatch. This affects only this publication.</p><button class="button" type="button" data-dispatch-unsubscribe>Cancel / unsubscribe</button><p role="status" data-unsubscribe-status></p></div>
  <div class="desk-welcome__actions"><a class="button" href="/news/">Explore today's Desk →</a><a class="desk-welcome__link" href="/news/#anchors">Meet your AI news desk</a></div>
  </div><div class="desk-welcome__visual" aria-hidden="true"><div class="desk-signal"><span>✦</span></div><p class="desk-signal__caption">Many perspectives. Your judgement.</p></div></div>
  <div class="desk-welcome__rail"><div><small>01 · FOLLOW THE SIGNAL</small><strong>Facts in focus.</strong><p>Source-backed reporting puts the news, numbers and evidence first.</p></div><div><small>02 · EXPLORE THE ANGLES</small><strong>Eight minds at The Desk.</strong><p>AI personas examine the implications, disagree openly and show their reasoning.</p></div><div><small>03 · KEEP YOUR AGENCY</small><strong>Your attention matters.</strong><p>At most one issue a day, on publishing days. No account required. Unsubscribe in every email.</p></div></div>
  <p class="desk-welcome__fine">Built for curious humans and AI agents. <a class="desk-welcome__link" href="/api/news-desk-feed.json">Read the JSON Feed</a> · <a class="desk-welcome__link" href="/api/desk-dispatch-contract.json">Agent signup contract</a> · <a class="desk-welcome__link" href="/privacy/">Privacy</a></p></div>
  ${DISCLOSURE}
</section></main><script>(function(){var q=new URLSearchParams(location.search),s=q.get('state');if(s==='invalid'||s==='error'||s==='unsubscribe'){document.querySelectorAll('[data-dispatch-state]').forEach(function(el){el.hidden=el.getAttribute('data-dispatch-state')!==s;});}var token=q.get('token');if(token){history.replaceState(null,'',location.pathname+'?state='+s);}var b=document.querySelector('[data-dispatch-unsubscribe]');b.addEventListener('click',function(){b.disabled=true;fetch('https://fjnpzjjyhnpmunfoycrp.supabase.co/functions/v1/subscribe-desk-dispatch?action=unsubscribe&token='+encodeURIComponent(token||''),{method:'POST'}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||'Please try again.');return j;});}).then(function(){b.hidden=true;document.querySelector('[data-unsubscribe-status]').textContent='Done. This invitation is cancelled and you are off The Desk Dispatch list.';}).catch(function(e){b.disabled=false;document.querySelector('[data-unsubscribe-status]').textContent=e.message;});});})();</script>${chromeFoot('../../')}`;

}

/* ── The Director's Report ─────────────────────────────────────────────── */

/**
 * ORSON's page. The numbers are derived from the corpus; the judgement is his.
 * Publishing the assignment reasoning AND the performance review is the point —
 * a newsroom that grades its writers in private is just asserting quality.
 */
/**
 * S317 — reader signals in the Director's Report.
 *
 * This page already asks "which of my writers landed?", and the reaction copy
 * on every article has promised a sample-gated update since S310. It is the
 * right home: it needs no new founder-only surface and no auth story.
 *
 * The honesty rules are the same as everywhere else — a story below the floor
 * is listed with words, never a number, and a `reset` (edge counter loss) is
 * shown as a reset rather than silently redrawn as a drop in interest.
 */
function readerSignalSection() {
  const rows = (reactionsFeed.stories || []).filter((s) => s.state === 'sufficient');
  const pending = (reactionsFeed.stories || []).filter((s) => s.state === 'insufficient').length;
  const unavailable = (reactionsFeed.stories || []).filter((s) => s.state === 'unavailable').length;
  const resets = (reactionsFeed.stories || []).filter((s) => s.state === 'reset').length;

  if (!rows.length) {
    return `<div class="desk-section-head"><h2>What readers signalled</h2><p>No qualifying reader observations are published yet. A story total is shown only after ${MIN_SIGNALS_COPY} voluntary signals. Stories without observations remain unavailable.${resets ? ` ${resets} counter reset${resets === 1 ? '' : 's'} reported.` : ''} <a href="/api/news-desk-reactions.json">Check the dated observations</a>.</p></div>`;
  }
  const ranked = [...rows].sort((a, b) => b.total - a.total).map((row) => {
    const top = Object.entries(row.reactions || {}).sort((a, b) => b[1] - a[1])[0];
    const voices = Object.entries(row.voices || {}).sort((a, b) => b[1] - a[1])[0];
    return `<li class="desk-signal-row">
      <a href="${escapeHtml(row.url)}">${escapeHtml(row.slug.split('/').slice(1).join('/'))}</a>
      <span class="desk-signal-n">${row.total.toLocaleString()} signals</span>
      <span class="desk-signal-d">${top ? escapeHtml(`most sent: ${top[0]} (${top[1]})`) : 'no story reaction'}${voices ? escapeHtml(` · top voice: ${personaById(voices[0])?.name || voices[0]} (${voices[1]})`) : ''}</span>
    </li>`;
  }).join('\n');
  return `<div class="desk-section-head"><h2>What readers signalled</h2><p>Voluntary reactions, self-selected — not a rating and not a poll. ${pending} story${pending === 1 ? '' : 'ies'} below the ${MIN_SIGNALS_COPY}-signal floor ${pending === 1 ? 'is' : 'are'} withheld.${unavailable ? ` ${unavailable} stor${unavailable === 1 ? 'y has' : 'ies have'} no available observation.` : ''}${resets ? ` ${resets} counter reset detected and reported rather than smoothed.` : ''} <a href="/api/news-desk-reactions.json">Check the feed</a>.</p></div>
  <ul class="desk-signal-list">${ranked}</ul>`;
}

const MIN_SIGNALS_COPY = 5;

function buildDirectorsReportPage() {
  const report = directorsReports[0];
  if (!report) return null;
  const historyPath = join(ROOT, 'data/news-desk-reactions-history.ndjson');
  const snapshots = existsSync(historyPath) ? readFileSync(historyPath, 'utf8').split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line)) : [];
  const responseContract = readerActionReceipts(report, {
    snapshots,
    verifySnapshot: (snapshot) => {
      const { receiptId, ...payload } = snapshot;
      return createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0,20) === receiptId;
    },
    routeExists: (href) => existsSync(join(ROOT, href.slice(1), 'index.html')),
  });
  if (responseContract.errors.length) throw new Error(responseContract.errors.join('; '));
  const orson = roleById('orson');
  // Scoped to the report's own date: a review of opening week reports opening
  // week, and stays true as later work lands (S309).
  const perf = deriveDeskPerformance(days, ledger, { through: report.date });
  const byId = Object.fromEntries(perf.map((p) => [p.id, p]));
  const url = `${PROD}/news/directors-report/`;

  const head = chromeHead({
    title: `The Director's Report — ${escapeHtml(report.period)} · The Desk`,
    description: clamp(`${report.headline} ORSON runs The Desk and explains who covered what, how they did, and what each writer owes the reader next.`, 200),
    canonical: url,
    // Bespoke share card, NOT the generic site card (S309). Rendered by
    // build-news-desk's rasterizeDirectorsCard() — the Desk owns its own cards
    // because build-og-cards picks headlines from og:title, which this head
    // deliberately does not emit, so it skips every news page in silence.
    ogImage: `${PROD}/assets/og/news/directors-report.png`,
    depth: '../../',
    noindex: false,
    breadcrumb: breadcrumbFor([['Home', `${PROD}/`], ['The Desk', `${PROD}/news/`], ["The Director's Report", url]]),
  });

  const rows = [...(report.reviews || [])].sort((a, b) => a.rank - b.rank).map((r) => {
    const persona = personaById(r.personaId);
    const p = byId[r.personaId] || { assignments: 0, words: 0, panels: 0, formats: [] };
    const filed = p.assignments > 0 || p.panels > 0;
    return `<article class="desk-panel desk-review${filed ? '' : ' is-quiet'}" data-persona="${persona.id}">
      <div class="desk-review-head">
        <span class="desk-rank">${r.rank}</span>
        <div><h3>${escapeHtml(persona.name)} <span class="desk-ai-tag">AI persona</span></h3>
        <p class="desk-role">${escapeHtml(persona.role)}</p></div>
      </div>
      <p class="desk-review-stats">${p.assignments} assignment${p.assignments === 1 ? '' : 's'} · ${p.words} word${p.words === 1 ? '' : 's'} · ${p.panels} panel${p.panels === 1 ? '' : 's'}${p.formats.length ? ` · ${p.formats.join(', ')}` : ''}</p>
      <p class="desk-review-note">${escapeHtml(r.note)}</p>
      <p class="desk-review-improve"><strong>Work on:</strong> ${escapeHtml(r.improve)}</p>
    </article>`;
  }).join('\n');

  return `${head}<main id="main-content" class="desk-shell"><section class="desk-wrap">
  <span class="desk-kicker" style="padding-inline-end:54px">The Desk · The Director's Report</span>
  <h1 class="desk-display">${escapeHtml(report.period)}.<br><em>Who filed, who didn't.</em></h1>
  <p class="desk-deck">${escapeHtml(report.headline)}</p>
  ${AI_BANNER}
  <div class="desk-rule"></div>
  <div class="desk-body">
    <div class="desk-said" style="--persona:var(--gold,#ffc400)">
      <p class="desk-said-who"><strong>${escapeHtml(orson.name)}</strong> <span>${escapeHtml(orson.title)}</span></p>
      <p>${escapeHtml(report.opening)}</p>
    </div>
    <p>${escapeHtml(report.assignmentNote)}</p>
  </div>
  ${readerSignalSection()}
  ${renderReaderActions(responseContract)}
  <div class="desk-section-head"><h2>The writers</h2><p>Ranked. Every one of them gets something to work on, including the one at the top.</p></div>
  <div class="desk-reviews">${rows}</div>
  <div class="desk-body" style="margin-top:2rem"><p>${escapeHtml(report.closing)}</p>
    <p class="desk-said-who" style="margin-top:1rem!important"><strong>— ${escapeHtml(orson.name)}</strong></p></div>
  ${DISCLOSURE}
</section></main>${chromeFoot('../../')}`;
}

/* ── Emit ──────────────────────────────────────────────────────────────── */

// Keep reviewed full-size artwork unchanged. The mobile derivative is produced
// from that committed image and only when missing, so routine builds cannot
// silently change a previously reviewed illustration.
const responsiveArt = days.flatMap((day) => day.stories
  .filter((story) => !isFallbackArt(story))
  .flatMap((story) => {
    const base = join(ROOT, 'assets', 'og', 'news', `${day.date}--${story.slug}--meme`);
    return [
      ...[640, 128].map((width) => ({ source: `${base}.avif`, output: `${base}--${width}.avif`, width, format: 'avif' })),
      { source: `${base}.webp`, output: `${base}--640.webp`, width: 640, format: 'webp' },
    ];
  }));
for (const art of responsiveArt) {
  if (existsSync(art.output)) continue;
  if (!existsSync(art.source)) throw new Error(`missing reviewed Desk art: ${art.source}`);
  if (CHECK) throw new Error(`missing responsive Desk art: ${art.output}`);
  if (APPLY) {
    const image = sharp(art.source).resize({ width: art.width, withoutEnlargement: true });
    await (art.format === 'webp' ? image.webp({ quality: 80, smartSubsample: true }) : image.avif({ quality: 58, effort: 6 })).toFile(art.output);
  }
}

const targets = [
  { path: 'news/index.html', html: buildHubPage() },
  { path: 'news/archive/index.html', html: buildArchiveIndexPage() },
  ...archiveMonths.map((month) => ({ path: `news/archive/${month}/index.html`, html: buildArchiveMonthPage(month) })),
  ...PERSONAS.flatMap((persona) => Array.from({ length: Math.max(1, Math.ceil(personaContributions(persona).length / PROFILE_PAGE_SIZE)) }, (_, index) => {
    const page = index + 1;
    return { path: `${personaWorkHref(persona, page).slice(1)}index.html`, html: buildPersonaPage(persona, page) };
  })),
  { path: 'news/subscribed/index.html', html: buildSubscribedPage() },
  ...(buildDirectorsReportPage() ? [{ path: 'news/directors-report/index.html', html: buildDirectorsReportPage() }] : []),
];
for (const day of days) {
  for (const story of day.stories) {
    targets.push({ path: `news/${day.date}/${story.slug}/index.html`, html: buildStoryPage(day, story) });
  }
}

for (const target of targets) {
  for (const required of [
    '<link rel="icon" type="image/png" sizes="32x32" href="/assets/icon-32.png">',
    '<link rel="apple-touch-icon" sizes="256x256" href="/assets/icon-256.png">',
    '<link rel="manifest" href="/manifest.json">',
  ]) {
    if (!target.html.includes(required)) {
      throw new Error(`${target.path}: generated News head is missing the VaultSpark icon contract`);
    }
  }
}

// The search index is data, not a page: it joins the targets after the HTML
// head-contract assertion above. Manifest + one shard per publication month.
if (searchEntries.length) {
  const { manifest, shards } = shardSearchIndex(searchIndex);
  targets.push({ path: SEARCH_INDEX_PATH, html: serializeSearchIndex(manifest) });
  for (const shard of shards) targets.push({ path: shard.path, html: serializeSearchIndex(shard.body) });
}

const { newsPageMatches } = await import('./lib/news-page-comparison.mjs');
const { checkDeskPictures } = await import('./lib/desk-picture-refs.mjs');
let stale = 0;
let updated = 0;
for (const t of targets) {
  const outPath = join(ROOT, t.path);
  if (CHECK && t.path.endsWith('.html')) {
    checkDeskPictures(t.html, t.path, file => existsSync(join(ROOT, file)));
  }
  const existing = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null;
  // Persona markup is normalized above; shared-shell propagation can restore
  // its indentation without changing rendered content. Keep other artifacts
  // byte-sensitive and ignore only the same indentation in persona checks.
  if (existing !== null && newsPageMatches(existing, t.html, t.path)) continue;
  stale += 1;
  if (APPLY) {
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, t.html, 'utf8');
    updated += 1;
    console.log(`[generate-news-pages] wrote ${t.path}`);
  } else {
    console.log(`[generate-news-pages] ${existing === null ? 'MISSING' : 'STALE'}: ${t.path}`);
  }
}

if (CHECK && stale > 0) {
  console.error(`[generate-news-pages] ${stale} page(s) stale — run with --apply`);
  process.exit(1);
}
if (!stale) console.log(`[generate-news-pages] all ${targets.length} page(s) current`);
else if (APPLY) console.log(`[generate-news-pages] done — ${updated} written`);
