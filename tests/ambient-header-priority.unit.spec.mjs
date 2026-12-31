import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const source = fs.readFileSync(new URL('../assets/ambient-loader.js', import.meta.url), 'utf8');
function actualFunction(name) {
  const start = source.indexOf('  function ' + name + '(');
  const end = source.indexOf('\n  }\n', start);
  assert.ok(start >= 0 && end > start, 'actual loader function exists');
  return source.slice(start, end + 4);
}
function scheduler({ eligible = true } = {}) {
  let clock = 0;
  const tasks = [], listeners = {}, loaded = [];
  const modules = Array.from({ length: 38 }, (_, index) => ({
    src: index === 3 ? '/assets/desk-wire.js' : index === 20 ? '/assets/rank-orb.js' : '/assets/optional-' + index + '.js',
    idle: true, when: () => eligible,
  }));
  const setTimeout = (callback, delay) => tasks.push({ at: clock + delay, callback });
  const requestIdleCallback = (callback, options) => { assert.equal(options.timeout, 1500); setTimeout(callback, 1500); };
  const window = { requestIdleCallback, addEventListener(type, callback, options) {
    assert.equal(options.once, true); listeners[type] = callback;
  } };
  const maybeLoad = definition => { if (definition.when()) loaded.push({ src: definition.src, at: clock }); };
  new Function('modules', 'maybeLoad', 'window', 'requestIdleCallback', 'setTimeout',
    actualFunction('runIdleQueue') + '\n' + actualFunction('run') + '\nrun();')(
    modules, maybeLoad, window, requestIdleCallback, setTimeout);
  function until(time) {
    for (;;) { tasks.sort((a, b) => a.at - b.at); if (!tasks.length || tasks[0].at > time) break;
      const task = tasks.shift(); clock = task.at; task.callback(); }
    clock = time;
  }
  return { loaded, until, engage: () => listeners.keydown(), pointer: () => listeners.pointerdown() };
}

test('actual loader dispatches only the eligible header pair after the unchanged engagement delay', () => {
  const f = scheduler(); f.engage(); f.until(1199); assert.deepEqual(f.loaded, []);
  f.until(1200); assert.deepEqual(f.loaded, [
    { src: '/assets/desk-wire.js', at: 1200 }, { src: '/assets/rank-orb.js', at: 1200 },
  ]);
  f.until(5000); assert.deepEqual(f.loaded.slice(2).map(row => row.at), [2700, 4200]);
  assert.deepEqual(f.loaded.slice(2).map(row => row.src), ['/assets/optional-0.js', '/assets/optional-1.js']);
});
test('actual loader retains predicates and one-shot engagement scheduling', () => {
  const f = scheduler({ eligible: false }); f.engage(); f.pointer(); f.until(35000); assert.deepEqual(f.loaded, []);
  const g = scheduler(); g.engage(); g.pointer(); g.until(14000);
  for (const src of ['/assets/desk-wire.js', '/assets/rank-orb.js']) assert.equal(g.loaded.filter(row => row.src === src).length, 1);
});
test('actual loader retains the quiet-visit 12000ms fallback plus 1200ms delay', () => {
  const f = scheduler(); f.until(13199); assert.deepEqual(f.loaded, []); f.until(13200);
  assert.deepEqual(f.loaded.map(row => row.src), ['/assets/desk-wire.js', '/assets/rank-orb.js']);
});
test('actual header predicates retain desktop, mobile, excluded-route and no-strip eligibility', () => {
  const start = source.indexOf('const modules = ['), end = source.indexOf('\n  ];', start);
  const definitions = source.slice(start + 'const modules = '.length, end + 5);
  for (const [pathname, mobile, noStrip, expected] of [
    ['/games/', false, false, [true, true]], ['/changelog/', true, false, [true, true]],
    ['/changelog/', true, true, [false, true]],
    ['/api/', false, false, [false, false]], ['/vault-member/', false, false, [false, false]],
    ['/investor-portal/', false, false, [false, false]], ['/admin/', false, false, [false, false]],
    ['/games/', false, true, [false, true]], ['/news/2026-11-10/story/', false, false, [false, true]],
  ]) {
    const document = { documentElement: { hasAttribute: () => noStrip }, body: { hasAttribute: () => false }, querySelector: () => ({}) };
    const modules = new Function('window', 'document', 'location', 'return ' + definitions)(
      { matchMedia: () => ({ matches: mobile }) }, document, { pathname });
    const results = ['/assets/desk-wire.js', '/assets/rank-orb.js'].map(src => modules.find(row => row.src === src).when());
    assert.deepEqual(results, expected, pathname);
  }
});


