/* Faith tools: text search and the reading plan. Everything runs in this browser. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  /* @@SEARCH@@ */
  function el(tag, props, kids) { var node = Object.assign(document.createElement(tag), props || {}); (kids || []).forEach(function (k) { node.append(k); }); return node; }
  var byCode = {}; BOOKS.forEach(function (b) { byCode[b.code] = b; });

  var find = document.querySelector('.ft-search');
  if (find) {
    var list = document.querySelector('.ft-hits'), say = document.querySelector('[data-search-say]'), whole = null;
    var run = function (query) {
      var ref = parseReference(query);
      if (ref && ref.chapter) { location.href = addressOf(ref); return; }
      say.textContent = whole ? '' : 'Loading the text…';
      whole = whole || fetch(find.dataset.source).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (file) { return file.text; });
      whole.then(function (text) {
        var found = search(text, query);
        history.replaceState(null, '', '?q=' + encodeURIComponent(query));
        say.textContent = found.total === 0 ? 'No verse has all of those words. Try fewer words.' : found.total === 1 ? '1 verse' : found.total.toLocaleString('en-US') + ' verses' + (found.total > found.hits.length ? '. Showing the first ' + found.hits.length + '.' : '');
        list.replaceChildren.apply(list, found.hits.map(function (hit) {
          var m = hit.at.match(/^(\S+) (\d+):(\d+)$/), book = byCode[m[1]];
          return el('li', {}, [el('a', { href: addressOf({ book: book, chapter: m[2], verse: m[3] }), textContent: book.name + ' ' + m[2] + ':' + m[3] }), el('p', { textContent: hit.text })]);
        }));
      }).catch(function () { whole = null; say.textContent = 'The text did not load. Check your connection and search again.'; });
    };
    find.addEventListener('submit', function (event) { event.preventDefault(); var q = find.elements.q.value.trim(); if (q) run(q); });
    var asked = new URLSearchParams(location.search).get('q');
    if (asked) { find.elements.q.value = asked; run(asked); }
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
