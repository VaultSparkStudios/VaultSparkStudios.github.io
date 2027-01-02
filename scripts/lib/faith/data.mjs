// Open data files made from the same parsed text as the pages, so they cannot disagree.
import { digest, verseText } from './scripture.mjs';
import { TRANSLATIONS } from './translations.mjs';

const ABOUT = {
  translation: 'World English Bible Classic', id: 'eng-web', language: 'en-US', license: 'Public domain',
  trademark: '"World English Bible" is a trademark of eBible.org. If you change the words, do not call the result the World English Bible.',
  source: 'https://ebible.org/find/details.php?id=eng-web',
};

/** What every data file of a translation says about it. */
export const aboutVersion = code => { const t = TRANSLATIONS.find(x => x.code === code); return code === 'WEB' ? ABOUT : { translation: t.name, id: t.id, language: 'en', license: 'Public domain', ...(code === 'KJV' ? { rights: 'Public domain. In the United Kingdom, printing the King James Version needs permission under the Crown’s letters patent.' } : {}), source: `https://ebible.org/find/details.php?id=${t.id}` }; };

/** One book: chapters["1"]["8"] is the text of verse 8 of chapter 1. */
export function bookData(book, parsed, sourceDate, code = 'WEB', closing = null) {
  const chapters = Object.fromEntries(parsed.map(c => [c.chapter, verseText(c)]));
  const notes = parsed.flatMap(c => c.notes.map(n => ({ chapter: c.chapter, verse: n.verse, text: n.text })));
  const titles = Object.fromEntries(parsed.filter(c => c.title).map(c => [c.chapter, c.title]));
  const withoutText = Object.entries(chapters).flatMap(([c, vs]) => Object.entries(vs).filter(([, t]) => !t).map(([v]) => `${c}:${v}`));
  return { schemaVersion: '1.0', generatedAt: sourceDate, ...aboutVersion(code), sourceDate, book: book.code, name: book.name, page: `https://vaultsparkstudios.com${code === 'WEB' ? `/faith/bible/${book.slug}/` : `/faith/compare/?book=${book.slug}&in=${code}`}`, chapters, ...(Object.keys(titles).length ? { titles, titlesMeaning: 'The heading this translation prints above a psalm, by chapter. It is not part of a verse.' } : {}), ...(withoutText.length ? { withoutText, withoutTextMeaning: 'This translation gives these verses only as a note. See notes.' } : {}), ...(closing ? { closing, closingMeaning: 'A note this translation prints after the letter. It is not part of a verse.' } : {}), notes };
}
/** One verse per line: "REV 1:8<TAB>text". Easy to search, load or diff. */
export const lines = data => Object.entries(data.chapters).flatMap(([c, verses]) => Object.entries(verses).map(([v, text]) => `${data.book} ${c}:${v}\t${text}`)).join('\n') + '\n';

export function indexData(books, files, sourceDate) {
  return {
    schemaVersion: '1.0', generatedAt: sourceDate, ...ABOUT, sourceDate,
    use: { book: 'v1/{BOOK}.json', verse: 'chapters[chapter][verse]', everything: 'v1/bible.txt', page: 'https://vaultsparkstudios.com/faith/bible/{slug}/#{chapter}-{verse}' },
    books: books.map(({ book, data }) => ({ book: book.code, name: book.name, slug: book.slug, chapters: Object.keys(data.chapters).length, verses: Object.values(data.chapters).reduce((n, c) => n + Object.keys(c).length, 0), file: `v1/${book.code}.json`, sha256: digest(files[`${book.code}.json`]) })),
  };
}

/** Find every verse holding all the words, or the exact phrase when it is in quotes. */
export function search(text, query, limit = 200) {
  const plain = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = plain(query.trim()), phrase = q.match(/^"(.+)"$/)?.[1];
  const words = phrase ? [phrase] : q.replace(/"/g, '').split(/\s+/).filter(Boolean);
  if (!words.length || words.join('').length < 2) return { total: 0, hits: [] };
  const tests = words.map(w => new RegExp(`(?<![a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`));
  // Verses holding the words side by side come first; the rest keep Bible order.
  const together = !phrase && words.length > 1 ? words.join(' ') : null, near = [], hits = []; let total = 0;
  for (const line of text.split('\n')) {
    const tab = line.indexOf('\t'); if (tab < 0) continue;
    const body = plain(line.slice(tab + 1));
    if (tests.every(t => t.test(body))) { total++; const list = together && body.includes(together) ? near : hits; if (list.length < limit) list.push({ at: line.slice(0, tab), text: line.slice(tab + 1) }); }
  }
  return { total, hits: near.concat(hits).slice(0, limit) };
}
