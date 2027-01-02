// Read a book in USFM, the format Bible publishers use, into the same model as
// scripture.mjs. Anything not listed here stops the build, so no words are lost.
import { fold } from './scripture.mjs';

const PARAGRAPH = new Set(['p', 'm', 'pi', 'pi1', 'pi2', 'mi', 'nb', 'pc', 'pmo', 'li', 'li1', 'li2', 'q', 'q1', 'q2', 'q3', 'qr', 'qc', 'qm', 'qm1', 'qm2']);
const ABOUT_BOOK = new Set(['id', 'ide', 'usfm', 'sts', 'rem', 'h', 'h1', 'toc1', 'toc2', 'toc3', 'toca1', 'toca2', 'toca3', 'mt', 'mt1', 'mt2', 'mt3', 'mte', 'cl', 'cp', 'cd']);
const HEADING = new Set(['ms', 'ms1', 'ms2', 'mr', 's', 's1', 's2', 'r', 'sr', ]);
const INLINE = new Set(['w', 'wh', 'wg', 'add', 'nd', 'qs', 'bk', 'tl', 'sc', 'it', 'bd', 'em', 'k', 'pn', 'ord', 'qt', 'sig', 'dc']);
const NOTE_TEXT = new Set(['ft', 'fq', 'fqa', 'fl', 'fk', 'fw', 'fp', 'xt', 'xq', 'xta', 'xk']);

/**
 * absent: verses ("23:14") this translation leaves out, so the numbers skip them. Any other gap stops the build.
 * labels: extra markers this publisher uses for the Hebrew letters of an acrostic.
 */
