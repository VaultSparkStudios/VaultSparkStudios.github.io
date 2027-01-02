// Choose a verse with buttons: book, chapter, verse, then a longer passage or another version.
// pick(reference, code) is called with each finished choice. The page answers with expect() when a passage starts to load,
// then show() when it is on the page, or back() when it could not be shown. A new choice builds on the one still loading.
function versePicker(box, pick) {
  var now = null, goal = null, draft = null, step = null, turn = 0, panel = box.querySelector('.fq-panel'), buttons = {};
  box.querySelectorAll('[data-step]').forEach(function (b) { buttons[b.dataset.step] = b; });
  function el(tag, props, kids) { var node = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach(function (k) { node.append(k); }); return node; }
  function base() { return goal || now; }
  function labels() {
    var d = draft || base(), at = base(), psalm = d.book.code === 'PSA';
    buttons.book.textContent = d.book.name; buttons.chapter.textContent = d.chapter ? (psalm ? 'Psalm ' : 'Chapter ') + d.chapter : 'Chapter';
    buttons.from.textContent = draft ? 'Verse' : at.whole ? 'Whole chapter' : 'Verse ' + at.from;
    buttons.to.textContent = !draft && !at.whole && at.to > at.from ? 'to verse ' + at.to : 'Add verses';
    buttons.code.textContent = at.code.name; buttons.chapter.disabled = d.book.chapters === 1; buttons.from.disabled = !d.chapter; buttons.to.disabled = !!draft || at.whole;
  }
  function close(focus) {
    var was = step; step = null; draft = null; turn++; panel.hidden = true; panel.replaceChildren();
    Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-expanded', 'false'); }); labels();
    if (focus && was) buttons[was].focus({ preventScroll: true });
  }
  function choice(text, value, on, name) { var b = el('button', { type: 'button', textContent: text }); b.dataset.value = value; if (on) b.setAttribute('aria-current', 'true'); if (name) b.setAttribute('aria-label', name); return b; }
  // While something loads, the panel itself holds the keyboard. Once the reader has gone elsewhere, it stays with them.
  function fill(title, nodes, late) {
    var told = el('p', { className: 'fq-title', textContent: title }), here = !late || panel.contains(document.activeElement); told.setAttribute('role', 'status');
    panel.hidden = false; if (here) panel.focus({ preventScroll: true }); panel.replaceChildren.apply(panel, [told].concat(nodes)); panel.scrollTop = 0;
    var first = panel.querySelector('[aria-current]') || panel.querySelector('button:not(:disabled)'); if (!first) return;
    if (here) first.focus({ preventScroll: true }); if (first.offsetTop + first.offsetHeight > panel.clientHeight) panel.scrollTop = first.offsetTop - panel.clientHeight / 2;
  }
  function grid(buttons) { return el('div', { className: 'fq-grid' }, buttons); }
  function open(which) {
    var mine = ++turn, d = draft || base(), at = base(); step = which; labels();
    Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-expanded', String(k === which)); });
    if (which === 'book') return fill('Choose a book', TESTAMENTS.map(function (t) { return el('section', {}, [el('h3', { textContent: t[0] }), el('div', { className: 'fq-books' }, BOOKS.filter(function (b) { return t[1].indexOf(b.group) >= 0; }).map(function (b) { return choice(b.name, b.code, b === d.book); }))]); }));
    if (which === 'chapter') return fill('Choose a chapter of ' + d.book.name, [grid(Array.from({ length: d.book.chapters }, function (_, i) { return choice(String(i + 1), i + 1, i + 1 === d.chapter, called(d.book, i + 1)); }))]);
    if (which === 'code') return fill('Choose a version', [el('div', { className: 'fq-versions' }, TRANSLATIONS.map(function (t) { return choice(t.name, t.code, t === at.code); }))]);
    fill('Loading ' + called(d.book, d.chapter) + '…', []);
    bookFile(d.book, at.code.code).then(function (data) {
      if (mine !== turn) return;
      var count = versesIn(data, d.chapter), list = [], from = which === 'to' ? at.from : 1;
      if (which === 'from' && d.book.chapters > 1) list.push(choice('Whole chapter', 'all', !draft && at.whole));
      if (which === 'to') list.push(choice('Only verse ' + from, from, at.to === from));
      for (var v = which === 'to' ? from + 1 : 1; v <= count; v++) {
        var has = !!data.chapters[d.chapter][v], b = choice(String(v), v, !draft && !at.whole && v === (which === 'to' ? at.to : at.from), called(d.book, d.chapter) + ':' + v + (has ? '' : ', no words in this version'));
        b.disabled = !has; list.push(b);
      }
      fill(which === 'to' ? 'Where does the passage end?' : 'Choose a verse of ' + called(d.book, d.chapter), [grid(list)], true);
    }).catch(function () { if (mine === turn) fill('The verses did not load. Check your connection, then choose the button again.', [], true); });
  }
  function send(book, chapter, from, to, code) { pick(called(book, chapter) + (from ? ':' + from + (to > from ? '-' + to : '') : ''), code || base().code.code); }
  box.addEventListener('click', function (event) {
    var b = event.target.closest('button'); if (!b) return;
    if (b.dataset.today !== undefined) { close(); pick(todaysPassage(), base().code.code); return; }
    if (b.dataset.step) { if (step === b.dataset.step) close(true); else open(b.dataset.step); return; }
    var value = b.dataset.value, d = draft || base(), was = step; if (!value) return;
    if (was === 'book') { var book = BOOKS.filter(function (x) { return x.code === value; })[0]; draft = { book: book, chapter: book.chapters === 1 ? 1 : 0 }; open(book.chapters === 1 ? 'from' : 'chapter'); return; }
    if (was === 'chapter') { draft = { book: d.book, chapter: Number(value) }; open('from'); return; }
    var place = base(); close(true);
    if (was === 'code') send(place.book, place.chapter, place.whole ? 0 : place.from, place.to, value);
    else if (was === 'to') send(place.book, place.chapter, place.from, Number(value));
    else send(d.book, d.chapter, value === 'all' ? 0 : Number(value), 0);
  });
  box.addEventListener('keydown', function (event) { if (event.key === 'Escape' && step) { event.stopPropagation(); close(true); } });
  panel.tabIndex = -1; box.hidden = false;
  return {
    version: function () { return base().code.code; },
    expect: function (typed, code) {
      var ref = parseReference(typed), fine = ref && !ref.through && ref.verse !== 0 && (ref.chapter || ref.book.chapters === 1);
      goal = fine ? { book: ref.book, chapter: ref.chapter || 1, from: ref.verse || 1, to: ref.last || ref.verse || 1, whole: !ref.verse, code: versionOf(code) } : null; close();
    },
    show: function (p) {
      // A panel opened while this passage was loading stays, as long as it is about this passage.
      var same = goal && goal.book === p.book && goal.chapter === p.chapter && goal.from === p.from && goal.code === p.version;
      now = { book: p.book, chapter: p.chapter, from: p.from, to: p.to, whole: p.whole, code: p.version }; goal = null; if (step && !same) close(true); else labels();
    },
    back: function () { goal = null; close(!!step); },
  };
}
