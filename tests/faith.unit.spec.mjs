import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { BOOKS, GROUPS, addressOf, citations, credits, makePlan, parseReference } from '../scripts/lib/faith/books.mjs';
import { bookData, indexData, lines, search } from '../scripts/lib/faith/data.mjs';
import { decode, differences, digest, fold, parseChapter, readBack, renderChapter, verseText } from '../scripts/lib/faith/scripture.mjs';
import { parseUsfm } from '../scripts/lib/faith/usfm.mjs';
import { compareQuote } from '../scripts/lib/faith/quote.mjs';
import { compareChapter, markWords, wordsAt } from '../scripts/lib/faith/compare.mjs';
import { TRANSLATIONS, dataFile, numberedApart, samePlace, shiftedAt, textFile, versionAddress, versionOf } from '../scripts/lib/faith/translations.mjs';
import { TOPICS } from '../scripts/lib/faith/topics.mjs';
import { loadTexts } from '../scripts/build-faith.mjs';

// The publisher's own web page for Revelation 1, kept to compare with the text files.
const page = fs.readFileSync(new URL('./fixtures/web-classic-revelation-1.htm', import.meta.url), 'utf8');

{ // test
const source = fs.readFileSync(new URL('./fixtures/web-classic-revelation-1.htm', import.meta.url), 'utf8');
const chapter = parseChapter(source, { book: 'Revelation', chapter: 1 });
const html = renderChapter(chapter);

test('Revelation 1 keeps all 20 verses and 11 notes', () => {
  assert.equal(chapter.verses, 20);
  assert.equal(chapter.notes.length, 11);
  assert.match(verseText(chapter)[17], /like a dead man\. He laid his right hand/);
});
test('the finished page says exactly what the source says', () => assert.deepEqual(differences(chapter, html), []));
test('a one-character change on the page is caught', () => {
  assert.deepEqual(differences(chapter, html.replace('Patmos', 'Patmoz')).map(d => d.verse), [9]);
  assert.deepEqual(differences(chapter, html.replace('blood—', 'blood-')).map(d => d.verse), [5]);
});
test('a missing verse is caught', () => {
  const cut = html.replace(/<span class="sv" data-v="16"[\s\S]*?<\/span>(?= <span class="sv" data-v="17")/, '');
  assert.notEqual(cut, html);
  assert.deepEqual(differences(chapter, cut).map(d => d.verse), [16]);
});
test('unknown source markup stops the build', () => {
  assert.throws(() => parseChapter(source.replace("<span class='wj'>", "<span class='zz'>"), { book: 'Revelation', chapter: 1 }), /unknown markup/);
});
test('every verse has one link target', () => {
  for (let v = 1; v <= 20; v++) assert.equal(html.split(`id="1-${v}"`).length, 2, String(v));
  assert.equal(Object.keys(readBack(html, 1)).length, 20);
});
test('no verse span holds only white space', () => assert.doesNotMatch(html, /<span class="sv"[^>]*>\s*<\/span>/));
test('a verse split by a paragraph is one verse with two parts', () => assert.equal(html.split('data-v="17"').length, 3));
}

