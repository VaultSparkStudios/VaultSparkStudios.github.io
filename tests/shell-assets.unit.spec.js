// S360 — build-shell-assets is import-safe, so its pure gate helper is testable,
// and the leaderboard embed never reads its host page's theme tokens.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'assets', 'shell-manifest.json');
const SW = path.join(ROOT, 'sw.js');
const before = fs.readFileSync(MANIFEST, 'utf8');
const swBefore = fs.readFileSync(SW, 'utf8');
const { predicatesMissingShellAsset, findHtmlFiles, updateHtmlReferences } = await import('../scripts/build-shell-assets.mjs');
const bundle = (entries) => `const CONTENT_ADDRESSED_PREDICATE_SRCS = [\n${entries}\n];`;

test('the shared drawer loads once on header pages, except where the portal owns it', () => {
  const manifest = JSON.parse(before);
  manifest.generatedFiles = [{ outputRelPath: manifest.assets.ambientCore.path, content: fs.readFileSync(path.join(ROOT, manifest.assets.ambientCore.path)) }];
  const header = '<body><nav id="nav-menu"></nav><button id="hamburger"></button>';
  const processPage = (markup) => updateHtmlReferences(markup, manifest, 'atlas/index.html');
  const result = processPage(header + '</body>');
  const toggle = '/' + manifest.assets.navToggle.path;
  assert.ok(result.includes(toggle) && result.indexOf(toggle) < result.indexOf('/' + manifest.assets.navSheet.path));
  assert.equal(processPage(result).split(toggle).length, 2);
  assert.ok(!processPage('<body></body>').includes(toggle));
  assert.ok(!processPage(header + '<script src="/vault-member/portal-core.js" defer></script></body>').includes(toggle));
});

test('Desk stylesheet updates reach a new cache key in page and service-worker references', () => {
  const manifest = JSON.parse(before);
  const asset = manifest.assets.newsDeskStyle;
  manifest.generatedFiles = [{ outputRelPath: manifest.assets.ambientCore.path, content: fs.readFileSync(path.join(ROOT, manifest.assets.ambientCore.path)) }];
  assert.match(asset.path, /^assets\/news-desk\.shell-[a-f0-9]{10}\.css$/);
  const fixture = '<link rel="stylesheet" href="/assets/news-desk.css">';
  assert.ok(updateHtmlReferences(fixture, manifest).includes('/' + asset.path));
  assert.ok(swBefore.includes("'/" + asset.path + "'"), 'the fingerprinted sheet is part of the shell cache');
  assert.ok(swBefore.includes("'/assets/news-desk.css'"), 'mutable source remains explicitly non-cacheable');
});

test('portal fingerprint references resolve from page paths without changing other URLs or script order', () => {
  const manifest = JSON.parse(before);
  manifest.generatedFiles = [{ outputRelPath: manifest.assets.ambientCore.path, content: fs.readFileSync(path.join(ROOT, manifest.assets.ambientCore.path)) }];
  for (const key of ['memberPortalLogic', 'memberPortalDashboard', 'memberPortalStyle', 'investorTheme', 'investorExperience']) {
    assert.ok(manifest.assets[key], key + ' is registered');
    assert.ok(swBefore.includes("'/" + manifest.assets[key].path + "'"), key + ' has a fingerprinted shell entry');
    assert.ok(swBefore.includes("'/" + manifest.assets[key].source + "'"), key + ' mutable source is excluded from runtime caching');
  }
  const fixture = '<link href="portal.css?v=old" rel="stylesheet"><script src="./portal-logic.js" defer></script><script src="/vault-member/portal-dashboard.shell-0000000000.js?old=1" defer></script><script src="https://example.com/vault-member/portal-logic.js" defer></script><script src="/another/portal-dashboard.js" defer></script>';
  const out = updateHtmlReferences(fixture, manifest, 'vault-member/index.html');
  assert.ok(out.includes('href="/' + manifest.assets.memberPortalStyle.path + '"'));
  const logic = 'src="/' + manifest.assets.memberPortalLogic.path + '" defer';
  const dashboard = 'src="/' + manifest.assets.memberPortalDashboard.path + '" defer';
  assert.ok(out.includes(logic) && out.includes(dashboard));
  assert.ok(out.indexOf(logic) < out.indexOf(dashboard), 'defer execution order is preserved');
  assert.ok(out.includes('src="https://example.com/vault-member/portal-logic.js"'));
  assert.ok(out.includes('src="/another/portal-dashboard.js"'));
  assert.equal(updateHtmlReferences(out, manifest, 'vault-member/index.html'), out, 'repeated builds preserve current references');
  const nested = updateHtmlReferences('<script src="../../vault-member/portal-logic.js"></script>', manifest, 'investor-portal/profile/index.html');
  assert.ok(nested.includes('src="/' + manifest.assets.memberPortalLogic.path + '"'));
  const rootReference = updateHtmlReferences('<script src="/vault-member/portal-logic.js"></script>', manifest, 'index.html');
  assert.ok(rootReference.includes('src="/' + manifest.assets.memberPortalLogic.path + '"'));
  const unrelated = updateHtmlReferences('<script src="portal-logic.js"></script>', manifest, 'another/index.html');
  assert.ok(unrelated.includes('src="portal-logic.js"'));
});

