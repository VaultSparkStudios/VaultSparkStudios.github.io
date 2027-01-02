// The translations people can read, compare and cite. All are public domain and come from eBible.org.
// The first one is the version our reading pages use. This file also runs in the browser.
export const TRANSLATIONS = [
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
export const versionOf = code => TRANSLATIONS.find(t => t.code === code);
/** True when this version splits the chapter into verses differently from the others. */
export const numberedApart = (version, book, chapter) => (version.apart || '').split(';').some(part => { const [code, list] = part.split(' '); return code === book && list.split(',').includes(String(chapter)); });
/** Passages where the numbers hold other words than in the King James Version, though the chapter has as many verses: [from, to]. */
export const shiftedIn = (version, book, chapter) => (version.shifted || '').split(';').map(s => s.match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/)).filter(m => m && m[1] === book && Number(m[2]) === chapter).map(m => [Number(m[3]), Number(m[4] || m[3])]);
export const shiftedAt = (version, book, chapter, verse) => shiftedIn(version, book, chapter).some(r => verse >= r[0] && verse <= r[1]);
/**
 * Where a version prints the words that stand at this place in the others. The World English Bible Classic
 * has the closing praise of Romans at 14:24–26, and the others have it at 16:25–27.
 */
export const samePlace = (code, book, chapter, verse) => book !== 'ROM' ? [chapter, verse] : code !== 'WEB' && chapter === 14 && verse >= 24 && verse <= 26 ? [16, verse + 1] : code === 'WEB' && chapter === 16 && verse >= 25 && verse <= 27 ? [14, verse - 1] : [chapter, verse];
/** Where a version's data lives. */
export const dataFile = (code, book) => `/api/bible-${code === 'WEB' ? '' : code + '-'}${book}.json`;
export const textFile = code => `/api/bible-text${code === 'WEB' ? '' : '-' + code}.json`;
/** The address of a passage in the version it was quoted from. hash: "3-16" or "3-16-18". */
export const versionAddress = (code, slug, hash) => code === 'WEB' ? `/faith/bible/${slug}/${hash ? '#' + hash : ''}` : `/faith/compare/?book=${slug}&in=${code}${hash ? '#' + hash : ''}`;
