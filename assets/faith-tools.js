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
function citations({ reference, url, accessed }) {
  const day = new Date(accessed + 'T00:00:00Z'), show = o => day.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
  const long = show({ month: 'long', day: 'numeric', year: 'numeric' });
  return {
    plain: `${reference}, World English Bible Classic, ${url}`,
    MLA: `World English Bible Classic. eBible.org. VaultSpark Studios, ${url}. Accessed ${day.getUTCDate()} ${['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'][day.getUTCMonth()]} ${day.getUTCFullYear()}. ${reference}.`,
    APA: `World English Bible Classic. (n.d.). eBible.org. Retrieved ${long}, from ${url} (${reference})`,
    Chicago: `${reference} (World English Bible Classic), accessed ${long}, ${url}.`,
    BibTeX: `@misc{web-classic,\n  title = {World English Bible Classic},\n  publisher = {eBible.org},\n  note = {${reference}. Accessed ${accessed}},\n  url = {${url}}\n}`,
  };
}

/** Credit lines for the places people quote Scripture, in the order a creator is likely to need them. */
function credits({ reference, url }) {
  return {
    'Video or podcast description': `Scripture: ${reference}, World English Bible Classic (public domain). Read along: ${url}`,
    'On screen': `${reference} · World English Bible Classic`,
    'Social post': `${reference} (World English Bible Classic) ${url}`,
    'Slide, print or book': `${reference}, World English Bible Classic (public domain), ${url}`,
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
  function el(tag, props, kids) { var node = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach(function (k) { node.append(k); }); return node; }
  var byCode = {}; BOOKS.forEach(function (b) { byCode[b.code] = b; });

  var find = document.querySelector('.ft-search[data-source]');
  if (find) {
    var list = document.querySelector('.ft-hits'), say = document.querySelector('[data-search-say]'), whole = null;
    var run = function (query) {
      var ref = parseReference(query);
      if (ref && ref.chapter) { location.href = addressOf(ref); return; }
      say.textContent = whole ? '' : 'Loading the text…';
      whole = whole || fetch(find.dataset.source).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (file) { return file.text; });
      whole.then(function (text) {
        var found = search(text, query);
        history.replaceState(null, '', '?q=' + encodeURIComponent(query));
        say.textContent = found.total === 0 ? 'No verse has all of those words. Try fewer words.' : found.total === 1 ? '1 verse' : found.total.toLocaleString('en-US') + ' verses' + (found.total > found.hits.length ? '. Showing the first ' + found.hits.length + '.' : '');
        list.replaceChildren.apply(list, found.hits.map(function (hit) {
          var m = hit.at.match(/^(\S+) (\d+):(\d+)$/), book = byCode[m[1]];
          return el('li', {}, [el('a', { href: addressOf({ book: book, chapter: m[2], verse: m[3] }), textContent: book.name + ' ' + m[2] + ':' + m[3] }), el('p', { textContent: hit.text })]);
        }));
      }).catch(function () { whole = null; say.textContent = 'The text did not load. Check your connection and search again.'; });
    };
    find.addEventListener('submit', function (event) { event.preventDefault(); var q = find.elements.q.value.trim(); if (q) run(q); });
    var asked = new URLSearchParams(location.search).get('q');
    if (asked) { find.elements.q.value = asked; run(asked); }
  }

  function called(book, chapter) { return (book.code === 'PSA' ? 'Psalm' : book.name) + ' ' + chapter; }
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
    var ask = cite.querySelector('.ft-search'), answer = cite.querySelector('[data-cite-say]'), passage = null, files = {};
    var box = cite.querySelector('.fc-words'), head = box.querySelector('footer a'), copied = cite.querySelectorAll('[data-copied]'), check = cite.querySelector('.fc-check'), verdict = cite.querySelector('.fc-verdict'), marks = cite.querySelector('.fc-marks');
    var canvas = cite.querySelector('canvas'), shape = cite.querySelector('[name="shape"]'), drawn = cite.querySelector('[data-image-say]'), keepImage = cite.querySelector('[data-download]');
    var todayIs = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var book = function (b) { files[b.code] = files[b.code] || fetch('/api/bible-' + b.code + '.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).catch(function (e) { delete files[b.code]; throw e; }); return files[b.code]; };
    var find1 = function (typed, quiet) {
      var ref = parseReference(typed), turn = find1.turn = (find1.turn || 0) + 1;
      if (!typed.trim()) { answer.textContent = 'Type a passage, such as John 3:16.'; return; }
      if (!ref) { answer.textContent = 'We could not find that reference. Try a form like John 3:16-18.'; return; }
      if (ref.through) { answer.textContent = 'A credit covers one chapter. Get one for ' + called(ref.book, ref.chapter) + ' and another for ' + called(ref.book, ref.through) + '.'; return; }
      var single = ref.book.chapters === 1 && !ref.chapter; if (single) ref.chapter = 1;
      if (!ref.chapter) { answer.textContent = 'Add a chapter, such as ' + called(ref.book, 1) + '.'; return; }
      book(ref.book).then(function (data) {
        if (turn !== find1.turn) return;
        var chapter = data.chapters[ref.chapter], count = Object.keys(chapter).length, from = ref.verse || 1, to = ref.verse ? (ref.last || ref.verse) : count, words = [], numbered = {};
        if (from > count || from < 1 || to > count) { answer.textContent = called(ref.book, ref.chapter) + ' has ' + count + ' verses.'; return; }
        for (var v = from; v <= to; v++) if (chapter[v]) { words.push(chapter[v]); numbered[v] = chapter[v]; }
        if (!words.length) { answer.textContent = 'This translation gives that verse only as a note.'; return; }
        var whole = !ref.verse && !single, label = called(ref.book, ref.chapter) + (whole ? '' : ':' + from + (to > from ? '–' + to : ''));
        passage = { book: ref.book, reference: label, url: 'https://vaultsparkstudios.com' + addressOf({ book: ref.book, chapter: ref.chapter, verse: whole ? null : from, last: to }), text: words.join(' '), verses: numbered };
        show(); answer.textContent = quiet ? '' : label + ' is ready.';
        if (!quiet) history.replaceState(null, '', '?ref=' + encodeURIComponent(label.replace('–', '-')));
      }).catch(function () { if (turn === find1.turn) answer.textContent = 'The passage did not load. Check your connection and try again.'; });
    };
    var show = function () {
      box.cite = passage.url; box.querySelector('p').textContent = passage.text; head.href = passage.url; head.textContent = passage.reference;
      var forms = credits(passage), styles = citations({ reference: passage.reference, url: passage.url, accessed: todayIs() });
      forms['Website (HTML)'] = '<blockquote cite="' + passage.url + '">\n  <p>' + passage.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>\n  <footer><a href="' + passage.url + '">' + passage.reference + '</a>, World English Bible Classic</footer>\n</blockquote>';
      ['MLA', 'APA', 'Chicago', 'BibTeX'].forEach(function (k) { forms[k] = styles[k]; });
      cite.querySelector('.fc-list').replaceChildren.apply(cite.querySelector('.fc-list'), Object.keys(forms).map(function (k) {
        var button = el('button', { type: 'button', className: 'fa-copy', textContent: 'Copy' }); button.setAttribute('aria-label', 'Copy: ' + k); button.dataset.copy = forms[k];
        return el('li', {}, [el('h3', { textContent: k }), el('pre', { className: 'fa-code', tabIndex: 0, textContent: forms[k] }), button]);
      }));
      copied.forEach(function (c) { c.textContent = ''; }); verdict.textContent = ''; marks.replaceChildren(); cite.querySelector('.fc-key').hidden = true;
      cite.querySelectorAll('[data-named]').forEach(function (n) { n.textContent = passage.reference; }); paint();
    };
    var paint = function () {
      var size = shape.value.split('x').map(Number), w = size[0], h = size[1], pen = canvas.getContext('2d'), unit = Math.min(w, h) / 1080, serif = 'Georgia, "Times New Roman", serif';
      canvas.width = w; canvas.height = h;
      var fillWith = function (gradient, stops) { stops.forEach(function (s) { gradient.addColorStop(s[0], s[1]); }); pen.fillStyle = gradient; pen.fillRect(0, 0, w, h); };
      fillWith(pen.createLinearGradient(0, 0, 0, h), [[0, '#0b1026'], [0.55, '#2c2347'], [1, '#6b3430']]);
      fillWith(pen.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, Math.max(w, h) * 0.62), [[0, 'rgba(255,214,130,.95)'], [0.3, 'rgba(226,132,58,.6)'], [1, 'rgba(226,132,58,0)']]);
      var ground = h * 0.17, gap = 3 * unit, side = 30 * unit, step = (w - side * 2 + gap) / BOOKS.length;
      BOOKS.forEach(function (b, i) { var tall = ground * (0.14 + 0.86 * Math.sqrt(b.chapters / 150)); pen.fillStyle = b === passage.book ? '#ffd36a' : '#0d1226'; pen.fillRect(side + i * step, h - tall, step - gap, tall); });
      pen.textAlign = 'center'; pen.textBaseline = 'alphabetic';
      var wide = w - 150 * unit, top = 90 * unit, room = h - ground - top - 210 * unit, font = 84 * unit, lines;
      for (;; font -= 2 * unit) {
        pen.font = font + 'px ' + serif; lines = ['']; var fits = true;
        passage.text.split(' ').forEach(function (word) { var next = lines[lines.length - 1] + (lines[lines.length - 1] ? ' ' : '') + word; if (pen.measureText(next).width <= wide) lines[lines.length - 1] = next; else { lines.push(word); if (pen.measureText(word).width > wide) fits = false; } });
        if ((fits && lines.length * font * 1.36 <= room) || font < 30 * unit) break;
      }
      var tooLong = font < 30 * unit; keepImage.disabled = tooLong; canvas.hidden = tooLong;
      drawn.textContent = tooLong ? passage.reference + ' is too long for an image. Choose fewer verses.' : '';
      if (tooLong) return;
      var line = font * 1.36, y = top + (room - lines.length * line) / 2 + font;
      pen.fillStyle = '#fff'; lines.forEach(function (words, i) { pen.fillText(words, w / 2, y + i * line); });
      var foot = y + lines.length * line + 24 * unit;
      pen.fillStyle = '#ffd98a'; pen.font = 'bold ' + 42 * unit + 'px ' + serif; pen.fillText(passage.reference, w / 2, foot);
      pen.fillStyle = '#f5e8d2'; pen.font = 27 * unit + 'px system-ui, sans-serif'; pen.fillText('World English Bible Classic · vaultsparkstudios.com/faith', w / 2, foot + 50 * unit);
      canvas.setAttribute('aria-label', passage.text + ' ' + passage.reference + ', World English Bible Classic');
    };
    ask.addEventListener('submit', function (event) { event.preventDefault(); find1(ask.elements.q.value); });
    shape.addEventListener('change', function () { if (passage) paint(); });
    keepImage.addEventListener('click', function () {
      if (!passage) return;
      canvas.toBlob(function (blob) {
        var link = el('a', { href: URL.createObjectURL(blob), download: passage.reference.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + shape.value + '.png' });
        document.body.append(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 10000); drawn.textContent = 'Image saved.';
      }, 'image/png');
    });
    cite.addEventListener('click', function (event) {
      var button = event.target.closest('.fa-copy'); if (!button) return;
      var from = button.dataset.copy || button.closest('[data-copy-from]').querySelector('pre,p').textContent;
      copyText(from, button.closest('.fa-band').querySelector('[data-copied]'), 'Copied');
    });
    check.addEventListener('submit', function (event) {
      event.preventDefault(); if (!passage) return;
      var typed = check.elements.quote.value, found = typed.length > 8000 ? { result: 'long', parts: [] } : compareQuote(typed, passage.text, passage.verses);
      // Say the differences too. Screen readers do not all announce underlined and crossed-out words.
      var listed = function (kind, title) { var all = found.parts.filter(function (p) { return p.kind === kind; }); return all.length ? ' ' + title + ': ' + all.slice(0, 5).map(function (p) { return p.text.length > 60 ? p.text.slice(0, 60).replace(/ [^ ]*$/, '') + '…' : p.text; }).join('; ') + (all.length > 5 ? '; and ' + (all.length - 5) + ' more' : '') + '.' : ''; };
      verdict.textContent = { empty: 'Paste the words you want to check.', long: 'That is too long to check at once. Paste a shorter part.', exact: 'Exact match. These are the words of ' + passage.reference + '.', words: 'Every word matches ' + passage.reference + '. The punctuation or capital letters differ.', different: 'The words differ from ' + passage.reference + '.' + listed('missing', 'Missing') + listed('extra', 'Not in the passage'), none: 'None of these words match ' + passage.reference + '. Check the reference above.' }[found.result];
      verdict.dataset.result = found.result;
      marks.replaceChildren.apply(marks, found.result === 'different' ? found.parts.reduce(function (out, p) { out.push(p.kind === 'same' ? p.text : el(p.kind === 'extra' ? 'del' : 'ins', { textContent: p.text }), ' '); return out; }, []) : []);
      cite.querySelector('.fc-key').hidden = found.result !== 'different';
    });
    cite.querySelectorAll('[data-live]').forEach(function (n) { n.hidden = false; });
    // The page arrives with one passage in it. Every tool works with that until another one loads.
    var shown = box.querySelector('p').textContent, first = parseReference(head.textContent);
    passage = { book: first.book, reference: head.textContent, url: box.cite, text: shown, verses: {} }; passage.verses[first.verse] = shown; show();
    var wanted = new URLSearchParams(location.search).get('ref'); if (wanted) { ask.elements.q.value = wanted; find1(wanted, true); }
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
