/* Faith tools: text search, saved verses, the reading plan, credits, quote checks and verse images. Everything runs in this browser. */
(function () {
  'use strict';
  // The 66 books: code, name, chapters, group, and the short forms people type.
// Chapter counts are checked against the source text when the pages are built.
const rows = `
GEN|Genesis|50|law|gn ge
EXO|Exodus|40|law|ex exod
LEV|Leviticus|27|law|lv
NUM|Numbers|36|law|nm nb
DEU|Deuteronomy|34|law|dt deut
JOS|Joshua|24|history|jsh josh
JDG|Judges|21|history|jgs judg
RUT|Ruth|4|history|ru rth
1SA|1 Samuel|31|history|1sam 1sm
2SA|2 Samuel|24|history|2sam 2sm
1KI|1 Kings|22|history|1kgs 1kin
2KI|2 Kings|25|history|2kgs 2kin
1CH|1 Chronicles|29|history|1chr 1chron
2CH|2 Chronicles|36|history|2chr 2chron
EZR|Ezra|10|history|
NEH|Nehemiah|13|history|ne
EST|Esther|10|history|esth
JOB|Job|42|poetry|jb
PSA|Psalms|150|poetry|ps pss psalm
PRO|Proverbs|31|poetry|pr prov prv
ECC|Ecclesiastes|12|poetry|eccl eccles qoh
SNG|Song of Solomon|8|poetry|song sos songofsongs
ISA|Isaiah|66|prophets|is
JER|Jeremiah|52|prophets|jr
LAM|Lamentations|5|prophets|la
EZK|Ezekiel|48|prophets|ez ezek
DAN|Daniel|12|prophets|dn
HOS|Hosea|14|prophets|ho
JOL|Joel|3|prophets|jl
AMO|Amos|9|prophets|am
OBA|Obadiah|1|prophets|ob obad
JON|Jonah|4|prophets|jnh
MIC|Micah|7|prophets|mi
NAM|Nahum|3|prophets|na nah
HAB|Habakkuk|3|prophets|hb
ZEP|Zephaniah|3|prophets|zeph
HAG|Haggai|2|prophets|hg
ZEC|Zechariah|14|prophets|zech
MAL|Malachi|4|prophets|ml
MAT|Matthew|28|gospels|mt matt
MRK|Mark|16|gospels|mk mr
LUK|Luke|24|gospels|lk
JHN|John|21|gospels|jn joh
ACT|Acts|28|gospels|ac actsoftheapostles
ROM|Romans|16|letters|rm ro
1CO|1 Corinthians|16|letters|1cor
2CO|2 Corinthians|13|letters|2cor
GAL|Galatians|6|letters|ga
EPH|Ephesians|6|letters|ep
PHP|Philippians|4|letters|phil
COL|Colossians|4|letters|co
1TH|1 Thessalonians|5|letters|1thess 1thes
2TH|2 Thessalonians|3|letters|2thess 2thes
1TI|1 Timothy|6|letters|1tim
2TI|2 Timothy|4|letters|2tim
TIT|Titus|3|letters|ti
PHM|Philemon|1|letters|phlm philem
HEB|Hebrews|13|letters|he
JAS|James|5|letters|jm
1PE|1 Peter|5|letters|1pet 1pt
2PE|2 Peter|3|letters|2pet 2pt
1JN|1 John|5|letters|1joh
2JN|2 John|1|letters|2joh
3JN|3 John|1|letters|3joh
JUD|Jude|1|letters|jde
REV|Revelation|22|revelation|rv apocalypse revelations`.trim().split('\n');

const GROUPS = {
  law: ['The Law', 'Creation, the first families, and Israel’s covenant with God.'],
  history: ['History', 'Israel’s judges, kings, exile and return.'],
  poetry: ['Poetry and wisdom', 'Songs, prayers, proverbs and hard questions.'],
  prophets: ['The Prophets', 'Warnings, laments and promises.'],
  gospels: ['Gospels and Acts', 'The life of Jesus and the first churches.'],
  letters: ['Letters', 'Teaching written to early churches and leaders.'],
  revelation: ['Revelation', 'John’s vision, written to seven churches.'],
};
const TESTAMENTS = [['Old Testament', ['law', 'history', 'poetry', 'prophets']], ['New Testament', ['gospels', 'letters', 'revelation']]];
const BOOKS = rows.map(row => {
  const [code, name, chapters, group, short] = row.split('|');
  return { code, name, slug: name.toLowerCase().replaceAll(' ', '-'), chapters: Number(chapters), group, short: short ? short.split(' ') : [] };
});

const key = text => text.toLowerCase().replace(/^(first|1st|i)\s+(?=[a-z])/, '1').replace(/^(second|2nd|ii)\s+(?=[a-z])/, '2').replace(/^(third|3rd|iii)\s+(?=[a-z])/, '3').replace(/[^a-z0-9]/g, '');
const names = new Map(BOOKS.flatMap(b => [b.code, b.name, ...b.short].map(n => [key(n), b])));

/** "Jn 3:16", "1 Cor 13", "Psalm 23:1-4" → a book, chapter and verse range, or null. through: the last chapter, when the range crosses chapters. */
function parseReference(text) {
  const m = String(text).trim().replace(/[‐‑‒–—−]/g, '-').match(/^((?:[123]|i{1,3}|first|second|third|1st|2nd|3rd)?\s*[a-z][a-z .]*?)\.?\s*(?:(\d{1,3})(?:\s*[:.]\s*(\d{1,3}))?(?:\s*-\s*(\d{1,3})(?:\s*[:.]\s*(\d{1,3}))?)?)?$/i);
  if (!m) return null;
  const typed = key(m[1]);
  let book = names.get(typed);
  if (!book && typed.length >= 3) { const near = BOOKS.filter(b => key(b.name).startsWith(typed)); if (near.length === 1) book = near[0]; }
  if (!book) return null;
  let chapter = m[2] ? Number(m[2]) : null, verse = m[3] ? Number(m[3]) : null;
  let last = m[4] ? Number(m[4]) : null, through = null;
  if (book.chapters === 1 && chapter && !verse && !m[5]) { verse = chapter; chapter = 1; }
  else if (verse && m[5] && last === chapter) last = Number(m[5]);
  // A range that crosses chapters ("Psalm 23-24", "Genesis 1:1-2:3") opens where it starts.
  else if (last !== null && (!verse || m[5])) { if (last < chapter || last > book.chapters) return null; through = last > chapter ? last : null; last = null; }
  if (chapter !== null && (chapter < 1 || chapter > book.chapters)) return null;
  if (last !== null && last < verse) return null;
  return { book, chapter, verse, last, through };
}
const addressOf = ref => `/faith/bible/${ref.book.slug}/${ref.chapter ? '#' + ref.chapter + (ref.verse ? '-' + ref.verse + (ref.last > ref.verse ? '-' + ref.last : '') : '') : ''}`;

/** Ready-to-paste citations. The page address is the only thing that is ours. */
function citations({ reference, url, accessed, name = 'World English Bible Classic', code = 'WEB' }) {
  const day = new Date(accessed + 'T00:00:00Z'), show = o => day.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
  const long = show({ month: 'long', day: 'numeric', year: 'numeric' });
  return {
    plain: `${reference}, ${name}, ${url}`,
    MLA: `${name}. eBible.org. VaultSpark Studios, ${url}. Accessed ${day.getUTCDate()} ${['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'][day.getUTCMonth()]} ${day.getUTCFullYear()}. ${reference}.`,
    APA: `${name}. (n.d.). eBible.org. Retrieved ${long}, from ${url} (${reference})`,
    Chicago: `${reference} (${name}), accessed ${long}, ${url}.`,
    BibTeX: `@misc{${code === 'WEB' ? 'web-classic' : code.toLowerCase()},\n  title = {${name}},\n  publisher = {eBible.org},\n  note = {${reference}. Accessed ${accessed}},\n  url = {${url}}\n}`,
  };
}

/** Credit lines for the places people quote Scripture, in the order a creator is likely to need them. */
function credits({ reference, url, name = 'World English Bible Classic' }) {
  return {
    'Video or podcast description': `Scripture: ${reference}, ${name} (public domain). Read along: ${url}`,
    'On screen': `${reference} · ${name}`,
    'Social post': `${reference} (${name}) ${url}`,
    'Slide, print or book': `${reference}, ${name} (public domain), ${url}`,
  };
}

const PLANS = {
  all: ['The whole Bible', b => true],
  new: ['The New Testament', b => ['gospels', 'letters', 'revelation'].includes(b.group)],
  gospels: ['The four Gospels', b => b.group === 'gospels' && b.code !== 'ACT'],
  wisdom: ['Psalms and Proverbs', b => ['PSA', 'PRO'].includes(b.code)],
};
/** Split the chosen books into days with nearly equal chapter counts, in order. */
function makePlan(what, days) {
  const chapters = BOOKS.filter((PLANS[what] || PLANS.all)[1]).flatMap(book => Array.from({ length: book.chapters }, (_, i) => ({ book, chapter: i + 1 })));
  const total = Math.max(1, Math.min(chapters.length, Math.floor(days) || 1)), out = [];
  for (let d = 0; d < total; d++) {
    const day = [];
    for (const { book, chapter } of chapters.slice(Math.floor(d * chapters.length / total), Math.floor((d + 1) * chapters.length / total))) {
      const last = day.at(-1);
      if (last?.book === book) last.to = chapter; else day.push({ book, from: chapter, to: chapter });
    }
    out.push(day);
  }
  return out;
}

  function search(text, query, limit = 200) {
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
  function compareQuote(quote, source, verses = {}) {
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
  // The translations people can read, compare and cite. All are public domain and come from eBible.org.
// The first one is the version our reading pages use. This file also runs in the browser.
const TRANSLATIONS = [
  { code: 'WEB', id: 'eng-web', name: 'World English Bible Classic', year: 'Today’s English', best: 'Clear modern English',
    about: 'This is an update of the American Standard Version in the English people speak now. It prints God’s name as “Yahweh” in the Old Testament.', shifted: 'MAT 23:13-14' },
  { code: 'KJV', id: 'eng-kjv2006', name: 'King James Version', year: '1611, in the 1769 text', best: 'The words many people know by heart',
    about: 'Many English speakers quote this Bible from memory. It keeps “thee” and “thou”, and in the Old Testament it prints God’s name as “LORD”.' },
  { code: 'ASV', id: 'eng-asv', name: 'American Standard Version', year: '1901', best: 'Careful study in traditional English',
    about: 'This is the American edition of a careful revision of the King James Version. It prints God’s name as “Jehovah”.', shifted: 'PHP 1:16-17;1JN 5:6-8' },
  { code: 'YLT', id: 'engylt', name: 'Young’s Literal Translation', year: '1862, later revised', best: 'Seeing the shape of the original languages',
    about: 'Robert Young kept the word order and verb tenses of the Hebrew and Greek as far as English allows. Words he added are in square brackets.',
    shifted: 'GEN 8:15-17;GEN 18:10-14;JOB 1:10-11;PSA 73:2-4;SNG 1:17;SNG 2:1-2;HOS 13:8-10;ZEC 7:5-6;JHN 7:53;JHN 8:1-2' },
  { code: 'DBY', id: 'engDBY', name: 'Darby Translation', year: '1890', best: 'Close, plain study of the text',
    about: 'John Nelson Darby made this translation for study, not for reading aloud. It stays near the Greek and Hebrew and prints God’s name as “Jehovah”.', shifted: 'PHP 1:16-17' },
  { code: 'WBS', id: 'engwebster', name: 'Webster Bible', year: '1833', best: 'The King James Version with fewer hard words',
    about: 'Noah Webster, who wrote the famous dictionary, replaced words in the King James Version that Americans no longer used.' },
  { code: 'GNV', id: 'enggnv', name: 'Geneva Bible', year: '1599', best: 'Reading what people read before the King James Version',
    about: 'Many English homes had this Bible first. The spelling is the original spelling, so “love” is “loue” and “world” is “worlde”.',
    // Chapters with a different number of verses, so verse 5 here may not be verse 5 elsewhere.
    apart: 'NUM 12,13,29,30;1SA 20,23,24;2SA 1;EST 2;JOB 6,38,39,40,41;PSA 13,72;PRO 8;ECC 4,5,6,7;SNG 1,5,6;ISA 52;JER 49;EZK 1,20;DAN 3,4;HOS 13,14;HAG 1,2;LUK 15;ROM 1;2CO 13;GAL 1;2JN 1;REV 12', shifted: 'HEB 13:5-8' },
];
const versionOf = code => TRANSLATIONS.find(t => t.code === code);
/** True when this version splits the chapter into verses differently from the others. */
const numberedApart = (version, book, chapter) => (version.apart || '').split(';').some(part => { const [code, list] = part.split(' '); return code === book && list.split(',').includes(String(chapter)); });
/** Passages where the numbers hold other words than in the King James Version, though the chapter has as many verses: [from, to]. */
const shiftedIn = (version, book, chapter) => (version.shifted || '').split(';').map(s => s.match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/)).filter(m => m && m[1] === book && Number(m[2]) === chapter).map(m => [Number(m[3]), Number(m[4] || m[3])]);
const shiftedAt = (version, book, chapter, verse) => shiftedIn(version, book, chapter).some(r => verse >= r[0] && verse <= r[1]);
/**
 * Where a version prints the words that stand at this place in the others. The World English Bible Classic
 * has the closing praise of Romans at 14:24–26, and the others have it at 16:25–27.
 */
const samePlace = (code, book, chapter, verse) => book !== 'ROM' ? [chapter, verse] : code !== 'WEB' && chapter === 14 && verse >= 24 && verse <= 26 ? [16, verse + 1] : code === 'WEB' && chapter === 16 && verse >= 25 && verse <= 27 ? [14, verse - 1] : [chapter, verse];
/** Where a version's data lives. */
const dataFile = (code, book) => `/api/bible-${code === 'WEB' ? '' : code + '-'}${book}.json`;
const textFile = code => `/api/bible-text${code === 'WEB' ? '' : '-' + code}.json`;
/** The address of a passage in the version it was quoted from. hash: "3-16" or "3-16-18". */
const versionAddress = (code, slug, hash) => code === 'WEB' ? `/faith/bible/${slug}/${hash ? '#' + hash : ''}` : `/faith/compare/?book=${slug}&in=${code}${hash ? '#' + hash : ''}`;

  // Passages people look for, by what they need. Only the references are ours: the build takes the words from the verified text.
const TOPICS = [
  ['worry', 'Worry and fear', ['PHP 4:6-7', 'MAT 6:34', 'ISA 41:10', 'PSA 56:3', '1PE 5:6-7']],
  ['grief', 'Grief', ['PSA 34:18', 'MAT 5:4', 'JHN 11:25-26', 'PSA 23:4', 'REV 21:4']],
  ['hope', 'Hope', ['LAM 3:22-23', 'ROM 15:13', 'JER 29:11', 'ISA 40:30-31', 'HEB 11:1']],
  ['peace', 'Peace', ['JHN 14:27', 'ISA 26:3', 'JHN 16:33', 'PSA 4:8', 'ROM 12:18']],
  ['love', 'Love', ['1CO 13:4-7', 'JHN 3:16', '1JN 4:7-8', 'ROM 8:38-39', 'JHN 13:34-35']],
  ['forgiveness', 'Forgiveness', ['1JN 1:9', 'EPH 4:32', 'PSA 103:11-12', 'COL 3:12-13', 'LUK 6:37']],
  ['strength', 'Strength and courage', ['JOS 1:9', 'PHP 4:13', 'PSA 46:1', '2CO 12:9', 'EPH 6:10-11']],
  ['guidance', 'Guidance', ['PRO 3:5-6', 'PSA 119:105', 'JAS 1:5', 'PSA 32:8', 'ISA 30:20-21']],
  ['thanks', 'Thanks', ['1TH 5:16-18', 'PSA 100:4-5', 'PSA 107:1', 'COL 3:17', 'JAS 1:17']],
  ['prayer', 'Prayer', ['MAT 6:9-13', 'MAT 7:7-8', 'ROM 8:26', 'JAS 5:16', 'JER 33:3']],
  ['justice', 'Justice and kindness', ['MIC 6:8', 'ISA 1:17', 'PRO 31:8-9', 'MAT 25:40', 'GAL 6:9-10']],
  ['work', 'Work and money', ['COL 3:23-24', 'MAT 6:19-21', 'PRO 16:3', '1TI 6:10', 'HEB 13:5']],
].map(([id, name, passages]) => ({ id, name, passages: passages.map(p => { const [, book, chapter, from, to] = p.match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/); return { book, chapter: Number(chapter), from: Number(from), to: Number(to || from) }; }) }));

  // Backgrounds for verse images, drawn in the reader's own browser. Nothing is downloaded and nothing is sent.
// ink: the verse. accent: the reference. soft: the credit. foot, top: the parts of the height kept clear for the ground and the sky.
const SCENES = [
  { id: 'city', name: 'City at dawn', ink: '#ffffff', accent: '#ffd98a', soft: '#f5e8d2', foot: 0.17 },
  { id: 'stars', name: 'Night sky', ink: '#ffffff', accent: '#ffe3a1', soft: '#dfe6fb', foot: 0.14, top: 0.07 },
  { id: 'peaks', name: 'Mountains', ink: '#ffffff', accent: '#ffe2ad', soft: '#f4ead9', foot: 0.28 },
  { id: 'sea', name: 'Sea at sunset', ink: '#ffffff', accent: '#ffe0a3', soft: '#ffeedb', foot: 0.28 },
  { id: 'glass', name: 'Stained glass', ink: '#ffffff', accent: '#ffd36a', soft: '#eadff5', foot: 0.1, top: 0.04 },
  { id: 'light', name: 'Light through clouds', ink: '#ffffff', accent: '#ffeab8', soft: '#eef2fb', foot: 0.12, top: 0.03 },
  { id: 'waters', name: 'Still waters', ink: '#ffffff', accent: '#ffe9b0', soft: '#e4f1ea', foot: 0.24 },
  { id: 'wheat', name: 'Wheat field', ink: '#ffffff', accent: '#ffe08f', soft: '#fff0d4', foot: 0.28 },
  { id: 'candle', name: 'Candlelight', ink: '#fff8ea', accent: '#ffcf70', soft: '#ecd9bb', foot: 0.29 },
  { id: 'desert', name: 'Desert dunes', ink: '#ffffff', accent: '#ffe3b0', soft: '#fbe9d8', foot: 0.26 },
  { id: 'olive', name: 'Olive branch', ink: '#2c2716', accent: '#5e4a0c', soft: '#4f482f', foot: 0.12, top: 0.06 },
  { id: 'plain', name: 'Deep blue', ink: '#ffffff', accent: '#ffd98a', soft: '#d9e0f3', foot: 0.06 },
];

/** Draw one scene across the whole canvas. lit: the book whose tower glows in the city. */
function drawScene(pen, w, h, id, lit, BOOKS) {
  const u = Math.min(w, h) / 1080, TAU = Math.PI * 2;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + rnd() * (b - a);
  const paint = (g, stops) => { stops.forEach(([at, c]) => g.addColorStop(at, c)); pen.fillStyle = g; };
  const down = (stops, y0 = 0, y1 = h) => { paint(pen.createLinearGradient(0, y0, 0, y1), stops); pen.fillRect(0, y0, w, y1 - y0); };
  const glow = (x, y, r, stops) => { paint(pen.createRadialGradient(x, y, 0, x, y, r), stops); pen.fillRect(x - r, y - r, r * 2, r * 2); };
  const dot = (x, y, r) => { pen.beginPath(); pen.arc(x, y, r, 0, TAU); pen.fill(); };
  // A line of hills: a few slow waves, with smaller ones on top when it is rugged.
  const ridge = (base, tall, rough, fill) => {
    const waves = Array.from({ length: rough ? 7 : 3 }, (_, i) => [between(0.6, 1.4) * (i + 1) * (rough ? 1.9 : 1.1), rnd() * TAU, 1 / (i + 1)]), top = x => base - tall * waves.reduce((n, [f, p, a]) => n + a * (rough ? Math.abs(Math.sin(x / w * f * Math.PI + p)) : Math.sin(x / w * f * Math.PI + p) * 0.6 + 0.3), 0) / 2;
    pen.beginPath(); pen.moveTo(0, h); for (let x = 0; x <= w; x += 4 * u) pen.lineTo(x, top(x)); pen.lineTo(w, h); pen.closePath(); pen.fillStyle = fill; pen.fill(); return top;
  };
  const stars = (n, low) => { for (let i = 0; i < n; i++) { const big = rnd() ** 6; pen.fillStyle = `rgba(${rnd() < 0.3 ? '255,232,190' : '226,235,255'},${(0.25 + rnd() * 0.7).toFixed(2)})`; dot(rnd() * w, rnd() * low, (0.7 + big * 2.4) * u); } };
  const many = n => Math.round(n * (w * h) / (1080 * 1080));

  if (id === 'city') {
    down([[0, '#0b1026'], [0.55, '#2c2347'], [1, '#6b3430']]);
    glow(w / 2, h * 1.05, Math.max(w, h) * 0.62, [[0, 'rgba(255,214,130,.95)'], [0.3, 'rgba(226,132,58,.6)'], [1, 'rgba(226,132,58,0)']]);
    stars(many(90), h * 0.45);
    const ground = h * 0.17, gap = 3 * u, side = 30 * u, step = (w - side * 2 + gap) / BOOKS.length;
    BOOKS.forEach((b, i) => { const tall = ground * (0.14 + 0.86 * Math.sqrt(b.chapters / 150)); pen.fillStyle = b === lit ? '#ffd36a' : '#0d1226'; pen.fillRect(side + i * step, h - tall, step - gap, tall); });
  } else if (id === 'stars') {
    down([[0, '#03050f'], [0.6, '#0c1738'], [1, '#2c3c66']]);
    pen.save(); pen.globalCompositeOperation = 'screen';
    for (let i = 0; i < 150; i++) { const t = rnd(), x = w * (t * 1.3 - 0.15), y = h * (0.95 - t * 0.95) + between(-1, 1) * between(0, 1) * h * 0.16, r = between(50, 190) * u; glow(x, y, r, [[0, rnd() < 0.35 ? 'rgba(150,104,160,.075)' : 'rgba(112,140,214,.085)'], [1, 'rgba(0,0,0,0)']]); }
    pen.restore(); stars(many(620), h);
    const x = w * 0.5, y = 74 * u; glow(x, y, 190 * u, [[0, 'rgba(255,244,214,.85)'], [0.12, 'rgba(255,226,160,.35)'], [1, 'rgba(255,226,160,0)']]);
    for (const [a, b] of [[300, 3], [3, 130]]) { paint(pen.createRadialGradient(x, y, 0, x, y, Math.max(a, b) * u), [[0, 'rgba(255,250,232,.95)'], [1, 'rgba(255,240,200,0)']]); pen.beginPath(); pen.ellipse(x, y, b * u, a * u, 0, 0, TAU); pen.fill(); }
    ridge(h * 0.93, h * 0.035, false, '#0a1024'); ridge(h * 0.97, h * 0.03, false, '#050815');
  } else if (id === 'peaks') {
    down([[0, '#16233f'], [0.45, '#4a4f74'], [0.72, '#b0725f'], [1, '#e7a566']]);
    glow(w * 0.5, h * 0.76, Math.max(w, h) * 0.5, [[0, 'rgba(255,222,160,.8)'], [0.35, 'rgba(250,176,110,.32)'], [1, 'rgba(250,176,110,0)']]);
    [[0.84, 0.15, '#77637a'], [0.89, 0.12, '#4f4a68'], [0.95, 0.1, '#2c3150'], [1.01, 0.08, '#121a33']].forEach(([base, tall, c]) => { ridge(h * base, h * tall, true, c); down([[0, 'rgba(255,214,170,0)'], [1, 'rgba(255,214,170,.1)']], h * (base - 0.05), h); });
    down([[0, 'rgba(10,16,36,.35)'], [0.8, 'rgba(10,16,36,.22)'], [1, 'rgba(10,16,36,0)']], 0, h * 0.8);
  } else if (id === 'sea') {
    const line = h * 0.8, sun = w / 2;
    down([[0, '#1a1c46'], [0.5, '#6b3a68'], [0.8, '#c8603f'], [1, '#f5a14c']], 0, line);
    glow(sun, line, Math.max(w, h) * 0.46, [[0, 'rgba(255,232,170,.95)'], [0.1, 'rgba(255,204,120,.6)'], [1, 'rgba(255,170,90,0)']]);
    pen.fillStyle = '#fff0c4'; dot(sun, line, 74 * u); down([[0, '#a84f3c'], [0.35, '#4b2b54'], [1, '#120f2c']], line, h);
    for (let i = 0; i < many(520); i++) { const d = rnd() ** 1.4, y = line + 3 * u + d * (h - line), reach = (60 + d * 420) * u, x = sun + between(-1, 1) * between(0, 1) * reach; pen.fillStyle = `rgba(255,${200 + Math.round(rnd() * 40)},150,${(0.12 + rnd() * 0.5 * (1 - d * 0.5)).toFixed(2)})`; pen.fillRect(x, y, (14 + d * 74) * u * rnd(), (1 + d * 3.4) * u); }
    down([[0, 'rgba(16,10,40,.34)'], [0.8, 'rgba(16,10,40,.3)'], [1, 'rgba(16,10,40,0)']], 0, line * 0.97);
  } else if (id === 'glass') {
    const x = w / 2, y = h / 2, far = Math.hypot(w, h) / 2, colors = ['#1f4fa8', '#173a86', '#7a1f4b', '#a8323a', '#d08a1e', '#1e7a66', '#5a2d91', '#2f74c0', '#e0b23a', '#8f2447'];
    pen.fillStyle = '#0a0812'; pen.fillRect(0, 0, w, h);
    const rings = Math.ceil(far / (118 * u));
    for (let r = 0; r < rings; r++) {
      const count = 12 * (1 + Math.floor(r / 2)), r0 = r * 118 * u, r1 = r0 + 118 * u, turn = r % 2 ? Math.PI / count : 0;
      for (let i = 0; i < count; i++) {
        const a = i / count * TAU + turn, b = (i + 1) / count * TAU + turn, petal = r % 2, tint = colors[(i * 3 + r * 7 + (i % 2) * 4) % colors.length];
        pen.beginPath();
        if (petal) { pen.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); pen.quadraticCurveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1, x + Math.cos((a + b) / 2) * r1, y + Math.sin((a + b) / 2) * r1); pen.quadraticCurveTo(x + Math.cos(b) * r1, y + Math.sin(b) * r1, x + Math.cos(b) * r0, y + Math.sin(b) * r0); }
        else { pen.arc(x, y, r1, a, b); pen.arc(x, y, Math.max(0.01, r0), b, a, true); }
        pen.closePath(); pen.globalAlpha = between(0.62, 1); pen.fillStyle = tint; pen.fill(); pen.globalAlpha = 1; pen.lineWidth = 8 * u; pen.strokeStyle = '#0a0812'; pen.stroke();
      }
    }
    glow(x, y, far, [[0, 'rgba(8,6,18,.86)'], [0.5, 'rgba(8,6,18,.78)'], [0.72, 'rgba(8,6,18,.5)'], [1, 'rgba(8,6,18,0)']]);
  } else if (id === 'light') {
    down([[0, '#6d84ad'], [0.35, '#3f5680'], [1, '#131f3c']]);
    pen.save(); pen.globalCompositeOperation = 'screen'; const x = w * 0.5, y = -h * 0.08, far = Math.hypot(w, h) * 1.1;
    glow(x, y, far * 0.7, [[0, 'rgba(255,238,190,.85)'], [0.3, 'rgba(255,222,160,.25)'], [1, 'rgba(255,222,160,0)']]);
    for (let i = 0; i < 15; i++) { const a = Math.PI * (0.12 + 0.76 * i / 14) + between(-0.03, 0.03), wide = between(0.012, 0.05); paint(pen.createRadialGradient(x, y, 0, x, y, far), [[0, `rgba(255,240,200,${between(0.14, 0.3).toFixed(2)})`], [1, 'rgba(255,240,200,0)']]); pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.cos(a - wide) * far, y + Math.sin(a - wide) * far); pen.lineTo(x + Math.cos(a + wide) * far, y + Math.sin(a + wide) * far); pen.fill(); }
    pen.restore();
    for (const [from, to, n, tint] of [[-0.06, 0.07, 44, '232,238,250'], [0.9, 1.08, 90, '120,142,184'], [0.97, 1.1, 60, '58,78,120']]) for (let i = 0; i < n; i++) glow(rnd() * w, h * between(from, to), between(70, 190) * u * Math.max(1, w / h * 0.7), [[0, `rgba(${tint},.32)`], [0.6, `rgba(${tint},.13)`], [1, `rgba(${tint},0)`]]);
    down([[0, 'rgba(14,24,52,0)'], [0.14, 'rgba(14,24,52,.5)'], [0.7, 'rgba(14,24,52,.34)'], [1, 'rgba(14,24,52,0)']], 0, h);
  } else if (id === 'waters') {
    const line = h * 0.84;
    down([[0, '#14303c'], [0.5, '#3c6a68'], [0.84, '#b9ba86'], [1, '#b9ba86']]);
    glow(w * 0.5, line, Math.max(w, h) * 0.5, [[0, 'rgba(255,240,186,.75)'], [0.4, 'rgba(240,220,150,.25)'], [1, 'rgba(240,220,150,0)']]);
    const tops = [[0.84, 0.13, '#4d7467'], [0.845, 0.085, '#2f5850'], [0.85, 0.05, '#173a37']].map(([b, t, c]) => [ridge(h * b, h * t, false, c), c]);
    down([[0, '#a9b184'], [0.5, '#3f6b62'], [1, '#0f2a30']], line, h);
    tops.forEach(([top, c]) => { pen.globalAlpha = 0.5; pen.fillStyle = c; pen.beginPath(); pen.moveTo(0, line); for (let x = 0; x <= w; x += 4 * u) pen.lineTo(x, line + Math.max(0, line - top(x)) * 0.8); pen.lineTo(w, line); pen.fill(); pen.globalAlpha = 1; });
    for (let i = 0; i < many(150); i++) { const d = rnd(); pen.fillStyle = `rgba(240,246,214,${(0.05 + rnd() * 0.16).toFixed(2)})`; pen.fillRect(rnd() * w, line + d * (h - line), (40 + d * 220) * u * rnd(), (1 + d * 2) * u); }
    down([[0, 'rgba(8,26,32,.4)'], [0.75, 'rgba(8,26,32,.44)'], [1, 'rgba(8,26,32,0)']], 0, h * 0.83);
  } else if (id === 'wheat') {
    down([[0, '#2a1c3d'], [0.45, '#7a3f3c'], [0.8, '#d98b3c'], [1, '#f0b65a']]);
    glow(w * 0.5, h * 0.82, Math.max(w, h) * 0.5, [[0, 'rgba(255,236,170,.9)'], [0.25, 'rgba(255,206,116,.45)'], [1, 'rgba(255,190,100,0)']]);
    for (const [n, tall, c, size] of [[130, 0.17, '#a8692a', 0.7], [100, 0.2, '#70401a', 0.95], [70, 0.22, '#2f1a10', 1.25]]) for (let i = 0; i < Math.round(n * Math.max(1, w / h)); i++) {
      const x = rnd() * w, top = h * (1 - tall * between(0.62, 1)), lean = between(-34, 46) * u, tipX = x + lean;
      pen.strokeStyle = pen.fillStyle = c; pen.lineWidth = 2.4 * size * u; pen.beginPath(); pen.moveTo(x, h); pen.quadraticCurveTo(x, (h + top) / 2, tipX, top); pen.stroke();
      const a = Math.atan2(top - h, lean * 1.8); for (let k = 0; k < 9; k++) for (const s of k === 8 ? [0] : [-1, 1]) { pen.beginPath(); pen.ellipse(tipX + Math.cos(a) * k * 8 * size * u - Math.sin(a) * s * 5 * size * u, top + Math.sin(a) * k * 8 * size * u + Math.cos(a) * s * 5 * size * u, 8 * size * u, 3.3 * size * u, a + s * 0.5, 0, TAU); pen.fill(); }
    }
    down([[0, 'rgba(36,16,30,.4)'], [0.75, 'rgba(36,16,30,.42)'], [1, 'rgba(36,16,30,0)']], 0, h * 0.84);
  } else if (id === 'candle') {
    down([[0, '#0d0705'], [0.7, '#22100a'], [1, '#3a1c0e']]);
    for (let i = 0; i < 46; i++) { const r = between(16, 64) * u, x = rnd() * w, y = between(0.02, 0.96) * h, dim = between(0.03, 0.12); pen.fillStyle = `rgba(255,${150 + Math.round(rnd() * 60)},80,${dim.toFixed(2)})`; dot(x, y, r); }
    const mid = w / 2; for (const [x, tall, wide] of [[-300, 120, 62], [-165, 176, 70], [0, 132, 82], [168, 196, 70], [305, 110, 62]]) {
      const cx = mid + x * u, top = h - tall * u, half = wide * u / 2;
      glow(cx, top - 44 * u, 330 * u, [[0, 'rgba(255,196,96,.5)'], [0.25, 'rgba(255,160,64,.2)'], [1, 'rgba(255,140,50,0)']]);
      paint(pen.createLinearGradient(cx - half, 0, cx + half, 0), [[0, '#8a5a34'], [0.45, '#f6ddb0'], [1, '#9a6840']]); pen.fillRect(cx - half, top, half * 2, h - top); pen.fillStyle = '#ffe9bd'; pen.beginPath(); pen.ellipse(cx, top, half, 8 * u, 0, 0, TAU); pen.fill();
      pen.strokeStyle = '#3a2010'; pen.lineWidth = 4 * u; pen.beginPath(); pen.moveTo(cx, top); pen.lineTo(cx, top - 18 * u); pen.stroke();
      paint(pen.createLinearGradient(0, top - 92 * u, 0, top - 10 * u), [[0, '#fff3c8'], [0.55, '#ffc85a'], [1, '#e8741e']]); pen.beginPath(); pen.moveTo(cx, top - 94 * u); pen.bezierCurveTo(cx + 27 * u, top - 48 * u, cx + 20 * u, top - 12 * u, cx, top - 12 * u); pen.bezierCurveTo(cx - 20 * u, top - 12 * u, cx - 27 * u, top - 48 * u, cx, top - 94 * u); pen.fill();
    }
  } else if (id === 'desert') {
    down([[0, '#1d2150'], [0.45, '#7b4569'], [0.78, '#dd7f58'], [1, '#f6bd7c']]);
    stars(many(120), h * 0.4); glow(w * 0.72, h * 0.72, Math.max(w, h) * 0.4, [[0, 'rgba(255,232,186,.85)'], [0.2, 'rgba(255,196,130,.4)'], [1, 'rgba(255,170,110,0)']]);
    [[0.8, 0.07, '#b8624d', '#8c4247'], [0.87, 0.09, '#94473f', '#632c3b'], [0.96, 0.1, '#5f2a35', '#2b1326']].forEach(([base, tall, a, b]) => { const g = pen.createLinearGradient(0, h * (base - tall), 0, h); g.addColorStop(0, a); g.addColorStop(1, b); ridge(h * base, h * tall, false, g); });
    down([[0, 'rgba(28,16,44,.36)'], [0.8, 'rgba(28,16,44,.4)'], [1, 'rgba(28,16,44,0)']], 0, h * 0.8);
  } else if (id === 'olive') {
    down([[0, '#f8f1de'], [1, '#ecdfc0']]);
    for (let i = 0; i < many(900); i++) { pen.fillStyle = `rgba(120,92,40,${(rnd() * 0.07).toFixed(3)})`; dot(rnd() * w, rnd() * h, between(0.6, 2.2) * u); }
    glow(w / 2, h / 2, Math.hypot(w, h) / 2, [[0, 'rgba(255,252,240,.7)'], [0.7, 'rgba(255,252,240,0)'], [1, 'rgba(140,104,44,.16)']]);
    const branch = (x, y, a, size) => {
      pen.save(); pen.translate(x, y); pen.rotate(a); pen.scale(size * u, size * u); pen.strokeStyle = '#6d5a2c'; pen.lineWidth = 5; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(0, 0); pen.quadraticCurveTo(210, -50, 430, 10); pen.stroke();
      for (let k = 0; k < 11; k++) for (const s of [-1, 1]) { const t = (k + 0.6) / 11.4, px = 430 * t, py = -100 * t * (1 - t) + 10 * t * t; pen.save(); pen.translate(px, py); pen.rotate(s * between(0.5, 0.85) - 0.05); paint(pen.createLinearGradient(0, 0, 92, 0), [[0, '#5d6b34'], [1, s > 0 ? '#8b9a58' : '#74834a']]); pen.beginPath(); pen.moveTo(0, 0); pen.quadraticCurveTo(44, -20, 96, 0); pen.quadraticCurveTo(44, 20, 0, 0); pen.fill(); pen.restore(); if (k % 3 === 1 && s > 0) { pen.fillStyle = '#4b4a24'; pen.beginPath(); pen.ellipse(px + 14, py + 24, 12, 16, 0.3, 0, TAU); pen.fill(); } }
      pen.restore();
    };
    branch(-30 * u, h - 70 * u, -0.1, 0.8); branch(w + 30 * u, 70 * u, Math.PI - 0.1, 0.8);
  } else {
    down([[0, '#0a1330'], [1, '#1b2c5e']]); glow(w / 2, h * 0.42, Math.hypot(w, h) * 0.55, [[0, 'rgba(92,122,204,.3)'], [1, 'rgba(92,122,204,0)']]);
    pen.strokeStyle = 'rgba(255,211,106,.55)'; pen.lineWidth = 3 * u; pen.strokeRect(36 * u, 36 * u, w - 72 * u, h - 72 * u);
  }
}

  // Find the words of one passage in one version. Shared by the Faith page and the cite page.
