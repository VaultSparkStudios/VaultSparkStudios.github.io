/* Read one version of the Bible, or several side by side. Everything runs in this browser. */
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

  // Compare versions word for word. The page build and the browser both use this file, so they always agree.

/**
 * Mark the words of one version that the other does not have in the same order.
 * The parts always join back to the exact text. apart: 0 when every word matches, 1 when none does.
 */
function markWords(base, text) {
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
function wordsAt(data, code, book, chapter, verse) {
  const [c, v] = samePlace(code, book, chapter, verse);
  const text = data.chapters[c]?.[v];
  if (text) return { text, at: c === chapter ? null : `${c}:${v}` };
  const note = data.notes.find(n => n.chapter === c && n.verse === v);
  if (note && text === '') return { text: '', why: 'Given only as a note: ' + note.text };
  return { text: '', why: v > Math.max(...Object.keys(data.chapters[c]).map(Number)) ? `This chapter has no verse ${v} in this version.` : 'This version leaves this verse out.' };
}

/** One chapter in several versions. h(tag, attributes, children) makes a node, or a string when the page is built. */
function compareChapter(h, { book, chapter, versions, marks }) {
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

  // Full-screen reading: the menu, footer and everything else leave, and only the Scripture stays.
// The view also holds while the reader goes from book to book. bar: the reading controls. marks: what the place is measured by.
function fullView(root, bar, marks, say) {
  var html = document.documentElement, button = root.querySelector('[data-full]'), lock = null, wasNative = false, leaving = false, lastY = 0, hold = null;
  function on() { return html.classList.contains('faith-full'); }
  function remember(full) { try { if (full) sessionStorage.setItem('vs_bible_full', '1'); else sessionStorage.removeItem('vs_bible_full'); } catch (e) { /* private mode */ } }
  // Keep the words being read at the same height while the page around them changes.
  function grip() {
    var edge = bar.getBoundingClientRect().bottom, all = root.querySelectorAll(marks);
    if (!all.length || all[0].getBoundingClientRect().top > edge + 200) return null;
    for (var i = 0; i < all.length; i++) { var box = all[i].getBoundingClientRect(); if (box.bottom > edge + 4 || i === all.length - 1) return { node: all[i], gap: box.top - edge }; }
  }
  function settle() { if (!hold) return; window.scrollBy(0, hold.node.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - hold.gap); lastY = window.scrollY; }
  // Once the reader moves the page, their place wins, even when the browser is still changing its window.
  ['wheel', 'touchmove'].forEach(function (kind) { window.addEventListener(kind, function () { hold = null; }, { passive: true }); });
  window.addEventListener('keydown', function (event) { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(event.key) >= 0) hold = null; }, true);
  // Phones dim after a minute or so. Keep the screen on while someone reads in this view.
  function awake() {
    if (!navigator.wakeLock || document.visibilityState !== 'visible' || !on() || lock) return;
    navigator.wakeLock.request('screen').then(function (l) { if (!on()) { l.release(); return; } lock = l; l.addEventListener('release', function () { lock = null; }); }, function () { /* not allowed here */ });
  }
  function set(full, native) {
    if (full === on()) return;
    bar.classList.remove('is-away'); hold = grip(); html.classList.toggle('faith-full', full); remember(full);
    button.setAttribute('aria-pressed', String(full)); button.setAttribute('aria-label', full ? 'Exit full screen' : 'Full screen'); button.title = full ? 'Exit full screen' : 'Full screen';
    var word = button.querySelector('span'); if (word) word.textContent = full ? 'Exit' : 'Full screen';
    if (!full && !hold) window.scrollTo(0, 0); settle();
    // The browser changes the window size a moment later. After that the reader is free to move, so let go of this place.
    var mine = hold; setTimeout(function () { if (hold === mine) hold = null; }, 700);
    if (full) {
      awake(); if (native && html.requestFullscreen) html.requestFullscreen({ navigationUI: 'hide' }).catch(function () { /* the menu is hidden all the same */ });
      if (native) say(window.matchMedia('(pointer: coarse)').matches ? 'Full screen. The controls leave as you read. Tap the page to bring them back.' : 'Full screen. The controls leave as you read. Scroll up to bring them back, or press Escape to exit.');
    } else { if (lock) lock.release(); if (document.fullscreenElement) document.exitFullscreen().catch(function () { /* already closed */ }); }
  }
  button.addEventListener('click', function () { set(!on(), true); });
  window.addEventListener('pagehide', function () { leaving = true; }); window.addEventListener('pageshow', function () { leaving = false; });
  document.addEventListener('visibilitychange', awake);
  document.addEventListener('fullscreenchange', function () {
    var native = !!document.fullscreenElement; requestAnimationFrame(settle);
    // Escape closes the browser's full screen first. Leave this view with it, but not when the reader is only opening another book.
    if (wasNative && !native) setTimeout(function () { if (!leaving && !document.fullscreenElement) set(false); }, 150);
    wasNative = native;
  });
  function busy() { return bar.querySelector(':focus-visible') || bar.querySelector('[aria-expanded="true"]'); }
  window.addEventListener('scroll', function () {
    var y = window.scrollY, by = y - lastY; if (Math.abs(by) < 8) return; lastY = y; if (on()) bar.classList.toggle('is-away', by > 0 && y > 160 && !busy());
  }, { passive: true });
  document.addEventListener('pointermove', function (event) { if (event.pointerType === 'mouse' && event.clientY < 70) bar.classList.remove('is-away'); }, { passive: true });
  bar.addEventListener('focusin', function () { bar.classList.remove('is-away'); });
  root.addEventListener('click', function (event) {
    if (!on() || bar.contains(event.target) || event.target.closest('a,button,input,select,textarea,summary,label') || String(window.getSelection())) return;
    bar.classList.toggle('is-away');
  });
  button.hidden = false;
  try { if (sessionStorage.getItem('vs_bible_full')) set(true, false); } catch (e) { /* private mode */ }
  return { on: on, leave: function () { set(false); button.focus({ preventScroll: true }); } };
}

  var root = document.querySelector('.fv'); if (!root) return;
  var text = root.querySelector('.fv-text'), cols = root.querySelector('.fv-cols'), say = root.querySelector('[data-say]'), legend = root.querySelector('.fv-key'), near = root.querySelector('.fv-near'), bar = root.querySelector('.fv-bar');
  var bookBox = root.querySelector('[name="book"]'), chapterBox = root.querySelector('[name="chapter"]'), markBox = root.querySelector('[name="marks"]'), chips = Array.prototype.slice.call(root.querySelectorAll('[name="in"]'));
  // state: what is on the page. goal: what the reader asked for last. They differ only while a book loads.
  var files = {}, state = { book: BOOKS.filter(function (b) { return b.code === 'JHN'; })[0], codes: ['WEB', 'KJV'] }, goal = state, turn = 0, last = null;
  var sizes = ['1rem', '1.12rem', '1.28rem', '1.48rem'], size = 1;
  function load(name) { try { return localStorage.getItem(name); } catch (e) { return null; } }
  function keep(name, value) { try { localStorage.setItem(name, value); } catch (e) { /* private mode */ } }
  function h(tag, attributes, kids) { var node = document.createElement(tag); Object.keys(attributes).forEach(function (k) { if (k === 'style') node.style.setProperty(attributes[k].split(':')[0], attributes[k].split(':')[1]); else node.setAttribute(k, attributes[k]); }); node.append.apply(node, kids); return node; }
  function known(list) { return TRANSLATIONS.map(function (t) { return t.code; }).filter(function (c) { return list.indexOf(c) >= 0; }); }
  function called(chapter) { return (state.book.code === 'PSA' ? 'Psalm' : state.book.name) + ' ' + chapter; }
  function tell(words) { delete say.dataset.ready; say.textContent = words; }
  function get(code, book) {
    var at = dataFile(code, book.code);
    files[at] = files[at] || fetch(at).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).catch(function (e) { delete files[at]; throw e; });
    return files[at].then(function (data) { return Object.assign({}, versionOf(code), { data: data }); });
  }
  function address(hash) { return location.pathname + '?book=' + state.book.slug + '&in=' + state.codes.join(',') + (hash ? '#' + hash : ''); }
  function applySize() { root.style.setProperty('--fv-size', sizes[size]); root.querySelector('[data-size="-1"]').disabled = size === 0; root.querySelector('[data-size="1"]').disabled = size === sizes.length - 1; }

  // The verse at the top of the screen, so a change of versions keeps the reader's place. Nothing when the text is still below.
  function place() {
    var edge = bar.getBoundingClientRect().bottom; if (text.getBoundingClientRect().top > edge) return null;
    var chapter = document.getElementById(chapterBox.value), rows = chapter ? chapter.querySelectorAll('.fv-v[id]') : []; for (var i = 0; i < rows.length; i++) if (rows[i].getBoundingClientRect().bottom > edge + 36) return rows[i].id;
    return chapterBox.value;
  }
  function showChoices() { bookBox.value = state.book.code; chips.forEach(function (chip) { chip.checked = state.codes.indexOf(chip.value) >= 0; }); }
  // hash: the chapter, or the chapter and verse, to open at. Without one the page stays where it is.
  // next: the book and versions to show. The page keeps the old ones, and says so, when the new ones do not load.
  function draw(hash, quiet, next) {
    var mine = ++turn; goal = next = next || state;
    tell('Loading ' + next.book.name + '…');
    return Promise.all(next.codes.map(function (c) { return get(c, next.book); })).then(function (versions) {
      if (mine !== turn) return false;
      if (next.book !== state.book) last = null;
      state = next; var book = state.book, several = state.codes.length > 1, first = Math.min(book.chapters, Math.max(1, parseInt(hash, 10) || 1)), marks = markBox.checked;
      var make = function (c) { return compareChapter(h, { book: book, chapter: c, versions: versions, marks: marks }); };
      var names = versions.map(function (t) { return h('span', {}, [t.name]); });
      var opened = make(first); text.replaceChildren(opened); cols.replaceChildren.apply(cols, [h('span', {}, [])].concat(names));
      root.dataset.columns = !several ? 'one' : versions.length > 4 ? 'stack' : String(versions.length); root.style.setProperty('--n', versions.length);
      var plain = state.codes[0] === 'GNV' || (versions.length === 2 && state.codes[1] === 'GNV');
      legend.hidden = !several || !marks; markBox.parentNode.hidden = !several;
      legend.textContent = plain ? 'We do not mark the Geneva Bible, because its old spelling would mark almost every word.' : 'Marked words differ from the ' + versions[0].name + ', or come in a different order. Taller bars show verses where the wording differs more.' + (state.codes.indexOf('GNV') > 0 ? ' The Geneva Bible is not marked, because of its old spelling.' : '');
      showChoices();
      if (chapterBox.options.length !== book.chapters) chapterBox.replaceChildren.apply(chapterBox, Array.from({ length: book.chapters }, function (_, i) { return h('option', {}, [String(i + 1)]); }));
      chapterBox.value = String(first);
      var order = BOOKS.indexOf(book); near.replaceChildren.apply(near, [[-1, 'prev'], [1, 'next']].map(function (step) { var b = BOOKS[order + step[0]]; return b ? h('a', { rel: step[1], href: location.pathname + '?book=' + b.slug + '&in=' + state.codes.join(',') }, [step[0] < 0 ? '← ' + b.name : b.name + ' →']) : ''; }));
      document.title = book.name + (several ? ' in ' + versions.length + ' versions' : ', ' + versions[0].name) + ' | VaultSpark Studios';
      tell(book.name + ' is ready in ' + (several ? versions.length + ' versions.' : 'the ' + versions[0].name + '.'));
      say.dataset.ready = ''; if (hash) go(hash, quiet);
      // The rest of the book follows in short steps, so the page never freezes. Chapters added above do not move the words being read.
      var after = first + 1, before = first - 1;
      (function more() {
        if (mine !== turn || (after > book.chapters && before < 1)) return;
        var added = [], end = performance.now() + 16, below = after <= book.chapters;
        do { added.push(make(below ? after++ : before--)); } while (performance.now() < end && (below ? after <= book.chapters : before >= 1));
        if (below) text.append.apply(text, added);
        else { var hold = text.firstElementChild, was = hold.getBoundingClientRect().top; text.prepend.apply(text, added.reverse()); window.scrollBy(0, hold.getBoundingClientRect().top - was); }
        setTimeout(more, 0);
      })();
      return true;
    }).catch(function () {
      if (mine !== turn) return false;
      goal = state; showChoices(); tell(next.book.name + ' did not load' + (next === state ? '' : ', so this page has not changed') + '. Check your connection and try again.'); return false;
    });
  }
  // The chapter being read is the last one whose heading has come up to the bar.
  function chapterNow() { var edge = bar.getBoundingClientRect().bottom + 120, id = null; for (var n = text.firstElementChild; n && n.getBoundingClientRect().top <= edge; n = n.nextElementSibling) id = n.id; if (id) chapterBox.value = id; }
  function go(hash, quiet) {
    var m = hash.match(/^(\d+)(?:-(\d+))?(?:-(\d+))?$/); if (!m) return;
    text.querySelectorAll('.is-on').forEach(function (n) { n.classList.remove('is-on'); });
    var c = Number(m[1]), from = Number(m[2] || 0), to = Number(m[3] || from), chapter = document.getElementById(String(c));
    if (c < 1 || c > state.book.chapters) { tell(state.book.name + ' has ' + state.book.chapters + (state.book.chapters === 1 ? ' chapter.' : ' chapters.')); return; }
    if (!chapter) { draw(c + (from ? '-' + from + '-' + to : ''), quiet); return; }
    var row = from && document.getElementById(c + '-' + from); last = row ? row.id : String(c);
    if (m[2] && !row) tell(called(c) + ' has no verse ' + from + '.');
    to = Math.min(to, chapter.querySelectorAll('.fv-v[id]').length);
    for (var v = from; row && !quiet && v <= Math.max(from, to); v++) { var one = document.getElementById(c + '-' + v); if (one) one.classList.add('is-on'); }
    (row || chapter).scrollIntoView();
  }

  // One verse in every version, each with its own credit.
  function every(row) {
    var open = row.querySelector('.fv-all'), number = row.querySelector('.fv-n');
    if (open) { open.remove(); number.setAttribute('aria-expanded', 'false'); return; }
    var at = row.id.split('-').map(Number), book = state.book, codes = state.codes, box = h('div', { class: 'fv-all' }, [h('p', {}, ['Loading every version…'])]), reference = called(at[0]) + ':' + at[1];
    row.append(box); number.setAttribute('aria-expanded', 'true');
    Promise.all(TRANSLATIONS.map(function (t) { return get(t.code, book); })).then(function (all) {
      var cite = {}, told = h('p', { role: 'status' }, []), cards = all.map(function (t) {
        var found = wordsAt(t.data, t.code, book.code, at[0], at[1]), place = (found.at || at.join(':')).split(':'), off = numberedApart(t, book.code, at[0]) || shiftedAt(t, book.code, at[0], at[1]), name = (book.code === 'PSA' ? 'Psalm' : book.name) + ' ' + place.join(':');
        var url = 'https://vaultsparkstudios.com' + versionAddress(t.code, book.slug, place.join('-'));
        if (found.text) cite[t.code] = '/faith/cite/?ref=' + encodeURIComponent(name) + '&in=' + t.code;
        var copy = h('button', { type: 'button', 'aria-label': 'Copy ' + name + ', ' + t.name }, ['Copy with credit']);
        copy.addEventListener('click', function () {
          if (!navigator.clipboard) { told.textContent = 'Copying is not available in this browser.'; return; }
          navigator.clipboard.writeText(found.text + '\n' + credits({ reference: name, url: url, name: t.name })['Slide, print or book']).then(function () { told.textContent = name + ' copied, ' + t.name + '.'; }, function () { told.textContent = 'The browser blocked copying.'; });
        });
        return h('li', {}, [h('h4', {}, [t.name + (found.at ? ', ' + found.at : '')]), h('p', {}, [found.text || found.why])].concat(off ? [h('p', { class: 'fv-note' }, ['This version numbers the verses here differently, so this may be another verse.'])] : [], found.text ? [copy] : []));
      });
      box.replaceChildren(h('h3', {}, [reference + ' in every version']), h('ul', {}, cards), told);
      // Cite the first version on the page that has words here, at the number that version gives them.
      var best = codes.concat(Object.keys(cite)).filter(function (c) { return cite[c]; })[0];
      if (best) box.append(h('p', {}, [h('a', { href: cite[best] }, ['Cite this verse or make an image'])]));
    }).catch(function () { box.replaceChildren(h('p', { role: 'status' }, ['Some versions did not load. Check your connection, then close and open this verse again.'])); });
  }

  // Draw again with other versions or marks. A reader in the text keeps the place. At the top, a link leads back to it.
  function refresh(next) {
    var here = place(), back = here ? null : last;
    return draw(here, true, next).then(function (done) {
      if (!done) return false;
      history.replaceState(null, '', address(here || back)); if (back) last = back;
      if (back && back !== '1' && back !== '1-1') { delete say.dataset.ready; say.append(' ', h('a', { href: '#' + back }, ['Go back to ' + called(back.replace('-', ':'))])); }
      return true;
    });
  }

  // The choices sit at the top of the page. While someone reads, the Versions button brings them down into the bar.
  var form = root.querySelector('form'), opener = root.querySelector('[data-choose]'), panel = root.querySelector('.fv-panel'), rest = form.querySelector('.fv-more');
  function choices(open, back) {
    if (open === !panel.hidden) return;
    if (open) { form.style.minHeight = form.offsetHeight + 'px'; panel.append.apply(panel, Array.prototype.slice.call(form.children).filter(function (n) { return n !== rest; })); panel.hidden = false; chips[0].focus({ preventScroll: true }); }
    else { Array.prototype.slice.call(panel.children).forEach(function (n) { rest.before(n); }); panel.hidden = true; form.style.minHeight = ''; if (back) opener.focus({ preventScroll: true }); }
    opener.setAttribute('aria-expanded', String(open));
  }
  opener.hidden = false;
  opener.addEventListener('click', function () { if (panel.hidden && !place() && !full.on()) { chips[0].focus(); return; } choices(panel.hidden, true); });
  var full = fullView(root, bar, '.fv-c > header, .fv-c > h2, .fv-v', function (words) { tell(words); });
  document.addEventListener('keydown', function (event) { if (event.key !== 'Escape') return; if (!panel.hidden) choices(false, true); else if (full.on()) full.leave(); });
  document.addEventListener('pointerdown', function (event) { if (!panel.contains(event.target) && event.target !== opener) choices(false); });

  function follow(event) {
    var link = event.target.closest('a[href^="#"]'); if (!link) return;
    event.preventDefault(); var hash = link.getAttribute('href').slice(1);
    history.replaceState(null, '', address(hash));
    if (link.classList.contains('fv-n')) every(link.closest('.fv-v')); else go(hash);
  }
  text.addEventListener('click', follow); say.addEventListener('click', follow);
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  chips.forEach(function (chip) {
    chip.addEventListener('change', function () {
      var chosen = known(chips.filter(function (c) { return c.checked; }).map(function (c) { return c.value; }));
      if (!chosen.length) { chip.checked = true; tell('Keep at least one version.'); return; }
      refresh({ book: goal.book, codes: chosen }).then(function (done) { if (done) keep('vs_bible_versions', chosen.join(',')); });
    });
  });
  bookBox.addEventListener('change', function () { draw('1', false, { book: BOOKS.filter(function (b) { return b.code === bookBox.value; })[0], codes: goal.codes }).then(function (done) { if (done) history.replaceState(null, '', address('1')); }); });
  chapterBox.addEventListener('change', function () { var c = chapterBox.value; history.replaceState(null, '', address(c)); go(c); });
  markBox.addEventListener('change', function () { keep('vs_bible_marks', markBox.checked ? '1' : '0'); refresh(goal); });
  root.querySelectorAll('[data-size]').forEach(function (b) { b.addEventListener('click', function () { size = Math.min(sizes.length - 1, Math.max(0, size + Number(b.dataset.size))); applySize(); keep('vs_bible_size', String(size)); }); });
  window.addEventListener('hashchange', function () { go(location.hash.slice(1)); });
  var waiting = false; window.addEventListener('scroll', function () { if (waiting) return; waiting = true; requestAnimationFrame(function () { waiting = false; chapterNow(); last = place() || last; }); }, { passive: true });

  // The address decides what opens: ?book=john&in=WEB,KJV#3-16, or ?ref=John 3:16 from our other pages.
  var asked = new URLSearchParams(location.search), list = (asked.get('in') || '').toUpperCase().split(',').filter(Boolean), chosen = known(list), typed = asked.get('ref') && parseReference(asked.get('ref')), named = (asked.get('book') || '').toLowerCase(), hash = location.hash.slice(1);
  var wanted = typed ? typed.book : BOOKS.filter(function (b) { return b.slug === named || b.code.toLowerCase() === named; })[0], unknown = list.filter(function (c) { return !versionOf(c); });
  // Without versions in the address, use the reader's own choice. A link that says Compare always opens at least two.
  if (!chosen.length) { chosen = known((load('vs_bible_versions') || '').split(',')); if (wanted && chosen.length === 1) chosen = known(chosen[0] === 'WEB' ? ['WEB', 'KJV'] : ['WEB', chosen[0]]); }
  if (typed && typed.chapter) hash = typed.chapter + (typed.verse ? '-' + typed.verse + (typed.last > typed.verse ? '-' + typed.last : '') : '');
  if (load('vs_bible_marks') === '0') markBox.checked = false;
  var stored = load('vs_bible_size'); if (stored !== null && sizes[Number(stored)]) size = Number(stored);
  applySize(); root.classList.add('is-live');
  draw(hash, false, { book: wanted || state.book, codes: chosen.length ? chosen : state.codes }).then(function (done) {
    if (!done) return;
    if (typed) history.replaceState(null, '', address(hash));
    if (asked.get('ref') && !typed) tell('We could not find “' + asked.get('ref').slice(0, 60) + '”. Choose a book and chapter.');
    else if (unknown.length) tell('We do not have ' + unknown.join(', ').slice(0, 40) + '. This is ' + state.codes.map(function (c) { return 'the ' + versionOf(c).name; }).join(' and ') + '.');
  });
})();
