/* Faith tools: text search, saved verses, the reading plan, credits, quote checks and verse images. Everything runs in this browser. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  /* @@SEARCH@@ */
  /* @@QUOTE@@ */
  /* @@VERSIONS@@ */
  /* @@TOPICS@@ */
  /* @@SCENES@@ */
  /* @@PASSAGE@@ */
  /* @@PICKER@@ */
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
