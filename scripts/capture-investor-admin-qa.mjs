// Local fictional admin presentation only. No real identity, grant or provider calls.
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, ORIGIN, launchBrowser, openFixture} from '../tests/fixtures/browser-harness.mjs';
import {beginVisualCapture, createVisualCaptureDirectory, writeVisualCapture, sealVisualCapture} from './lib/visual-capture-provenance.mjs';

if (process.argv.includes('--help')) {
  console.log('Usage: node scripts/capture-investor-admin-qa.mjs [--smoke]');
  process.exit(0);
}
const testSource = fs.readFileSync(path.join(ROOT, 'tests/investor-access.unit.spec.mjs'), 'utf8');
const init = new Function('return (' + testSource.slice(testSource.indexOf('function init('), testSource.indexOf('\nasync function fixture(')) + ')')();
const shell = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/shell-manifest.json'), 'utf8'));
const files = [...new Set(['scripts/capture-investor-admin-qa.mjs', 'scripts/lib/visual-capture-provenance.mjs', 'tests/fixtures/browser-harness.mjs', 'tests/investor-access.unit.spec.mjs', 'package-lock.json', 'investor-portal/admin/index.html', 'assets/investor-admin.js', 'assets/investor-auth.js', 'assets/investor-ui.js', 'assets/investor-experience.js', 'assets/investor-theme.css', 'assets/style.css', 'assets/shell-manifest.json', ...Object.values(shell.assets).map(x => x.path)])];
const provenance = beginVisualCapture(ROOT, files, 'scripts/capture-investor-admin-qa.mjs (local fictional admin fixture)');
const directory = createVisualCaptureDirectory(ROOT, path.join(ROOT, '.cache/investor-admin-qa'), provenance);
const smoke = process.argv.includes('--smoke');
const themes = smoke ? ['light'] : ['dark', 'light', 'ambient', 'warm', 'cool', 'lava', 'high-contrast'];
const route = '/investor-portal/admin/';
const browser = await launchBrowser();
const captures = [], failures = [];
try {
  for (const width of smoke ? [390] : [1366, 390]) for (const theme of themes) for (const mode of ['admin-preview', 'denied']) {
    const f = await openFixture(browser, {
      pages: {[route]: fs.readFileSync(path.join(ROOT, 'investor-portal/admin/index.html'), 'utf8')},
      contextOptions: {viewport: {width, height: 900}, serviceWorkers: 'block', reducedMotion: 'reduce'},
      initScripts: [{fn: init, arg: {role: 'investor', insertMode: 'error', receipt: false}}, {
        arg: {theme, mode}, fn: ({theme, mode}) => {
          localStorage.setItem('vs_theme', theme);
          const originalFrom = window.VSSupabase.from;
          window.VSSupabase.from = table => {
            const q = originalFrom(table);
            if (table === 'vault_members') q.single = q.maybeSingle = async () => ({data: {username_lower: mode === 'admin-preview' ? 'vaultspark' : 'fixture'}, error: null});
            for (const key of ['insert', 'update', 'delete', 'upsert']) q[key] = () => {throw Error('Fixture forbids mutations');};
            return q;
          };
          const originalRpc = window.VSSupabase.rpc;
          const reads = new Set(['is_vault_admin', 'get_my_investor_profile', 'admin_get_all_investors', 'admin_get_investor_activity', 'admin_get_investor_messages', 'get_investor_message_count']);
          window.VSSupabase.rpc = async (name, args) => {
            if (!reads.has(name)) throw Error('Fixture forbids non-read RPC: ' + name);
            return originalRpc(name, args);
          };
        }
      }],
      handlers: [
        {match: u => /\/assets\/(?:supabase-client(?:\.shell-[^/]+)?|identity)\.js$/.test(u.pathname), handle: r => r.fulfill({contentType: 'application/javascript', body: '/* Explicit in-memory fictional fixture. */'})},
        {match: (u, r) => u.origin === ORIGIN && r.method() !== 'GET', handle: r => r.abort('blockedbyclient')},
        {match: u => u.origin === ORIGIN && u.pathname.startsWith('/api/auth/'), handle: r => r.fulfill({status: 401, contentType: 'application/json', body: '{"ok":false,"error":"local_fixture_no_authority"}'})},
        {match: u => u.origin === ORIGIN && u.pathname.startsWith('/api/'), handle: r => r.fulfill({status: 404, body: ''})}
      ]
    });
    try {
      await f.goto(route);
      if (mode === 'admin-preview') await f.page.locator('.inv-tab').first().waitFor({state: 'visible'});
      else await f.page.getByText('Access denied.', {exact: true}).waitFor({state: 'visible'});
      await f.page.waitForTimeout(300);
      await f.page.evaluate(() => {
        const note = document.createElement('aside');
        note.textContent = 'LOCAL FICTIONAL ADMIN PRESENTATION — no real account, authorization or private data';
        note.style.cssText = 'position:relative;z-index:999;background:#10243a;color:white;padding:8px;font:12px/1.4 system-ui';
        document.body.append(note);
      });
      const capture = async state => {
        await f.page.evaluate(() => window.scrollTo(0, 0));
        const file = `investor-admin-${mode}-${state}-${theme}-${width}.png`;
        const sha256 = writeVisualCapture(path.join(directory, file), await f.page.screenshot({fullPage: true}));
        captures.push({route, state, mode, theme, width, viewport: width === 1366 ? 'desktop' : 'mobile', file, sha256, errors: [...f.log.errors], overflow: await f.page.evaluate(() => document.documentElement.scrollWidth > innerWidth)});
      };
      await capture('opening');
      if (mode === 'admin-preview') {
        const tabs = await f.page.locator('.inv-tab').all();
        for (const tab of tabs) {
          const name = await tab.getAttribute('data-tab');
          await tab.click();
          await f.page.locator('#tab-' + name + '.active').waitFor({state: 'visible'});
          await capture('tab-' + name);
        }
      }
      if (await f.page.evaluate(() => window.__inserts.length)) throw Error('Unexpected fixture write');
    } catch (error) {
      failures.push({mode, theme, width, error: error.message});
    } finally { await f.close(); }
  }
} finally { await browser.close(); }
sealVisualCapture(ROOT, directory, provenance, captures, files);
fs.writeFileSync(path.join(directory, 'report.json'), JSON.stringify({scope: 'Local fictional empty-data admin presentation, no authenticated acceptance.', captures, failures}, null, 2));
fs.writeFileSync(path.join(ROOT, '.cache/investor-admin-qa-latest.json'), JSON.stringify({directory, manifest: path.join(directory, 'manifest.json'), report: path.join(directory, 'report.json')}, null, 2));
console.log(JSON.stringify({directory, captures: captures.length, failures, visualErrors: captures.filter(x => x.errors.length || x.overflow)}));
if (failures.length || captures.some(x => x.errors.length || x.overflow)) process.exitCode = 1;