export function parseUsfm(source, { book, absent = [], labels = [] }) {
  const chapters = [], headings = [];
  let chapter = null, block = null, verse = null, jesus = false, note = null, line = null, want = null;
  const where = () => `${book} ${chapter?.chapter ?? 0}:${verse ?? 0}`;
  const stop = message => { throw new Error(`${where()}: ${message}`); };
  const inline = [];
  const endLine = () => {
    if (line?.kind === 'title') { const text = fold(line.text); if (!text) stop('empty title'); chapter.title = chapter.title ? `${chapter.title} ${text}` : text; }
    if (line?.kind === 'heading') headings.push({ chapter: chapter?.chapter ?? 0, after: verse ?? 0, style: line.style, text: fold(line.text) });
    // Speakers and the Hebrew letters of an acrostic stay on the page, between the verses.
    if (line?.kind === 'label') { const text = fold(line.text); if (!text) stop('empty label'); chapter.blocks.push({ style: 'label', label: text, items: [] }); }
    line = null;
  };
  const addText = text => {
    if (note) { if (note.reading) note.text += text; return; }
    if (line) { line.text += text; return; }
    if (!text.trim() && (!block || verse === null)) return;
    if (!chapter) stop('text before chapter 1');
    if (!block) stop(`text outside a paragraph: ${text.trim().slice(0, 40)}`);
    if (verse === null) stop(`text before verse 1: ${text.trim().slice(0, 40)}`);
    const last = block.items.at(-1);
    if (last?.kind === 'text' && last.jesus === jesus) last.text += text;
    else block.items.push({ kind: 'text', text, jesus });
  };
  // A marker takes the single white space that follows it. A closing marker takes none.
  for (const token of source.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n').match(/\\\+?[a-z]+\d*\*|\\\+?[a-z]+\d*(?:[ \n]|(?=\\)|$)|[^\\]+|\\/g) || []) {
    if (token === '\\') stop('a stray backslash');
    if (token[0] !== '\\') {
      let text = token;
      if (want) {
        const m = text.match(want === 'c' ? /^\s*(\d+)(?=\s|$)/ : /^\s*(\d+)(?=\s|$)\s?/); if (!m) stop(`${want === 'c' ? 'chapter' : 'verse'} without a plain number: ${text.slice(0, 20).trim()}`);
        const n = Number(m[1]); text = text.slice(m[0].length);
        if (want === 'c') {
          if (n !== chapters.length + 1) stop(`chapter ${chapters.length + 1} is missing or out of order`);
          chapter = { book, chapter: n, verses: 0, title: null, blocks: [], notes: [] }; chapters.push(chapter); block = null; verse = null;
        } else {
          while (absent.includes(`${chapter.chapter}:${chapter.verses + 1}`) && n > chapter.verses + 1) chapter.verses++;
          if (n !== chapter.verses + 1) stop(`verse ${chapter.verses + 1} is missing or out of order (found ${n})`);
          verse = n; chapter.verses = n; block.items.push({ kind: 'verse', verse });
        }
        want = null;
      }
      // \w word|strong="H1234"\w* : only the word is text.
      if (/^w[gh]?$/.test(inline.at(-1)) && text.includes('|')) text = text.slice(0, text.indexOf('|'));
      addText(text); continue;
    }
    if (want) stop(`${want === 'c' ? 'chapter' : 'verse'} without a number`);
    const closing = token.endsWith('*'), name = token.replace(/^\\\+?|[*\s]+$/g, '');
    if (closing) {
      if (name === 'f' || name === 'x') {
        if (note?.kind !== name) stop(`${token} closes nothing`);
        const text = fold(note.text); if (!text) stop('note without text');
        if (note.title) chapter.titleNotes = [...(chapter.titleNotes || []), text];
        else { chapter.notes.push({ verse, text }); block.items.push({ kind: 'note', note: chapter.notes.length }); }
        note = null;
      } else if (name === 'wj') { if (!jesus) stop('wj closes nothing'); jesus = false; }
      else if (note && (NOTE_TEXT.has(name) || name === 'fr' || name === 'xo')) note.reading = true;
      else if (inline.at(-1) === name) inline.pop();
      else stop(`${token} closes nothing`);
      continue;
    }
    if (note) {
      if (NOTE_TEXT.has(name)) { note.reading = true; if (note.text && !/\s$/.test(note.text)) note.text += ' '; }
      else if (name === 'fr' || name === 'xo') note.reading = false;
      else if (INLINE.has(name)) inline.push(name);
      else if (name !== 'wj') stop(`unknown marker ${token.trim()} in a note`);
      continue;
    }
    if (name === 'f' || name === 'x') { if (!chapter || (!block && line?.kind !== 'title')) stop('note outside the text'); note = { kind: name, text: '', reading: false, title: line?.kind === 'title' }; continue; }
    if (name === 'wj') { if (jesus) stop('wj opened twice'); jesus = true; continue; }
    if (INLINE.has(name)) { inline.push(name); continue; }
    if (inline.length) stop(`\\${inline.at(-1)} is still open at ${token.trim()}`);
    if (name === 'v') { if (!block) stop('verse outside a paragraph'); want = 'v'; continue; }
    endLine();
    if (jesus && name === 'c') stop('wj is still open at the end of a chapter');
    if (name === 'c') want = 'c';
    else if (ABOUT_BOOK.has(name)) { block = null; line = { kind: 'about', text: '' }; }
    else if (name === 'sp' || name === 'qa' || labels.includes(name)) { if (!chapter) stop('label before chapter 1'); block = null; line = { kind: 'label', text: '' }; }
    else if (HEADING.has(name)) { block = null; line = { kind: 'heading', style: name, text: '' }; }
    // After the last verse this marker holds closing words, as in Habakkuk 3:19. They belong to that verse.
    else if (name === 'd' && chapter?.verses) { block = { style: 'd', items: [] }; chapter.blocks.push(block); }
    else if (name === 'd') { if (!chapter) stop('a title before chapter 1'); block = null; line = { kind: 'title', text: '' }; }
    else if (name === 'b') { if (!chapter) stop('space before chapter 1'); block = null; chapter.gap = true; }
    else if (PARAGRAPH.has(name)) {
      if (!chapter) stop('paragraph before chapter 1');
      block = { style: name.replace(/^(q|qm|pi|li)$/, '$11'), items: [] };
      if (chapter.gap && chapter.blocks.length) block.gap = true;
      delete chapter.gap; chapter.blocks.push(block);
    } else stop(`unknown marker ${token.trim()}`);
  }
  if (want || note || jesus || inline.length) stop('the file ends in the middle of a verse');
  endLine();
  for (const c of chapters) {
    delete c.gap; c.blocks = c.blocks.filter(b => b.label || b.items.length);
    if (!c.verses) throw new Error(`${book} ${c.chapter}: no verses`);
  }
  return { chapters, headings };
}

/** A second reading that shares no code with the parser: cut the notes, drop the markers, split at verses. */
export function readPlainly(source, { labels = [] } = {}) {
  const out = {};
  const text = source.replace(/\\f .*?\\f\*/gs, '').replace(/\\x .*?\\x\*/gs, '').replace(/\|strong="[^"]*"/g, '')
    .split(/\r?\n/).filter(l => !labels.some(m => l.startsWith(`\\${m} `)) && !/^\\(id|ide|h|toc\d|mt\d?|ms\d|sp|cl|cp|rem|s\d?|r|ip|is\d|b|usfm)\b/.test(l)).join('\n');
  for (const [i, part] of text.split(/\\c (?=\d)/).slice(1).entries()) {
    const c = parseInt(part, 10); if (c !== i + 1) throw new Error('chapter order');
    for (const v of part.split(/\\v (?=\d)/).slice(1)) { const n = v.match(/^\d+/)[0]; out[`${c}:${n}`] = v.slice(n.length).replace(/\\\+?[a-z]+\d*\*/g, '').replace(/\\\+?[a-z]+\d*[ \n]?/g, m => (/^\\(q|p|m|li|pi|nb|mi|pc)\d*/.test(m) && !/^\\(qs|pn)/.test(m) ? ' ' : '')).replace(/\s+/g, ' ').trim(); }
  }
  return out;
}
