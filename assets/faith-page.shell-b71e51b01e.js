/* Faith page: find a reference, name the skyline towers, copy quotes and citations.
   The book list, quote and links are in the page and work without this file. */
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

  var root = document.querySelector('.fa');
  if (!root) return;
  var form = root.querySelector('.fa-find'), say = root.querySelector('.fa-find-say');
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var typed = form.elements.ref.value, ref = parseReference(typed);
    if (!typed.trim()) { say.textContent = 'Type a book, chapter or verse, such as Psalm 23.'; return; }
    if (!ref) { say.textContent = 'We could not find that reference. Try a form like John 3:16.'; return; }
    location.href = addressOf(ref);
  });

  // Offer the chapter this browser last had open.
  try {
    var place = JSON.parse(localStorage.getItem('vs_bible_place')), last = place && BOOKS.filter(function (b) { return b.code === place.code; })[0], resume = root.querySelector('[data-resume]');
    if (last && place.chapter >= 1 && place.chapter <= last.chapters) { resume.href = addressOf({ book: last, chapter: place.chapter }); resume.textContent = 'Continue: ' + (last.code === 'PSA' ? 'Psalm' : last.name) + ' ' + place.chapter; resume.hidden = false; }
  } catch (e) { /* private mode */ }

  var sky = root.querySelector('.fa-sky'), name = root.querySelector('.fa-sky-name');
  function show(event) {
    var tower = event.target.closest('a');
    if (!tower) return;
    name.textContent = tower.dataset.name; name.classList.add('is-on');
    var half = name.offsetWidth / 2 + 8, x = tower.offsetLeft + tower.offsetWidth / 2;
    sky.style.setProperty('--x', Math.min(sky.clientWidth - half, Math.max(half, x)) + 'px');
    sky.style.setProperty('--y', tower.offsetHeight + 'px');
  }
  sky.addEventListener('pointerover', show);
  sky.addEventListener('pointerleave', function () { name.classList.remove('is-on'); });

  var quote = root.querySelector('.fa-quote'), out = root.querySelector('.fa-code'), copied = root.querySelector('[data-copied]'), said = root.querySelector('[data-quote-say]'), forms = {}, turn = 0;
  if (!quote) return;
  var today = new Date(), day = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  // Everything below the buttons follows the verse that is chosen: the words, every citation and the link to the image maker.
  var show = function (p) {
    showQuote(quote, p); picker.show(p); now = p; root.querySelector('.fc-gap').textContent = p.caution;
    forms = citations({ reference: p.reference, url: p.url, accessed: day, name: p.version.name, code: p.version.code }); forms.HTML = websiteQuote(p);
    out.textContent = forms[root.querySelector('.fa-tabs [aria-selected="true"]').dataset.form]; root.querySelector('[data-make-image]').href = askAddress(p) + '#c-image';
  };
  var now = pagePassage(quote), picker = versePicker(root.querySelector('[data-picker]'), function (typed, code) {
    var mine = ++turn; picker.expect(typed, code); findPassage(typed, code).then(function (found) { if (mine !== turn) return; if (found.why) { picker.back(); said.textContent = found.why; return; } show(found.passage); copied.textContent = ''; said.textContent = found.passage.reference + ' is ready.'; });
  });
  show(now);
  root.querySelector('[data-copy-words]').addEventListener('click', function () {
    if (!navigator.clipboard) { said.textContent = 'Select the words to copy them.'; return; }
    navigator.clipboard.writeText(withCredit(now)).then(function () { said.textContent = now.reference + ' copied with its credit.'; }, function () { said.textContent = 'The browser blocked copying.'; });
  });
  root.querySelectorAll('.fa-tabs button').forEach(function (tab, index, all) {
    tab.addEventListener('click', function () {
      all.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); t.tabIndex = t === tab ? 0 : -1; });
      out.textContent = forms[tab.dataset.form]; copied.textContent = '';
    });
    tab.addEventListener('keydown', function (event) {
      var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (step) { var next = all[(index + step + all.length) % all.length]; next.focus(); next.click(); }
    });
  });
  root.querySelector('.fa-copy').addEventListener('click', function () {
    if (!navigator.clipboard) { copied.textContent = 'Select the text above to copy it.'; return; }
    navigator.clipboard.writeText(out.textContent).then(function () { copied.textContent = 'Copied'; }, function () { copied.textContent = 'The browser blocked copying.'; });
  });
})();