var loaded = {};
function called(book, chapter) { return (book.code === 'PSA' ? 'Psalm' : book.name) + ' ' + chapter; }
function bookFile(b, code) { var at = dataFile(code, b.code); loaded[at] = loaded[at] || fetch(at).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).catch(function (e) { delete loaded[at]; throw e; }); return loaded[at]; }
// The words of a passage in one version, or null when that version does not have them. gaps: verses inside it without words.
function take(data, chapter, from, to) {
  var words = [], numbered = {}, gaps = [];
  for (var v = from; v <= to; v++) { var said = data.chapters[chapter][v]; if (said) { words.push(said); numbered[v] = said; } else gaps.push({ verse: v, note: data.notes.some(function (n) { return n.chapter === chapter && n.verse === v; }) }); }
  return words.length ? { text: words.join(' '), verses: numbered, gaps: gaps } : null;
}
// What a reader should know before quoting: verses this version leaves out, or numbers in its own way.
function caution(version, b, chapter, from, to, gaps) {
  var out = gaps.map(function (g) { return 'The ' + version.name + (g.note ? ' gives verse ' + g.verse + ' only as a note' : ' leaves out verse ' + g.verse) + ', so it is not in these words.'; });
  var off = numberedApart(version, b.code, chapter) || shiftedIn(version, b.code, chapter).some(function (r) { return from <= r[1] && to >= r[0]; });
  if (off) out.push('The ' + version.name + ' numbers the verses here differently from most Bibles, so check that these are the words you want.');
  return out.join(' ');
}
function versesIn(data, chapter) { return Math.max.apply(null, Object.keys(data.chapters[chapter]).map(Number)); }
// Gives { passage } when there are words to show, or { why } when there are not.
function findPassage(typed, code) {
  var no = function (why) { return Promise.resolve({ why: why }); };
  var ref = parseReference(typed), version = versionOf(code), moved = '';
  if (!typed.trim()) return no('Type a passage, such as John 3:16.');
  if (!ref) return no('We could not find that reference. Try a form like John 3:16-18.');
  if (ref.verse === 0) return no('The first verse is ' + called(ref.book, ref.chapter) + ':1.');
  if (ref.through) return no('A credit covers one chapter. Get one for ' + called(ref.book, ref.chapter) + ' and another for ' + called(ref.book, ref.through) + '.');
  var single = ref.book.chapters === 1 && !ref.chapter; if (single) ref.chapter = 1;
  if (!ref.chapter) return no('Add a chapter, such as ' + called(ref.book, 1) + '.');
  if (ref.verse) {
    var a = samePlace(code, ref.book.code, ref.chapter, ref.verse), z = samePlace(code, ref.book.code, ref.chapter, ref.last || ref.verse);
    if (a[0] !== z[0]) return no('The ' + version.name + ' prints part of that passage in another chapter. Get one credit for ' + (code === 'WEB' ? 'Romans 14:24-26 and another for the rest of Romans 16.' : 'Romans 16:25-27 and another for the rest of Romans 14.'));
    if (a[0] !== ref.chapter) { moved = 'The ' + version.name + ' prints these words at ' + called(ref.book, a[0]) + ':' + a[1] + (z[1] > a[1] ? '–' + z[1] : '') + '.'; ref = { book: ref.book, chapter: a[0], verse: a[1], last: z[1] }; }
  }
  return bookFile(ref.book, code).then(function (data) {
    var count = versesIn(data, ref.chapter), from = ref.verse || 1, to = ref.verse ? (ref.last || ref.verse) : count;
    if (from > count || from < 1 || to > count) return { why: called(ref.book, ref.chapter) + ' has ' + count + ' verses in the ' + version.name + '.' };
    var words = take(data, ref.chapter, from, to); if (!words) return { why: 'The ' + version.name + ' has no words at that verse.' };
    var whole = !ref.verse && !single, label = called(ref.book, ref.chapter) + (whole ? '' : ':' + from + (to > from ? '–' + to : ''));
    var place = ref.chapter + (whole ? '' : '-' + from + (to > from ? '-' + to : ''));
    return { passage: { book: ref.book, chapter: ref.chapter, from: from, to: to, whole: whole, version: version, reference: label, url: 'https://vaultsparkstudios.com' + versionAddress(code, ref.book.slug, place), text: words.text, verses: words.verses, caution: [moved, caution(version, ref.book, ref.chapter, from, to, words.gaps)].filter(Boolean).join(' ') } };
  }, function () { return { why: 'The passage did not load. Check your connection and try again.' }; });
}
// The passage that arrives in the page itself, so every tool works before anything loads.
function pagePassage(quote) {
  var link = quote.querySelector('footer a'), first = parseReference(link.textContent), words = quote.querySelector('p').textContent, verses = {}; verses[first.verse] = words;
  return { book: first.book, chapter: first.chapter, from: first.verse, to: first.verse, whole: false, version: versionOf('WEB'), reference: link.textContent, url: quote.cite, text: words, verses: verses, caution: '' };
}
function askedFor(p) { return p.reference.replace('–', '-'); }
function askAddress(p) { return '/faith/cite/?ref=' + encodeURIComponent(askedFor(p)) + (p.version.code === 'WEB' ? '' : '&in=' + p.version.code); }
function websiteQuote(p) { return '<blockquote cite="' + p.url.replace(/&/g, '&amp;') + '">\n  <p>' + p.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>\n  <footer><a href="' + p.url.replace(/&/g, '&amp;') + '">' + p.reference + '</a>, ' + p.version.name + '</footer>\n</blockquote>'; }
function withCredit(p) { return p.text + '\n' + p.reference + ', ' + p.version.name + '\n' + p.url; }
function showQuote(quote, p) {
  var link = quote.querySelector('footer a'); quote.cite = link.href = p.url; quote.querySelector('p').textContent = p.text; link.textContent = p.reference; quote.querySelector('[data-version]').textContent = p.version.name;
}
// A different passage each day, in the same order for everyone.
function todaysPassage() {
  var all = [], day = new Date(); TOPICS.forEach(function (t) { t.passages.forEach(function (p, i) { (all[i] = all[i] || []).push(p); }); }); all = [].concat.apply([], all);
  var p = all[Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 864e5) % all.length], b = BOOKS.filter(function (x) { return x.code === p.book; })[0];
  return called(b, p.chapter) + ':' + p.from + (p.to > p.from ? '-' + p.to : '');
}

  // Choose a verse with buttons: book, chapter, verse, then a longer passage or another version.
