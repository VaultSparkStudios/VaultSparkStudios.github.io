// VaultSpark Studios — Service Worker
// Handles: Push Notifications + Offline Asset Caching

const CACHE_NAME = 'vaultspark-shell-d1f058149e13397f';
// STATIC_ASSETS changes take effect on the next shell-asset hash rotation
// (any edit to style.css / theme-toggle.js / nav-toggle.js / shell-health.js
// triggers a new CACHE_NAME via build-shell-assets.mjs, which evicts the
// stale precache for every user). Precache drift between that and the
// PORTAL_GATE flow is bounded: new entries are fetched on-demand when first
// requested, they're just not available offline until the cache rotates.
const MAX_PAGE_ENTRIES = 60;
// S349 — navigations get their own cache, separate from the install precache.
// Both used to share CACHE_NAME, and the LRU eviction deletes `keys[0]`, which in
// an insertion-ordered cache is the FIRST entry ever written: '/' from
// STATIC_ASSETS. So once a visitor passed 60 total entries, each new navigation
// evicted a precached shell asset in order — '/', then the shell CSS, then
// shell-health — quietly dismantling the offline experience the precache exists
// to provide. The 30+ static entries were also consuming the 60-page budget.
// Separate caches make the page LRU incapable of touching the precache.
const PAGE_CACHE = CACHE_NAME + '-pages';
const PAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const FINGERPRINTED_SHELL_ASSETS = [
  '/assets/account-chip.shell-c101ceb9d1.js',
  '/assets/account-chip-loader.shell-05345bd593.js',
  '/assets/signed-in-state.shell-48078db84d.js',
  '/assets/studio-pages.shell-69dd71f595.css',
  '/assets/bible-reader.shell-7f079f5415.js',
  '/assets/faith-page.shell-b71e51b01e.js',
  '/assets/faith-compare.shell-9111f287a4.js',
  '/assets/faith-tools.shell-81b9468715.js',
  '/assets/report-content.shell-b74c6d5d2a.js',
  '/assets/notify-me.shell-d3784116f2.js',
  '/assets/project-waitlist.shell-cfb67de166.css',
  '/assets/project-waitlist-confirm.shell-a223cf3d1b.js',
  '/vault-member/account-data.shell-054011fd5a.js',
  '/vault-member/account-data.shell-e6330c4a18.css',
  '/assets/spark-compass.shell-1220404832.js',
  '/assets/spark-compass.shell-59bed42877.css',
  '/assets/pwa-install.shell-30b48f0ae6.js',
  '/assets/style.shell-3614bbe539.css',
  '/assets/news-desk.shell-cceac47735.css',
  '/assets/news-article.shell-04db2fa975.css',
  '/assets/theme-toggle.shell-c2c9a3a78c.js',
  '/assets/nav-toggle.shell-4575e28d41.js',
  '/assets/shell-health.shell-0995bd7945.js',
  '/assets/nav-sheet.shell-4c66388a8b.js',
  '/assets/supabase-client.shell-445286c99f.js',
  '/vault-member/portal-logic.shell-7928261818.js',
  '/vault-member/portal-core.shell-e18d812d5d.js',
  '/vault-member/portal-loop.shell-4c8fb6da27.js',
  '/vault-member/portal-challenges.shell-35f19e2761.js',
  '/vault-member/portal-features.shell-4cca23d682.js',
  '/vault-member/portal-feedback.shell-3d82ee43f6.js',
  '/vault-member/portal-dashboard.shell-96cbaa145e.js',
  '/vault-member/portal.shell-ba09e7ffc8.css',
  '/assets/seasons-rivals.shell-b2374e4aef.js',
  '/assets/investor-theme.shell-683305d12f.css',
  '/assets/investor-experience.shell-b2f014cd71.js',
  '/assets/member-access.shell-f81ea08d87.css',
  '/assets/account-entry.shell-c3ddf1fcd0.js',
  '/vault-member/portal-settings.shell-a00c0aa9c5.js',
  '/vault-member/portal-auth.shell-dd2657d2c4.js',
  '/assets/obelisk-seal-entry.shell-c3c93433c8.js',
  '/assets/investor-auth.shell-19fe6f9313.js',
  '/assets/investor-ui.shell-bd0d41782d.js',
  '/assets/contact-page.shell-dc6e7575f6.js',
  '/assets/inline-actions.shell-bb144a726e.js',
  '/assets/ignis-project-block.shell-f874470c58.css',
  '/assets/membership-interview.shell-0c74e0133f.js',
  '/assets/membership-idle-loader.shell-3872837998.js',
  '/assets/ignis-platform.shell-ea89bed65c.js',
  '/assets/sentry-init.shell-64fc9a90a4.js',
  '/assets/vault-pulse.shell-baa35696d2.js',
  '/assets/recent-ships.shell-001af71d31.js',
  '/assets/members-directory.shell-2c3992e2b6.js',
  '/assets/home-idle-loader.shell-9b7ed059c9.js',
  '/assets/ambient-core.shell-56374e7b88.js',
  '/assets/ambient-feature.shell-dbfd95a4bb.js',
  '/assets/proof-verify.shell-4b68e2855f.js',
  '/assets/dispatches-page.shell-b933fc9ef1.js',
  '/assets/desk-reactions.shell-523b04a01e.js',
  '/assets/desk-presence.shell-b33c76422e.js',
  '/assets/desk-comments.shell-86897ab3de.js',
  '/assets/turnstile.shell-73dd11ddde.js',
  '/assets/after-paint.shell-0392b76d45.js',
  '/assets/hero-ticker.shell-550971e267.js',
  '/assets/public-intelligence.shell-c86a6ecc39.js',
  '/assets/studio-now.shell-fef717e631.js',
  '/assets/stats-surface.shell-35c8e8edc9.js',
  '/assets/ecosystem-stats.shell-e6b0b21c77.js',
  '/assets/hero-choice-tracking.shell-8dd57eb3a3.js',
  '/assets/journey-conductor.shell-9fb978eca9.js',
  '/assets/constellation-tracker.shell-bc8a879068.js',
  '/assets/desk-wire.shell-b873676e5a.js',
  '/assets/changelog-reactions.shell-1ddedc6d81.js',
  '/assets/countdown.shell-f058757524.js',
  '/assets/exit-intent.shell-91a127bb4a.js',
  '/assets/faq-toggle.shell-6abbb39184.js',
  '/assets/github-stream.shell-37d24392f4.js',
  '/assets/honest-traction-scoreboard.shell-5bafed982d.js',
  '/assets/ignis-lens.shell-d369cfd082.js',
  '/assets/ignis-project-block.shell-a7e0aef352.js',
  '/assets/oracle-extra.shell-a71c845b99.js',
  '/assets/oracle-insights-compute.shell-355aaa84cf.js',
  '/assets/proof-card.shell-1af2012142.js',
  '/assets/pwa-nav.shell-5f63b6b75a.js',
  '/assets/rate-page.shell-f047c9d940.js',
  '/assets/schema-injector.shell-33115efcde.js',
  '/assets/security-posture.shell-cb874aa5e8.js',
  '/assets/studio-pulse-live.shell-7d6ed865a8.js',
  '/assets/trust-depth.shell-51863ec14a.js',
  '/assets/returning-signal-strip.shell-00c9f6084d.js',
  '/assets/vault-door.shell-20bb2584bc.js',
  '/assets/universe-map.shell-d55870922b.js',
];
const NON_CACHEABLE_SHELL_SOURCES = [
  '/assets/account-chip.js',
  '/assets/account-chip-loader.js',
  '/assets/signed-in-state.js',
  '/assets/studio-pages.css',
  '/assets/bible-reader.js',
  '/assets/faith-page.js',
  '/assets/faith-compare.js',
  '/assets/faith-tools.js',
  '/assets/report-content.js',
  '/assets/notify-me.js',
  '/assets/project-waitlist.css',
  '/assets/project-waitlist-confirm.js',
  '/vault-member/account-data.js',
  '/vault-member/account-data.css',
  '/assets/spark-compass.js',
  '/assets/spark-compass.css',
  '/assets/pwa-install.js',
  '/assets/style.css',
  '/assets/news-desk.css',
  '/assets/news-article.css',
  '/assets/theme-toggle.js',
  '/assets/nav-toggle.js',
  '/assets/shell-health.js',
  '/assets/nav-sheet.js',
  '/assets/supabase-client.js',
  '/vault-member/portal-logic.js',
  '/vault-member/portal-core.js',
  '/vault-member/portal-loop.js',
  '/vault-member/portal-challenges.js',
  '/vault-member/portal-features.js',
  '/vault-member/portal-feedback.js',
  '/vault-member/portal-dashboard.js',
  '/vault-member/portal.css',
  '/assets/seasons-rivals.js',
  '/assets/investor-theme.css',
  '/assets/investor-experience.js',
  '/assets/member-access.css',
  '/assets/account-entry.js',
  '/vault-member/portal-settings.js',
  '/vault-member/portal-auth.js',
  '/assets/obelisk-seal-entry.js',
  '/assets/investor-auth.js',
  '/assets/investor-ui.js',
  '/assets/contact-page.js',
  '/assets/inline-actions.js',
  '/assets/ignis-project-block.css',
  '/assets/membership-interview.js',
  '/assets/membership-idle-loader.js',
  '/assets/ignis-platform.js',
  '/assets/sentry-init.js',
  '/assets/vault-pulse.js',
  '/assets/recent-ships.js',
  '/assets/members-directory.js',
  '/assets/home-idle-loader.js',
  '/assets/ambient-core.bundle.js',
  '/assets/ambient-feature.bundle.js',
  '/assets/proof-verify.js',
  '/assets/dispatches-page.js',
  '/assets/desk-reactions.js',
  '/assets/desk-presence.js',
  '/assets/desk-comments.js',
  '/assets/turnstile.js',
  '/assets/after-paint.js',
  '/assets/hero-ticker.js',
  '/assets/public-intelligence.js',
  '/assets/studio-now.js',
  '/assets/stats-surface.js',
  '/assets/ecosystem-stats.js',
  '/assets/hero-choice-tracking.js',
  '/assets/journey-conductor.js',
  '/assets/constellation-tracker.js',
  '/assets/desk-wire.js',
  '/assets/changelog-reactions.js',
  '/assets/countdown.js',
  '/assets/exit-intent.js',
  '/assets/faq-toggle.js',
  '/assets/github-stream.js',
  '/assets/honest-traction-scoreboard.js',
  '/assets/ignis-lens.js',
  '/assets/ignis-project-block.js',
  '/assets/oracle-extra.js',
  '/assets/oracle-insights-compute.js',
  '/assets/proof-card.js',
  '/assets/pwa-nav.js',
  '/assets/rate-page.js',
  '/assets/schema-injector.js',
  '/assets/security-posture.js',
  '/assets/studio-pulse-live.js',
  '/assets/trust-depth.js',
  '/assets/returning-signal-strip.js',
  '/assets/vault-door.js',
  '/assets/universe-map.js',
];
const STATIC_ASSETS = [
  '/',
  '/assets/style.shell-3614bbe539.css',
  '/assets/shell-health.shell-0995bd7945.js',
  '/assets/ambient-core.shell-56374e7b88.js',
  '/assets/ambient-feature.shell-dbfd95a4bb.js',
  '/assets/kit.js',
  '/assets/icon-32.png',
  '/assets/icon-256.png',
  '/assets/vaultspark-icon.webp',
  '/assets/social-icons.svg',
  '/vault-member/portal-core.js',
  '/vault-member/portal-auth.js',
  '/vault-member/portal-dashboard.js',
  '/vault-member/portal-features.js',
  '/vault-member/portal-challenges.js',
  '/vault-member/portal-settings.js',
  '/vault-member/portal-init.js',
  '/assets/game-utils.js',
  '/assets/countdown.shell-f058757524.js',
  '/assets/nav-toggle.shell-4575e28d41.js',
  '/assets/members-directory.shell-2c3992e2b6.js',
  '/assets/analytics.js',
  '/assets/theme-toggle.shell-c2c9a3a78c.js',
  '/assets/vault-score.js',
  '/assets/turnstile.shell-73dd11ddde.js',
  '/assets/hover-prefetch.js',
  '/assets/edge-swipe-nav.js',
  '/assets/dispatch-voice.js',
  '/assets/pointerdown-warm.js',
  '/assets/page-sigil.js',
  '/assets/vault-atlas.js',
  '/assets/vault-genome-strip.js',
  '/assets/rank-orb.js',
  '/assets/pwa-nav.shell-5f63b6b75a.js',
  '/assets/studio-stats.js',
  '/assets/intent-state.js',
  '/assets/telemetry-matrix.js',
  '/assets/trust-depth.shell-51863ec14a.js',
  '/assets/network-spine.js',
  '/assets/micro-feedback.js',
  '/assets/pathways-router.js',
  '/assets/related-content.js',
  '/assets/scroll-reveal.js',
  '/assets/scroll-depth.js',
  '/assets/notify-me.shell-d3784116f2.js',
  '/vault-member/portal-share.js',
  '/vault-member/portal.css',
  '/offline.html',
  '/assets/error-pages.js',
  '/assets/public-page-handlers.js',
  '/404.html',
  '/games/',
  '/vault-member/',
  '/leaderboards/',
  '/community/',
  '/devlog/',
  '/games/call-of-doodie/',
  '/games/gridiron-gm/',
  '/games/franchise-architect/',
  '/journal/first-sparks/',
  '/universe/',
  '/universe/voidfall/',
  '/universe/dreadspike/',
  '/roadmap/',
  '/contact/',
  '/studio/',
  '/membership/',
  '/invite/',
  '/press/',
  '/changelog/',
  '/vaultsparked/vaultsparked-checkout.js',
  '/vaultsparked/billing-toggle.js',
  '/share/',
  '/ignis/',
  '/social/',
  '/games/mindframe/',
  '/games/the-exodus/',
  '/games/vaultfront/',
  '/games/solara/',
  '/assets/native-feel.js',
  '/assets/ignis-lens.shell-d369cfd082.js',
  '/assets/vault-oracle.js',
  '/assets/lore-gates.js',
  '/assets/vault-heartbeat.js',
  '/assets/csrf-token.js',
  // S98 ambient / moonshot assets
  '/assets/heartbeat.js',
  '/assets/ignis-tour.js',
  '/assets/visit-depth.js',
  // (notify-me, scroll-reveal, scroll-depth are listed above — see install note)
  '/assets/exit-intent.shell-91a127bb4a.js',
  // S100 assets
  '/assets/rank-projector.js',
  '/assets/changelog-reactions.shell-1ddedc6d81.js',
  '/assets/vault-resonance.js',
  '/assets/vault-pulse.shell-baa35696d2.js',
  // S105 assets — Eternal credits splash pipeline
  '/assets/eternal-credits.js',
  // S113 (P7 + P3) — sitewide ambient additions
  '/assets/breadcrumb-render.js',
  '/assets/rate-page.shell-f047c9d940.js',
  '/assets/account-chip.shell-c101ceb9d1.js',
  '/assets/studio-living.js',
  '/faq/',
];