{ // books.test
test('66 books, 1,189 chapters, unique codes, names and short forms', () => {
  assert.equal(BOOKS.length, 66);
  assert.equal(BOOKS.reduce((n, b) => n + b.chapters, 0), 1189);
  assert.equal(new Set(BOOKS.map(b => b.slug)).size, 66);
  const short = BOOKS.flatMap(b => [b.code.toLowerCase(), ...b.short]);
  assert.deepEqual(short.filter((s, i) => short.indexOf(s) !== i), []);
  assert.ok(BOOKS.every(b => GROUPS[b.group]));
});
test('references people actually type reach the right verse', () => {
  const cases = { 'John 3:16': '/faith/bible/john/#3-16', 'jn 3.16': '/faith/bible/john/#3-16', '1 Cor 13': '/faith/bible/1-corinthians/#13', 'I Corinthians 13:4-7': '/faith/bible/1-corinthians/#13-4-7', 'First John 4:8': '/faith/bible/1-john/#4-8', 'Psalm 23': '/faith/bible/psalms/#23', 'ps. 119:105': '/faith/bible/psalms/#119-105', 'Rev 1:8': '/faith/bible/revelation/#1-8', 'Jude 24': '/faith/bible/jude/#1-24', Genesis: '/faith/bible/genesis/', 'song of songs 2:1': '/faith/bible/song-of-solomon/#2-1', Isaiah: '/faith/bible/isaiah/' };
  for (const [typed, address] of Object.entries(cases)) { const ref = parseReference(typed); assert.ok(ref, typed); assert.equal(addressOf(ref), address, typed); }
});
test('a range opens where it starts, and impossible ranges are refused', () => {
  for (const [typed, address] of Object.entries({ 'Psalm 23-24': '/faith/bible/psalms/#23', 'Genesis 1:1-2:3': '/faith/bible/genesis/#1-1', 'Jude 3-5': '/faith/bible/jude/#1-3-5', 'Matthew 5–7': '/faith/bible/matthew/#5' })) assert.equal(addressOf(parseReference(typed)), address, typed);
  assert.equal(parseReference('Isaiah 52:13-53:12').through, 53); assert.equal(parseReference('Psalm 23-24').through, 24);
  for (const typed of ['John 3:16-3:18', 'John 3:16‑18', 'John 3:16−18']) { const ref = parseReference(typed); assert.equal(addressOf(ref), '/faith/bible/john/#3-16-18', typed); assert.equal(ref.through, null, typed); }
  for (const typed of ['Psalm 24-23', 'John 20-22', 'Genesis 2:1-1:3', 'Jude 5-3']) assert.equal(parseReference(typed), null, typed);
});
test('the whole-text file names the verses this translation gives only as notes', () => {
  const file = JSON.parse(fs.readFileSync(new URL('../api/bible-text.json', import.meta.url), 'utf8'));
  assert.deepEqual(file.text.split('\n').filter(l => l.endsWith('\t')).map(l => l.trim()), file.withoutText);
  assert.ok(file.withoutText.includes('ACT 8:37'));
});
test('impossible or unclear references are refused, not guessed', () => {
  for (const typed of ['', 'John 22', 'Genesis 51:1', 'Hezekiah 3:1', 'Jo 3:16', 'John 3:16-2', '3:16', '<script>']) assert.equal(parseReference(typed), null, typed);
});
test('citations name the translation, the verse and the address', () => {
  const all = citations({ reference: 'Revelation 1:8', url: 'https://vaultsparkstudios.com/faith/bible/revelation/#1-8', accessed: '2026-12-31' });
  for (const [style, text] of Object.entries(all)) { assert.match(text, /World English Bible Classic/, style); assert.match(text, /Revelation 1:8/, style); assert.match(text, /#1-8/, style); }
  assert.match(all.MLA, /Accessed 31 Dec\. 2026/);
  const month = m => citations({ reference: 'John 3:16', url: 'x', accessed: '2027-' + m + '-01' }).MLA.match(/Accessed 1 (\S+) 2027/)[1];
  assert.deepEqual(['05', '06', '07', '08', '09'].map(month), ['May', 'June', 'July', 'Aug.', 'Sept.']);
});

test('a reading plan covers every chapter once and shares them evenly', () => {
  for (const [what, days, chapters] of [['all', 365, 1189], ['new', 90, 260], ['gospels', 30, 89], ['wisdom', 31, 181], ['gospels', 500, 89]]) {
    const plan = makePlan(what, days), sizes = plan.map(d => d.reduce((n, r) => n + r.to - r.from + 1, 0));
    assert.equal(plan.length, Math.min(days, chapters)); assert.equal(sizes.reduce((a, b) => a + b), chapters);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, what);
  }
});
}

{ // data.test
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rev = BOOKS.find(b => b.code === 'REV');
const data = bookData(rev, [parseChapter(read('./fixtures/web-classic-revelation-1.htm'), { book: 'Revelation', chapter: 1 })], '2026-12-25');
const text = lines(data);

test('data files carry the exact words, the terms and a checksum', () => {
  assert.match(data.chapters[1][8], /^“I am the Alpha and the Omega,” says the Lord God, “who is and who was/);
  assert.equal(data.license, 'Public domain'); assert.match(data.trademark, /do not call the result/);
  const file = JSON.stringify(data), index = indexData([{ book: rev, data }], { 'REV.json': file }, '2026-12-25');
  assert.equal(index.books[0].verses, 20); assert.equal(index.books[0].sha256, digest(file));
  assert.equal(text.trim().split('\n').length, 20);
});
test('search finds words and phrases, not parts of words', () => {
  assert.deepEqual(search(text, 'golden lamp stands').hits.map(h => h.at), ['REV 1:12', 'REV 1:20', 'REV 1:13']);
  assert.deepEqual(search(text, '"two-edged sword"').hits.map(h => h.at), ['REV 1:16']);
  assert.equal(search(text, "don't be afraid").total, 1);
  assert.equal(search(text, 'phesus').total, 0);
  assert.equal(search(text, '(.*').total, 0);
});


test('search puts side-by-side words first and counts every match once', () => {
  const text = 'GEN 1:1\tthe living bird in water\nJHN 4:10\tgiven you living water\nJHN 7:38\trivers of living water\n';
  const found = search(text, 'living water');
  assert.deepEqual(found.hits.map(h => h.at), ['JHN 4:10', 'JHN 7:38', 'GEN 1:1']); assert.equal(found.total, 3);
  assert.equal(search(text, 'living water', 2).hits.length, 2);
});
}

{ // usfm.test
const source = parseChapter(fs.readFileSync(new URL('./fixtures/web-classic-revelation-1.htm', import.meta.url), 'utf8'), { book: 'Revelation', chapter: 1 });
/** Write the verified chapter as USFM, with the word markup the publisher uses. */
const asUsfm = c => ['\\id REV', '\\h Revelation', '\\mt1 The Revelation', `\\c ${c.chapter}`, ...c.blocks.map(b => '\\p\n' + b.items.map(i =>
  i.kind === 'verse' ? `\\v ${i.verse} ` : i.kind === 'note' ? `\\f + \\fr ${c.chapter}:${c.notes[i.note - 1].verse} \\ft ${c.notes[i.note - 1].text}\\f*`
    : (i.jesus ? '\\wj ' : '') + i.text.replace(/[A-Za-z]+/g, w => `\\${i.jesus ? '+' : ''}w ${w}|strong="G1"\\${i.jesus ? '+' : ''}w*`) + (i.jesus ? '\\wj*' : '')).join(''))].join('\n') + '\n';

test('a chapter written as USFM reads back as the verified chapter', () => {
  const { chapters } = parseUsfm(asUsfm(source), { book: 'Revelation' });
  assert.equal(chapters.length, 1);
  assert.deepEqual(verseText(chapters[0]), verseText(source));
  assert.deepEqual(chapters[0].notes, source.notes);
  assert.deepEqual(differences(chapters[0], renderChapter(chapters[0])), []);
  const spoken = c => c.blocks.flatMap(b => b.items).filter(i => i.jesus).map(i => i.text.replace(/\s+/g, ' ').trim());
  assert.deepEqual(spoken(chapters[0]), spoken(source));
});

const poem = '\\c 1\n\\ms1 BOOK 1\n\\d A song.\\f + \\fr 1:0 \\ft Title note.\\f*\n\\q1\n\\v 1 First line,\n\\q2 second line.\n\\b\n\\q1\n\\v 2 Third \\add line\\add*. \\qs Selah.\\qs*\n';
test('poetry keeps its lines, title and spacing', () => {
  const { chapters: [c], headings } = parseUsfm(poem, { book: 'Psalms' });
  assert.equal(c.title, 'A song.'); assert.deepEqual(c.titleNotes, ['Title note.']);
  assert.deepEqual(c.blocks.map(b => [b.style, !!b.gap]), [['q1', false], ['q2', false], ['q1', true]]);
  assert.deepEqual(verseText(c), { 1: 'First line, second line.', 2: 'Third line. Selah.' });
  assert.deepEqual(headings, [{ chapter: 1, after: 0, style: 'ms1', text: 'BOOK 1' }]);
  const html = renderChapter(c);
  assert.match(html, /<p class="sc-title">A song\.<\/p>/); assert.match(html, /<p class="q2">/); assert.match(html, /<p class="q1 gap">/);
  assert.deepEqual(differences(c, html), []);
  assert.equal(differences(c, html.replace('A song.', 'A son.')).length, 1, 'a changed title is found');
  assert.equal(differences(c, html.replace('second line', 'second lime')).length, 1, 'a changed line is found');
});

test('speakers and acrostic letters stay between the verses', () => {
  const { chapters: [c] } = parseUsfm('\\c 1\n\\d ALEPH\n\\q1\n\\v 1 One.\n\\qa BETH\n\\q1\n\\v 2 Two.\n\\sp Friends\n\\q1\n\\v 3 Three.\n', { book: 'Test' });
  assert.equal(c.title, 'ALEPH'); assert.deepEqual(c.blocks.filter(b => b.label).map(b => b.label), ['BETH', 'Friends']);
  assert.deepEqual(verseText(c), { 1: 'One.', 2: 'Two.', 3: 'Three.' });
  const html = renderChapter(c); assert.deepEqual(differences(c, html), []);
  assert.equal(differences(c, html.replace('BETH', 'BET')).length, 1, 'a changed label is found');
});
test('closing words after the last verse belong to that verse', () => {
  const { chapters: [c] } = parseUsfm('\\c 1\n\\d A prayer\n\\q1\n\\v 1 One.\n\\d For the music leader.\n', { book: 'Test' });
  assert.equal(c.title, 'A prayer'); assert.deepEqual(verseText(c), { 1: 'One. For the music leader.' });
});

test('anything unexpected stops the build', () => {
  for (const [bad, message] of [
    ['\\c 1\n\\p\n\\v 1 One \\zz two', /unknown marker/], ['\\c 1\n\\p\n\\v 2 Two', /verse 1 is missing/], ['\\c 2\n\\p\n\\v 1 One', /chapter 1 is missing/],
    ['\\c 1\n\\p\n\\v 1-2 Both', /plain number/], ['\\c 1\n\\p\nLost words \\v 1 One', /before verse 1/], ['\\c 1\n\\p\n\\v 1 \\wj Said', /middle of a verse/],
    ['\\c 1\n\\p\n\\v 1 One \\f + \\ft open', /middle of a verse/], ['\\c 1\n\\p\n\\v 1 One\n\\s1 Heading\n\\v 2 Two', /outside a paragraph/], ['\\c 1\n\\p\n', /no verses/],
  ]) assert.throws(() => parseUsfm(bad, { book: 'Test' }), message, bad);
});
}

test('every credit names the passage and the translation', () => {
  for (const [use, text] of Object.entries(credits({ reference: 'Revelation 1:1–20', url: 'https://vaultsparkstudios.com/faith/bible/revelation/#1-1-20' }))) { assert.match(text, /Revelation 1:1–20/, use); assert.match(text, /World English Bible Classic/, use); }
});
test('a quote check separates exact words, punctuation and real differences', () => {
  const verse = '“I am the Alpha and the Omega,” says the Lord God, “who is and who was and who is to come, the Almighty.”';
  const result = typed => compareQuote(typed, verse, { 8: verse }).result;
  assert.deepEqual(compareQuote(verse, verse), { result: 'exact', whole: true, parts: [] });
  assert.equal(result('8 "I am the Alpha and the Omega,"\nsays the Lord God'), 'exact', 'straight quotes, a verse number and a line break');
  assert.equal(result('who is and who was'), 'exact', 'part of a verse');
  assert.equal(result('i am the alpha and the omega says the Lord God'), 'words');
  assert.equal(result('   '), 'empty'); assert.equal(result('Genesis beginnings'), 'none');
  assert.deepEqual(compareQuote('I am the Alpha and Omega, says the Lord our God', verse).parts.filter(p => p.kind !== 'same'), [{ kind: 'missing', text: 'the' }, { kind: 'extra', text: 'our' }]);
  assert.equal(result('I am the Alpha and the Omegas'), 'different', 'a longer word is not a match');
});
test('a quote check skips verse numbers and hidden characters, and no other numbers', () => {
  const john = JSON.parse(fs.readFileSync(new URL('../api/bible-JHN.json', import.meta.url), 'utf8')).chapters[3], verses = { 16: john[16], 17: john[17] }, passage = john[16] + ' ' + john[17];
  const result = typed => compareQuote(typed, passage, verses).result;
  for (const typed of [`16 ${john[16]} 17 ${john[17]}`, `[16] ${john[16]}\n(17) ${john[17]}`, `¹⁶${john[16]} ¹⁷${john[17]}`, `3:16 ${john[16]}`, `16${john[16]}`, john[16].replace('loved', 'lo\u00adved').replace('world', '\u200bworld')]) assert.equal(result(typed), 'exact', typed);
  for (const typed of [john[16].replace('only', '2 only'), john[16].replace('only', '16 only'), '777 ' + john[16], john[16].replace('world', 'world2')]) assert.equal(result(typed), 'different', typed);
});
test('a quote check stays in one place in a long passage, and finds a skipped line', () => {
  const verses = JSON.parse(fs.readFileSync(new URL('../api/bible-REV.json', import.meta.url), 'utf8')).chapters[1], passage = Object.values(verses).join(' ');
  const changed = quote => compareQuote(quote, passage).parts.filter(p => p.kind !== 'same').map(p => [p.kind, p.text]);
  assert.deepEqual(changed('This is the Revelation of Jesus Christ, which the Lord gave him').sort(), [['extra', 'the Lord'], ['missing', 'God']]);
  assert.deepEqual(changed(verses[3] + ' ' + verses[5]), [['missing', verses[4].match(/[A-Za-z]+(?:[’-][A-Za-z]+)*/g).join(' ').replace(/’/g, "'")]]);
  for (const text of Object.values(verses)) assert.equal(compareQuote(text, passage).result, 'exact');
  assert.equal(compareQuote(passage, passage).whole, true);
});
test('a dash keeps two words apart in a quote check', () => {
  assert.equal(compareQuote('by his blood -- and he made', 'by his blood—and he made').result, 'exact');
  assert.equal(compareQuote('by his blood-and he made', 'by his blood—and he made').result, 'different');
});

test('every Faith page has its preview image, and every page address is in the sitemap', () => {
  const sitemap = fs.readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  for (const path of ['faith/', 'faith/bible/', 'faith/plan/', 'faith/use/', 'faith/cite/', 'faith/compare/', 'faith/topics/', 'faith/versions/', 'faith/series/', ...BOOKS.map(b => 'faith/bible/' + b.slug + '/')]) {
    const html = fs.readFileSync(new URL('../' + path + 'index.html', import.meta.url), 'utf8');
    const card = html.match(/property="og:image" content="https:\/\/vaultsparkstudios\.com\/([^"]+)"/)?.[1];
    assert.ok(card && fs.existsSync(new URL('../' + card, import.meta.url)), path + ' ' + card);
    assert.ok(sitemap.includes('<loc>https://vaultsparkstudios.com/' + path + '</loc>'), path);
  }
});
test('the finished page scripts are valid JavaScript', () => {
  for (const name of ['bible-reader', 'faith-page', 'faith-tools', 'faith-compare']) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(new URL('../assets/' + name + '.js', import.meta.url), 'utf8')), name);
});

