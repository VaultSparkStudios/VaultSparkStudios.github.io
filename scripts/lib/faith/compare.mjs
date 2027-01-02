// Compare versions word for word. The page build and the browser both use this file, so they always agree.
import { numberedApart, samePlace, shiftedAt, shiftedIn } from './translations.mjs';

/**
 * Mark the words of one version that the other does not have in the same order.
 * The parts always join back to the exact text. apart: 0 when every word matches, 1 when none does.
 */
export function markWords(base, text) {
  const split = s => [...s.matchAll(/[\p{L}\p{M}\d]+(?:['’-][\p{L}\p{M}\d]+)*/gu)].map(m => ({ key: m[0].toLowerCase().replace(/’/g, "'"), at: m.index, end: m.index + m[0].length, same: false }));
  const a = split(base), b = split(text), wide = b.length + 1, best = new Uint16Array((a.length + 1) * wide);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i * wide + j] = a[i].key === b[j].key ? 1 + best[(i + 1) * wide + j + 1] : Math.max(best[(i + 1) * wide + j], best[i * wide + j + 1]);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i].key === b[j].key) { b[j].same = true; i++; j++; } else if (best[(i + 1) * wide + j] >= best[i * wide + j + 1]) i++; else j++;
  }
  const parts = []; let at = 0;
  for (let n = 0; n < b.length; n++) {
    if (b[n].same) continue;
    const from = n; while (n + 1 < b.length && !b[n + 1].same) n++;
    if (b[from].at > at) parts.push({ text: text.slice(at, b[from].at), differs: false });
    parts.push({ text: text.slice(b[from].at, b[n].end), differs: true }); at = b[n].end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), differs: false });
  return { parts, apart: a.length + b.length ? 1 - 2 * best[0] / (a.length + b.length) : 0 };
}

/**
 * The words a version has for a verse. The closing praise of Romans is shown beside the same words, with its own number.
 */
export function wordsAt(data, code, book, chapter, verse) {
  const [c, v] = samePlace(code, book, chapter, verse);
  const text = data.chapters[c]?.[v];
  if (text) return { text, at: c === chapter ? null : `${c}:${v}` };
  const note = data.notes.find(n => n.chapter === c && n.verse === v);
  if (note && text === '') return { text: '', why: 'Given only as a note: ' + note.text };
  return { text: '', why: v > Math.max(...Object.keys(data.chapters[c]).map(Number)) ? `This chapter has no verse ${v} in this version.` : 'This version leaves this verse out.' };
}

/** One chapter in several versions. h(tag, attributes, children) makes a node, or a string when the page is built. */
export function compareChapter(h, { book, chapter, versions, marks }) {
  const first = versions[0], rows = [], scores = [], off = versions.filter(t => numberedApart(t, book.code, chapter));
  let last = Math.max(...versions.map(t => Math.max(...Object.keys(t.data.chapters[chapter]).map(Number))));
  if (book.code === 'ROM' && chapter === 14) last = 26; if (book.code === 'ROM' && chapter === 16) last = 27;
  const titles = versions.map(t => (t.data.titles || {})[chapter]);
  if (titles.some(Boolean)) rows.push(h('li', { class: 'fv-v fv-title' }, [h('span', { class: 'fv-n' }, []), ...versions.map((t, i) => h('p', {}, titles[i] ? [h('b', { class: 'fv-l' }, [t.code + ' ']), titles[i]] : []))]));
  for (let v = 1; v <= last; v++) {
    const cells = versions.map(t => wordsAt(t.data, t.code, book.code, chapter, v)), loose = versions.some(t => shiftedAt(t, book.code, chapter, v)); let sum = 0, n = 0;
    const shown = cells.map((cell, i) => {
      const t = versions[i], inside = [h('b', { class: 'fv-l' }, [t.code + ' '])];
      if (cell.at) inside.push(h('small', {}, [cell.at + ' ']));
      if (!cell.text) inside.push(h('i', {}, [cell.why]));
      // Old spelling and different verse numbers would mark almost every word, so those are left plain.
      else if (i && t.code !== 'GNV' && first.code !== 'GNV' && !off.length && !loose && cells[0].text) {
        const found = markWords(cells[0].text, cell.text); sum += found.apart; n++;
        if (marks) found.parts.forEach(p => inside.push(p.differs ? h('mark', {}, [p.text]) : p.text)); else inside.push(cell.text);
      } else inside.push(cell.text);
      return h('p', { class: 'fv-t', 'data-in': t.code }, inside);
    });
    if (n) scores.push({ v, apart: sum / n });
    rows.push(h('li', { class: 'fv-v', id: `${chapter}-${v}` }, [h('a', { class: 'fv-n', href: `#${chapter}-${v}`, 'aria-label': `Verse ${v}: show every version` }, [String(v)]), ...shown]));
  }
  // Some versions print a note after the last verse of a letter. It is not part of a verse, so it has no number.
  const closing = versions.map(t => chapter === book.chapters ? t.data.closing : null);
  if (closing.some(Boolean)) rows.push(h('li', { class: 'fv-v fv-title' }, [h('span', { class: 'fv-n' }, []), ...versions.map((t, i) => h('p', {}, closing[i] ? [h('b', { class: 'fv-l' }, [t.code + ' ']), closing[i]] : []))]));
  const name = book.code === 'PSA' ? 'Psalm' : 'Chapter', out = [h('h2', {}, [h('span', {}, [name]), ` ${chapter}`])];
  if (off.length && versions.length > 1) out.push(h('p', { class: 'fv-note' }, [`The ${off[0].name} divides this chapter differently, so its verses may not sit beside the same words.`]));
  if (versions.length > 1) versions.forEach(t => shiftedIn(t, book.code, chapter).forEach(([a, b]) => out.push(h('p', { class: 'fv-note' }, [`The ${t.name} numbers verse${a === b ? ` ${a}` : `s ${a}–${b}`} differently here, so ${a === b ? 'that row' : 'those rows'} may not hold the same words.`]))));
  if (marks && scores.length > 3) {
    const most = scores.filter(s => s.apart > 0).sort((x, y) => y.apart - x.apart || x.v - y.v).slice(0, 3).sort((x, y) => x.v - y.v);
    out.push(h('div', { class: 'fv-sky', 'aria-hidden': 'true' }, scores.map(s => h('a', { href: `#${chapter}-${s.v}`, tabindex: '-1', title: `Verse ${s.v}`, style: `--d:${s.apart.toFixed(2)}` }, []))));
    if (most.length) out.push(h('p', { class: 'fv-most' }, ['The wording differs most in verse ', ...most.flatMap((s, i) => [i ? (i === most.length - 1 ? ' and ' : ', ') : '', h('a', { href: `#${chapter}-${s.v}` }, [String(s.v)])]), '.']));
  }
  return h('section', { class: 'fv-c', id: String(chapter), style: `--n:${versions.length}` }, [...out, h('ol', { class: 'fv-rows' }, rows)]);
}
