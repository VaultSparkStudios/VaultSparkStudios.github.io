// S462 · CANON-042. Compare an independent inventory to links from each rendered layout.
// Pure and dependency-free so recipients can run this in their own build.

// Normalize a link to its comparable destination key. Accepts a string href or an
// object { href | path | url | to }. Strips origin, query, hash, trailing slash; lowercases.
export function linkKey(link) {
  if (link == null) return '';
  const raw = typeof link === 'string'
    ? link
    : (link.href ?? link.path ?? link.url ?? link.to ?? '');
  let s = String(raw).trim();
  if (!s) return '';
  // Drop protocol+host if absolute.
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, '');
  // Drop query + hash.
  s = s.replace(/[?#].*$/, '');
  // Collapse trailing slash (but keep root "/").
  if (s.length > 1) s = s.replace(/\/+$/, '');
  if (s === '') s = '/';
  return s.toLowerCase();
}

// linkKey above remains available for old reports. Gate comparisons must preserve
// route case, fragments, query tabs and foreign hosts. Require root-relative or
// absolute links so the same footer works when mounted on deep pages.
export function verifyFooterCompleteness(input = {}) {
  const errors = [];
  const m = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const issue = msg => { if (!errors.includes(msg)) errors.push(msg); };
  let origin = 'https://footer.invalid';
  if (m.siteOrigin !== undefined) {
    try {
      if (typeof m.siteOrigin !== 'string' || !/^https?:\/\/[^\s\\/?#@]+\/?$/i.test(m.siteOrigin)) throw Error();
      const u = new URL(m.siteOrigin);
      if (u.pathname !== '/' || u.search || u.hash || u.username || u.password ||
          !/^https?:$/.test(u.protocol)) throw Error();
      origin = u.origin;
    } catch { issue('siteOrigin must be an HTTP(S) origin'); }
  }
  function key(link, field, local = false) {
    const href = typeof link === 'string' ? link : link?.href ?? link?.path ?? link?.url ?? link?.to;
    const invalid = () => { issue(field + ' contains a missing, inaccessible or invalid destination'); return ''; };
    if (typeof href !== 'string' || !href.trim() || link?.hidden === true || link?.disabled === true ||
        link?.visible === false || link?.broken === true || link?.private === true) return invalid();
    const raw = href.trim();
    if (/^(mailto|tel):[^\s]+$/i.test(raw) && !local) return raw;
    if (!/^(?:\/(?!\/)|https?:\/\/)/i.test(raw) || /[\\\u0000-\u001f]/.test(raw)) return invalid();
    try {
      const u = new URL(raw, origin);
      if (u.username || u.password || (local && u.origin !== origin)) return invalid();
      const pathname = u.pathname.replace(/\/+$/, '') || '/';
      return (u.origin === origin ? '' : u.origin) + pathname + u.search + u.hash;
    } catch { return invalid(); }
  }
  function keys(links, field, local = false) {
    if (!Array.isArray(links)) { issue(field + ' must be an array'); return []; }
    return [...new Set(links.map(l => key(l, field, local)).filter(Boolean))];
  }
  const header = keys(m.headerLinks, 'headerLinks');
  const footer = keys(m.footerLinks, 'footerLinks');
  // A missing route inventory can coexist with measurable header omissions.
  // An invalid origin or a malformed list cannot prove a count, even zero.
  const headerComparisonValid = errors.length === 0;
  const footerOnly = [...new Set([...keys(m.footerOnly ?? [], 'footerOnly'), ...keys(m.legalPages ?? [], 'legalPages')])];
  const pages = keys(m.publicPages, 'publicPages', true);
  if (!pages.length) issue('publicPages requires an independent nonempty inventory of public routes');
  const direct = new Set(footer);
  const inventory = new Set(pages);
  const collections = new Map();
  for (const page of Array.isArray(m.publicPages) ? m.publicPages : []) {
    if (typeof page !== 'object' || !page || !Object.hasOwn(page, 'index')) continue;
    const route = key(page, 'publicPages', true);
    const parent = key(page.index, 'publicPages.index', true);
    if (!parent || !inventory.has(parent) || route === parent || collections.has(route)) {
      issue('collection records need exactly one distinct public index');
    } else collections.set(route, parent);
  }
  const covered = new Set(footer);
  const indexes = m.resourceIndexes ?? [];
  if (!Array.isArray(indexes)) issue('resourceIndexes must be an array');
  else for (const index of indexes) {
    const href = key(index, 'resourceIndexes', true);
    const records = keys(index?.linkedPages, 'linkedPages', true);
    if (!href || !direct.has(href) || !inventory.has(href) || !records.length) {
      issue('each resource index must be public, linked directly in the footer and contain linked pages');
      continue;
    }
    for (const record of records) {
      if (!inventory.has(record)) issue('resource index links outside publicPages');
      else if (collections.get(record) === href) covered.add(record);
    }
  }
  const missingHeader = header.filter(k => !direct.has(k));
  const missingFooterOnly = footerOnly.filter(k => !direct.has(k));
  const missingPages = pages.filter(k => !covered.has(k));
  const missing = [...new Set([...missingHeader, ...missingFooterOnly, ...missingPages])];
  const required = new Set([...header, ...footerOnly, ...pages]);
  const ok = !errors.length && !missing.length;
  return {
    ok, errors, headerComparisonValid, missingFromFooter: missing, missingHeaderLinks: missingHeader,
    missingFooterOnlyLinks: missingFooterOnly, missingPublicPages: missingPages,
    headerCount: header.length, footerCount: footer.length, publicPageCount: pages.length,
    indexedPageCount: pages.filter(p => covered.has(p) && !direct.has(p)).length,
    requiredCount: required.size,
    detail: ok
      ? `footer inventory covers ${pages.length} public pages and all ${header.length} header destinations`
      : [...errors, ...(missing.length ? [`footer missing ${missing.length} destination(s) including ${missing.slice(0,8).join(', ')}`] : [])].join('. '),
  };
}

export default { verifyFooterCompleteness, linkKey };
