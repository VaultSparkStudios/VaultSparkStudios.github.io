#!/usr/bin/env node
/**
 * check-storefront-contract.mjs — the public project list must match the Studio Ops contract.
 *
 *   node scripts/check-storefront-contract.mjs              compare the catalog with the committed copy
 *   node scripts/check-storefront-contract.mjs --sync       refresh the committed copy from Studio Ops
 *   node scripts/check-storefront-contract.mjs --self-test
 *
 * Exit 1 on a difference that config/storefront-exceptions.json does not record, or on a recorded
 * one that no longer exists. Where the Studio Ops checkout is present, a stale copy also fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { CONTRACT_PATH, compareCatalog, isExcludedProject, loadContract, profileDirFor, publicContract, storefrontEntry } from './lib/storefront-contract.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.resolve(ROOT, '..', 'vaultspark-studio-ops', 'portfolio', 'compiled', 'WEBSITE_FEED.json');
const readSource = () => (fs.existsSync(SOURCE) ? publicContract(JSON.parse(fs.readFileSync(SOURCE, 'utf8')).storefront) : null);
const rules = ({ hero, projects }) => ({ hero, projects });

/** A paused project's page must give its IGNIS panel that status: with none, the panel says "in the forge". */
const panelSaysPaused = (html) => {
  const panel = html.match(/<div class="ignis-project-block"[^>]*>/);
  return !panel || / data-status="vaulted"/.test(panel[0]);
};
const pausedPagesSayingForge = (catalog) => catalog
  .filter((p) => p.status === 'VAULTED')
  .map((p) => `${p.type === 'game' ? 'games' : 'projects'}/${profileDirFor(p.id)}/index.html`)
  .filter((page) => fs.existsSync(path.join(ROOT, page)) && !panelSaysPaused(fs.readFileSync(path.join(ROOT, page), 'utf8')));

function selfTest() {
  const withdrawn = { slug: 'scriptorium', label: 'live', section: 'catalog', linkable: true };
  const contract = publicContract({
    _schema: 'storefront/1', generatedAt: 'x', hiddenCount: 9, hero: [withdrawn.slug, 'a'],
    projects: [
      withdrawn,
      { slug: 'a', label: 'live', section: 'catalog', linkable: true, heroRank: 1 },
      { slug: 'b', label: 'vaulted', section: 'archive', linkable: false, heroRank: null },
      { slug: 'b-old', label: 'vaulted', section: 'archive', linkable: false, heroRank: null },
    ],
  });
  const exceptions = { representedBy: { 'b-old': 'b' }, open: [{ kind: 'shown-but-internal', slug: 'c', question: 'q' }] };
  const good = [{ id: 'a', name: 'A', status: 'SPARKED', spotlight: 0 }, { id: 'b', name: 'B', status: 'VAULTED' }, { id: 'c', name: 'C', status: 'FORGE' }];
  const run = (catalog) => compareCatalog({ catalog, contract, exceptions });
  const bySlug = new Map(contract.projects.map((p) => [p.slug, p]));
  const staleContract = { ...contract, projects: [...contract.projects, withdrawn] };
  const staleBySlug = new Map(staleContract.projects.map((p) => [p.slug, p]));
  const kinds = (r) => r.unexpected.map((d) => d.kind).join();
  const throws = (fn) => { try { fn(); return false; } catch { return true; } };
  const cases = [
    ['the hidden count is not copied', !JSON.stringify(contract).includes('hidden')],
    ['sync omits withdrawn projects from the hero and catalog', !JSON.stringify(contract).includes(withdrawn.slug)],
    ['a stale contract cannot restore an entry', storefrontEntry(withdrawn.slug, { bySlug: staleBySlug, exceptions }) === null],
    ['the committed contract may not reintroduce a withdrawn project', kinds(compareCatalog({ catalog: good, contract: staleContract, exceptions })).includes('excluded')],
    ['a withdrawn project in the public feed fails', kinds(run([...good, { id: withdrawn.slug, status: 'SPARKED' }])) === 'excluded'],
    ['old names and destinations match', [{ name: 'The Scriptorium' }, { projectSlug: 'Scriptorium' }, { host: 'scriptorium.vaultsparkstudios.com' }, '/projects/scriptorium/?view=old'].every(isExcludedProject)],
    ['unrelated names and hosts remain available', !['scriptorium-other', 'outscriptorium', 'scriptorium.vaultsparkstudios.com.example.com', '/projects/scriptorium-other/'].some(isExcludedProject)],
    ['a matching catalog passes', run(good).unexpected.length === 0 && run(good).settled.length === 0],
    ['a recorded question is still reported', run(good).waiting.length === 1],
    ['a wrong status fails', kinds(run(good.map((p) => (p.id === 'b' ? { ...p, status: 'FORGE' } : p)))) === 'label'],
    ['an unrecorded internal project fails', kinds(run([...good, { id: 'd', name: 'D', status: 'FORGE' }])) === 'shown-but-internal'],
    ['a missing public project fails', kinds(run(good.filter((p) => p.id !== 'b'))).startsWith('missing')],
    ['a different homepage order fails', kinds(run(good.map((p) => ({ ...p, spotlight: undefined })))) === 'hero-order'],
    ['a settled question must be removed', run(good.slice(0, 2)).settled.length === 1],
    ['an internal project gets no entry', storefrontEntry('d', { bySlug, exceptions }) === null],
    ['a represented project gets no second entry', storefrontEntry('b-old', { bySlug, exceptions }) === null],
    ['status comes from the contract', storefrontEntry('b', { bySlug, exceptions }).status === 'VAULTED'],
    ['an empty contract is refused', throws(() => publicContract({ _schema: 'storefront/1', hero: [], projects: [] }))],
    ['a paused page with no panel status fails', !panelSaysPaused('<div class="ignis-project-block" data-project="B"></div>')],
    ['a paused page with its panel status passes', panelSaysPaused('<div class="ignis-project-block" data-project="B" data-status="vaulted"></div>')],
    ['an unknown label is refused', throws(() => publicContract({ _schema: 'storefront/1', hero: [], projects: [{ slug: 'a', label: 'beta' }] }))],
  ];
  const failed = cases.filter(([, ok]) => !ok);
  for (const [name] of failed) console.error(`  ✗ ${name}`);
  console.log(`check-storefront-contract --self-test: ${cases.length - failed.length}/${cases.length} passed`);
  return failed.length ? 1 : 0;
}

