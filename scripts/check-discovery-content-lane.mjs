#!/usr/bin/env node
// @verification-scope deploy — validates a selected promotion lane and served origin.
import fs from 'node:fs';
import path from 'node:path';
import { isDiscoveryPath, sha256, validateDiscoveryBundle } from './lib/discovery-content.mjs';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const arg = (name, fallback = '') => { const at = args.indexOf(name); return at >= 0 && args[at + 1] ? args[at + 1] : fallback; };
// --paths-file <file>: large releases exceed the Windows ~32K command-line limit (S368).
const pathsFile = arg('--paths-file');
const selected = (pathsFile ? fs.readFileSync(pathsFile, 'utf8') : arg('--paths')).split(/[\s,]+/).filter(isDiscoveryPath).sort();

const CORPUS_ALIASES = ['llms-full.txt', '.well-known/llms-full.txt'];

export async function verifyServed(origin, paths, leaves) {
  const expected = { 'agents.json': /(?:application|text)\/json/i, 'sitemap.xml': /xml/i };
  const candidateDigests = new Map(leaves.map(({ path, sha256 }) => [path, sha256]));
  const results = [];
  for (const rel of paths) {
    const url = new URL(`/${rel}`, origin);
    url.searchParams.set('discovery-lane-verify', Date.now());
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000) });
    const body = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get('content-type') || '';
    const sameBytes = !CORPUS_ALIASES.includes(rel) || sha256(body) === candidateDigests.get(rel);
    const ok = response.ok && (expected[rel] || /text\/plain/i).test(contentType) && body.length > 20 && sameBytes;
    results.push({ path: rel, status: response.status, contentType, bytes: body.length, ok });
  }
  return { ok: results.every((entry) => entry.ok), results };
}

async function main() {
  if (args.includes('--self-test')) {
    const index = '# Studio\nhttps://vaultsparkstudios.com/api/citation.json';
    const corpus = `${index}\n\n# Public project notes`;
    const fixture = {
      '.well-known/llms.txt': index,
      '.well-known/llms-full.txt': corpus,
      'llms-full.txt': corpus,
      'agents.json': JSON.stringify({ discovery: { sitemap: 'https://vaultsparkstudios.com/sitemap.xml', llmsTxt: 'https://vaultsparkstudios.com/.well-known/llms.txt', llmsFull: 'https://vaultsparkstudios.com/.well-known/llms-full.txt' } }),
      'robots.txt': 'Allow: /.well-known/llms.txt\nSitemap: https://vaultsparkstudios.com/sitemap.xml',
      'sitemap.xml': '<?xml version="1.0"?><urlset><url><loc>https://vaultsparkstudios.com/</loc></url></urlset>',
    };
    const good = validateDiscoveryBundle((rel) => fixture[rel]);
    const bad = validateDiscoveryBundle((rel) => rel === 'agents.json' ? '{' : fixture[rel]);
    const split = validateDiscoveryBundle((rel) => rel === 'llms-full.txt' ? index : fixture[rel]);
    const testing = validateDiscoveryBundle((rel) => CORPUS_ALIASES.includes(rel) ? `${corpus}\nhttps://staging.voidfall-companion.pages.dev` : fixture[rel]);
    if (!good.ok || bad.ok || split.ok || testing.ok || !/^[a-f0-9]{64}$/.test(good.manifestRoot)) throw new Error('discovery mutation self-test failed');
    console.log('check-discovery-content-lane: self-test passed (coherent, malformed, mismatched aliases, testing origin)');
    return;
  }
  const local = validateDiscoveryBundle((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  const selectedAliases = CORPUS_ALIASES.filter((rel) => selected.includes(rel));
  if (selectedAliases.length === 1) throw new Error('select both public full corpus aliases for promotion');
  let served = null;
  const origin = arg('--origin');
  if (origin && selected.length) served = await verifyServed(origin, selected, local.leaves);
  const result = {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    selected,
    discoverySelected: selected.length > 0,
    bundle: { manifestRoot: local.manifestRoot, leaves: local.leaves, urlCount: local.urlCount },
    localVerdict: local.ok ? 'coherent' : 'failed',
    servedVerdict: served ? (served.ok ? 'verified' : 'failed') : 'not-requested',
    served,
    publicSafe: true,
  };
  const output = arg('--json-out');
  if (output) { fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true }); fs.writeFileSync(path.resolve(output), `${JSON.stringify(result, null, 2)}\n`); }
  if (!local.ok || served && !served.ok) {
    for (const finding of local.findings) console.error(`  ✗ ${finding}`);
    for (const entry of served?.results || []) if (!entry.ok) console.error(`  ✗ ${entry.path}: HTTP ${entry.status}, content-type ${entry.contentType || '(missing)'}`);
    process.exit(1);
  }
  console.log(`check-discovery-content-lane: ${selected.length ? `${selected.length} selected` : 'no-op'} · bundle ${local.manifestRoot.slice(0, 12)} · ${local.urlCount} sitemap URLs${served ? ' · served verified' : ''}`);
}

main().catch((error) => { console.error(`check-discovery-content-lane: ${error.message}`); process.exit(1); });