// ── Install: cache static assets ──────────────────────────────────────────
// Only declared public documents can be used as navigation fallbacks. Member
// documents keep their existing runtime-cache behavior; never normalize an
// arbitrary route (or authenticated request) into a public precache lookup.
const PUBLIC_PRECACHE_PAGES = new Set(STATIC_ASSETS.filter((path) =>
  (path.endsWith('/') || path.endsWith('.html')) && !path.startsWith('/vault-member/')
));

// Authentication redirects and cookies must remain browser/network owned. A
// cached redirect target cannot complete or recover a one-use identity flow.
function isIdentityPath(pathname) {
  return /^\/(?:login|logout|sign-in|sign-out|auth|api\/auth)(?:\/|$)/.test(pathname);
}

// S360: Cache.addAll() REJECTS the whole batch on a duplicate request, and a
// rejected install makes the worker redundant. Three entries were listed twice
// (since at least 2026-06-03), so this worker never installed in production:
// no offline precache, and no member could enable push notifications. The list
// is de-duplicated at source and here, and a unit test refuses duplicates.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll([...new Set(STATIC_ASSETS)]))
  );
  self.skipWaiting();
});

// ── Activate: remove old caches ───────────────────────────────────────────
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      // S349: keep every cache belonging to THIS version — the precache, the page
      // cache and the API cache all derive from CACHE_NAME. The old exact-match
      // test kept only the precache, so `-api` (and now `-pages`) were destroyed on
      // every single activation. CACHE_NAME carries a build hash, so caches from a
      // previous version have a different prefix and are still collected.
      Promise.all(keys.map(async (name) => {
        if (name !== CACHE_NAME && !name.startsWith(CACHE_NAME + '-')) return caches.delete(name);
        // Also remove identity entries from this version: a worker-only update
        // need not rotate the shell asset hash used in CACHE_NAME.
        const cache = await caches.open(name);
        const requests = await cache.keys();
        await Promise.all(requests.filter((request) => {
          const url = new URL(typeof request === 'string' ? request : request.url, self.location.origin);
          return url.origin === self.location.origin && isIdentityPath(url.pathname);
        }).map((request) => cache.delete(request)));
      }))
    )
  );
  self.clients.claim();
});

