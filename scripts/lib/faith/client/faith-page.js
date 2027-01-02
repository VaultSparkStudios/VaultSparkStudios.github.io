/* Faith page: find a reference, name the skyline towers, copy quotes and citations.
   The book list, quote and links are in the page and work without this file. */
(function () {
  'use strict';
  /* @@BOOKS@@ */
  /* @@VERSIONS@@ */
  /* @@TOPICS@@ */
  /* @@PASSAGE@@ */
  /* @@PICKER@@ */
  var root = document.querySelector('.fa');
  if (!root) return;
  var form = root.querySelector('.fa-find'), say = root.querySelector('.fa-find-say');
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var typed = form.elements.ref.value, ref = parseReference(typed);
    if (!typed.trim()) { say.textContent = 'Type a book, chapter or verse, such as Psalm 23.'; return; }
    if (!ref) { say.textContent = 'We could not find that reference. Try a form like John 3:16.'; return; }
    location.href = addressOf(ref);
  });

  // Offer the chapter this browser last had open.
  try {
    var place = JSON.parse(localStorage.getItem('vs_bible_place')), last = place && BOOKS.filter(function (b) { return b.code === place.code; })[0], resume = root.querySelector('[data-resume]');
    if (last && place.chapter >= 1 && place.chapter <= last.chapters) { resume.href = addressOf({ book: last, chapter: place.chapter }); resume.textContent = 'Continue: ' + (last.code === 'PSA' ? 'Psalm' : last.name) + ' ' + place.chapter; resume.hidden = false; }
  } catch (e) { /* private mode */ }

  var sky = root.querySelector('.fa-sky'), name = root.querySelector('.fa-sky-name');
  function show(event) {
    var tower = event.target.closest('a');
    if (!tower) return;
    name.textContent = tower.dataset.name; name.classList.add('is-on');
    var half = name.offsetWidth / 2 + 8, x = tower.offsetLeft + tower.offsetWidth / 2;
    sky.style.setProperty('--x', Math.min(sky.clientWidth - half, Math.max(half, x)) + 'px');
    sky.style.setProperty('--y', tower.offsetHeight + 'px');
  }
  sky.addEventListener('pointerover', show);
  sky.addEventListener('pointerleave', function () { name.classList.remove('is-on'); });

  var quote = root.querySelector('.fa-quote'), out = root.querySelector('.fa-code'), copied = root.querySelector('[data-copied]'), said = root.querySelector('[data-quote-say]'), forms = {}, turn = 0;
  if (!quote) return;
  var today = new Date(), day = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  // Everything below the buttons follows the verse that is chosen: the words, every citation and the link to the image maker.
  var show = function (p) {
    showQuote(quote, p); picker.show(p); now = p; root.querySelector('.fc-gap').textContent = p.caution;
    forms = citations({ reference: p.reference, url: p.url, accessed: day, name: p.version.name, code: p.version.code }); forms.HTML = websiteQuote(p);
    out.textContent = forms[root.querySelector('.fa-tabs [aria-selected="true"]').dataset.form]; root.querySelector('[data-make-image]').href = askAddress(p) + '#c-image';
  };
  var now = pagePassage(quote), picker = versePicker(root.querySelector('[data-picker]'), function (typed, code) {
    var mine = ++turn; picker.expect(typed, code); findPassage(typed, code).then(function (found) { if (mine !== turn) return; if (found.why) { picker.back(); said.textContent = found.why; return; } show(found.passage); copied.textContent = ''; said.textContent = found.passage.reference + ' is ready.'; });
  });
  show(now);
  root.querySelector('[data-copy-words]').addEventListener('click', function () {
    if (!navigator.clipboard) { said.textContent = 'Select the words to copy them.'; return; }
    navigator.clipboard.writeText(withCredit(now)).then(function () { said.textContent = now.reference + ' copied with its credit.'; }, function () { said.textContent = 'The browser blocked copying.'; });
  });
  root.querySelectorAll('.fa-tabs button').forEach(function (tab, index, all) {
    tab.addEventListener('click', function () {
      all.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); t.tabIndex = t === tab ? 0 : -1; });
      out.textContent = forms[tab.dataset.form]; copied.textContent = '';
    });
    tab.addEventListener('keydown', function (event) {
      var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (step) { var next = all[(index + step + all.length) % all.length]; next.focus(); next.click(); }
    });
  });
  root.querySelector('.fa-copy').addEventListener('click', function () {
    if (!navigator.clipboard) { copied.textContent = 'Select the text above to copy it.'; return; }
    navigator.clipboard.writeText(out.textContent).then(function () { copied.textContent = 'Copied'; }, function () { copied.textContent = 'The browser blocked copying.'; });
  });
})();