{ // translations
const load = at => JSON.parse(fs.readFileSync(new URL('..' + at, import.meta.url), 'utf8'));
const plain = (tag, attributes, kids) => ({ tag, attributes, kids, text: kids.map(k => k.text ?? k).join('') });
const find = (node, test, out = []) => { if (test(node)) out.push(node); (node.kids || []).forEach(k => typeof k === 'object' && find(k, test, out)); return out; };

test('every translation has every book, and its whole-text file says the same', () => {
  for (const t of TRANSLATIONS) {
    const all = new Map(load(textFile(t.code)).text.trimEnd().split('\n').map(l => l.split('\t'))); let n = 0;
    for (const b of BOOKS) { const data = load(dataFile(t.code, b.code)); assert.equal(data.translation, t.name); assert.equal(Object.keys(data.chapters).length, b.chapters, t.code + b.code); for (const [c, verses] of Object.entries(data.chapters)) for (const [v, text] of Object.entries(verses)) { n++; assert.equal(all.get(`${b.code} ${c}:${v}`) ?? '', text); } }
    assert.equal(all.size, n, t.code); assert.ok(n > 31000, t.code);
  }
});
test('well-known verses are the words each translation is known for', () => {
  const at = (code, book, c, v) => load(dataFile(code, book)).chapters[c][v];
  assert.equal(at('KJV', 'PSA', 23, 1), 'The LORD is my shepherd; I shall not want.');
  assert.equal(at('KJV', 'JHN', 3, 16), 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.');
  assert.equal(at('ASV', 'PSA', 23, 1), 'Jehovah is my shepherd; I shall not want.');
  assert.equal(at('GNV', 'GEN', 1, 1), 'In the beginning God created the heauen and the earth.');
  assert.equal(at('YLT', 'GEN', 1, 1), 'In the beginning of God’s preparing the heavens and the earth —'.replace('’', at('YLT', 'GEN', 1, 1).includes('’') ? '’' : "'"));
  for (const b of BOOKS) assert.doesNotMatch(JSON.stringify(load(dataFile('KJV', b.code)).chapters), /¶/);
  assert.deepEqual(load('/api/bible-versions.json').translations.find(t => t.code === 'DBY').leavesOut, ['MAT 23:14', 'ACT 8:37', 'ACT 15:34']);
});
test('marking differences never changes a letter of the text', () => {
  for (const [book, c] of [['ROM', 8], ['PSA', 119], ['REV', 1], ['JOB', 39]]) {
    const web = load(dataFile('WEB', book)).chapters[c];
    for (const t of TRANSLATIONS) for (const [v, text] of Object.entries(load(dataFile(t.code, book)).chapters[c])) { const { parts, apart } = markWords(web[v] || '', text); assert.equal(parts.map(p => p.text).join(''), text, `${t.code} ${book} ${c}:${v}`); assert.ok(apart >= 0 && apart <= 1); }
  }
  assert.deepEqual(markWords('He loved the world', 'He so loved the whole world.').parts.filter(p => p.differs).map(p => p.text), ['so', 'whole']);
  assert.equal(markWords('“Don’t be afraid,”', "Don't be afraid").apart, 0, 'quotes and capitals are not different words');
  assert.equal(markWords('one two', 'three four').apart, 1);
});
test('the closing praise of Romans sits beside the same words', () => {
  const web = load(dataFile('WEB', 'ROM')), kjv = load(dataFile('KJV', 'ROM'));
  assert.deepEqual(wordsAt(kjv, 'KJV', 'ROM', 14, 24), { text: kjv.chapters[16][25], at: '16:25' });
  assert.deepEqual(wordsAt(web, 'WEB', 'ROM', 16, 27), { text: web.chapters[14][26], at: '14:26' });
  assert.match(wordsAt(web, 'WEB', 'ACT', 8, 37).why ?? wordsAt(load(dataFile('WEB', 'ACT')), 'WEB', 'ACT', 8, 37).why, /./);
  assert.match(wordsAt(load(dataFile('WEB', 'ACT')), 'WEB', 'ACT', 8, 37).why, /^Given only as a note: /);
  assert.equal(wordsAt(load(dataFile('DBY', 'ACT')), 'DBY', 'ACT', 8, 37).why, 'This version leaves this verse out.');
});
test('a comparison shows every verse of every version, and says when the numbers do not line up', () => {
  const chapter = (code, c, codes) => compareChapter(plain, { book: BOOKS.find(b => b.code === code), chapter: c, versions: codes.map(x => ({ ...versionOf(x), data: load(dataFile(x, code)) })), marks: true });
  const john = chapter('JHN', 3, ['WEB', 'KJV', 'YLT']), cells = find(john, n => n.attributes?.class === 'fv-t');
  assert.equal(cells.length, 36 * 3); assert.equal(cells.filter(c => c.attributes['data-in'] === 'KJV')[15].text, 'KJV ' + load(dataFile('KJV', 'JHN')).chapters[3][16]);
  assert.ok(find(john, n => n.tag === 'mark').length > 20);
  const job = chapter('JOB', 39, ['WEB', 'GNV']);
  assert.equal(find(job, n => n.tag === 'mark').length, 0); assert.match(job.text, /The Geneva Bible divides this chapter differently/);
  assert.equal(numberedApart(versionOf('GNV'), 'JOB', 39), true); assert.equal(numberedApart(versionOf('GNV'), 'JOB', 3), false);
  assert.equal(find(chapter('ACT', 8, ['DBY']), n => /^8-/.test(n.attributes?.id || '')).length, 40);
});
test('Habakkuk ends with the music note in every version, and letters keep their closing notes', () => {
  for (const t of TRANSLATIONS) assert.match(load(dataFile(t.code, 'HAB')).chapters[3][19], /instrum|Neginoth/i, t.code);
  const notes = BOOKS.filter(b => load(dataFile('KJV', b.code)).closing); assert.equal(notes.length, 14); assert.equal(load(dataFile('KJV', 'ROM')).closing, 'Written to the Romans from Corinthus, and sent by Phebe servant of the church at Cenchrea.');
  const romans = compareChapter(plain, { book: BOOKS.find(b => b.code === 'ROM'), chapter: 16, versions: [{ ...versionOf('KJV'), data: load(dataFile('KJV', 'ROM')) }], marks: true });
  assert.match(romans.text, /Written to the Romans from Corinthus/);
});
test('a line of scripture marked as a heading stops the build', () => {
  const books = new Map(BOOKS.map((b, i) => [`${String(i + 1).padStart(2, '0')}-${b.code}test.usfm`, Buffer.from('\\c 1\n\\p\n\\v 1 One.\n' + (b.code === 'EXO' ? '\\s2 Lost words\n\\p\n\\v 2 Two.\n' : ''))]));
  assert.throws(() => loadTexts(n => books.get(n), new Map([...books].map(([n, body]) => [n, digest(body)])), { id: 'test' }), /Exodus 1: this line would be left out: Lost words/);
});
test('every verse that matches a neighboring number better is listed, or was read and is fine', () => {
  // Read by hand on January 2, 2027. These share words with the verse beside them, but the numbers line up.
  const fine = new Set('WEB LEV 11:7|WEB LEV 11:18|WEB NUM 33:27|WEB NUM 33:28|WEB NUM 33:29|WEB JOB 40:11|WEB ISA 3:22|WEB HAB 1:11|WEB 2CO 3:8|WEB 1JN 3:6|ASV NUM 33:27|ASV NUM 33:28|ASV NUM 33:29|ASV 1JN 3:4|YLT 1CH 16:28|YLT PSA 33:10|YLT PSA 106:46|YLT PSA 136:18|DBY NUM 33:12|DBY NUM 33:23|DBY NUM 33:27|DBY NUM 33:45|DBY 1JN 3:4|GNV LEV 13:41|GNV PSA 24:9'.split('|'));
  const old = w => w.replace(/v/g, 'u').replace(/[jy]/g, 'i').replace(/(.)\1/g, '$1').replace(/e$/, '').replace(/ie/g, 'i');
  const words = (s, spelled) => [...s.toLowerCase().replace(/[’']s\b/g, '').matchAll(/\p{L}+/gu)].map(m => (spelled ? old(m[0]) : m[0]).replace(/(eth|est|ed|es|s)$/, '')).filter(w => w.length > 2);
  const like = (a, b) => { const n = new Map(); let same = 0; for (const w of a) n.set(w, (n.get(w) || 0) + 1); for (const w of b) if (n.get(w) > 0) { same++; n.set(w, n.get(w) - 1); } return a.length + b.length ? 2 * same / (a.length + b.length) : 0; };
  const found = [];
  for (const t of TRANSLATIONS) if (t.code !== 'KJV') for (const b of BOOKS) {
    const mine = load(dataFile(t.code, b.code)).chapters, kjv = load(dataFile('KJV', b.code)).chapters, spelled = t.code === 'GNV';
    for (const c of Object.keys(mine).map(Number)) {
      if (numberedApart(t, b.code, c)) continue;
      const theirs = {}; for (const v of Object.keys(kjv[c])) theirs[v] = words(kjv[c][v], spelled);
      for (const v of Object.keys(mine[c]).map(Number)) {
        if (!mine[c][v]) continue;
        const me = words(mine[c][v], spelled), own = theirs[v] ? like(me, theirs[v]) : 0, best = Math.max(...[v - 2, v - 1, v + 1, v + 2].map(o => theirs[o] ? like(me, theirs[o]) : 0)), at = `${t.code} ${b.code} ${c}:${v}`;
        if (best > own + 0.1 && best > 0.3 && !shiftedAt(t, b.code, c, v) && !fine.has(at)) found.push(at);
      }
    }
  }
  assert.deepEqual(found, []);
  const chapter = (code, c, codes) => compareChapter(plain, { book: BOOKS.find(b => b.code === code), chapter: c, versions: codes.map(x => ({ ...versionOf(x), data: load(dataFile(x, code)) })), marks: true });
  const woes = chapter('MAT', 23, ['WEB', 'KJV']), row = v => find(woes, n => n.attributes?.id === '23-' + v)[0];
  assert.match(woes.text, /The World English Bible Classic numbers verses 13–14 differently here/); assert.equal(find(row(13), n => n.tag === 'mark').length, 0); assert.ok(find(row(15), n => n.tag === 'mark').length > 0);
  assert.match(chapter('HEB', 13, ['KJV', 'GNV']).text, /The Geneva Bible numbers verses 5–8 differently here/);
});
test('the closing praise of Romans is found from either number', () => {
  assert.deepEqual(samePlace('WEB', 'ROM', 16, 25), [14, 24]); assert.deepEqual(samePlace('KJV', 'ROM', 14, 26), [16, 27]); assert.deepEqual(samePlace('KJV', 'ROM', 16, 25), [16, 25]); assert.deepEqual(samePlace('WEB', 'JHN', 16, 25), [16, 25]);
});
test('addresses and credits name the version that was quoted', () => {
  assert.equal(versionAddress('WEB', 'john', '3-16'), '/faith/bible/john/#3-16'); assert.equal(versionAddress('KJV', 'john', '3-16'), '/faith/compare/?book=john&in=KJV#3-16');
  const made = { ...credits({ reference: 'John 3:16', url: 'x', name: 'King James Version' }), ...citations({ reference: 'John 3:16', url: 'x', accessed: '2027-01-02', name: 'King James Version', code: 'KJV' }) };
  for (const [use, text] of Object.entries(made)) { assert.match(text, /King James Version/, use); assert.doesNotMatch(text, /World English/, use); }
});
test('a gap the publisher did not intend still stops the build', () => {
  const text = '\\c 1\n\\p\n\\v 1 One\n\\v 3 Three\n';
  assert.throws(() => parseUsfm(text, { book: 'Test' }), /verse 2 is missing/); assert.throws(() => parseUsfm(text, { book: 'Test', absent: ['1:4'] }), /verse 2 is missing/);
  assert.deepEqual(verseText(parseUsfm(text, { book: 'Test', absent: ['1:2'] }).chapters[0]), { 1: 'One', 3: 'Three' });
});
test('the topic and translation pages print each passage exactly', () => {
  const read = f => decode(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').match(/<main[\s\S]*<\/main>/)[0].replace(/&(?:rarr|larr);/g, '')), topics = read('faith/topics/index.html'), versions = read('faith/versions/index.html');
  for (const t of TOPICS) for (const p of t.passages) { const verses = load(dataFile('WEB', p.book)).chapters[p.chapter], text = []; for (let v = p.from; v <= p.to; v++) { assert.ok(verses[v], p.book + p.chapter + ':' + v); text.push(verses[v]); } assert.ok(topics.includes('<p>' + text.join(' ') + '</p>'), t.name + ' ' + p.book); }
  for (const t of TRANSLATIONS) for (const [b, c, v] of [['PSA', 23, 1], ['JHN', 3, 16]]) assert.ok(versions.includes('<p>' + load(dataFile(t.code, b)).chapters[c][v] + '</p>'), t.code + b);
});
}
