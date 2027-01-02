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