// ── Fetch: cache-first for static assets, network-first for pages ─────────
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Stale-while-revalidate only for anonymous public Supabase REST reads.
  // Do not cache authenticated requests, auth endpoints, RPC calls, or storage fetches.
  // Cache capped at 60 entries; stale entries expire after 5 minutes.
  const isSupabaseRead =
    url.hostname.includes('supabase.co') &&
    request.method === 'GET' &&
    url.pathname.includes('/rest/v1/') &&
    !request.headers.get('authorization');

  if (isSupabaseRead) {
    const API_CACHE = CACHE_NAME + '-api';
    const MAX_API_ENTRIES = 60;
    const API_TTL_MS = 5 * 60 * 1000; // 5 minutes

    e.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);

        // Check TTL on cached response
        if (cached) {
          const cachedAt = cached.headers.get('x-cached-at');
          if (cachedAt && Date.now() - Number(cachedAt) > API_TTL_MS) {
            await cache.delete(request);
          }
        }

        const validCached = await cache.match(request);
        const fetchPromise = fetch(request).then(async (res) => {
          if (res.ok) {
            // Stamp response with cache time
            const headers = new Headers(res.headers);
            headers.set('x-cached-at', String(Date.now()));
            const stamped = new Response(await res.clone().arrayBuffer(), { status: res.status, headers });
            await cache.put(request, stamped);

            // Enforce max entries
            const keys = await cache.keys();
            if (keys.length > MAX_API_ENTRIES) {
              await cache.delete(keys[0]);
            }
          }
          return res;
        }).catch(() => validCached);

        return validCached || fetchPromise;
      })
    );
    return;
  }

  // Only handle same-origin requests beyond this point
  if (url.origin !== self.location.origin) return;
  if (isIdentityPath(url.pathname)) return;

  // Stale-while-revalidate for assets (CSS, JS, images, fonts)
  // Serves cached version immediately while fetching fresh copy in background
  if (url.pathname.startsWith('/assets/')) {
    if (NON_CACHEABLE_SHELL_SOURCES.includes(url.pathname)) {
      e.respondWith(fetch(request));
      return;
    }

    const shouldCacheAsset =
      FINGERPRINTED_SHELL_ASSETS.includes(url.pathname) ||
      !NON_CACHEABLE_SHELL_SOURCES.some((assetPath) => url.pathname === assetPath);

    if (!shouldCacheAsset) {
      e.respondWith(fetch(request));
      return;
    }

    e.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request).then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        }).catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Network-first for HTML pages — fall back to cache, then offline
  // Cache capped at MAX_PAGE_ENTRIES; stale entries expire after PAGE_TTL_MS
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then(async (res) => {
          if (res.ok) {
            const cache = await caches.open(PAGE_CACHE);
            const headers = new Headers(res.headers);
            headers.set('x-cached-at', String(Date.now()));
            const stamped = new Response(await res.clone().arrayBuffer(), { status: res.status, headers });
            await cache.put(request, stamped);
            const keys = await cache.keys();
            if (keys.length > MAX_PAGE_ENTRIES) await cache.delete(keys[0]);
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(PAGE_CACHE);
          const cached = await cache.match(request);
          if (cached) {
            const cachedAt = cached.headers.get('x-cached-at');
            if (cachedAt && Date.now() - Number(cachedAt) > PAGE_TTL_MS) {
              await cache.delete(request);
            } else {
              return cached;
            }
          }
          const precache = await caches.open(CACHE_NAME);
          if (request.method === 'GET' && !request.headers.get('authorization') &&
              PUBLIC_PRECACHE_PAGES.has(url.pathname)) {
            const publicPage = await precache.match(url.pathname);
            if (publicPage && publicPage.ok) return publicPage;
          }
          return precache.match('/offline.html');
        })
    );
  }
});

// ── Push Notifications ─────────────────────────────────────────────────────
function rumBeacon(uxName) {
  try {
    fetch('/v/rum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ route: '/sw', ux: uxName }),
      keepalive: true,
    }).catch(function () {});
  } catch (_) {}
}

self.addEventListener('push', function (event) {
  let data = {
    title: 'VaultSpark Studios',
    body:  'New content is waiting in the Vault.',
    url:   '/vault-member/',
  };
  try {
    if (event.data) data = Object.assign(data, event.data.json());
  } catch (_) {}

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body:  data.body,
      icon:  '/assets/icon-256.png',
      badge: '/assets/icon-32.png',
      tag:   'vaultspark-push',
      data:  { url: data.url },
    }).then(function () { rumBeacon('push:received'); })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  rumBeacon('push:clicked');
  const url = (event.notification.data && event.notification.data.url) || '/vault-member/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (wins) {
      for (const win of wins) {
        if ('focus' in win) { win.navigate(url); return win.focus(); }
      }
      return clients.openWindow(url);
    })
  );
});
