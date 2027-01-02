// Build every Faith page, data file and script from one parsed text.
import { BOOKS, GROUPS, PLANS, credits } from './books.mjs';
import { bookData, indexData, lines, search } from './data.mjs';
import { compareQuote } from './quote.mjs';
import { differences, escape, renderChapter, verseText } from './scripture.mjs';

const ORIGIN = 'https://vaultsparkstudios.com', NAME = 'World English Bible Classic';
const EBIBLE = 'https://ebible.org/find/details.php?id=eng-web';
const count = b => `${b.chapters} ${b.chapters === 1 ? 'chapter' : 'chapters'}`;
const inline = code => code.replace(/^export /gm, '');

/** Put page content into the site's own header, menus and footer. */
function page(shell, { path, title, description, css, main, script, data, card = 'og-faith' }) {
  const url = ORIGIN + path;
  const html = shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title} | VaultSpark Studios</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${description}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`).replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<meta (?:property="og|name="twitter):title" content=")[^"]*/g, `$1${title}`)
    .replace(/(<meta (?:property="og|name="twitter):description" content=")[^"]*/g, `$1${description}`)
    .replace(/assets\/og\/og-journal-dispatches\.png/g, `assets/faith/${card}.png`)
    .replace(/  <link rel="alternate"[^>]*Vault Dispatches[^>]*>\n/g, '')
    .replace(/<script src="\/assets\/dispatch-voice[^>]*><\/script>\n?/, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, (_, at) => at > shell.indexOf('rel="icon"') ? '' : `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`)
    .replace(/<style>\n    \.disp-hero[\s\S]*?<\/style>/, () => `<style>\n${css}</style>`)
    .replace(/<main id="main-content">[\s\S]*<\/main>/, () => `<main id="main-content">${main}</main>`)
    .replace(/<script src="\/assets\/dispatches-page[^>]*><\/script>/, () => `<script src="/assets/${script}" defer></script>`)
    .replace(/((?:href|src|srcset)=")(?:\.\.\/)+/g, '$1/');
  if (/disp-|dispatches\/"|="\.\.\//.test(html.slice(0, html.indexOf('</head>')))) throw new Error(`${path}: text from the borrowed page is left in the head`);
  if (html.split('application/ld+json').length !== 2 || !html.includes('href="/agents.json"')) throw new Error(`${path}: page data is wrong`);
  return html;
}
const crumbs = (...items) => ({ '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Faith', '/faith/'], ...items].map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + to })) });
const trail = (...items) => `<nav class="sr-crumb" aria-label="Breadcrumb">${[['Home', '/'], ['Faith', '/faith/'], ...items].map(([n, to]) => `<a href="${to}">${n}</a>`).join(' / ')}</nav>`;
const work = { '@type': 'Book', name: NAME, inLanguage: 'en-US', isAccessibleForFree: true, license: 'https://creativecommons.org/publicdomain/mark/1.0/', publisher: { '@type': 'Organization', name: 'eBible.org', url: 'https://ebible.org/' } };

export function buildSite({ shell, assets, texts, sourceDate, partial = false }) {
  const out = new Map(), have = new Map(texts.map(t => [t.book.code, t]));
  if (!partial) for (const b of BOOKS) {
    const t = have.get(b.code);
    if (!t) throw new Error(`${b.name} is missing`);
    if (t.parsed.length !== b.chapters || t.parsed.some((c, i) => c.chapter !== i + 1)) throw new Error(`${b.name} has ${t.parsed.length} chapters, not ${b.chapters}`);
  }
  // Data files.
  const files = {}, made = texts.map(({ book, parsed }) => { const data = bookData(book, parsed, sourceDate); files[`${book.code}.json`] = JSON.stringify(data) + '\n'; return { book, data }; });
  for (const { book } of made) out.set(`api/bible-${book.code}.json`, files[`${book.code}.json`]);
  const index = indexData(made, files, sourceDate);
  index.use = { book: `${ORIGIN}/api/bible-{BOOK}.json`, verse: 'chapters[chapter][verse]', everything: `${ORIGIN}/api/bible-text.json`, page: `${ORIGIN}/faith/bible/{slug}/#{chapter}-{verse}` };
  index.books.forEach(b => { b.file = `${ORIGIN}/api/bible-${b.book}.json`; });
  out.set('api/bible.json', JSON.stringify(index, null, 1) + '\n');
  out.set('api/bible-text.json', JSON.stringify({ schemaVersion: '1.0', generatedAt: sourceDate, translation: NAME, license: 'Public domain', trademark: index.trademark, sourceDate, format: 'Each line is BOOK chapter:verse, a tab, then the text.', withoutText: made.flatMap(m => (m.data.withoutText || []).map(at => `${m.data.book} ${at}`)), withoutTextMeaning: 'This translation gives these verses only as a note. The book files carry the notes.', text: made.map(m => lines(m.data)).join('') }) + '\n');

  // Reading pages.
  for (const [i, { book, parsed }] of texts.entries()) {
    const path = `/faith/bible/${book.slug}/`, before = texts[i - 1]?.book, after = texts[i + 1]?.book;
    const near = [before && `<a rel="prev" href="/faith/bible/${before.slug}/">← ${before.name}</a>`, after && `<a rel="next" href="/faith/bible/${after.slug}/">${after.name} →</a>`].filter(Boolean).join('');
    const html = page(shell, {
      card: `og-faith-${book.slug}`, path, title: `${book.name} | ${NAME}`, css: assets['reader.css'], script: 'bible-reader.js',
      description: `Read ${book.name} (${count(book)}) in the ${NAME}, a public domain translation in modern English. Link to any verse.`,
      data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'Chapter', name: book.name, url: ORIGIN + path, isPartOf: work, encoding: { '@type': 'MediaObject', encodingFormat: 'application/json', contentUrl: `${ORIGIN}/api/bible-${book.code}.json` } }, crumbs(['Bible', '/faith/bible/'], [book.name, path])] },
      main: `<article class="sr" data-book="${book.name === 'Psalms' ? 'Psalm' : book.name}" data-code="${book.code}">
<header class="sr-hero"><div class="container">${trail(['Bible', '/faith/bible/'])}<h1>${book.name}</h1><p>${NAME}, ${count(book)}</p><p class="sr-how">Select a verse number to copy, cite, save or share that verse. Select a second number for a longer passage.</p></div></header>
<div class="sr-bar" role="group" aria-label="Reading controls"><div class="container"><strong>${book.name}</strong><button type="button" class="sr-step" data-step="-1" aria-label="Previous chapter">‹</button><label class="sr-pick">${book.name === 'Psalms' ? 'Psalm' : 'Chapter'} <select>${parsed.map(c => `<option>${c.chapter}</option>`).join('')}</select></label><button type="button" class="sr-step" data-step="1" aria-label="Next chapter">›</button><button type="button" data-size="-1" aria-label="A−, smaller text">A−</button><button type="button" data-size="1" aria-label="A+, larger text">A+</button></div><div class="sr-go" id="sr-go" hidden><form role="search"><input name="ref" type="search" aria-label="Go to a verse, or search for words" placeholder="John 3:16 or “living water”" autocomplete="off"><button type="submit">Go</button></form><p role="status"></p></div></div>
<div class="container"><div class="sr-text">
${parsed.map(renderChapter).join('\n')}
</div>${near ? `<nav class="sr-near" aria-label="Other books">${near}</nav>` : ''}
<p class="sr-source">The text is the <a href="${EBIBLE}">${NAME}</a> from eBible.org, dated ${sourceDate}. It is in the public domain. An automatic check compares every verse on this page with that text. “World English Bible” is a trademark of eBible.org. <a href="/faith/cite/">Cite it in a video, post or paper</a>, or <a href="/faith/use/">build with the text</a>.</p></div>
<div class="sr-tools" hidden role="group" aria-label="Selected verses"><div class="sr-cite" hidden></div><strong></strong><button type="button" data-act="copy">Copy</button><button type="button" data-act="cite" aria-expanded="false">Cite</button><button type="button" data-act="save" aria-pressed="false">Save</button><button type="button" data-act="share">Share</button><button type="button" data-act="close" aria-label="Clear selection">✕</button></div>
<p class="sr-say" role="status" data-status></p></article>`,
    });
    for (const chapter of parsed) { const bad = differences(chapter, html); if (bad.length) throw new Error(`${book.name} ${chapter.chapter} does not match its source: ${JSON.stringify(bad.slice(0, 2))}`); }
    out.set(path.slice(1) + 'index.html', html);
  }

  const link = b => have.has(b.code) ? `<a href="/faith/bible/${b.slug}/">${b.name} <small aria-label="${count(b)}">${b.chapters}</small></a>` : `<span>${b.name}</span>`;
  const shelf = `<div class="fa-shelf">${Object.entries(GROUPS).map(([id, [name, about]]) => `<section class="fa-group" aria-labelledby="g-${id}"><div><h3 id="g-${id}">${name}</h3><p>${about}</p></div><ul class="fa-books">${BOOKS.filter(b => b.group === id).map(b => `<li>${link(b)}</li>`).join('')}</ul></section>`).join('')}</div>`;
  const head = (title, lead, ...items) => `<header class="fa-top"><div class="container">${trail(...items)}<h1>${title}</h1><p class="fa-lead">${lead}</p></div></header>`;
  const band = (id, title, lead, body) => `<section class="fa-band" aria-labelledby="${id}"><div class="container"><h2 id="${id}">${title}</h2>${lead ? `<p class="fa-lead">${lead}</p>` : ''}${body}</div></section>`;
  const tools = { css: assets['faith.css'] + assets['faith-tools.css'], script: 'faith-tools.js' };

  out.set('faith/bible/index.html', page(shell, { ...tools, path: '/faith/bible/', title: 'The Bible: search and read', description: `Search and read all 66 books of the ${NAME}. Find a verse by its reference or by its words.`,
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'The Bible', url: `${ORIGIN}/faith/bible/`, about: work }, crumbs(['Bible', '/faith/bible/'])] },
    main: `<div class="fa">${head('The Bible', 'Find a verse by its reference or by its words. Use quotation marks for an exact phrase.')}
<div class="container ft-find"><form class="ft-search" role="search" data-source="/api/bible-text.json"><input name="q" type="search" aria-label="Search the Bible" placeholder="John 3:16 or “living water”" autocomplete="off"><button type="submit">Search</button></form><p hidden><a class="ft-resume" data-resume href="/faith/bible/"></a></p><p role="status" data-search-say></p><ol class="ft-hits"></ol></div>
<section class="fa-band ft-saved" id="saved" aria-labelledby="saved-title" hidden><div class="container"><h2 id="saved-title" tabindex="-1">Your saved verses</h2><p class="fa-lead">These are saved in this browser only. Clearing your browser data removes them.</p><ol class="ft-hits"></ol><button type="button" class="fa-copy" data-copy-all>Copy all</button> <span role="status"></span></div></section>
${band('all-books', 'All 66 books', '', shelf)}</div>` }));

  out.set('faith/plan/index.html', page(shell, { ...tools, path: '/faith/plan/', title: 'Make a Bible reading plan', description: 'Choose what to read and how many days you have. The plan links to each day’s chapters and keeps your place on this device.',
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: 'Bible reading plan', url: `${ORIGIN}/faith/plan/` }, crumbs(['Reading plan', '/faith/plan/'])] },
    main: `<div class="fa">${head('Reading plan', 'Choose what to read and how many days you have. Your place is saved on this device only. No account is needed.')}
<div class="container ft-planbox"><form class="ft-plan"><label>Read <select name="what">${Object.entries(PLANS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('')}</select></label><label>in <input name="days" type="number" min="1" max="1189" value="365" inputmode="numeric" required> days</label><button type="submit">Make my plan</button></form><p role="status" data-plan-say></p><ol class="ft-days"></ol></div></div>` }));

  const sample = have.get('REV').parsed.find(c => c.chapter === 1), words = verseText(sample)[8], verseUrl = `${ORIGIN}/faith/bible/revelation/#1-8`;
  const snippet = `<blockquote cite="${verseUrl}">\n  <p>${escape(words)}</p>\n  <footer><a href="${verseUrl}">Revelation 1:8</a>, ${NAME}</footer>\n</blockquote>`;
  const code = text => `<pre class="fa-code" tabindex="0">${escape(text)}</pre>`;
  const first = { reference: 'Revelation 1:8', url: verseUrl }, creditList = { ...credits(first), 'Website (HTML)': snippet };
  const series = `Scripture quotations are from the ${NAME}, which is in the public domain. Read along: ${ORIGIN}/faith/bible/`;
  const totalVerses = index.books.reduce((n, b) => n + b.verses, 0).toLocaleString('en-US');
  out.set('faith/cite/index.html', page(shell, { ...tools, path: '/faith/cite/', title: 'Cite the Bible in a video, post or paper', description: 'Copy a ready-made Bible credit for a video, podcast, post, slide or paper. Check a quote word for word, or make a verse image. Free, with no account.',
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebApplication', name: 'Cite the Bible', url: `${ORIGIN}/faith/cite/`, description: 'Makes credits and verse images, and checks Bible quotes word for word.', applicationCategory: 'ReferenceApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, about: work }, crumbs(['Cite', '/faith/cite/'])] },
    main: `<div class="fa fc">${head('Cite the Bible', 'Get a credit for your video, podcast, post, slide or paper. The words are in the public domain, so you do not need permission.')}
<div class="container ft-find"><form class="ft-search" role="search"><input name="q" type="search" aria-label="Passage to cite" value="Revelation 1:8" placeholder="John 3:16-18" autocomplete="off" spellcheck="false"><button type="submit">Get credit</button></form><p role="status" data-cite-say></p>
<blockquote class="fa-quote fc-words" cite="${verseUrl}"><p>${escape(words)}</p><footer><a href="${verseUrl}">Revelation 1:8</a></footer></blockquote></div>
${band('c-credit', 'Copy a credit', 'Each credit names the passage and the translation. Use this translation’s name only when you have not changed its words.', `<ul class="fc-list">${Object.entries(creditList).map(([k, t]) => `<li data-copy-from><h3>${k}</h3>${code(t)}<button type="button" class="fa-copy" aria-label="Copy: ${k}">Copy</button></li>`).join('')}</ul><p role="status" data-copied></p>`)}
${band('c-series', 'Credit a whole series', 'When every episode uses this translation, put one line in each description. To send people to the exact passage, use that episode’s own credit from the list above.', `<div data-copy-from>${code(series)}<button type="button" class="fa-copy">Copy</button> <span role="status" data-copied></span></div>`)}
<div data-live hidden>${band('c-check', 'Check your words', 'Paste a caption, script or slide. We compare it with <span data-named>Revelation 1:8</span>, one word at a time. Your text stays in this browser.', `<form class="fc-check"><textarea name="quote" rows="5" aria-label="Words to check"></textarea><button type="submit">Check</button></form><p class="fc-verdict" role="status"></p><p class="fc-key" hidden><ins>Underlined</ins> words are missing from yours. <del>Crossed-out</del> words are not in the passage.</p><p class="fc-marks"></p>`)}
${band('c-image', 'Make a verse image', 'The image carries the words, the reference and the source. You can use it anywhere.', `<div class="fc-image"><div><label>Shape <select name="shape"><option value="1080x1080">Square post</option><option value="1920x1080">Wide, for video</option><option value="1080x1920">Tall, for stories</option></select></label> <button type="button" data-download>Download image</button><p role="status" data-image-say></p></div><canvas role="img" width="1080" height="1080"></canvas></div>`)}</div>
${band('c-right', 'How we check the words', `eBible.org publishes the ${NAME} and signs its files. Before we publish, our software confirms that our copy matches the signed files. Then it compares all ${totalVerses} verses on our pages with that copy. One different word stops the release. This edition is dated ${sourceDate}.`, `<ul class="ft-files"><li><a href="${EBIBLE}">The original text at eBible.org</a></li><li><a href="/api/bible.json">Checksums for all 66 books</a></li><li><a href="/faith/use/">Use the text in a website, app or AI agent</a></li></ul>`)}</div>` }));

  out.set('faith/use/index.html', page(shell, { ...tools, path: '/faith/use/', title: 'Use the Bible text in your site, app or research', description: `Link to any verse, cite it, or load the ${NAME} as free open data. No key or account is needed.`,
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'Dataset', name: `${NAME} as open data`, description: `The ${NAME} as one JSON file per book, with chapter and verse numbers.`, url: `${ORIGIN}/faith/use/`, isAccessibleForFree: true, license: work.license, isBasedOn: EBIBLE, distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${ORIGIN}/api/bible.json` }] }, crumbs(['Use the text', '/faith/use/'])] },
    main: `<div class="fa">${head('Use this text', 'The words are in the public domain. Quote them, print them or build with them for free. You do not need permission, an account or a key. For a video, post or paper, <a href="/faith/cite/">copy a ready-made credit</a>.')}
${band('u-link', 'Link to a verse', 'Every verse and range has an address: the book, then the chapter and verse.', code(`${ORIGIN}/faith/bible/john/#3-16\n${ORIGIN}/faith/bible/1-corinthians/#13-4-7`))}
${band('u-site', 'Put a verse on your website', 'Select any verse in the reader, choose Cite, then “For a website”. You get plain HTML that takes on your own site’s style. It loads nothing from us, so it cannot slow your page or track your readers.', code(snippet))}
${band('u-app', 'Build an app', 'Each book is one JSON file. Any website can load it directly. If you expect many visitors, please save a copy and serve it yourself.', code(`const book = await fetch('${ORIGIN}/api/bible-REV.json').then(r => r.json());\nbook.chapters[1][8]; // the text of Revelation 1:8`) + `<ul class="ft-files"><li><a href="/api/bible.json">bible.json</a> lists every book, its file, its verse count and a SHA-256 checksum.</li><li><a href="/api/bible-text.json">bible-text.json</a> holds the whole text, one verse per line, for search.</li></ul>`)}
${band('u-ai', 'For AI agents', 'Quote from the files, not from memory. Start with <a href="/api/bible.json">bible.json</a>, open the book’s file, copy the verse exactly, and link to its page. If a verse is not in the file, say so.', '')}
${band('u-rule', 'One rule', `If you change the words, do not call the result the World English Bible. That name is a trademark of eBible.org, which publishes the <a href="${EBIBLE}">original text</a>. A link back to us is welcome, and never required.`, '')}</div>` }));

  const sky = BOOKS.map(b => `<a ${have.has(b.code) ? `href="/faith/bible/${b.slug}/" ` : ''}tabindex="-1" style="--h:${Math.sqrt(b.chapters / 150).toFixed(3)}" data-name="${b.name}, ${count(b)}"></a>`).join('');
  const starts = [['MRK', 'The shortest Gospel, and the fastest moving.'], ['GEN', 'The beginning: creation, the flood, Abraham and Joseph.'], ['PSA', 'Prayers and songs for grief, thanks, fear and joy. Try one a day.'], ['ROM', 'Paul’s fullest explanation of the Christian faith.'], ['REV', 'John’s vision of judgment and of all things made new.']]
    .map(([c, why]) => { const b = BOOKS.find(x => x.code === c); return `<li>${have.has(c) ? `<a href="/faith/bible/${b.slug}/">${b.name}</a>` : `<span>${b.name}</span>`}<p>${why}</p></li>`; }).join('');
  out.set('faith/index.html', page(shell, { path: '/faith/', title: 'Faith: read the whole Bible', css: assets['faith.css'], script: 'faith-page.js', description: `Read all 66 books of the ${NAME}, link to any verse, make a reading plan, and use the text in your own work.`,
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'Faith', url: `${ORIGIN}/faith/`, about: work }, crumbs()] },
    main: `<div class="fa"><section class="fa-hero" aria-labelledby="fa-title"><div class="fa-stars" aria-hidden="true"></div><div class="fa-rays" aria-hidden="true"></div>
<div class="fa-say"><h1 id="fa-title">Faith</h1><p>Read the whole Bible in clear modern English. Every verse has its own link.</p><form class="fa-find" role="search"><input name="ref" type="text" aria-label="Find a Bible reference" placeholder="John 3:16" autocomplete="off" spellcheck="false"><button type="submit">Open</button></form><p class="fa-find-say" role="status"></p><p class="fa-links"><a data-resume href="/faith/bible/" hidden></a><a href="/faith/bible/">Search the words</a><a href="/faith/plan/">Plan your reading</a><a href="/faith/cite/">Cite or check a quote</a></p></div>
<div class="fa-sky" aria-hidden="true"><span class="fa-sky-name"></span>${sky}</div></section>
${band('fa-books', '66 books', 'The skyline above is the Bible itself. Each tower is one book, and taller towers have more chapters. The number beside each name is its chapter count.', shelf)}
${band('fa-start', 'New to the Bible?', 'You do not have to start at page one. Any of these is a good first book. You can also <a href="/faith/plan/">make a reading plan</a> or <a href="/faith/bible/">search by words</a>.', `<ul class="fa-starts">${starts}</ul>`)}
${band('fa-use', 'Quote it anywhere', 'The text is in the public domain, so you can quote it, print it or build with it for free. <a href="/faith/cite/">Cite any passage</a> in a video, post or paper, check a quote word for word, or make a verse image. You can also <a href="/faith/use/">build with the text</a>.', `<div class="fa-use"><blockquote class="fa-quote" data-reference="Revelation 1:8" data-url="${verseUrl}" cite="${verseUrl}"><p>${escape(words)}</p><footer><a href="${verseUrl}">Revelation 1:8</a></footer></blockquote><div><div class="fa-tabs" role="tablist" aria-label="Citation format">${[['HTML', 'For a website'], ['plain', 'Plain text'], ['MLA', 'MLA'], ['APA', 'APA'], ['Chicago', 'Chicago'], ['BibTeX', 'BibTeX']].map(([f, label], i) => `<button type="button" role="tab" data-form="${f}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}" aria-controls="fa-code">${label}</button>`).join('')}</div><pre class="fa-code" id="fa-code" role="tabpanel" tabindex="0">${escape(snippet)}</pre><button type="button" class="fa-copy">Copy</button> <span role="status" data-copied></span></div></div><template data-html>${snippet}</template>`)}
${band('fa-text', 'About the text', `This is the <a href="${EBIBLE}">${NAME}</a>, published by eBible.org. It uses American English and prints God’s name as “Yahweh” in the Old Testament. The full edition also includes the Apocrypha. These pages hold the 66 books that most English Bibles share. “World English Bible” is a trademark of eBible.org.`, '')}</div>` }));

  const books = inline(assets['books.mjs']);
  for (const name of ['bible-reader.js', 'faith-page.js', 'faith-tools.js']) out.set(`assets/${name}`, assets[name].replace('/* @@BOOKS@@ */', () => books).replace('/* @@SEARCH@@ */', () => search.toString()).replace('/* @@QUOTE@@ */', () => compareQuote.toString()));
  return out;
}