// pick(reference, code) is called with each finished choice. The page answers with expect() when a passage starts to load,
// then show() when it is on the page, or back() when it could not be shown. A new choice builds on the one still loading.
function versePicker(box, pick) {
  var now = null, goal = null, draft = null, step = null, turn = 0, panel = box.querySelector('.fq-panel'), buttons = {};
  box.querySelectorAll('[data-step]').forEach(function (b) { buttons[b.dataset.step] = b; });
  function el(tag, props, kids) { var node = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach(function (k) { node.append(k); }); return node; }
  function base() { return goal || now; }
  function labels() {
    var d = draft || base(), at = base(), psalm = d.book.code === 'PSA';
    buttons.book.textContent = d.book.name; buttons.chapter.textContent = d.chapter ? (psalm ? 'Psalm ' : 'Chapter ') + d.chapter : 'Chapter';
    buttons.from.textContent = draft ? 'Verse' : at.whole ? 'Whole chapter' : 'Verse ' + at.from;
    buttons.to.textContent = !draft && !at.whole && at.to > at.from ? 'to verse ' + at.to : 'Add verses';
    buttons.code.textContent = at.code.name; buttons.chapter.disabled = d.book.chapters === 1; buttons.from.disabled = !d.chapter; buttons.to.disabled = !!draft || at.whole;
  }
  function close(focus) {
    var was = step; step = null; draft = null; turn++; panel.hidden = true; panel.replaceChildren();
    Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-expanded', 'false'); }); labels();
    if (focus && was) buttons[was].focus({ preventScroll: true });
  }
  function choice(text, value, on, name) { var b = el('button', { type: 'button', textContent: text }); b.dataset.value = value; if (on) b.setAttribute('aria-current', 'true'); if (name) b.setAttribute('aria-label', name); return b; }
  // While something loads, the panel itself holds the keyboard. Once the reader has gone elsewhere, it stays with them.
  function fill(title, nodes, late) {
    var told = el('p', { className: 'fq-title', textContent: title }), here = !late || panel.contains(document.activeElement); told.setAttribute('role', 'status');
    panel.hidden = false; if (here) panel.focus({ preventScroll: true }); panel.replaceChildren.apply(panel, [told].concat(nodes)); panel.scrollTop = 0;
    var first = panel.querySelector('[aria-current]') || panel.querySelector('button:not(:disabled)'); if (!first) return;
    if (here) first.focus({ preventScroll: true }); if (first.offsetTop + first.offsetHeight > panel.clientHeight) panel.scrollTop = first.offsetTop - panel.clientHeight / 2;
  }
  function grid(buttons) { return el('div', { className: 'fq-grid' }, buttons); }
  function open(which) {
    var mine = ++turn, d = draft || base(), at = base(); step = which; labels();
    Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-expanded', String(k === which)); });
    if (which === 'book') return fill('Choose a book', TESTAMENTS.map(function (t) { return el('section', {}, [el('h3', { textContent: t[0] }), el('div', { className: 'fq-books' }, BOOKS.filter(function (b) { return t[1].indexOf(b.group) >= 0; }).map(function (b) { return choice(b.name, b.code, b === d.book); }))]); }));
    if (which === 'chapter') return fill('Choose a chapter of ' + d.book.name, [grid(Array.from({ length: d.book.chapters }, function (_, i) { return choice(String(i + 1), i + 1, i + 1 === d.chapter, called(d.book, i + 1)); }))]);
    if (which === 'code') return fill('Choose a version', [el('div', { className: 'fq-versions' }, TRANSLATIONS.map(function (t) { return choice(t.name, t.code, t === at.code); }))]);
    fill('Loading ' + called(d.book, d.chapter) + '…', []);
    bookFile(d.book, at.code.code).then(function (data) {
      if (mine !== turn) return;
      var count = versesIn(data, d.chapter), list = [], from = which === 'to' ? at.from : 1;
      if (which === 'from' && d.book.chapters > 1) list.push(choice('Whole chapter', 'all', !draft && at.whole));
      if (which === 'to') list.push(choice('Only verse ' + from, from, at.to === from));
      for (var v = which === 'to' ? from + 1 : 1; v <= count; v++) {
        var has = !!data.chapters[d.chapter][v], b = choice(String(v), v, !draft && !at.whole && v === (which === 'to' ? at.to : at.from), called(d.book, d.chapter) + ':' + v + (has ? '' : ', no words in this version'));
        b.disabled = !has; list.push(b);
      }
      fill(which === 'to' ? 'Where does the passage end?' : 'Choose a verse of ' + called(d.book, d.chapter), [grid(list)], true);
    }).catch(function () { if (mine === turn) fill('The verses did not load. Check your connection, then choose the button again.', [], true); });
  }
  function send(book, chapter, from, to, code) { pick(called(book, chapter) + (from ? ':' + from + (to > from ? '-' + to : '') : ''), code || base().code.code); }
  box.addEventListener('click', function (event) {
    var b = event.target.closest('button'); if (!b) return;
    if (b.dataset.today !== undefined) { close(); pick(todaysPassage(), base().code.code); return; }
    if (b.dataset.step) { if (step === b.dataset.step) close(true); else open(b.dataset.step); return; }
    var value = b.dataset.value, d = draft || base(), was = step; if (!value) return;
    if (was === 'book') { var book = BOOKS.filter(function (x) { return x.code === value; })[0]; draft = { book: book, chapter: book.chapters === 1 ? 1 : 0 }; open(book.chapters === 1 ? 'from' : 'chapter'); return; }
    if (was === 'chapter') { draft = { book: d.book, chapter: Number(value) }; open('from'); return; }
    var place = base(); close(true);
    if (was === 'code') send(place.book, place.chapter, place.whole ? 0 : place.from, place.to, value);
    else if (was === 'to') send(place.book, place.chapter, place.from, Number(value));
    else send(d.book, d.chapter, value === 'all' ? 0 : Number(value), 0);
  });
  box.addEventListener('keydown', function (event) { if (event.key === 'Escape' && step) { event.stopPropagation(); close(true); } });
  panel.tabIndex = -1; box.hidden = false;
  return {
    version: function () { return base().code.code; },
    expect: function (typed, code) {
      var ref = parseReference(typed), fine = ref && !ref.through && ref.verse !== 0 && (ref.chapter || ref.book.chapters === 1);
      goal = fine ? { book: ref.book, chapter: ref.chapter || 1, from: ref.verse || 1, to: ref.last || ref.verse || 1, whole: !ref.verse, code: versionOf(code) } : null; close();
    },
    show: function (p) {
      // A panel opened while this passage was loading stays, as long as it is about this passage.
      var same = goal && goal.book === p.book && goal.chapter === p.chapter && goal.from === p.from && goal.code === p.version;
      now = { book: p.book, chapter: p.chapter, from: p.from, to: p.to, whole: p.whole, code: p.version }; goal = null; if (step && !same) close(true); else labels();
    },
    back: function () { goal = null; close(!!step); },
  };
}

  function el(tag, props, kids) { var node = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach(function (k) { node.append(k); }); return node; }
  var byCode = {}; BOOKS.forEach(function (b) { byCode[b.code] = b; });

  var find = document.querySelector('.ft-search[data-source]');
  if (find) {
    var list = document.querySelector('.ft-hits'), say = document.querySelector('[data-search-say]'), texts = {}, within = find.elements['in'];
    var run = function (query) {
      var ref = parseReference(query);
      var code = within.value, turn = run.turn = (run.turn || 0) + 1, whole = texts[code];
      if (ref && ref.chapter) { location.href = versionAddress(code, ref.book.slug, addressOf(ref).split('#')[1]); return; }
      say.textContent = whole ? '' : 'Loading the text…';
      whole = texts[code] = whole || fetch(textFile(code)).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (file) { return file.text; });
      whole.then(function (text) {
        if (turn !== run.turn) return;
        var found = search(text, query);
        history.replaceState(null, '', '?q=' + encodeURIComponent(query) + (code === 'WEB' ? '' : '&in=' + code));
        say.textContent = found.total === 0 ? 'No verse has all of those words. Try fewer words.' : found.total === 1 ? '1 verse' : found.total.toLocaleString('en-US') + ' verses' + (found.total > found.hits.length ? '. Showing the first ' + found.hits.length + '.' : '');
        list.replaceChildren.apply(list, found.hits.map(function (hit) {
          var m = hit.at.match(/^(\S+) (\d+):(\d+)$/), book = byCode[m[1]];
          return el('li', {}, [el('a', { href: versionAddress(code, book.slug, m[2] + '-' + m[3]), textContent: book.name + ' ' + m[2] + ':' + m[3] }), el('p', { textContent: hit.text })]);
        }));
      }).catch(function () { delete texts[code]; if (turn === run.turn) say.textContent = 'The text did not load. Check your connection and search again.'; });
    };
    find.addEventListener('submit', function (event) { event.preventDefault(); var q = find.elements.q.value.trim(); if (q) run(q); });
    // A new translation searches again. A reference waits for the button, so the arrow keys can pass through the list.
    within.addEventListener('change', function () { var q = find.elements.q.value.trim(), ref = parseReference(q); if (q && !(ref && ref.chapter)) run(q); });
    var asked = new URLSearchParams(location.search).get('q'), askedIn = versionOf((new URLSearchParams(location.search).get('in') || '').toUpperCase()); if (askedIn) within.value = askedIn.code;
    if (asked) { find.elements.q.value = asked; run(asked); }
  }

  function copyText(value, status, done) {
    if (!navigator.clipboard) { status.textContent = 'Select the text to copy it.'; return; }
    navigator.clipboard.writeText(value).then(function () { status.textContent = done; }, function () { status.textContent = 'The browser blocked copying.'; });
  }

  // The place and the verses this browser saved in the reader.
  var mine = document.querySelector('.ft-saved');
  if (mine) {
    var shelf = mine.querySelector('ol'), told2 = mine.querySelector('[role="status"]'), resume = document.querySelector('[data-resume]');
    var stored = function (key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
    var verses = function () { var list = stored('vs_bible_saved'); return Array.isArray(list) ? list.filter(function (s) { return s && byCode[s.code] && s.c >= 1 && s.from >= 1 && s.to >= s.from && typeof s.text === 'string'; }) : []; };
    var named = function (s) { return called(byCode[s.code], s.c) + ':' + s.from + (s.to > s.from ? '–' + s.to : ''); };
    var where = function (s) { return addressOf({ book: byCode[s.code], chapter: s.c, verse: s.from, last: s.to }); };
    var place = stored('vs_bible_place');
    if (place && byCode[place.code] && place.chapter >= 1 && place.chapter <= byCode[place.code].chapters) { resume.href = addressOf({ book: byCode[place.code], chapter: place.chapter }); resume.textContent = 'Continue: ' + called(byCode[place.code], place.chapter); resume.parentNode.hidden = false; }
    var fill = function () {
      var all = verses(); mine.hidden = !all.length && !mine.contains(document.activeElement);
      shelf.replaceChildren.apply(shelf, all.map(function (s) {
        var drop = el('button', { type: 'button', textContent: 'Remove' }); drop.setAttribute('aria-label', 'Remove ' + named(s));
        drop.addEventListener('click', function () {
          var left = verses().filter(function (o) { return !(o.code === s.code && o.c === s.c && o.from === s.from && o.to === s.to); });
          try { localStorage.setItem('vs_bible_saved', JSON.stringify(left)); } catch (e) { /* private mode */ }
          mine.querySelector('h2').focus(); fill(); told2.textContent = named(s) + ' removed.';
        });
        return el('li', {}, [el('a', { href: where(s), textContent: named(s) }), el('p', { textContent: s.text }), drop]);
      }));
    };
    mine.querySelector('[data-copy-all]').addEventListener('click', function () { copyText(verses().map(function (s) { return s.text + '\n' + named(s) + ', World English Bible Classic\n' + location.origin + where(s); }).join('\n\n'), told2, 'Copied'); });
    fill(); window.addEventListener('pageshow', fill);
  }

  // Credits, quote checks and verse images, all made from one passage.
  var cite = document.querySelector('.fc');
  if (cite) {
    var ask = cite.querySelector('.ft-search'), answer = cite.querySelector('[data-cite-say]'), passage = null, turn = 0;
    var box = cite.querySelector('.fc-words'), copied = cite.querySelectorAll('[data-copied]'), check = cite.querySelector('.fc-check'), verdict = cite.querySelector('.fc-verdict'), marks = cite.querySelector('.fc-marks'), gapNote = cite.querySelector('.fc-gap');
    var canvas = cite.querySelector('[data-verse-image]'), shape = cite.querySelector('[name="shape"]'), drawn = cite.querySelector('[data-image-say]'), keepImage = cite.querySelector('[data-download]'), sendImage = cite.querySelector('[data-share-image]'), copyImage = cite.querySelector('[data-copy-image]'), sendLink = cite.querySelector('[data-share]');
    var todayIs = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    // When a choice has no words to show, the page says why and keeps the passage it has.
    var find1 = function (typed, quiet, code) {
      var mine = ++turn; code = code || picker.version(); picker.expect(typed, code);
      return findPassage(typed, code).then(function (found) {
        if (mine !== turn) return;
        if (found.why) { picker.back(); answer.textContent = found.why; return; }
        passage = found.passage; ask.elements.q.value = askedFor(passage); show();
        if (!quiet) { answer.textContent = passage.reference + ' is ready.' + (passage.caution ? ' ' + passage.caution : ''); history.replaceState(null, '', askAddress(passage).replace('/faith/cite/', '')); }
      });
    };
    var picker = versePicker(cite.querySelector('[data-picker]'), function (typed, code) { find1(typed, false, code); });
    var show = function () {
      showQuote(box, passage); picker.show(passage);
      var forms = credits({ reference: passage.reference, url: passage.url, name: passage.version.name }), styles = citations({ reference: passage.reference, url: passage.url, accessed: todayIs(), name: passage.version.name, code: passage.version.code });
      forms['Website (HTML)'] = websiteQuote(passage);
      ['MLA', 'APA', 'Chicago', 'BibTeX'].forEach(function (k) { forms[k] = styles[k]; });
      cite.querySelector('.fc-list').replaceChildren.apply(cite.querySelector('.fc-list'), Object.keys(forms).map(function (k) {
        var button = el('button', { type: 'button', className: 'fa-copy', textContent: 'Copy' }); button.setAttribute('aria-label', 'Copy: ' + k); button.dataset.copy = forms[k];
        return el('li', {}, [el('h3', { textContent: k }), el('pre', { className: 'fa-code', tabIndex: 0, textContent: forms[k] }), button]);
      }));
      gapNote.textContent = passage.caution; cite.querySelector('.fc-other').replaceChildren();
      copied.forEach(function (c) { c.textContent = ''; }); verdict.textContent = ''; marks.replaceChildren(); cite.querySelector('.fc-key').hidden = true;
      cite.querySelectorAll('[data-named]').forEach(function (n) { n.textContent = passage.reference + ', ' + passage.version.name; }); paint();
    };
    // The background, then the words. Where the background is too bright or dark behind the words, a soft band evens it out.
    var scenes = {}; SCENES.forEach(function (s) { scenes[s.id] = s; });
    var chosenScene = function () { var on = cite.querySelector('[name="scene"]:checked'); return scenes[on && on.value] || SCENES[0]; };
    var light = function (c) { return c.reduce(function (sum, v, i) { v /= 255; return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); }, 0); };
    var rgb = function (hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); };
    var calm = function (pen, w, h, scene, top, bottom, side, soft, colors) {
      var small = el('canvas', { width: 40, height: 40 }), look = small.getContext('2d', { willReadFrequently: true }), dark = light(rgb(scene.ink)) < 0.4, inks = colors.map(function (c) { return light(rgb(c)); });
      for (var i = 0; i < 14; i++) {
        look.drawImage(canvas, w * side, top, w * (1 - 2 * side), bottom - top, 0, 0, 40, 40);
        var data = look.getImageData(0, 0, 40, 40).data, all = []; for (var p = 0; p < data.length; p += 4) all.push(light([data[p], data[p + 1], data[p + 2]]));
        all.sort(function (a, b) { return a - b; }); var at = all[Math.floor(all.length * (dark ? 0.03 : 0.97))];
        if (Math.min.apply(null, inks.map(function (ink) { return (Math.max(ink, at) + 0.05) / (Math.min(ink, at) + 0.05); })) >= 4.7) return;
        var reach = h * soft, band = pen.createLinearGradient(0, top - reach, 0, bottom + reach), tint = dark ? '255,250,236' : '8,9,24', edge = reach / (bottom - top + 2 * reach);
        band.addColorStop(0, 'rgba(' + tint + ',0)'); band.addColorStop(edge, 'rgba(' + tint + ',.13)'); band.addColorStop(1 - edge, 'rgba(' + tint + ',.13)'); band.addColorStop(1, 'rgba(' + tint + ',0)'); pen.fillStyle = band; pen.fillRect(0, top - reach, w, bottom - top + 2 * reach);
      }
    };
    var paint = function () {
      var size = shape.value.split('x').map(Number), w = size[0], h = size[1], pen = canvas.getContext('2d'), unit = Math.min(w, h) / 1080, serif = 'Georgia, "Times New Roman", serif', scene = chosenScene();
      canvas.width = w; canvas.height = h; drawScene(pen, w, h, scene.id, passage.book, BOOKS);
      pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
      var wide = w - 150 * unit, top = h * (scene.top || 0) + 90 * unit, room = h * (1 - scene.foot) - top - 190 * unit, font = 84 * unit, lines;
      for (;; font -= 2 * unit) {
        pen.font = font + 'px ' + serif; lines = ['']; var fits = true;
        passage.text.split(' ').forEach(function (word) { var next = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + word; if (pen.measureText(next).width <= wide) lines[lines.length - 1] = next; else { lines.push(word); if (pen.measureText(word).width > wide) fits = false; } });
        if ((fits && lines.length * font * 1.36 <= room) || font < 30 * unit) break;
      }
      var tooLong = font < 30 * unit; [keepImage, sendImage, copyImage].forEach(function (b) { b.disabled = tooLong; }); canvas.hidden = tooLong;
      drawn.textContent = tooLong ? passage.reference + ' is too long for an image. Choose fewer verses.' : '';
      if (tooLong) return;
      var line = font * 1.36, y = top + (room - lines.length * line) / 2 + font, foot = y + lines.length * line + 24 * unit;
      // First behind all the words, then once more behind the small credit.
      calm(pen, w, h, scene, y - font, foot + 66 * unit, 0.06, 0.09, [scene.ink]); calm(pen, w, h, scene, foot - 44 * unit, foot + 64 * unit, w > h ? 0.3 : 0.16, 0.06, [scene.accent, scene.soft]);
      pen.fillStyle = scene.ink; pen.font = font + 'px ' + serif; lines.forEach(function (words, i) { pen.fillText(words, w / 2, y + i * line); });
      pen.fillStyle = scene.accent; pen.font = 'bold ' + 42 * unit + 'px ' + serif; pen.fillText(passage.reference, w / 2, foot);
      pen.fillStyle = scene.soft; pen.font = 27 * unit + 'px system-ui, sans-serif'; pen.fillText(passage.version.name + ' · vaultsparkstudios.com/faith', w / 2, foot + 50 * unit);
      canvas.setAttribute('aria-label', passage.text + ' ' + passage.reference + ', ' + passage.version.name + '. Background: ' + scene.name);
    };
    ask.addEventListener('submit', function (event) { event.preventDefault(); find1(ask.elements.q.value); });
    // The backgrounds to choose from, each drawn small. The last choice waits in this browser.
    var choices = cite.querySelector('.fc-scenes'), liked = null; try { liked = localStorage.getItem('vs_verse_scene'); } catch (e) { /* private mode */ }
    var first = pagePassage(box);
    SCENES.forEach(function (s, i) {
      var small = el('canvas', { width: 132, height: 132 }), input = el('input', { type: 'radio', name: 'scene', value: s.id, checked: scenes[liked] ? s.id === liked : i === 0 }); small.setAttribute('aria-hidden', 'true');
      drawScene(small.getContext('2d'), 132, 132, s.id, first.book, BOOKS); choices.append(el('label', {}, [input, small, el('span', { textContent: s.name })]));
    });
    choices.addEventListener('change', function () { paint(); try { localStorage.setItem('vs_verse_scene', chosenScene().id); } catch (e) { /* private mode */ } });
    shape.addEventListener('change', paint);
    var fileName = function () { return passage.reference.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + shape.value + '.png'; };
    // Share the picture, the words and the link together, where the device can.
    var canShareFiles = false; try { canShareFiles = !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch (e) { /* not here */ }
    sendImage.hidden = !canShareFiles; copyImage.hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
    sendImage.addEventListener('click', function () {
      var p = passage; canvas.toBlob(function (blob) { navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })], title: p.reference, text: p.reference + ', ' + p.version.name + '\n' + p.url }).catch(function (e) { if (e.name !== 'AbortError') drawn.textContent = 'This device could not share the image. Download it instead.'; }); }, 'image/png');
    });
    copyImage.addEventListener('click', function () {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(function (done) { canvas.toBlob(done, 'image/png'); }) })]).then(function () { drawn.textContent = 'Image copied. Paste it into a message, slide or document.'; }, function () { drawn.textContent = 'The browser blocked copying. Download the image instead.'; });
    });
    cite.querySelector('[data-copy-words]').addEventListener('click', function () { copyText(withCredit(passage), answer, passage.reference + ' copied with its credit.'); });
    sendLink.addEventListener('click', function () { if (navigator.share) navigator.share({ title: passage.reference, text: passage.text, url: passage.url }).catch(function () { /* closed by the reader */ }); else copyText(passage.url, answer, 'Link copied.'); });
    keepImage.addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        var link = el('a', { href: URL.createObjectURL(blob), download: fileName() });
        document.body.append(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000); drawn.textContent = 'Image saved.';
      }, 'image/png');
    });
    cite.addEventListener('click', function (event) {
      var button = event.target.closest('.fa-copy'); if (!button) return;
      var from = button.dataset.copy || button.closest('[data-copy-from]').querySelector('pre,p').textContent;
      copyText(from, button.closest('.fa-band').querySelector('[data-copied]'), 'Copied');
    });
    check.addEventListener('submit', function (event) {
      event.preventDefault();
      var typed = check.elements.quote.value, found = typed.length > 8000 ? { result: 'long', parts: [] } : compareQuote(typed, passage.text, passage.verses);
      // Say the differences too. Screen readers do not all announce underlined and crossed-out words.
      var listed = function (kind, title) { var all = found.parts.filter(function (p) { return p.kind === kind; }); return all.length ? ' ' + title + ': ' + all.slice(0, 5).map(function (p) { return p.text.length > 60 ? p.text.slice(0, 60).replace(/ [^ ]*$/, '') + '…' : p.text; }).join('; ') + (all.length > 5 ? '; and ' + (all.length - 5) + ' more' : '') + '.' : ''; };
      verdict.textContent = { empty: 'Paste the words you want to check.', long: 'That is too long to check at once. Paste a shorter part.', exact: 'Exact match. These are the words of ' + passage.reference + '.', words: 'Every word matches ' + passage.reference + '. The punctuation or capital letters differ.', different: 'The words differ from ' + passage.reference + '.' + listed('missing', 'Missing') + listed('extra', 'Not in the passage'), none: 'None of these words match ' + passage.reference + '. Check the reference above.' }[found.result];
      verdict.dataset.result = found.result;
      marks.replaceChildren.apply(marks, found.result === 'different' ? found.parts.reduce(function (out, p) { out.push(p.kind === 'same' ? p.text : el(p.kind === 'extra' ? 'del' : 'ins', { textContent: p.text }), ' '); return out; }, []) : []);
      cite.querySelector('.fc-key').hidden = found.result !== 'different';
      // The words may be another version's. Say which one, so the credit can name it.
      var others = cite.querySelector('.fc-other'), mineNow = passage; others.replaceChildren();
      if (found.result !== 'different' && found.result !== 'none') return;
      Promise.all(TRANSLATIONS.filter(function (t) { return t !== mineNow.version; }).map(function (t) { return bookFile(mineNow.book, t.code).then(function (data) { var a = samePlace(t.code, mineNow.book.code, mineNow.chapter, mineNow.from), z = samePlace(t.code, mineNow.book.code, mineNow.chapter, mineNow.to), fits = a[0] === z[0] && data.chapters[z[0]][z[1]] !== undefined, words = fits && take(data, a[0], a[1], z[1]), same = words && compareQuote(typed, words.text, words.verses).result; return same === 'exact' || same === 'words' ? t : null; }, function () { return null; }); })).then(function (hits) {
        hits = hits.filter(Boolean); if (!hits.length || passage !== mineNow || check.elements.quote.value !== typed) return;
        var use = el('button', { type: 'button', textContent: 'Credit the ' + hits[0].name }); use.addEventListener('click', function () { find1(mineNow.reference, false, hits[0].code); ask.elements.q.focus(); });
        others.append('Your words match the ' + hits.map(function (t) { return t.name; }).join(' and the ') + '. ', use);
      });
    });
    cite.querySelectorAll('[data-live]').forEach(function (n) { n.hidden = false; });
    // The page arrives with one passage in it. Every tool works with that until another one loads.
    passage = first; show();
    var query = new URLSearchParams(location.search), wanted = query.get('ref'), code = (query.get('in') || '').toUpperCase(), version = versionOf(code);
    if (code && !version) answer.textContent = 'We do not have ' + code.slice(0, 12) + ', so this is the World English Bible Classic.';
    if (wanted || version) find1(wanted || passage.reference, true, version ? version.code : 'WEB').then(function () { if (location.hash) { var to = document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView(); } });
  }

  var plan = document.querySelector('.ft-plan');
  if (plan) {
    var days = document.querySelector('.ft-days'), told = document.querySelector('[data-plan-say]');
    var read = function () { try { return JSON.parse(localStorage.getItem('vs_bible_plan')) || {}; } catch (e) { return {}; } };
    var keep = function (value) { try { localStorage.setItem('vs_bible_plan', JSON.stringify(value)); } catch (e) { /* private mode */ } };
    var draw = function (state) {
      var parts = makePlan(state.what, state.days), done = state.done || [];
      var count = function () { told.textContent = done.length + ' of ' + parts.length + ' days done' + (state.days > parts.length ? '. At one chapter a day, this plan takes ' + parts.length + ' days.' : ''); };
      days.replaceChildren.apply(days, parts.map(function (day, i) {
        var box = el('input', { type: 'checkbox', checked: done.indexOf(i) >= 0 });
        box.addEventListener('change', function () { done = done.filter(function (d) { return d !== i; }); if (box.checked) done.push(i); state.done = done; keep(state); count(); });
        var links = []; day.forEach(function (r, n) { if (n) links.push(', '); links.push(el('a', { href: addressOf({ book: r.book, chapter: r.from }), textContent: r.book.name + ' ' + r.from + (r.to > r.from ? '–' + r.to : '') })); });
        return el('li', {}, [el('label', {}, [box, ' Day ' + (i + 1)]), el('span', {}, links)]);
      }));
      count();
    };
    plan.addEventListener('submit', function (event) {
      event.preventDefault();
      var state = { what: plan.elements.what.value, days: Number(plan.elements.days.value), done: [] }, old = read(), finished = (old.done || []).length;
      if (old.what === state.what && old.days === state.days) state.done = old.done || [];
      else if (finished && !window.confirm('You have finished ' + (finished === 1 ? '1 day' : finished + ' days') + ' of your current plan. Start a new plan and clear that?')) { plan.elements.what.value = old.what; plan.elements.days.value = old.days; return; }
      keep(state); draw(state);
    });
    var saved = read();
    if (saved.what && saved.days) { plan.elements.what.value = saved.what; plan.elements.days.value = saved.days; draw(saved); }
  }
})();
