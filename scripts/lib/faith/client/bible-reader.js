/* Scripture reader: select verses, copy, cite, share, listen, text size, reading place.
   The full text is in the page, so reading works without this file. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  var root = document.querySelector('.sr');
  if (!root) return;
  var book = root.dataset.book, code = root.dataset.code, tools = root.querySelector('.sr-tools'), label = tools.querySelector('strong'), status = root.querySelector('[data-status]');
  var citeBox = root.querySelector('.sr-cite'), sizes = ['1.08rem', '1.22rem', '1.4rem', '1.62rem'], size = 1, at = null;
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } }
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

  // A selection is { c: chapter, from, to }.
  function parts(c, v) { var section = document.getElementById(String(c)); return section ? all('.sv[data-v="' + v + '"]', section) : []; }
  function each(sel, run) { for (var v = sel.from; v <= sel.to; v++) parts(sel.c, v).forEach(run); }
  function verse(c, v) {
    return parts(c, v).map(function (node) { var copy = node.cloneNode(true); all('.sv-n,.sv-f', copy).forEach(function (n) { n.remove(); }); return copy.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
  }
  function text(sel) { var out = []; for (var v = sel.from; v <= sel.to; v++) out.push(verse(sel.c, v)); return out.join(' '); }
  function reference(sel) { return book + ' ' + sel.c + ':' + sel.from + (sel.to > sel.from ? '–' + sel.to : ''); }
  function hash(sel) { return '#' + sel.c + '-' + sel.from + (sel.to > sel.from ? '-' + sel.to : ''); }
  function link(sel) { return location.origin + location.pathname + hash(sel); }
  function choose(sel, keepAddress) {
    var was = at, inside = tools.contains(document.activeElement);
    if (at) each(at, function (n) { n.classList.remove('is-on'); });
    at = sel; tools.hidden = !sel; citeBox.hidden = true; root.querySelector('[data-act="cite"]').setAttribute('aria-expanded', 'false');
    if (sel) {
      var last; each(sel, function (n) { n.classList.add('is-on'); last = n; }); label.textContent = reference(sel);
      // The tools sit right after the chosen words, so the next Tab reaches them.
      if (last) last.after(tools);
      if (!keepAddress) say(reference(sel) + ' selected. The tools come next.');
    } else if (was && inside) parts(was.c, was.from)[0].querySelector('.sv-n').focus({ preventScroll: true });
    if (!keepAddress) history.replaceState(null, '', location.pathname + (sel ? hash(sel) : ''));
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
    if (act !== 'close' && act !== 'share' && wordless()) return;
    if (act === 'copy') copy(text(at) + '\n' + reference(at) + ', World English Bible Classic\n' + link(at), 'Copied');
    if (act === 'share') { if (navigator.share) navigator.share({ title: reference(at), text: text(at), url: link(at) }).catch(function () { /* closed by the reader */ }); else copy(link(at), 'Link copied'); }
    if (act === 'close') choose(null);
    if (act === 'cite') {
      citeBox.hidden = !citeBox.hidden; action.setAttribute('aria-expanded', String(!citeBox.hidden));
      if (!citeBox.hidden) {
        var forms = citations({ reference: reference(at), url: link(at), accessed: today() });
        forms['For a website'] = '<blockquote cite="' + link(at) + '">\n  <p>' + text(at).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>\n  <footer><a href="' + link(at) + '">' + reference(at) + '</a>, World English Bible Classic</footer>\n</blockquote>';
        citeBox.replaceChildren.apply(citeBox, Object.keys(forms).map(function (name) {
          var button = document.createElement('button'); button.type = 'button'; button.textContent = name === 'plain' ? 'Plain text' : name;
          button.addEventListener('click', function () { copy(forms[name], button.textContent + ' citation copied'); }); return button;
        }));
        citeBox.querySelector('button').focus();
      }
    }
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && at) choose(null); });

  // Listen with the device's own voice. One verse at a time, so long chapters do not cut off.
  var speech = window.speechSynthesis, playing = null;
  function stop() { if (!playing) return; var p = playing; playing = null; speech.cancel(); all('.sv.is-read').forEach(function (n) { n.classList.remove('is-read'); }); p.button.textContent = 'Listen'; p.button.setAttribute('aria-pressed', 'false'); }
  function listen(c, button) {
    var again = playing && playing.c === c; stop();
    if (again) return;
    var run = playing = { c: c, button: button }; button.textContent = 'Stop'; button.setAttribute('aria-pressed', 'true');
    (function next(v) {
      if (playing !== run) return;
      all('.sv.is-read').forEach(function (n) { n.classList.remove('is-read'); });
      var nodes = parts(c, v); if (!nodes.length) { stop(); return; }
      nodes.forEach(function (n) { n.classList.add('is-read'); });
      var words = new SpeechSynthesisUtterance(verse(c, v)); words.lang = 'en-US';
      words.onend = function () { next(v + 1); }; words.onerror = function () { if (playing === run) { stop(); say('This device could not read the text aloud.'); } };
      speech.speak(words);
    })(at && at.c === c ? at.from : 1);
  }
  if (speech && window.SpeechSynthesisUtterance) { all('[data-listen]').forEach(function (b) { b.hidden = false; }); window.addEventListener('pagehide', stop); }

  var pick = root.querySelector('.sr-pick select');
  pick.addEventListener('change', function () { location.hash = pick.value; });
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) { pick.value = entry.target.id; save('vs_bible_place', JSON.stringify({ code: code, chapter: Number(entry.target.id) })); } });
    }, { rootMargin: '-35% 0px -60% 0px' });
    all('.sc').forEach(function (section) { seen.observe(section); });
  }
  function fromAddress() {
    var m = location.hash.match(/^#(\d+)-(\d+)(?:-(\d+))?$/); if (!m) return;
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
  window.addEventListener('hashchange', fromAddress);
  fromAddress();
})();
