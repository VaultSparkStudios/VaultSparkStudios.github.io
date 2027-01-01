// Scripture text model: parse a published chapter, render it, and prove the
// rendered page still says exactly what the source says.
import { createHash } from 'node:crypto';

const ENTITIES = { nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const decode = text => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
  if (/^#x/i.test(name)) return String.fromCodePoint(parseInt(name.slice(2), 16));
  if (name[0] === '#') return String.fromCodePoint(Number(name.slice(1)));
  if (!(name in ENTITIES)) throw new Error(`Unknown entity ${whole}`);
  return ENTITIES[name];
});
export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
/** Only runs of white space are folded. Every letter, mark and quote is kept. */
export const fold = text => text.replace(/\s+/g, ' ').trim();
export const digest = text => createHash('sha256').update(text, 'utf8').digest('hex');

/**
 * Read one chapter page as eBible.org publishes it.
 * Anything this does not recognize stops the build: a silent skip would lose
 * words from the text.
 */
export function parseChapter(html, { book, chapter }) {
  const start = html.indexOf('<div class="main">'), end = html.indexOf("<ul class='tnav'>", start);
  if (start < 0 || end < 0) throw new Error(`${book} ${chapter}: chapter body not found`);
  const body = html.slice(start + '<div class="main">'.length, end);
  const blocks = [], notes = [];
  let block = null, verse = null, jesus = false, skip = null, note = null;
  const stack = [];
  for (const token of body.match(/<[^>]+>|[^<]+/g) || []) {
    if (token[0] !== '<') {
      const text = decode(token);
      if (skip) continue;
      if (note) { note.text += text; continue; }
      if (!block) { if (text.trim()) throw new Error(`${book} ${chapter}: text outside a paragraph: ${text.trim().slice(0, 40)}`); continue; }
      if (verse === null) { if (text.trim()) throw new Error(`${book} ${chapter}: text before verse 1`); continue; }
      const last = block.items.at(-1);
      if (last?.kind === 'text' && last.jesus === jesus) last.text += text;
      else block.items.push({ kind: 'text', text, jesus });
      continue;
    }
    const close = /^<\//.test(token), tag = token.match(/^<\/?([a-z0-9]+)/i)[1].toLowerCase();
    const cls = token.match(/class=['"]([^'"]*)['"]/)?.[1] || '';
    if (tag === 'br') continue;
    if (!close) {
      stack.push({ tag, cls });
      if (tag === 'div' && (cls === 'mt' || cls === 'chapterlabel')) skip = stack.length;
      else if (tag === 'div' && cls === 'p') { block = { style: cls, items: [] }; blocks.push(block); }
      else if (tag === 'span' && cls === 'verse') {
        verse = Number(token.match(/id="V(\d+)"/)?.[1]);
        if (!Number.isInteger(verse)) throw new Error(`${book} ${chapter}: verse without a number`);
        block.items.push({ kind: 'verse', verse });
        skip = stack.length;
      } else if (tag === 'span' && cls === 'wj') jesus = true;
      else if (tag === 'a' && cls === 'notemark') { note = { verse, text: '', depth: stack.length, open: false }; skip = stack.length; }
      else if (tag === 'span' && cls === 'popup' && note) { note.open = true; skip = null; }
      else throw new Error(`${book} ${chapter}: unknown markup ${token}`);
      continue;
    }
    const open = stack.pop();
    if (!open || open.tag !== tag) throw new Error(`${book} ${chapter}: unbalanced ${token}`);
    if (skip === stack.length + 1) skip = null;
    if (open.cls === 'wj') jesus = false;
    if (open.cls === 'p') block = null;
    if (note && stack.length + 1 === note.depth) {
      if (!note.open) throw new Error(`${book} ${chapter}: note without text`);
      notes.push({ verse: note.verse, text: fold(note.text) });
      block.items.push({ kind: 'note', note: notes.length });
      note = null;
    }
  }
  const numbers = blocks.flatMap(b => b.items).filter(i => i.kind === 'verse').map(i => i.verse);
  numbers.forEach((n, i) => { if (n !== i + 1) throw new Error(`${book} ${chapter}: verse ${i + 1} is missing or out of order`); });
  return { book, chapter, verses: numbers.length, blocks, notes };
}

/** Verse number to plain text, without note marks or verse numbers. */
export function verseText(parsed) {
  const out = {};
  let verse = null;
  for (const block of parsed.blocks) {
    if (block.label) continue;
    if (verse !== null) out[verse] += ' ';
    for (const item of block.items) {
      if (item.kind === 'verse') { verse = item.verse; out[verse] = ''; }
      else if (item.kind === 'text') out[verse] += item.text;
    }
  }
  for (const key of Object.keys(out)) out[key] = fold(out[key]);
  return out;
}

