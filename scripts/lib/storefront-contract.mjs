/**
 * storefront-contract.mjs — what Studio Ops says this site may show.
 *
 * config/storefront-contract.json is a committed copy of the public part of the Studio Ops
 * storefront contract, because CI never checks Studio Ops out. Status and visibility come from
 * it. config/storefront-exceptions.json records each difference that is waiting for the Studio
 * Owner, so an open question is printed on every check instead of being forgotten.
 */
import fs from 'node:fs';
import path from 'node:path';

export const CONTRACT_PATH = 'config/storefront-contract.json';
export const EXCEPTIONS_PATH = 'config/storefront-exceptions.json';

// A publication withdrawal takes precedence over older registry copies, including
// their display names and links. Match identities and destinations, never prose.
function excludedIdentity(value) {
  if (typeof value !== 'string') return false;
  const ref = value.trim();
  return /^(?:the[\s_-]+|project-)?scriptorium$/i.test(ref)
    || /^(?:(?:https?:)?\/\/)?scriptorium\.vaultsparkstudios\.com(?::\d+)?(?:[/?#]|$)/i.test(ref)
    || /^(?:(?:https?:)?\/\/(?:www\.)?vaultsparkstudios\.com\/|\/?)projects\/(?:the-)?scriptorium(?:[/?#]|$)/i.test(ref);
}

const IDENTITY_FIELDS = ['id', 'slug', 'projectSlug', 'name', 'label', 'path', 'href', 'url', 'host', 'liveUrl', 'deployedUrl', 'runtimeUrl', 'destination'];
export function isExcludedProject(value) {
  if (!value || typeof value !== 'object') return excludedIdentity(value);
  return IDENTITY_FIELDS.some((field) => excludedIdentity(value[field]));
}

/** Website catalog ids that differ from the registry slug. */
export const SLUG_BY_ID = Object.freeze({ 'football-gm': 'franchise-architect-football', statsforge: 'statvault' });

/** The site has three statuses. Both development labels read as FORGE. */
export const SITE_STATUS = Object.freeze({ live: 'SPARKED', 'launching-next': 'FORGE', 'in-development': 'FORGE', vaulted: 'VAULTED' });

export const slugFor = (id) => SLUG_BY_ID[id] || id;

/** Project profile folders that are named differently from the registry slug. */
export const PROFILE_DIR = Object.freeze({ 'living-protocol': 'the-living-protocol' });
export const profileDirFor = (id) => PROFILE_DIR[id] || id;

/** Keep only the fields the site needs. The count of hidden projects is not public. */
export function publicContract(storefront) {
  if (storefront?._schema !== 'storefront/1' || !Array.isArray(storefront.projects) || !storefront.projects.length || !Array.isArray(storefront.hero)) {
    throw new Error('storefront contract is missing or has an unknown shape');
  }
  const projects = storefront.projects.filter((p) => !isExcludedProject(p));
  if (!projects.length) throw new Error('storefront contract has no public projects');
  return {
    schema: storefront._schema,
    sourceGeneratedAt: storefront.generatedAt,
    hero: storefront.hero.filter((slug) => !isExcludedProject(slug)),
    projects: projects.map(({ slug, label, section, linkable }) => {
      if (!slug || !SITE_STATUS[label]) throw new Error(`storefront contract has an unknown label for ${slug || 'an unnamed project'}: ${label}`);
      return { slug, label, section, linkable: linkable === true };
    }),
  };
}

export function loadContract(root = process.cwd()) {
  const read = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
  const contract = read(CONTRACT_PATH);
  return {
    contract,
    exceptions: read(EXCEPTIONS_PATH),
    bySlug: new Map(contract.projects.map((p) => [p.slug, p])),
  };
}

/** How one registry project may appear: null when it must not be listed. */
export function storefrontEntry(id, { bySlug, exceptions }) {
  const slug = slugFor(id);
  if (isExcludedProject(slug) || exceptions.representedBy?.[slug]) return null;
  const row = bySlug.get(slug);
  if (row) return { status: SITE_STATUS[row.label], linkable: row.linkable };
  const held = exceptions.open.some((e) => e.kind === 'shown-but-internal' && e.slug === slug);
  return held ? { status: null, linkable: false } : null;
}

/** Every difference between a website catalog and the contract. */
export function compareCatalog({ catalog, contract, exceptions }) {
  const want = new Map(contract.projects.map((p) => [p.slug, p]));
  const shown = new Set();
  const drift = [];
  if (contract.projects.some(isExcludedProject) || contract.hero.some(isExcludedProject)) {
    drift.push({ kind: 'excluded', slug: '(contract)', detail: 'the committed storefront includes a withdrawn project' });
  }
  for (const item of catalog) {
    const slug = slugFor(item.id);
    shown.add(slug);
    if (isExcludedProject(item)) {
      drift.push({ kind: 'excluded', slug, detail: 'a withdrawn project remains in the public catalog' });
      continue;
    }
    const row = want.get(slug);
    if (!row) drift.push({ kind: 'shown-but-internal', slug, detail: `${item.name} is listed, but the contract keeps it internal` });
    else if (item.status !== SITE_STATUS[row.label]) drift.push({ kind: 'label', slug, detail: `${item.name} reads ${item.status}; the contract says ${row.label}` });
  }
  for (const { slug, label } of contract.projects) {
    if (shown.has(slug)) continue;
    const stand = exceptions.representedBy?.[slug];
    if (stand && shown.has(stand)) continue;
    drift.push({ kind: 'missing', slug, detail: `public in the contract (${label}) but not listed` });
  }
  const hero = catalog.filter((i) => Number.isInteger(i.spotlight)).sort((a, b) => a.spotlight - b.spotlight).map((i) => slugFor(i.id));
  if (hero.join() !== contract.hero.join()) drift.push({ kind: 'hero-order', slug: '(homepage)', detail: `site: ${hero.join(', ') || 'none'} · contract: ${contract.hero.join(', ')}` });

  const key = (d) => `${d.kind}:${d.slug}`;
  const open = new Map(exceptions.open.filter((e) => e.kind !== 'excluded').map((e) => [key(e), e]));
  const found = new Set(drift.map(key));
  return {
    unexpected: drift.filter((d) => !open.has(key(d))),
    waiting: drift.filter((d) => open.has(key(d))).map((d) => ({ ...d, ...open.get(key(d)) })),
    settled: exceptions.open.filter((e) => !found.has(key(e))),
  };
}