test('proof screenshots and raw art never enter the client placeholder map', async () => {
  const mapPath = path.join(ROOT, 'data/lqip-map.json');
  const priorMap = fs.readFileSync(mapPath, 'utf8');
  const {isServedRaster} = await import('../scripts/build-lqip-map.mjs');
  assert.equal(fs.readFileSync(mapPath, 'utf8'), priorMap, 'import must not rebuild the map');
  for (const image of ['docs/visual-qa/phone.png', 'docs\\mobile-audit\\phone.png', '.cache/theme.png', 'tests/fixture.webp', 'data/news-desk/art/raw.png']) assert.equal(isServedRaster(image), false, image);
  for (const image of ['assets/covers/game.avif', 'assets/news/illustration.png', 'games/example/hero.webp']) assert.equal(isServedRaster(image), true, image);
  assert.equal(isServedRaster('assets/site.json'), false);
});

test('new shell hashes bind integrity to candidate bytes before files exist', () => {
  const original = JSON.parse(before);
  const corePath = 'assets/ambient-core.shell-0000000000.js';
  assert.equal(fs.existsSync(path.join(ROOT, corePath)), false);
  const content = Buffer.from('window.__newCandidate = true;');
  const manifest = {...original, assets: {...original.assets, ambientCore: {...original.assets.ambientCore, path: corePath}}, generatedFiles: [{outputRelPath: corePath, content}]};
  const html = `<html><head></head><body><script src="/${original.assets.ambientCore.path}" integrity="old" crossorigin="use-credentials"></script></body></html>`;
  const out = updateHtmlReferences(html, manifest, 'index.html');
  const integrity = 'sha384-' + crypto.createHash('sha384').update(content).digest('base64');
  assert.ok(out.includes(`src="/${corePath}"`));
  assert.ok(out.includes(`integrity="${integrity}" crossorigin="anonymous"`));
  assert.equal(out.includes('integrity="old"'), false);
  assert.throws(() => updateHtmlReferences(html, {...manifest, generatedFiles: []}, 'index.html'), /candidate bytes are missing/);
});

test('account entrance and recovery changes reach returning visitors with current cache keys', () => {
  const manifest = JSON.parse(before);
  manifest.generatedFiles = [{ outputRelPath: manifest.assets.ambientCore.path, content: fs.readFileSync(path.join(ROOT, manifest.assets.ambientCore.path)) }];
  for (const key of ['memberAccessStyle','accountEntry','memberPortalSettings','memberPortalAuth','obeliskSealEntry','investorAuth','investorUi','contactPage']) {
    const asset = manifest.assets[key];
    assert.ok(asset, key + ' is registered');
    assert.match(asset.path, /\.shell-[a-f0-9]{10}\.(?:css|js)$/);
    assert.ok(swBefore.includes("'/" + asset.path + "'"), key + ' is in the new shell cache');
    assert.ok(swBefore.includes("'/" + asset.source + "'"), key + ' mutable URL cannot retain old runtime behavior');
    const attr = asset.path.endsWith('.css') ? 'href' : 'src';
    const out = updateHtmlReferences(`<script ${attr}="/${asset.source}"></script>`, manifest, 'vault-member/index.html');
    assert.ok(out.includes(`/${asset.path}`), key + ' reference resolves to the current cache key');
  }
  const member = updateHtmlReferences('<script src="portal-settings.js" defer></script>', manifest, 'vault-member/index.html');
  assert.ok(member.includes('/' + manifest.assets.memberPortalSettings.path));
});