export function renderChapter(parsed) {
  const c = parsed.chapter, name = parsed.book;
  let verse = null, open = false;
  const paragraphs = parsed.blocks.map(block => {
    if (block.label) return `<p class="sc-label">${escape(block.label)}</p>`;
    let html = '';
    const begin = first => { html += `<span class="sv" data-v="${verse}"${first ? ` id="${c}-${verse}"` : ''}>`; open = true; };
    const end = () => { if (open) html += '</span>'; open = false; };
    // White space before the first verse of a paragraph belongs to no verse.
    const first = block.items.findIndex(i => i.kind !== 'text' || i.text.trim());
    const items = first < 0 ? [] : block.items.slice(first);
    if (items.length && items[0].kind !== 'verse') begin(false);
    for (const item of items) {
      if (item.kind === 'verse') {
        end(); verse = item.verse; html += html ? ' ' : ''; begin(true);
        html += `<a class="sv-n" href="#${c}-${verse}" aria-label="${escape(name === 'Psalms' ? 'Psalm' : name)} ${c}:${verse}">${verse}</a>`;
      } else if (item.kind === 'text') {
        const text = escape(item.text.replace(/\s+/g, ' '));
        html += item.jesus ? `<span class="wj">${text}</span>` : text;
      } else html += `<a class="sv-f" id="r${c}-${item.note}" href="#n${c}-${item.note}" aria-label="Note ${item.note}">${item.note}</a>`;
    }
    end();
    const style = [block.style === 'p' ? '' : block.style, block.gap ? 'gap' : ''].filter(Boolean).join(' ');
    return `<p${style ? ` class="${style}"` : ''}>${html}</p>`;
  }).join('\n');
  const title = parsed.title ? `<p class="sc-title">${escape(parsed.title)}</p>\n${(parsed.titleNotes || []).map(n => `<p class="sc-title-note">Note: ${escape(n)}</p>\n`).join('')}` : '';
  const notes = parsed.notes.length ? `<details class="sc-notes"><summary>Translators’ notes (${parsed.notes.length})</summary><ol>${parsed.notes.map((n, i) => `<li id="n${c}-${i + 1}"><a href="#r${c}-${i + 1}">${c}:${n.verse}</a> ${escape(n.text)}</li>`).join('')}</ol></details>` : '';
  return `<section class="sc" id="${c}" aria-labelledby="h${c}">\n<header class="sc-head"><h2 id="h${c}"><span>${name === 'Psalms' ? 'Psalm' : 'Chapter'}</span> ${c}</h2><button type="button" data-listen="${c}" aria-pressed="false" hidden>Listen</button></header>\n${title}${paragraphs}\n${notes}\n</section>`;
}

/** Read the verses back out of finished HTML, the way a reader would see them. */
export function readBack(html, chapter) {
  const from = html.indexOf(`<section class="sc" id="${chapter}"`), to = html.indexOf('</section>', from);
  if (from < 0 || to < 0) throw new Error(`chapter ${chapter} is not on the page`);
  const out = {};
  let verse = null, skip = 0, depth = 0;
  const title = html.slice(from, to).match(/<p class="sc-title">([^<]*)<\/p>/);
  if (title) out.title = decode(title[1]);
  const labels = [...html.slice(from, to).matchAll(/<p class="sc-label">([^<]*)<\/p>/g)].map(m => decode(m[1]));
  if (labels.length) out.labels = labels.join(' | ');
  for (const paragraph of html.slice(from, to).match(/<p(?: class="(?!sc-)[a-z0-9 ]+")?>[\s\S]*?<\/p>/g) || []) {
    if (verse !== null) out[verse] += ' ';
    for (const token of paragraph.match(/<[^>]+>|[^<]+/g)) {
      if (token[0] !== '<') { if (!skip) { if (verse !== null) out[verse] += decode(token); else if (token.trim()) throw new Error('text outside a verse'); } continue; }
      if (token.startsWith('</')) { if (skip === depth) skip = 0; depth--; continue; }
      depth++;
      const v = token.match(/data-v="(\d+)"/); if (v) { verse = Number(v[1]); out[verse] ??= ''; }
      if (/class="sv-[nf]"/.test(token)) skip = depth;
    }
  }
  for (const key of Object.keys(out)) out[key] = fold(out[key]);
  return out;
}

/** Every difference between the source and the finished page. Empty means exact. */
export function differences(parsed, html) {
  const labels = parsed.blocks.filter(b => b.label).map(b => b.label).join(' | ');
  const source = { ...(parsed.title ? { title: parsed.title } : {}), ...(labels ? { labels } : {}), ...verseText(parsed) }, page = readBack(html, parsed.chapter);
  return [...new Set([...Object.keys(source), ...Object.keys(page)])].filter(v => source[v] !== page[v])
    .map(v => ({ verse: /^[a-z]/.test(v) ? v : Number(v), source: source[v] ?? null, page: page[v] ?? null }));
}