function sync() {
  const next = readSource();
  if (!next) { console.error('check-storefront-contract --sync: the Studio Ops checkout is not available'); return 1; }
  fs.writeFileSync(path.join(ROOT, CONTRACT_PATH), `${JSON.stringify(next, null, 2)}\n`);
  console.log(`check-storefront-contract --sync: ${next.projects.length} public projects, source ${next.sourceGeneratedAt}`);
  return 0;
}

function check() {
  const { contract, exceptions } = loadContract(ROOT);
  const { catalog } = JSON.parse(fs.readFileSync(path.join(ROOT, 'api', 'public-intelligence.json'), 'utf8'));
  const { unexpected, waiting, settled } = compareCatalog({ catalog, contract, exceptions });
  for (const w of waiting) console.log(`  waiting since ${w.since} · ${w.slug}: ${w.question}`);
  for (const d of unexpected) console.error(`  ✗ [${d.kind}] ${d.slug}: ${d.detail}`);
  for (const s of settled) console.error(`  ✗ [settled] ${s.slug}: this question no longer applies — remove it from config/storefront-exceptions.json`);
  const panels = pausedPagesSayingForge(catalog);
  for (const page of panels) console.error(`  ✗ [panel] ${page}: the IGNIS panel does not say the project is in the Vault — run: node scripts/propagate-ignis-blocks.mjs`);
  const source = readSource();
  const stale = source && !isDeepStrictEqual(rules(source), rules(contract));
  if (stale) console.error('  ✗ the committed copy differs from Studio Ops — run: node scripts/check-storefront-contract.mjs --sync');
  const bad = unexpected.length + settled.length + panels.length + (stale ? 1 : 0);
  console.log(`check-storefront-contract: ${bad ? `${bad} problem(s)` : 'aligned'} · ${catalog.length} listed · ${waiting.length} waiting for the Studio Owner · Studio Ops ${source ? 'compared' : 'not available here'}`);
  return bad ? 1 : 0;
}

const args = process.argv.slice(2);
process.exitCode = args.includes('--self-test') ? selfTest() : args.includes('--sync') ? sync() : check();
