#!/usr/bin/env node
/**
 * Build the Faith section: the World English Bible Classic as pages and open data.
 *
 * Source: content/scripture/eng-web/, the publisher's own files, unchanged. Each
 * one is checked against the SHA-256 list the publisher signed (signature.txt.asc).
 * Every verse is then read a second time by code that shares nothing with the
 * parser, and every finished page is read back and compared with the source. One
 * different word stops the build.
 *
 * Usage:
 *   node scripts/build-faith.mjs            write pages, data files and scripts
 *   node scripts/build-faith.mjs --check    compare what is committed; writes nothing
 *   node scripts/build-faith.mjs --self-test
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOOKS } from './lib/faith/books.mjs';
import { differences, digest, verseText } from './lib/faith/scripture.mjs';
import { parseUsfm, readPlainly } from './lib/faith/usfm.mjs';
import { buildSite } from './lib/faith/site.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCE = 'content/scripture/eng-web', CLIENT = 'scripts/lib/faith/client';
const SHELL = 'journal/dispatches/index.html';
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

/** File name to SHA-256, from the list inside the publisher's signed message. */
export function signedList(message) {
  const list = new Map([...message.matchAll(/^([0-9a-f]{64}) [ *](\S+)\r?$/gm)].map(m => [m[2], m[1]]));
  if (list.size < BOOKS.length) throw new Error('the signed file list is incomplete');
  return list;
}

export function loadTexts(readBytes, list) {
  let verses = 0;
  const texts = BOOKS.map(book => {
    const name = [...list.keys()].find(n => new RegExp(`^\\d+-${book.code}eng-web\\.usfm$`).test(n));
    if (!name) throw new Error(`${book.name} is not in the signed list`);
    const bytes = readBytes(name);
    if (digest(bytes) !== list.get(name)) throw new Error(`${name} differs from the file the publisher signed`);
    const source = bytes.toString('utf8'), parsed = parseUsfm(source, { book: book.name }).chapters, second = readPlainly(source);
    for (const c of parsed) for (const [v, text] of Object.entries(verseText(c))) {
      const key = `${c.chapter}:${v}`; verses++;
      if (second[key] !== text) throw new Error(`${book.name} ${key}: the two readings differ`);
      delete second[key];
    }
    if (Object.keys(second).length) throw new Error(`${book.name}: verses were missed: ${Object.keys(second).slice(0, 3).join(', ')}`);
    return { book, parsed };
  });
  return { texts, verses };
}

function generate() {
  const list = signedList(read(`${SOURCE}/signature.txt.asc`));
  const { texts, verses } = loadTexts(name => fs.readFileSync(path.join(ROOT, SOURCE, name)), list);
  const assets = Object.fromEntries(fs.readdirSync(path.join(ROOT, CLIENT)).map(f => [f, read(`${CLIENT}/${f}`).replaceAll('\r\n', '\n')]));
  assets['books.mjs'] = read('scripts/lib/faith/books.mjs').replaceAll('\r\n', '\n');
  const { sourceDate } = JSON.parse(read(`${SOURCE}/source.json`));
  return { texts, verses, site: buildSite({ shell: read(SHELL).replaceAll('\r\n', '\n'), assets, texts, sourceDate }) };
}

const main = html => { const m = html.match(/<main id="main-content">[\s\S]*<\/main>/); if (!m) throw new Error('page has no main content'); return m[0]; };
const head = html => ['<title>', '<meta name="description"', '<link rel="canonical"', '<meta property="og:image" ', '<script type="application/ld+json">{"@context":"https://schema.org","@graph"'].map(tag => { const at = html.indexOf(tag); return at < 0 ? '' : html.slice(at, html.indexOf('\n', at)).trim(); }).join('\n');

/** The one plain <style> block is made here; site-wide steps own the marked ones. */
const style = html => html.match(/<style>\n([\s\S]*?)<\/style>/)?.[1].trim() ?? '';

/** Site-wide steps keep the header, footer and script names current, so only the parts made here are compared. */
export function stale(file, want, have) {
  if (have === null) return 'is missing';
  have = have.replaceAll('\r\n', '\n');
  if (!file.endsWith('.html')) return have === want ? null : 'is out of date';
  if (head(have) !== head(want)) return 'has an outdated title, description, address, preview image or structured data';
  if (style(have) !== style(want)) return 'has outdated styles';
  return main(have) === main(want) ? null : 'has outdated content';
}

function check() {
  const { texts, verses, site } = generate(), problems = [];
  for (const [file, want] of site) {
    const to = path.join(ROOT, file), have = fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : null, why = stale(file, want, have);
    if (why) problems.push(`${file} ${why}`);
  }
  // The pages people get, read back verse by verse.
  for (const { book, parsed } of texts) {
    const page = path.join(ROOT, 'faith/bible', book.slug, 'index.html'); if (!fs.existsSync(page)) continue;
    const html = fs.readFileSync(page, 'utf8');
    for (const c of parsed) for (const d of differences(c, html)) problems.push(`${book.name} ${c.chapter}:${d.verse} differs from the source`);
  }
  if (problems.length) { console.error(`build-faith: ${problems.length} problem(s)`); problems.slice(0, 12).forEach(p => console.error('  ' + p)); console.error('  fix: node scripts/build-faith.mjs, then npm run build'); process.exit(1); }
  console.log(`build-faith: ${texts.length} books, ${verses} verses match the signed source`);
}

function selfTest() {
  const cases = [];
  const list = signedList(read(`${SOURCE}/signature.txt.asc`));
  cases.push(['the signed list names all 66 books', BOOKS.every(b => [...list.keys()].some(n => n.includes(`-${b.code}eng-web`)))]);
  let caught = ''; try { loadTexts(name => { const b = Buffer.from(fs.readFileSync(path.join(ROOT, SOURCE, name))); b[b.length - 3] ^= 1; return b; }, list); } catch (e) { caught = e.message; }
  const shown = css => `<title>x</title><style>\n${css}</style><main id="main-content"></main>`;
  cases.push(['a style change alone updates the page', stale('a.html', shown('a{}'), shown('b{}')) === 'has outdated styles' && stale('a.html', shown('a{}'), shown('a{}')) === null]);
  cases.push(['one changed byte in a source file stops the build', /differs from the file the publisher signed/.test(caught)]);
  const page = '<title>A</title>\n<main id="main-content">x</main>';
  cases.push(['a changed word on a page is found', stale('a.html', page, page.replace('>x<', '>y<')) === 'has outdated content']);
  cases.push(['a changed footer is left to the site-wide steps', stale('a.html', page, page + '<footer>new</footer>') === null]);
  cases.push(['a missing file is found', stale('a.json', '{}', null) === 'is missing']);
  for (const [name, ok] of cases) console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (cases.some(c => !c[1])) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self-test')) selfTest();
  else if (process.argv.includes('--check')) check();
  else {
    const { site, verses } = generate(); let wrote = 0;
    for (const [file, body] of site) {
      const to = path.join(ROOT, file);
      if (fs.existsSync(to) && !stale(file, body, fs.readFileSync(to, 'utf8'))) continue;
      fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, body); wrote++;
    }
    console.log(`build-faith: ${verses} verses checked, ${wrote} of ${site.size} files written`);
  }
}
