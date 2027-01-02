/* Read one version of the Bible, or several side by side. Everything runs in this browser. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  /* @@VERSIONS@@ */
  /* @@COMPARE@@ */
  /* @@FULL@@ */
  var root = document.querySelector('.fv'); if (!root) return;
  var text = root.querySelector('.fv-text'), cols = root.querySelector('.fv-cols'), say = root.querySelector('[data-say]'), legend = root.querySelector('.fv-key'), near = root.querySelector('.fv-near'), bar = root.querySelector('.fv-bar');
  var bookBox = root.querySelector('[name="book"]'), chapterBox = root.querySelector('[name="chapter"]'), markBox = root.querySelector('[name="marks"]'), chips = Array.prototype.slice.call(root.querySelectorAll('[name="in"]'));
  // state: what is on the page. goal: what the reader asked for last. They differ only while a book loads.
  var files = {}, state = { book: BOOKS.filter(function (b) { return b.code === 'JHN'; })[0], codes: ['WEB', 'KJV'] }, goal = state, turn = 0, last = null;
  var sizes = ['1rem', '1.12rem', '1.28rem', '1.48rem'], size = 1;
  function load(name) { try { return localStorage.getItem(name); } catch (e) { return null; } }
  function keep(name, value) { try { localStorage.setItem(name, value); } catch (e) { /* private mode */ } }
  function h(tag, attributes, kids) { var node = document.createElement(tag); Object.keys(attributes).forEach(function (k) { if (k === 'style') node.style.setProperty(attributes[k].split(':')[0], attributes[k].split(':')[1]); else node.setAttribute(k, attributes[k]); }); node.append.apply(node, kids); return node; }
  function known(list) { return TRANSLATIONS.map(function (t) { return t.code; }).filter(function (c) { return list.indexOf(c) >= 0; }); }
  function called(chapter) { return (state.book.code === 'PSA' ? 'Psalm' : state.book.name) + ' ' + chapter; }
  function tell(words) { delete say.dataset.ready; say.textContent = words; }
  function get(code, book) {
    var at = dataFile(code, book.code);
    files[at] = files[at] || fetch(at).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).catch(function (e) { delete files[at]; throw e; });
    return files[at].then(function (data) { return Object.assign({}, versionOf(code), { data: data }); });
  }
  function address(hash) { return location.pathname + '?book=' + state.book.slug + '&in=' + state.codes.join(',') + (hash ? '#' + hash : ''); }
  function applySize() { root.style.setProperty('--fv-size', sizes[size]); root.querySelector('[data-size="-1"]').disabled = size === 0; root.querySelector('[data-size="1"]').disabled = size === sizes.length - 1; }

  // The verse at the top of the screen, so a change of versions keeps the reader's place. Nothing when the text is still below.
  function place() {
    var edge = bar.getBoundingClientRect().bottom; if (text.getBoundingClientRect().top > edge) return null;
    var chapter = document.getElementById(chapterBox.value), rows = chapter ? chapter.querySelectorAll('.fv-v[id]') : []; for (var i = 0; i < rows.length; i++) if (rows[i].getBoundingClientRect().bottom > edge + 36) return rows[i].id;
    return chapterBox.value;
  }
  function showChoices() { bookBox.value = state.book.code; chips.forEach(function (chip) { chip.checked = state.codes.indexOf(chip.value) >= 0; }); }
  // hash: the chapter, or the chapter and verse, to open at. Without one the page stays where it is.
  // next: the book and versions to show. The page keeps the old ones, and says so, when the new ones do not load.
  function draw(hash, quiet, next) {
    var mine = ++turn; goal = next = next || state;
    tell('Loading ' + next.book.name + '…');
    return Promise.all(next.codes.map(function (c) { return get(c, next.book); })).then(function (versions) {
      if (mine !== turn) return false;
      if (next.book !== state.book) last = null;
      state = next; var book = state.book, several = state.codes.length > 1, first = Math.min(book.chapters, Math.max(1, parseInt(hash, 10) || 1)), marks = markBox.checked;
      var make = function (c) { return compareChapter(h, { book: book, chapter: c, versions: versions, marks: marks }); };
      var names = versions.map(function (t) { return h('span', {}, [t.name]); });
      var opened = make(first); text.replaceChildren(opened); cols.replaceChildren.apply(cols, [h('span', {}, [])].concat(names));
      root.dataset.columns = !several ? 'one' : versions.length > 4 ? 'stack' : String(versions.length); root.style.setProperty('--n', versions.length);
      var plain = state.codes[0] === 'GNV' || (versions.length === 2 && state.codes[1] === 'GNV');
      legend.hidden = !several || !marks; markBox.parentNode.hidden = !several;
      legend.textContent = plain ? 'We do not mark the Geneva Bible, because its old spelling would mark almost every word.' : 'Marked words differ from the ' + versions[0].name + ', or come in a different order. Taller bars show verses where the wording differs more.' + (state.codes.indexOf('GNV') > 0 ? ' The Geneva Bible is not marked, because of its old spelling.' : '');
      showChoices();
      if (chapterBox.options.length !== book.chapters) chapterBox.replaceChildren.apply(chapterBox, Array.from({ length: book.chapters }, function (_, i) { return h('option', {}, [String(i + 1)]); }));
      chapterBox.value = String(first);
      var order = BOOKS.indexOf(book); near.replaceChildren.apply(near, [[-1, 'prev'], [1, 'next']].map(function (step) { var b = BOOKS[order + step[0]]; return b ? h('a', { rel: step[1], href: location.pathname + '?book=' + b.slug + '&in=' + state.codes.join(',') }, [step[0] < 0 ? '← ' + b.name : b.name + ' →']) : ''; }));
      document.title = book.name + (several ? ' in ' + versions.length + ' versions' : ', ' + versions[0].name) + ' | VaultSpark Studios';
      tell(book.name + ' is ready in ' + (several ? versions.length + ' versions.' : 'the ' + versions[0].name + '.'));
      say.dataset.ready = ''; if (hash) go(hash, quiet);
      // The rest of the book follows in short steps, so the page never freezes. Chapters added above do not move the words being read.
      var after = first + 1, before = first - 1;
      (function more() {
        if (mine !== turn || (after > book.chapters && before < 1)) return;
        var added = [], end = performance.now() + 16, below = after <= book.chapters;
        do { added.push(make(below ? after++ : before--)); } while (performance.now() < end && (below ? after <= book.chapters : before >= 1));
        if (below) text.append.apply(text, added);
        else { var hold = text.firstElementChild, was = hold.getBoundingClientRect().top; text.prepend.apply(text, added.reverse()); window.scrollBy(0, hold.getBoundingClientRect().top - was); }
        setTimeout(more, 0);
      })();
      return true;
    }).catch(function () {
      if (mine !== turn) return false;
      goal = state; showChoices(); tell(next.book.name + ' did not load' + (next === state ? '' : ', so this page has not changed') + '. Check your connection and try again.'); return false;
    });
  }
  // The chapter being read is the last one whose heading has come up to the bar.
  function chapterNow() { var edge = bar.getBoundingClientRect().bottom + 120, id = null; for (var n = text.firstElementChild; n && n.getBoundingClientRect().top <= edge; n = n.nextElementSibling) id = n.id; if (id) chapterBox.value = id; }
  function go(hash, quiet) {
    var m = hash.match(/^(\d+)(?:-(\d+))?(?:-(\d+))?$/); if (!m) return;
    text.querySelectorAll('.is-on').forEach(function (n) { n.classList.remove('is-on'); });
    var c = Number(m[1]), from = Number(m[2] || 0), to = Number(m[3] || from), chapter = document.getElementById(String(c));
    if (c < 1 || c > state.book.chapters) { tell(state.book.name + ' has ' + state.book.chapters + (state.book.chapters === 1 ? ' chapter.' : ' chapters.')); return; }
    if (!chapter) { draw(c + (from ? '-' + from + '-' + to : ''), quiet); return; }
    var row = from && document.getElementById(c + '-' + from); last = row ? row.id : String(c);
    if (m[2] && !row) tell(called(c) + ' has no verse ' + from + '.');
    to = Math.min(to, chapter.querySelectorAll('.fv-v[id]').length);
    for (var v = from; row && !quiet && v <= Math.max(from, to); v++) { var one = document.getElementById(c + '-' + v); if (one) one.classList.add('is-on'); }
    (row || chapter).scrollIntoView();
  }

  // One verse in every version, each with its own credit.
  function every(row) {
    var open = row.querySelector('.fv-all'), number = row.querySelector('.fv-n');
    if (open) { open.remove(); number.setAttribute('aria-expanded', 'false'); return; }
    var at = row.id.split('-').map(Number), book = state.book, codes = state.codes, box = h('div', { class: 'fv-all' }, [h('p', {}, ['Loading every version…'])]), reference = called(at[0]) + ':' + at[1];
    row.append(box); number.setAttribute('aria-expanded', 'true');
    Promise.all(TRANSLATIONS.map(function (t) { return get(t.code, book); })).then(function (all) {
      var cite = {}, told = h('p', { role: 'status' }, []), cards = all.map(function (t) {
        var found = wordsAt(t.data, t.code, book.code, at[0], at[1]), place = (found.at || at.join(':')).split(':'), off = numberedApart(t, book.code, at[0]) || shiftedAt(t, book.code, at[0], at[1]), name = (book.code === 'PSA' ? 'Psalm' : book.name) + ' ' + place.join(':');
        var url = 'https://vaultsparkstudios.com' + versionAddress(t.code, book.slug, place.join('-'));
        if (found.text) cite[t.code] = '/faith/cite/?ref=' + encodeURIComponent(name) + '&in=' + t.code;
        var copy = h('button', { type: 'button', 'aria-label': 'Copy ' + name + ', ' + t.name }, ['Copy with credit']);
        copy.addEventListener('click', function () {
          if (!navigator.clipboard) { told.textContent = 'Copying is not available in this browser.'; return; }
          navigator.clipboard.writeText(found.text + '\n' + credits({ reference: name, url: url, name: t.name })['Slide, print or book']).then(function () { told.textContent = name + ' copied, ' + t.name + '.'; }, function () { told.textContent = 'The browser blocked copying.'; });
        });
        return h('li', {}, [h('h4', {}, [t.name + (found.at ? ', ' + found.at : '')]), h('p', {}, [found.text || found.why])].concat(off ? [h('p', { class: 'fv-note' }, ['This version numbers the verses here differently, so this may be another verse.'])] : [], found.text ? [copy] : []));
      });
      box.replaceChildren(h('h3', {}, [reference + ' in every version']), h('ul', {}, cards), told);
      // Cite the first version on the page that has words here, at the number that version gives them.
      var best = codes.concat(Object.keys(cite)).filter(function (c) { return cite[c]; })[0];
      if (best) box.append(h('p', {}, [h('a', { href: cite[best] }, ['Cite this verse or make an image'])]));
    }).catch(function () { box.replaceChildren(h('p', { role: 'status' }, ['Some versions did not load. Check your connection, then close and open this verse again.'])); });
  }

  // Draw again with other versions or marks. A reader in the text keeps the place. At the top, a link leads back to it.
  function refresh(next) {
    var here = place(), back = here ? null : last;
    return draw(here, true, next).then(function (done) {
      if (!done) return false;
      history.replaceState(null, '', address(here || back)); if (back) last = back;
      if (back && back !== '1' && back !== '1-1') { delete say.dataset.ready; say.append(' ', h('a', { href: '#' + back }, ['Go back to ' + called(back.replace('-', ':'))])); }
      return true;
    });
  }

  // The choices sit at the top of the page. While someone reads, the Versions button brings them down into the bar.
  var form = root.querySelector('form'), opener = root.querySelector('[data-choose]'), panel = root.querySelector('.fv-panel'), rest = form.querySelector('.fv-more');
  function choices(open, back) {
    if (open === !panel.hidden) return;
    if (open) { form.style.minHeight = form.offsetHeight + 'px'; panel.append.apply(panel, Array.prototype.slice.call(form.children).filter(function (n) { return n !== rest; })); panel.hidden = false; chips[0].focus({ preventScroll: true }); }
    else { Array.prototype.slice.call(panel.children).forEach(function (n) { rest.before(n); }); panel.hidden = true; form.style.minHeight = ''; if (back) opener.focus({ preventScroll: true }); }
    opener.setAttribute('aria-expanded', String(open));
  }
  opener.hidden = false;
  opener.addEventListener('click', function () { if (panel.hidden && !place() && !full.on()) { chips[0].focus(); return; } choices(panel.hidden, true); });
  var full = fullView(root, bar, '.fv-c > header, .fv-c > h2, .fv-v', function (words) { tell(words); });
  document.addEventListener('keydown', function (event) { if (event.key !== 'Escape') return; if (!panel.hidden) choices(false, true); else if (full.on()) full.leave(); });
  document.addEventListener('pointerdown', function (event) { if (!panel.contains(event.target) && event.target !== opener) choices(false); });

  function follow(event) {
    var link = event.target.closest('a[href^="#"]'); if (!link) return;
    event.preventDefault(); var hash = link.getAttribute('href').slice(1);
    history.replaceState(null, '', address(hash));
    if (link.classList.contains('fv-n')) every(link.closest('.fv-v')); else go(hash);
  }
  text.addEventListener('click', follow); say.addEventListener('click', follow);
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  chips.forEach(function (chip) {
    chip.addEventListener('change', function () {
      var chosen = known(chips.filter(function (c) { return c.checked; }).map(function (c) { return c.value; }));
      if (!chosen.length) { chip.checked = true; tell('Keep at least one version.'); return; }
      refresh({ book: goal.book, codes: chosen }).then(function (done) { if (done) keep('vs_bible_versions', chosen.join(',')); });
    });
  });
  bookBox.addEventListener('change', function () { draw('1', false, { book: BOOKS.filter(function (b) { return b.code === bookBox.value; })[0], codes: goal.codes }).then(function (done) { if (done) history.replaceState(null, '', address('1')); }); });
  chapterBox.addEventListener('change', function () { var c = chapterBox.value; history.replaceState(null, '', address(c)); go(c); });
  markBox.addEventListener('change', function () { keep('vs_bible_marks', markBox.checked ? '1' : '0'); refresh(goal); });
  root.querySelectorAll('[data-size]').forEach(function (b) { b.addEventListener('click', function () { size = Math.min(sizes.length - 1, Math.max(0, size + Number(b.dataset.size))); applySize(); keep('vs_bible_size', String(size)); }); });
  window.addEventListener('hashchange', function () { go(location.hash.slice(1)); });
  var waiting = false; window.addEventListener('scroll', function () { if (waiting) return; waiting = true; requestAnimationFrame(function () { waiting = false; chapterNow(); last = place() || last; }); }, { passive: true });

  // The address decides what opens: ?book=john&in=WEB,KJV#3-16, or ?ref=John 3:16 from our other pages.
  var asked = new URLSearchParams(location.search), list = (asked.get('in') || '').toUpperCase().split(',').filter(Boolean), chosen = known(list), typed = asked.get('ref') && parseReference(asked.get('ref')), named = (asked.get('book') || '').toLowerCase(), hash = location.hash.slice(1);
  var wanted = typed ? typed.book : BOOKS.filter(function (b) { return b.slug === named || b.code.toLowerCase() === named; })[0], unknown = list.filter(function (c) { return !versionOf(c); });
  // Without versions in the address, use the reader's own choice. A link that says Compare always opens at least two.
  if (!chosen.length) { chosen = known((load('vs_bible_versions') || '').split(',')); if (wanted && chosen.length === 1) chosen = known(chosen[0] === 'WEB' ? ['WEB', 'KJV'] : ['WEB', chosen[0]]); }
  if (typed && typed.chapter) hash = typed.chapter + (typed.verse ? '-' + typed.verse + (typed.last > typed.verse ? '-' + typed.last : '') : '');
  if (load('vs_bible_marks') === '0') markBox.checked = false;
  var stored = load('vs_bible_size'); if (stored !== null && sizes[Number(stored)]) size = Number(stored);
  applySize(); root.classList.add('is-live');
  draw(hash, false, { book: wanted || state.book, codes: chosen.length ? chosen : state.codes }).then(function (done) {
    if (!done) return;
    if (typed) history.replaceState(null, '', address(hash));
    if (asked.get('ref') && !typed) tell('We could not find “' + asked.get('ref').slice(0, 60) + '”. Choose a book and chapter.');
    else if (unknown.length) tell('We do not have ' + unknown.join(', ').slice(0, 40) + '. This is ' + state.codes.map(function (c) { return 'the ' + versionOf(c).name; }).join(' and ') + '.');
  });
})();