test('shell scan preserves cache snapshots and finds public nested pages', () => {
  const temporaryRoot = path.resolve(os.tmpdir());
  const fixture = fs.mkdtempSync(path.join(temporaryRoot, 'vs-shell-scan-'));
  try {
    for (const dir of ['.cache/old-staging', '.ops-cache/replay', 'games/example']) {
      fs.mkdirSync(path.join(fixture, dir), { recursive: true });
      fs.writeFileSync(path.join(fixture, dir, 'index.html'), '<link href="old.css">');
    }
    fs.writeFileSync(path.join(fixture, 'index.html'), '<main>Public home</main>');
    assert.deepEqual(findHtmlFiles(fixture).map(file => path.relative(fixture, file).replaceAll('\\', '/')).sort(), ['games/example/index.html', 'index.html']);
    assert.equal(fs.readFileSync(path.join(fixture, '.cache/old-staging/index.html'), 'utf8'), '<link href="old.css">');
  } finally {
    assert.ok(path.resolve(fixture).startsWith(temporaryRoot + path.sep));
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('importing build-shell-assets does not run the build', () => {
  // main() regenerates the manifest (fresh generatedAt) and rewrites pages; an
  // import that left the manifest byte-identical did not run it.
  // (Compare bytes, not `git status`: a tree mid-build legitimately holds an
  // uncommitted manifest, and that says nothing about what the import did.)
  assert.equal(fs.readFileSync(MANIFEST, 'utf8'), before, 'importing must not regenerate the shell manifest');
  assert.equal(fs.readFileSync(SW, 'utf8'), swBefore, 'importing must not rewrite the service worker');
});

test('a listed predicate that is a shell asset passes', () => {
  assert.deepEqual(predicatesMissingShellAsset(bundle("  'assets/a.js',"), ['assets/a.js']), []);
});

test('a listed predicate that is not a shell asset is named', () => {
  assert.deepEqual(predicatesMissingShellAsset(bundle("  'assets/a.js',\n  'assets/b.js',"), ['assets/a.js']), ['assets/b.js']);
});

test('a commented-out entry is not a listed predicate', () => {
  assert.deepEqual(predicatesMissingShellAsset(bundle("  // 'assets/gone.js',\n  'assets/a.js',"), ['assets/a.js']), []);
});

test('a missing predicate block fails loudly instead of passing empty', () => {
  const out = predicatesMissingShellAsset('const SOMETHING_ELSE = [];', []);
  assert.equal(out.length, 1);
  assert.match(out[0], /not found/);
});

test('the real ambient bundle lists no predicate outside the shell set', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'build-ambient-bundle.mjs'), 'utf8');
  const manifest = JSON.parse(before);
  const entries = Array.isArray(manifest.assets) ? manifest.assets : Object.values(manifest.assets || {});
  const sources = entries.map((a) => a && a.source).filter(Boolean);
  assert.ok(sources.length > 10, 'manifest must list the shell assets');
  assert.deepEqual(predicatesMissingShellAsset(src, sources), []);
});

test('the service-worker precache has no duplicate requests (Cache.addAll rejects them)', () => {
  // S360: three duplicates made every production install go `redundant` —
  // no offline precache and no push notifications for months.
  const sw = fs.readFileSync(SW, 'utf8');
  const block = /const STATIC_ASSETS = \[([\s\S]*?)\];/.exec(sw);
  assert.ok(block, 'STATIC_ASSETS not found in sw.js');
  const urls = [...block[1].replace(/\/\/[^\n]*/g, '').matchAll(/'([^']+)'/g)].map((m) => new URL(m[1], 'https://x/').href);
  assert.ok(urls.length > 20, 'precache list parsed');
  const dupes = urls.filter((u, i) => urls.indexOf(u) !== i);
  assert.deepEqual(dupes, [], 'duplicate precache entries: ' + dupes.join(', '));
});

test('install-banner retirement ships through a versioned content-lane asset', () => {
  const asset = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).assets.pwaInstall;
  assert.match(asset.path, /^assets\/pwa-install\.shell-[a-f0-9]{10}\.js$/);
  assert.equal(fs.readFileSync(path.join(ROOT, asset.path), 'utf8'), fs.readFileSync(path.join(ROOT, asset.source), 'utf8').replaceAll('\r\n', '\n'));
  for (const page of ['index.html', 'games/index.html', 'games/mindframe/index.html']) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.ok(html.includes('/' + asset.path), page + ' must load the retired-banner replacement');
    assert.equal(html.includes('src="/assets/pwa-install.js"'), false);
  }
});

