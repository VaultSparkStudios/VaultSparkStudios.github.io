/**
 * Compare pasted words with a passage. Curly quotes, line breaks and hidden characters never count as differences.
 * verses maps each verse number to its text. A number is skipped only where it marks one of those verses.
 */
export function compareQuote(quote, source, verses = {}) {
  const wordIn = s => s.match(/^[^\p{L}\d]*([\p{L}]+)/u)?.[1].toLowerCase();
  const unmark = s => s.replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, n => ' ' + n.normalize('NFKC') + ' ').replace(/[‐‑]/g, '-')
    .replace(/(^|[^\p{L}\d:])[\[(]?(?:\d{1,3}:)?(\d{1,3})(?!\d)[\])]?/gu, (all, before, number, at, text) => {
      const starts = /(?:^|\n)\s*$/.test(text.slice(0, at) + before), next = wordIn(text.slice(at + all.length));
      return verses[number] && next && (starts || next === wordIn(verses[number])) ? before + ' ' : all;
    });
  const tidy = s => s.normalize('NFC').replace(/[‘’ʼ´`]/g, "'").replace(/[“”]/g, '"').replace(/\s*(?:—|–|--+)\s*/g, '—').replace(/\s+/g, ' ').trim();
  const mine = tidy(unmark(quote)), theirs = tidy(source);
  const split = s => [...s.matchAll(/[\p{L}\d]+(?:['-][\p{L}\d]+)*/gu)].map(m => ({ word: m[0], key: m[0].toLowerCase(), at: m.index, end: m.index + m[0].length }));
  const a = split(mine), b = split(theirs);
  if (!a.length) return { result: 'empty', parts: [] };
  const span = (s, from, to) => s.slice(from.at, to.end);
  let found = -1;
  for (let i = 0; i + a.length <= b.length; i++) {
    if (!a.every((w, n) => w.key === b[i + n].key)) continue;
    found = i;
    if (span(mine, a[0], a.at(-1)) === span(theirs, b[i], b[i + a.length - 1])) return { result: 'exact', whole: a.length === b.length, parts: [] };
  }
  if (found >= 0) return { result: 'words', whole: a.length === b.length, parts: [] };
  // Line the quote up with the closest part of the passage. Each changed word costs 20, and a skipped
  // run costs 20 plus 1 a word, so distant words that happen to match are not stitched together.
  // near: the cost from here on. skip: the same, inside a skipped run.
  const wide = b.length + 1, near = new Int32Array((a.length + 1) * wide), skip = new Int32Array((a.length + 1) * wide);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length; j >= 0; j--) {
    const at = i * wide + j; let cost = 20 + near[at + wide];
    if (j < b.length) { cost = Math.min(cost, 20 + skip[at + 1]); if (a[i].key === b[j].key) cost = Math.min(cost, near[at + wide + 1]); }
    near[at] = cost; skip[at] = j < b.length ? Math.min(cost, 1 + skip[at + 1]) : cost;
  }
  let j = 0; for (let k = 1; k <= b.length; k++) if (near[k] < near[j]) j = k;
  if (near[j] === 20 * a.length) return { result: 'none', parts: [] };
  const parts = [], add = (kind, word) => { const last = parts.at(-1); if (last?.kind === kind) last.text += ' ' + word; else parts.push({ kind, text: word }); };
  for (let i = 0, inside = false; i < a.length;) {
    const at = i * wide + j;
    if (inside && skip[at] !== near[at]) { add('missing', b[j++].word); continue; }
    inside = false;
    if (j < b.length && a[i].key === b[j].key && near[at] === near[at + wide + 1]) { add('same', a[i++].word); j++; }
    else if (near[at] === 20 + near[at + wide]) add('extra', a[i++].word);
    else { add('missing', b[j++].word); inside = true; }
  }
  return { result: 'different', parts };
}