// Returning cached clients must not resurrect a retired unsolicited guide.
test('cached homepage loader cannot resurrect the retired automatic tour', async () => {
  const {launchBrowser, openFixture, waitFor, ORIGIN} = await import('./fixtures/browser-harness.mjs');
  const cachedLoader = '/assets/home-idle-loader.shell-0c14ce1f04.js';
  const retiredChild = '/assets/ignis-tour.js';
  // Exact committed historical bytes, preserved independently of normal builds
  // pruning superseded shell files. SHA256 also matches the old URL prefix.
  const cachedLoaderBytes = fs.readFileSync(new URL('./fixtures/home-idle-loader.cached-0c14ce1f04.js', import.meta.url));
  assert.equal(crypto.createHash('sha256').update(cachedLoaderBytes).digest('hex'), '0c14ce1f04d0926b61523157b83f5706025ee5558942ef0a5a3694ca06829bdf');
  const browser = await launchBrowser();
  try {
  const fixture = await openFixture(browser, {
    clock: true,
    pages: {'/': '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cached loader retirement</title><script defer src="'+cachedLoader+'"></script></head><body><main><section class="hero"><h1>Public homepage fixture</h1></section></main></body></html>'},
    initScripts: [() => {
      localStorage.removeItem('vs_tour_seen');
      sessionStorage.removeItem('vs_tour_seen');
      localStorage.removeItem('vs_prefs');
      window.__retiredTourChildLoaded = false;
      document.addEventListener('load', event => {
        if (event.target instanceof HTMLScriptElement && new URL(event.target.src).pathname === '/assets/ignis-tour.js') window.__retiredTourChildLoaded = true;
      }, true);
    }],
    handlers: [
      // Model the returning browser's immutable cache with the exact old loader;
      // the retired child still comes from the real current repository.
      {match: (url, request) => request.method() !== 'GET', handle: route => route.abort('blockedbyclient')},
      {match: (url, request) => request.method() === 'GET' && url.origin === ORIGIN && url.pathname === cachedLoader, handle: route => route.fulfill({status:200, contentType:'application/javascript', body:cachedLoaderBytes})},
      {match: url => url.origin === ORIGIN && url.pathname.startsWith('/assets/') && ![cachedLoader, retiredChild].includes(url.pathname), handle: route => route.fulfill({status:200, contentType:'application/javascript', body:'/* unrelated cached-loader child isolated */'})},
    ],
  });
  try {
    await fixture.goto('/');
    // A real pointer event wakes the historical loader. Browser-controlled time
    // drives its timers while the application scripts themselves stay unchanged.
    await fixture.page.mouse.click(5, 5);
    await fixture.page.clock.runFor(15000);
    await waitFor(() => fixture.page.evaluate(() => window.__retiredTourChildLoaded), {message:'actual cached-loader tour child load'});
    assert(fixture.log.requests.some(request => new URL(request.url).pathname === cachedLoader), 'cached immutable loader was exercised');
    assert(fixture.log.requests.some(request => new URL(request.url).pathname === retiredChild), 'retired child was actually fetched');
    await fixture.page.clock.runFor(8001);
    assert.equal(await fixture.page.locator('.vs-tour-offer,.vs-tour-card').count(), 0, 'retired tour must remain absent, including CSS-hidden offers');
    assert.deepEqual(fixture.log.errors, []);
    assert.deepEqual(fixture.log.requests.filter(request => new URL(request.url).origin !== ORIGIN), [], 'no external calls');
    assert.deepEqual(fixture.log.requests.filter(request => request.method !== 'GET'), [], 'no automatic telemetry or other writes');
  } finally {
    await fixture.close();
  }
  } finally {
    await browser.close();
  }
});
