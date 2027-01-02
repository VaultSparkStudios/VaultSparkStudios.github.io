/* Scripture reader: move between books, select verses, copy, cite, save, share, listen, full screen, page and text choices, reading place.
   The full text is in the page, so reading works without this file. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  /* @@FULL@@ */
  var root = document.querySelector('.sr');
  if (!root) return;
  var book = root.dataset.book, code = root.dataset.code, tools = root.querySelector('.sr-tools'), label = tools.querySelector('strong'), status = root.querySelector('[data-status]');
  var citeBox = root.querySelector('.sr-cite'), sizes = ['1.08rem', '1.22rem', '1.4rem', '1.62rem'], size = 1, at = null;
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; /* private mode */ } }
  function say(text) { status.textContent = ''; setTimeout(function () { status.textContent = text; }, 30); }
  function warn(text) { status.classList.add('is-seen'); say(text); setTimeout(function () { status.classList.remove('is-seen'); }, 6000); }
  function all(selector, from) { return Array.prototype.slice.call((from || root).querySelectorAll(selector)); }

  function applySize() {
    root.style.setProperty('--sr-size', sizes[size]);
    root.querySelector('[data-size="-1"]').disabled = size === 0;
    root.querySelector('[data-size="1"]').disabled = size === sizes.length - 1;
  }
  var stored = load('vs_bible_size');
  if (stored !== null && sizes[Number(stored)]) size = Number(stored);
  applySize();
  all('[data-size]').forEach(function (button) {
    button.addEventListener('click', function () { size = Math.min(sizes.length - 1, Math.max(0, size + Number(button.dataset.size))); applySize(); save('vs_bible_size', String(size)); });
  });

  // How the page looks: its color, letters, spacing and verse numbers. Kept in this browser.
  var bar = root.querySelector('.sr-bar'), look = root.querySelector('.sr-look'), lookButton = root.querySelector('[data-look]'), looks = {};
  try { looks = JSON.parse(load('vs_bible_look')) || {}; } catch (e) { /* start with the usual look */ }
  if (typeof looks !== 'object' || Array.isArray(looks)) looks = {};
  function applyLook() { all('input', look).forEach(function (input) { var on = input.type === 'checkbox' ? !!looks[input.name] : (looks[input.name] || 'site') === input.value; input.checked = on; if (on) root.dataset[input.name] = input.value; else if (input.type === 'checkbox') delete root.dataset[input.name]; }); }
  function openLook(open, back) { look.hidden = !open; lookButton.setAttribute('aria-expanded', String(open)); if (open) { openGo(false); (look.querySelector('button:not(:disabled)')).focus({ preventScroll: true }); } else if (back) lookButton.focus({ preventScroll: true }); }
  look.addEventListener('change', function (event) { var input = event.target; looks[input.name] = input.type === 'checkbox' ? input.checked : input.value; applyLook(); save('vs_bible_look', JSON.stringify(looks)); });
  lookButton.hidden = false; lookButton.addEventListener('click', function () { openLook(look.hidden, true); }); applyLook();

  // A selection is { c: chapter, from, to }.
  function parts(c, v) { var section = document.getElementById(String(c)); return section ? all('.sv[data-v="' + v + '"]', section) : []; }
  function each(sel, run) { for (var v = sel.from; v <= sel.to; v++) parts(sel.c, v).forEach(run); }
  function verse(c, v) {
    return parts(c, v).map(function (node) { var copy = node.cloneNode(true); all('.sv-n,.sv-f', copy).forEach(function (n) { n.remove(); }); return copy.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
  }
  function text(sel) { var out = []; for (var v = sel.from; v <= sel.to; v++) out.push(verse(sel.c, v)); return out.filter(Boolean).join(' '); }
  // Verses this translation gives only as a note are not in the copied words. Say so.
  function left(sel) { var out = []; for (var v = sel.from; v <= sel.to; v++) if (!verse(sel.c, v)) out.push(v); return out.length ? '. This translation gives verse ' + out.join(' and ') + ' only as a note, so it is not in these words.' : ''; }
  function reference(sel) { return book + ' ' + sel.c + ':' + sel.from + (sel.to > sel.from ? '–' + sel.to : ''); }
  function hash(sel) { return '#' + sel.c + '-' + sel.from + (sel.to > sel.from ? '-' + sel.to : ''); }
  function link(sel) { return location.origin + location.pathname + hash(sel); }
  // Passages that are on film lead to their moment in the film.
  var film = JSON.parse(root.dataset.film || '[]'), watch = root.querySelector('[data-watch]');
  function showFilm() { var part = at && film.filter(function (f) { return f[0] === at.c && at.from >= f[1] && at.from <= f[2]; })[0]; if (!watch) return; watch.hidden = !part; if (part) watch.href = part[3]; }
  function choose(sel, keepAddress) {
    var was = at, inside = tools.contains(document.activeElement);
    if (at) each(at, function (n) { n.classList.remove('is-on'); });
    at = sel; tools.hidden = !sel; showSaved(); showFilm(); citeBox.hidden = true; root.querySelector('[data-act="cite"]').setAttribute('aria-expanded', 'false');
    if (sel) {
      var last; each(sel, function (n) { n.classList.add('is-on'); last = n; }); label.textContent = reference(sel);
      // The tools sit right after the chosen words, so the next Tab reaches them.
      if (last) last.after(tools);
      if (!keepAddress) say(reference(sel) + ' selected. The tools come next.');
    } else if (was && inside) parts(was.c, was.from)[0].querySelector('.sv-n').focus({ preventScroll: true });
    if (!keepAddress) history.replaceState(null, '', location.pathname + (sel ? hash(sel) : ''));
  }
  // Saved verses stay in this browser. The Bible page lists them.
  function saved() { try { var list = JSON.parse(load('vs_bible_saved')); return Array.isArray(list) ? list.filter(function (s) { return s && s.from >= 1 && s.to >= s.from && s.to <= 200; }) : []; } catch (e) { return []; } }
  function same(a, b) { return a.code === b.code && a.c === b.c && a.from === b.from && a.to === b.to; }
  function savedNow() { return at && saved().filter(function (s) { return same(s, { code: code, c: at.c, from: at.from, to: at.to }); })[0]; }
  function showSaved() { var button = root.querySelector('[data-act="save"]'), on = !!savedNow(); button.textContent = on ? 'Saved' : 'Save'; button.setAttribute('aria-pressed', String(on)); }
  function markSaved() {
    all('.sv.is-saved').forEach(function (n) { n.classList.remove('is-saved'); });
    saved().forEach(function (s) { if (s.code === code) each(s, function (n) { n.classList.add('is-saved'); }); });
  }
  function wordless() { if (at && !text(at)) { say('This translation has no words here. Open the note for the reason.'); return true; } return false; }
  function copy(value, done) {
    if (!navigator.clipboard) { say('Copying is not available in this browser.'); return; }
    navigator.clipboard.writeText(value).then(function () { say(done); }, function () { say('The browser blocked copying.'); });
  }
  function pickVerse(c, v) {
    if (at && at.c === c && at.from === at.to && v !== at.from) choose({ c: c, from: Math.min(at.from, v), to: Math.max(at.from, v) });
    else if (at && at.c === c && at.from === v && at.to === v) choose(null);
    else choose({ c: c, from: v, to: v });
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  root.addEventListener('click', function (event) {
    var number = event.target.closest('.sv-n');
    if (number) { event.preventDefault(); var key = number.getAttribute('href').slice(1).split('-').map(Number); pickVerse(key[0], key[1]); return; }
    var note = event.target.closest('.sv-f');
    if (note) { var item = document.getElementById(note.getAttribute('href').slice(1)); if (item) item.closest('details').open = true; return; }
    var hear = event.target.closest('[data-listen]');
    if (hear) { listen(Number(hear.dataset.listen), hear); return; }
    var action = event.target.closest('[data-act]');
    if (!action || !at) return;
    var act = action.dataset.act;
    if (act !== 'close' && act !== 'share' && act !== 'compare' && wordless()) return;
    if (act === 'save') {
      var mine = savedNow(), list = saved().filter(function (s) { return s !== mine && !(mine && same(s, mine)); });
      if (!mine) list.unshift({ code: code, c: at.c, from: at.from, to: at.to, text: text(at) });
      if (!mine && list.length > 500) { say('You have 500 saved verses. Remove one on the Bible page before you save another.'); return; }
      if (!save('vs_bible_saved', JSON.stringify(list))) { say('This browser does not allow saving.'); return; }
      showSaved(); markSaved(); say(reference(at) + (mine ? ' removed from your saved verses.' : ' saved on this device. Find it on the Bible page.'));
    }
    if (act === 'copy') copy(text(at) + '\n' + reference(at) + ', World English Bible Classic\n' + link(at), 'Copied' + left(at));
    if (act === 'share') { if (navigator.share) navigator.share({ title: reference(at), text: text(at), url: link(at) }).catch(function () { /* closed by the reader */ }); else copy(link(at), 'Link copied'); }
    if (act === 'compare') { location.href = '/faith/compare/?ref=' + encodeURIComponent(reference(at).replace('–', '-')); return; }
    if (act === 'close') choose(null);
    if (act === 'cite') {
      citeBox.hidden = !citeBox.hidden; action.setAttribute('aria-expanded', String(!citeBox.hidden));
      if (!citeBox.hidden) {
        var forms = { 'For a video': credits({ reference: reference(at), url: link(at) })['Video or podcast description'] };
        Object.assign(forms, citations({ reference: reference(at), url: link(at), accessed: today() }));
        forms['For a website'] = '<blockquote cite="' + link(at) + '">\n  <p>' + text(at).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>\n  <footer><a href="' + link(at) + '">' + reference(at) + '</a>, World English Bible Classic</footer>\n</blockquote>';
        citeBox.replaceChildren.apply(citeBox, Object.keys(forms).map(function (name) {
          var button = document.createElement('button'); button.type = 'button'; button.textContent = name === 'plain' ? 'Plain text' : name;
          button.addEventListener('click', function () { copy(forms[name], button.textContent + ' citation copied' + left(at)); }); return button;
        }));
        var more = document.createElement('a'); more.href = '/faith/cite/?ref=' + encodeURIComponent(reference(at).replace('–', '-')); more.textContent = 'Make an image'; citeBox.append(more);
        citeBox.querySelector('button').focus();
      }
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { if (!go.hidden) openGo(false, true); else if (!look.hidden) openLook(false, true); else if (at) choose(null); else if (full.on()) full.leave(); return; }
    // The left and right arrows turn to the chapter before or after, like pages.
    if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented || event.target.closest('input,select,textarea,[contenteditable]')) return;
    event.preventDefault(); root.querySelector('[data-step="' + (event.key === 'ArrowLeft' ? -1 : 1) + '"]').click();
  });

  // Listen with the device's own voice. One verse at a time, so long chapters do not cut off.
  var speech = window.speechSynthesis, playing = null;
  function stop() { if (!playing) return; var p = playing; playing = null; speech.cancel(); all('.sv.is-read').forEach(function (n) { n.classList.remove('is-read'); }); p.button.textContent = 'Listen'; p.button.setAttribute('aria-pressed', 'false'); }
  function listen(c, button, onward) {
    var again = playing && playing.c === c; stop();
    if (again) return;
    var run = playing = { c: c, button: button }; button.textContent = 'Stop'; button.setAttribute('aria-pressed', 'true');
    (function next(v) {
      if (playing !== run) return;
      all('.sv.is-read').forEach(function (n) { n.classList.remove('is-read'); });
      var nodes = parts(c, v), after = root.querySelector('[data-listen="' + (c + 1) + '"]');
      // At the end of a chapter, go on to the next one.
      if (!nodes.length) { stop(); if (after) listen(c + 1, after, true); return; }
      if (!verse(c, v)) { next(v + 1); return; }
      // Follow the voice, but only while the reader is following it too.
      var was = v > 1 && parts(c, v - 1)[0], seenAt = was && was.getBoundingClientRect(), box = nodes[0].getBoundingClientRect();
      if (v === 1 ? box.top > window.innerHeight * 0.8 : seenAt && seenAt.bottom > 0 && seenAt.top < window.innerHeight && box.bottom > window.innerHeight * 0.75) window.scrollBy({ top: box.top - window.innerHeight * 0.3, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      nodes.forEach(function (n) { n.classList.add('is-read'); });
      var words = new SpeechSynthesisUtterance(verse(c, v)); words.lang = 'en-US'; words.rate = { slow: 0.8, fast: 1.25 }[looks.pace] || 1;
      words.onend = function () { next(v + 1); }; words.onerror = function () { if (playing === run) { stop(); say('This device could not read the text aloud.'); } };
      speech.speak(words);
    })(at && at.c === c && !onward ? at.from : 1);
  }
  if (speech && window.SpeechSynthesisUtterance) { all('[data-listen]').forEach(function (b) { b.hidden = false; }); window.addEventListener('pagehide', stop); }

  var pick = root.querySelector('.sr-pick select'), here = BOOKS.filter(function (b) { return b.code === code; })[0], order = BOOKS.indexOf(here);
  // Setting the address to what it already is does not scroll, so scroll there directly.
  // aim: a chapter the reader asked for stays chosen until they scroll, even when a short last chapter cannot reach the top.
  var aim = null, reading = null;
  function toChapter(c) { if (location.hash !== '#' + c) location.hash = String(c); document.getElementById(String(c)).scrollIntoView(); aim = { c: String(c), y: window.scrollY }; }
  pick.addEventListener('change', function () { toChapter(pick.value); });

  // One chapter back or forward. The first and last chapters lead to the neighboring book.
  function neighbor(step) {
    var chapter = Number(pick.value) + step, next = BOOKS[order + step];
    if (chapter >= 1 && chapter <= here.chapters) return { book: here, chapter: chapter };
    return next ? { book: next, chapter: step < 0 ? next.chapters : 1 } : null;
  }
  function title(ref) { return (ref.book.code === 'PSA' ? 'Psalm' : ref.book.name) + ' ' + ref.chapter; }
  function steps() {
    all('[data-step]').forEach(function (button) {
      var to = neighbor(Number(button.dataset.step)); button.disabled = !to;
      button.setAttribute('aria-label', (button.dataset.step < 0 ? 'Previous chapter' : 'Next chapter') + (to ? ': ' + title(to) : ''));
    });
  }
  all('[data-step]').forEach(function (button) {
    button.addEventListener('click', function () {
      chapterNow(); var to = neighbor(Number(button.dataset.step)); if (!to) return;
      if (to.book !== here) { location.href = addressOf(to); return; }
      if (at) choose(null); toChapter(to.chapter); pick.value = String(to.chapter); steps();
    });
  });
  steps();

  // The book name opens every other book and a box for typing any reference.
  var name = root.querySelector('.sr-bar strong'), opener = document.createElement('button'), go = root.querySelector('.sr-go');
  opener.type = 'button'; opener.className = 'sr-open'; opener.textContent = name.textContent; opener.setAttribute('aria-expanded', 'false'); opener.setAttribute('aria-controls', 'sr-go'); opener.setAttribute('aria-label', name.textContent + '. Choose another book or verse');
  name.replaceWith(opener);
  function openGo(open, back) {
    if (open && !go.querySelector('.sr-go-books')) {
      var make = function (tag, name, words) { var node = document.createElement(tag); if (name) node.className = name; if (words) node.textContent = words; return node; };
      var anchor = function (to, words, here) { var a = make('a', '', words); a.href = to; if (here) a.setAttribute('aria-current', 'page'); return a; };
      if (here.chapters > 1) { var inside = make('div', 'sr-go-chapters'); inside.append(make('h2', '', here.name)); for (var c = 1; c <= here.chapters; c++) { var one = anchor('#' + c, String(c)); one.setAttribute('aria-label', title({ book: here, chapter: c })); inside.append(one); } go.append(inside); }
      // Every book in Bible order, under its testament.
      var shelf = make('div', 'sr-go-shelf'); TESTAMENTS.forEach(function (t) {
        var side = make('section'); side.append(make('h2', '', t[0]));
        t[1].forEach(function (id) { var box = make('div', 'sr-go-books'); box.append(make('p', '', GROUPS[id][0])); BOOKS.forEach(function (b) { if (b.group === id) box.append(anchor(addressOf({ book: b }), b.name, b === here)); }); side.append(box); });
        shelf.append(side);
      }); go.append(shelf);
      go.addEventListener('click', function (event) { var a = event.target.closest('.sr-go-chapters a'); if (!a) return; event.preventDefault(); openGo(false, true); if (at) choose(null); toChapter(a.getAttribute('href').slice(1)); });
    }
    go.hidden = !open; opener.setAttribute('aria-expanded', String(open));
    if (open) { openLook(false); go.querySelectorAll('.sr-go-chapters a').forEach(function (a) { if (a.textContent === pick.value) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    if (open) go.querySelector('input').focus({ preventScroll: true }); else if (back) opener.focus({ preventScroll: true });
  }
  opener.addEventListener('click', function () { openGo(go.hidden); });
  document.addEventListener('pointerdown', function (event) { if (!go.hidden && !go.contains(event.target) && event.target !== opener) openGo(false); if (!look.hidden && !look.contains(event.target) && event.target !== lookButton) openLook(false); });
  go.querySelector('form').addEventListener('submit', function (event) {
    event.preventDefault();
    var box = event.target.elements.ref, typed = box.value.trim(), ref = parseReference(typed), told = go.querySelector('[role="status"]');
    if (!typed) { told.textContent = 'Type a book, chapter or verse, such as Psalm 23.'; return; }
    if (!ref) { location.href = '/faith/bible/?q=' + encodeURIComponent(typed); return; }
    told.textContent = ''; openGo(false, true);
    if (ref.book === here && ref.chapter) { if (at) choose(null); if (location.hash === addressOf(ref).slice(addressOf(ref).indexOf('#'))) fromAddress(); else location.hash = addressOf(ref).split('#')[1]; if (!ref.verse) document.getElementById(String(ref.chapter)).scrollIntoView(); }
    else location.href = addressOf(ref);
  });
  // The chapter being read is the last one whose heading has come up to the bar.
  var sections = all('.sc');
  function chapterNow() {
    var edge = bar.getBoundingClientRect().bottom + 120, id = null;
    if (aim && Math.abs(window.scrollY - aim.y) < 4) id = aim.c; else { aim = null; for (var i = 0; i < sections.length && sections[i].getBoundingClientRect().top <= edge; i++) id = sections[i].id; }
    if (!id || (id === reading && id === pick.value)) return; reading = id; pick.value = id; steps(); save('vs_bible_place', JSON.stringify({ code: code, chapter: Number(id) }));
  }
  // A short last chapter cannot reach the top of a tall window. An address that names it still chooses it.
  function aimed() { var m = location.hash.match(/^#(\d+)$/); if (m && document.getElementById(m[1]) && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) { aim = { c: m[1], y: window.scrollY }; chapterNow(); } }
  function fromAddress() {
    aimed(); var m = location.hash.match(/^#(\d+)-(\d+)(?:-(\d+))?$/); if (!m) return;
    var section = document.getElementById(m[1]); if (!section) return;
    var end = all('.sv', section).reduce(function (n, node) { return Math.max(n, Number(node.dataset.v)); }, 0);
    var from = Number(m[2]), to = Math.min(Number(m[3] || m[2]), end);
    if (from < 1 || from > end) { choose(null, true); section.scrollIntoView(); warn(book + ' ' + m[1] + ' has ' + end + ' verses.'); return; }
    choose({ c: Number(m[1]), from: from, to: Math.max(from, to) }, true);
    // A range address has no element of its own, so move to its first verse.
    // A passage that starts a chapter opens at the chapter heading.
    if (from === 1 && m[3]) document.getElementById(m[1]).scrollIntoView();
    else if (m[3]) document.getElementById(m[1] + '-' + from).scrollIntoView();
  }
  // A thin line on the bar shows how far into the book the reader is.
  var words = root.querySelector('.sr-text'), due = false;
  function progress() { due = false; chapterNow(); var box = words.getBoundingClientRect(); bar.style.setProperty('--read', Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight))).toFixed(4)); }
  window.addEventListener('scroll', function () { if (!due) { due = true; requestAnimationFrame(progress); } }, { passive: true });
  window.addEventListener('hashchange', fromAddress); window.addEventListener('load', aimed);
  var full = fullView(root, bar, '.sc > header, .sv', warn);
  fromAddress(); markSaved(); progress();
})();