test('a duplicate precache entry is caught by the same parser (negative control)', () => {
  const fixture = "const STATIC_ASSETS = [\n  '/a.js',\n  // '/a.js' commented out is fine\n  '/b.js',\n  '/a.js',\n];";
  const urls = [.../const STATIC_ASSETS = \[([\s\S]*?)\];/.exec(fixture)[1].replace(/\/\/[^\n]*/g, '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(urls.filter((u, i) => urls.indexOf(u) !== i), ['/a.js']);
});

test('the leaderboard embed paints with its own palette, never host tokens', () => {
  const widget = fs.readFileSync(path.join(ROOT, 'api', 'leaderboard', 'v1', 'widget.js'), 'utf8');
  assert.equal(/var\(--/.test(widget), false, 'widget CSS must not read host custom properties over its fixed #0a0a0a ground');
});

test('repeat shell builds preserve manifest bytes and mtime while changed inputs still regenerate', async () => {
  const { spawnSync } = await import('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vss-shell-repeat-'));
  const builder = path.join(ROOT, 'scripts/build-shell-assets.mjs');
  try {
    const manifest = JSON.parse(before);
    for (const file of new Set(Object.values(manifest.assets).map(asset => asset.source))) {
      const target = path.join(dir, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(ROOT, file), target);
    }
    for (const file of ['config/route-consolidation.json', 'scripts/build-ambient-bundle.mjs', 'sw.js']) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, file), path.join(dir, file));
    }
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html><head><title>Shell repeat fixture</title></head><body><script src="/assets/supabase-client.js"></script></body></html>');
    const build = (args = [], status = 0) => {
      const result = spawnSync(process.execPath, [builder, ...args], { cwd: dir, encoding: 'utf8', timeout: 30000, windowsHide: true });
      assert.equal(result.error, undefined);
      assert.equal(result.status, status, result.stderr);
    };
    build();
    const output = path.join(dir, 'assets/shell-manifest.json');
    const initial = JSON.parse(fs.readFileSync(output, 'utf8'));
    initial.generatedAt = '2000-01-01T00:00:00.000Z';
    // Preserve existing formatting too; timestamps may legitimately predate a repeat.
    fs.writeFileSync(output, JSON.stringify(initial, null, 4) + '\n');
    fs.utimesSync(output, new Date('2000-01-01T00:00:00Z'), new Date('2000-01-01T00:00:00Z'));
    const bytes = fs.readFileSync(output), mtime = fs.statSync(output, { bigint: true }).mtimeNs;
    build();
    assert.deepEqual(fs.readFileSync(output), bytes, 'unchanged payload preserves every existing manifest byte');
    assert.equal(fs.statSync(output, { bigint: true }).mtimeNs, mtime, 'unchanged payload does not rewrite the file');
    build(['--check']);
    fs.appendFileSync(path.join(dir, 'assets/supabase-client.js'), '\n// changed shell input fixture\n');
    build(['--check'], 1);
    const changedAfter = Date.now();
    build();
    const regenerated = JSON.parse(fs.readFileSync(output, 'utf8'));
    assert.notEqual(regenerated.version, initial.version);
    assert.notEqual(regenerated.assets.supabaseClient.hash, initial.assets.supabaseClient.hash);
    assert.notEqual(regenerated.assets.supabaseClient.path, initial.assets.supabaseClient.path);
    assert.ok(Date.parse(regenerated.generatedAt) >= changedAfter, 'actual input change receives a fresh generation timestamp');
    build(['--check']);
    fs.utimesSync(output, new Date('2001-01-01T00:00:00Z'), new Date('2001-01-01T00:00:00Z'));
    const changedBytes = fs.readFileSync(output), changedMtime = fs.statSync(output, { bigint: true }).mtimeNs;
    build();
    assert.deepEqual(fs.readFileSync(output), changedBytes);
    assert.equal(fs.statSync(output, { bigint: true }).mtimeNs, changedMtime);
    const corrupt = JSON.parse(changedBytes);
    corrupt.assets.supabaseClient.hash = '0000000000';
    fs.writeFileSync(output, JSON.stringify(corrupt));
    build(['--check'], 1);
    build();
    assert.deepEqual(JSON.parse(fs.readFileSync(output, 'utf8')).assets, regenerated.assets, 'non-timestamp corruption is repaired');
    build(['--check']);
    for (const invalidStamp of [undefined, 'not-a-date', '2000-01-01']) {
      const malformed = JSON.parse(fs.readFileSync(output, 'utf8'));
      if (invalidStamp === undefined) delete malformed.generatedAt;
      else malformed.generatedAt = invalidStamp;
      fs.writeFileSync(output, JSON.stringify(malformed));
      const repairAfter = Date.now();
      build();
      const repaired = JSON.parse(fs.readFileSync(output, 'utf8'));
      assert.equal(new Date(repaired.generatedAt).toISOString(), repaired.generatedAt);
      assert.ok(Date.parse(repaired.generatedAt) >= repairAfter, 'missing/invalid/noncanonical timestamp is repaired freshly');
      build(['--check']);
      fs.utimesSync(output, new Date('2002-01-01T00:00:00Z'), new Date('2002-01-01T00:00:00Z'));
      const repairedBytes = fs.readFileSync(output), repairedMtime = fs.statSync(output, { bigint: true }).mtimeNs;
      build();
      assert.deepEqual(fs.readFileSync(output), repairedBytes, 'repaired manifest remains byte-stable');
      assert.equal(fs.statSync(output, { bigint: true }).mtimeNs, repairedMtime);
    }
  } finally {
    assert.equal(path.dirname(path.resolve(dir)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(dir).startsWith('vss-shell-repeat-'));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
