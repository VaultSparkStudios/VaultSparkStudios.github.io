/* Faith tools: text search, saved verses, the reading plan, credits, quote checks and verse images. Everything runs in this browser. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  /* @@SEARCH@@ */
  /* @@QUOTE@@ */
  /* @@VERSIONS@@ */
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
    var inBox = ask.elements['in'];
    var book = function (b, code) { var at = dataFile(code, b.code); files[at] = files[at] || fetch(at).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).catch(function (e) { delete files[at]; throw e; }); return files[at]; };
    // The words of a passage in one version, or null when that version does not have them. gaps: verses inside it without words.
    var take = function (data, chapter, from, to) {
      var words = [], numbered = {}, gaps = [];
      for (var v = from; v <= to; v++) { var said = data.chapters[chapter][v]; if (said) { words.push(said); numbered[v] = said; } else gaps.push({ verse: v, note: data.notes.some(function (n) { return n.chapter === chapter && n.verse === v; }) }); }
      return words.length ? { text: words.join(' '), verses: numbered, gaps: gaps } : null;
    };
    // What a reader should know before quoting: verses this version leaves out, or numbers in its own way.
    var caution = function (version, b, chapter, from, to, gaps) {
      var out = gaps.map(function (g) { return 'The ' + version.name + (g.note ? ' gives verse ' + g.verse + ' only as a note' : ' leaves out verse ' + g.verse) + ', so it is not in these words.'; });
      var off = numberedApart(version, b.code, chapter) || shiftedIn(version, b.code, chapter).some(function (r) { return from <= r[1] && to >= r[0]; });
      if (off) out.push('The ' + version.name + ' numbers the verses here differently from most Bibles, so check that these are the words you want.');
      return out.join(' ');
    };
    var gapNote = el('p', { className: 'fc-gap' }); box.after(gapNote);
    var find1 = function (typed, quiet, chosen) {
      // When a new choice of translation has no words to show, the choice goes back to the words on the page.
      var refuse = function (why) { answer.textContent = why; if (chosen) inBox.value = passage.version.code; };
      var ref = parseReference(typed), turn = find1.turn = (find1.turn || 0) + 1;
      if (!typed.trim()) { answer.textContent = 'Type a passage, such as John 3:16.'; return; }
      if (!ref) { answer.textContent = 'We could not find that reference. Try a form like John 3:16-18.'; return; }
      if (ref.through) { answer.textContent = 'A credit covers one chapter. Get one for ' + called(ref.book, ref.chapter) + ' and another for ' + called(ref.book, ref.through) + '.'; return; }
      var single = ref.book.chapters === 1 && !ref.chapter; if (single) ref.chapter = 1;
      if (!ref.chapter) { answer.textContent = 'Add a chapter, such as ' + called(ref.book, 1) + '.'; return; }
      var version = versionOf(inBox.value), moved = '';
      if (ref.verse) {
        var a = samePlace(version.code, ref.book.code, ref.chapter, ref.verse), z = samePlace(version.code, ref.book.code, ref.chapter, ref.last || ref.verse);
        if (a[0] !== z[0]) { refuse('The ' + version.name + ' prints part of that passage in another chapter. Get one credit for ' + (version.code === 'WEB' ? 'Romans 14:24-26 and another for the rest of Romans 16.' : 'Romans 16:25-27 and another for the rest of Romans 14.')); return; }
        if (a[0] !== ref.chapter) { moved = 'The ' + version.name + ' prints these words at ' + called(ref.book, a[0]) + ':' + a[1] + (z[1] > a[1] ? '–' + z[1] : '') + '.'; ref = { book: ref.book, chapter: a[0], verse: a[1], last: z[1] }; }
      }
      book(ref.book, version.code).then(function (data) {
        if (turn !== find1.turn) return;
        var count = Math.max.apply(null, Object.keys(data.chapters[ref.chapter]).map(Number)), from = ref.verse || 1, to = ref.verse ? (ref.last || ref.verse) : count, words = take(data, ref.chapter, from, to);
        if (from > count || from < 1 || to > count) { refuse(called(ref.book, ref.chapter) + ' has ' + count + ' verses in the ' + version.name + '.'); return; }
        if (!words) { refuse('The ' + version.name + ' has no words at that verse.'); return; }
        var whole = !ref.verse && !single, label = called(ref.book, ref.chapter) + (whole ? '' : ':' + from + (to > from ? '–' + to : ''));
        var place = ref.chapter + (whole ? '' : '-' + from + (to > from ? '-' + to : ''));
        passage = { book: ref.book, chapter: ref.chapter, from: from, to: to, version: version, reference: label, url: 'https://vaultsparkstudios.com' + versionAddress(version.code, ref.book.slug, place), text: words.text, verses: words.verses, caution: [moved, caution(version, ref.book, ref.chapter, from, to, words.gaps)].filter(Boolean).join(' ') };
        show(); if (!quiet) answer.textContent = label + ' is ready.' + (passage.caution ? ' ' + passage.caution : '');
        if (!quiet) history.replaceState(null, '', '?ref=' + encodeURIComponent(label.replace('–', '-')) + (version.code === 'WEB' ? '' : '&in=' + version.code));
      }).catch(function () { if (turn === find1.turn) answer.textContent = 'The passage did not load. Check your connection and try again.'; });
    };
    var show = function () {
      box.cite = passage.url; box.querySelector('p').textContent = passage.text; head.href = passage.url; head.textContent = passage.reference; box.querySelector('[data-version]').textContent = passage.version.name;
      var forms = credits({ reference: passage.reference, url: passage.url, name: passage.version.name }), styles = citations({ reference: passage.reference, url: passage.url, accessed: todayIs(), name: passage.version.name, code: passage.version.code });
      forms['Website (HTML)'] = '<blockquote cite="' + passage.url + '">\n  <p>' + passage.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>\n  <footer><a href="' + passage.url + '">' + passage.reference + '</a>, ' + passage.version.name + '</footer>\n</blockquote>';
      ['MLA', 'APA', 'Chicago', 'BibTeX'].forEach(function (k) { forms[k] = styles[k]; });
      cite.querySelector('.fc-list').replaceChildren.apply(cite.querySelector('.fc-list'), Object.keys(forms).map(function (k) {
        var button = el('button', { type: 'button', className: 'fa-copy', textContent: 'Copy' }); button.setAttribute('aria-label', 'Copy: ' + k); button.dataset.copy = forms[k];
        return el('li', {}, [el('h3', { textContent: k }), el('pre', { className: 'fa-code', tabIndex: 0, textContent: forms[k] }), button]);
      }));
      gapNote.textContent = passage.caution || ''; cite.querySelector('.fc-other').replaceChildren();
      copied.forEach(function (c) { c.textContent = ''; }); verdict.textContent = ''; marks.replaceChildren(); cite.querySelector('.fc-key').hidden = true;
      cite.querySelectorAll('[data-named]').forEach(function (n) { n.textContent = passage.reference + ', ' + passage.version.name; }); paint();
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
      pen.fillStyle = '#f5e8d2'; pen.font = 27 * unit + 'px system-ui, sans-serif'; pen.fillText(passage.version.name + ' · vaultsparkstudios.com/faith', w / 2, foot + 50 * unit);
      canvas.setAttribute('aria-label', passage.text + ' ' + passage.reference + ', ' + passage.version.name);
    };
    ask.addEventListener('submit', function (event) { event.preventDefault(); find1(ask.elements.q.value); });
    inBox.addEventListener('change', function () { find1(ask.elements.q.value, false, true); });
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
      // The words may be another version's. Say which one, so the credit can name it.
      var others = cite.querySelector('.fc-other'), mineNow = passage; others.replaceChildren();
      if (found.result !== 'different' && found.result !== 'none') return;
      Promise.all(TRANSLATIONS.filter(function (t) { return t !== mineNow.version; }).map(function (t) { return book(mineNow.book, t.code).then(function (data) { var a = samePlace(t.code, mineNow.book.code, mineNow.chapter, mineNow.from), z = samePlace(t.code, mineNow.book.code, mineNow.chapter, mineNow.to), fits = a[0] === z[0] && data.chapters[z[0]][z[1]] !== undefined, words = fits && take(data, a[0], a[1], z[1]), same = words && compareQuote(typed, words.text, words.verses).result; return same === 'exact' || same === 'words' ? t : null; }, function () { return null; }); })).then(function (hits) {
        hits = hits.filter(Boolean); if (!hits.length || passage !== mineNow || check.elements.quote.value !== typed) return;
        var use = el('button', { type: 'button', textContent: 'Credit the ' + hits[0].name }); use.addEventListener('click', function () { inBox.value = hits[0].code; find1(mineNow.reference); ask.elements.q.focus(); });
        others.append('Your words match the ' + hits.map(function (t) { return t.name; }).join(' and the ') + '. ', use);
      });
    });
    cite.querySelectorAll('[data-live]').forEach(function (n) { n.hidden = false; });
    // The page arrives with one passage in it. Every tool works with that until another one loads.
    var shown = box.querySelector('p').textContent, first = parseReference(head.textContent);
    passage = { book: first.book, chapter: first.chapter, from: first.verse, to: first.verse, version: versionOf('WEB'), reference: head.textContent, url: box.cite, text: shown, verses: {} }; passage.verses[first.verse] = shown; show();
    var wanted = new URLSearchParams(location.search).get('ref'), wantedIn = versionOf((new URLSearchParams(location.search).get('in') || '').toUpperCase()); if (wantedIn) inBox.value = wantedIn.code;
    var unheard = (new URLSearchParams(location.search).get('in') || '').slice(0, 12); if (unheard && !wantedIn) answer.textContent = 'We do not have ' + unheard.toUpperCase() + ', so this is the World English Bible Classic.';
    if (!wanted && wantedIn) wanted = head.textContent; if (wanted) { ask.elements.q.value = wanted; find1(wanted, true); }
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
