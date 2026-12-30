import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isServed } from '../scripts/lib/served-surface.mjs';
import { heartbeatSnapshot } from '../scripts/generate-heartbeat.mjs';
import { publicRepoName } from '../scripts/build-studio-timeline.mjs';
import { canonicalDestinations } from '../scripts/probe-canonical-destinations.mjs';
import { buildManifest as statusProof } from '../scripts/build-status-proof.mjs';
import { buildManifest as discovery } from '../scripts/build-agents-json.mjs';
import { derivePublicSnapshot, completeUtcWindows } from '../scripts/lib/cloudflare-analytics.mjs';
import { planPortfolio } from '../scripts/build-hero-portfolio.mjs';
import { PROJECTS } from '../studio-hub/src/data/studioRegistry.js';

const stamp = new Date('2026-12-29T12:00:00.000Z');
const entries = ['scriptorium', 'scriptorium-other'].map((slug) => ({
  id: slug, slug, name: slug.toUpperCase(), githubRepo: 'Example/' + slug, vaultStatus: 'sparked',
  status: 'SPARKED', liveUrl: 'https://' + slug + '.vaultsparkstudios.com/', audience: 'public-live',
}));
const [withdrawn, visible] = entries;
const state = { publicSafe: true, generatedBy: 'scripts/build-public-ecosystem.mjs', projects: entries };
test('only the public IGNIS page is packaged, never the internal output tree', () => {
  const manifest = JSON.parse(readFileSync(new URL('../config/served-surface.json', import.meta.url), 'utf8'));
  assert.equal(isServed('ignis/index.html', manifest), true);
  assert.equal(isServed('ignis/output/portfolio-adoption-tiers.json', manifest), false);
  assert.equal(isServed('./ignis\\output\\ecosystem-state.json', manifest), false);
});
test('project structured data only links to visible project pages', () => {
  const html = readFileSync(new URL('../projects/index.html', import.meta.url), 'utf8');
  const collections = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, raw]) => JSON.parse(raw)).filter(schema => schema['@type'] === 'CollectionPage');
  assert.equal(collections.length, 1);
  const links = collections[0].hasPart;
  assert.ok(links.some(item => new URL(item.url).pathname === '/projects/veilos/'));
  assert.ok(!JSON.stringify(links).toLowerCase().includes(withdrawn.slug));
});
test('the served website registry omits the withdrawn project', () => {
  assert.ok(PROJECTS.length);
  assert.equal(PROJECTS.some(p => p.id.toLowerCase() === withdrawn.slug), false);
});
test('a stale live listing cannot return via activity, discovery or navigation', () => {
  const events = entries.map(p => ({ slug: p.slug, ts: stamp.toISOString() }));
  const snapshot = heartbeatSnapshot(entries, events, stamp.getTime());
  assert.deepEqual(snapshot.projects.map(p => [p.slug, p.pulses7d]), [[visible.slug, 1]]);
  assert.deepEqual(canonicalDestinations(state).map(p => p.slug), [visible.slug]);
  assert.deepEqual(discovery(state).projects.map(p => p.slug), [visible.slug]);
  assert.deepEqual(planPortfolio(entries).tiles.map(p => p.id), [visible.id]);
  assert.equal(publicRepoName(withdrawn.githubRepo, entries, entries), null);
  assert.equal(publicRepoName(visible.githubRepo, entries, entries), visible.name);
});
test('status proof does not republish a stale destination receipt', () => {
  assert.throws(() => statusProof(stamp.getTime(), key => key === 'canonical-destination-reachability'
    ? { results: [{ slug: withdrawn.slug, destination: withdrawn.liveUrl }] } : null), /withdrawn/);
});
test('a previously public host does not enter aggregates, measurements or unmapped hosts', () => {
  const hosts = entries.map(p => ({ host: new URL(p.liveUrl).hostname, name: p.name,
    projectSlug: p.slug, environment: 'production', public: true }));
  const rumRows = hosts.map(({host}, i) => ({ requestHost: host, bot: 0, date: '2026-12-28', count: 10 + i, visits: 1 }));
  for (const mapping of [hosts, hosts.slice(1)]) {
    const snapshot = derivePublicSnapshot({ collectedAt: stamp.toISOString(), windows: completeUtcWindows(stamp),
      config: { hosts: mapping, zones: [] }, rumRows, zoneRows: [] });
    assert.deepEqual(snapshot.projects.map(p => p.slug), [visible.slug]);
    assert.deepEqual(snapshot.coverage.unmappedHosts30, []);
    assert.equal(snapshot.ecosystem.thirty.audience.human.pageLoads.estimate, 11);
  }
});
