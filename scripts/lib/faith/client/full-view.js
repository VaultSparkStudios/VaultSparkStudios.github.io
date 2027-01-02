// Full-screen reading: the menu, footer and everything else leave, and only the Scripture stays.
// The view also holds while the reader goes from book to book. bar: the reading controls. marks: what the place is measured by.
function fullView(root, bar, marks, say) {
  var html = document.documentElement, button = root.querySelector('[data-full]'), lock = null, wasNative = false, leaving = false, lastY = 0, hold = null;
  function on() { return html.classList.contains('faith-full'); }
  function remember(full) { try { if (full) sessionStorage.setItem('vs_bible_full', '1'); else sessionStorage.removeItem('vs_bible_full'); } catch (e) { /* private mode */ } }
  // Keep the words being read at the same height while the page around them changes.
  function grip() {
    var edge = bar.getBoundingClientRect().bottom, all = root.querySelectorAll(marks);
    if (!all.length || all[0].getBoundingClientRect().top > edge + 200) return null;
    for (var i = 0; i < all.length; i++) { var box = all[i].getBoundingClientRect(); if (box.bottom > edge + 4 || i === all.length - 1) return { node: all[i], gap: box.top - edge }; }
  }
  function settle() { if (!hold) return; window.scrollBy(0, hold.node.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - hold.gap); lastY = window.scrollY; }
  // Once the reader moves the page, their place wins, even when the browser is still changing its window.
  ['wheel', 'touchmove'].forEach(function (kind) { window.addEventListener(kind, function () { hold = null; }, { passive: true }); });
  window.addEventListener('keydown', function (event) { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(event.key) >= 0) hold = null; }, true);
  // Phones dim after a minute or so. Keep the screen on while someone reads in this view.
  function awake() {
    if (!navigator.wakeLock || document.visibilityState !== 'visible' || !on() || lock) return;
    navigator.wakeLock.request('screen').then(function (l) { if (!on()) { l.release(); return; } lock = l; l.addEventListener('release', function () { lock = null; }); }, function () { /* not allowed here */ });
  }
  function set(full, native) {
    if (full === on()) return;
    bar.classList.remove('is-away'); hold = grip(); html.classList.toggle('faith-full', full); remember(full);
    button.setAttribute('aria-pressed', String(full)); button.setAttribute('aria-label', full ? 'Exit full screen' : 'Full screen'); button.title = full ? 'Exit full screen' : 'Full screen';
    var word = button.querySelector('span'); if (word) word.textContent = full ? 'Exit' : 'Full screen';
    if (!full && !hold) window.scrollTo(0, 0); settle();
    // The browser changes the window size a moment later. After that the reader is free to move, so let go of this place.
    var mine = hold; setTimeout(function () { if (hold === mine) hold = null; }, 700);
    if (full) {
      awake(); if (native && html.requestFullscreen) html.requestFullscreen({ navigationUI: 'hide' }).catch(function () { /* the menu is hidden all the same */ });
      if (native) say(window.matchMedia('(pointer: coarse)').matches ? 'Full screen. The controls leave as you read. Tap the page to bring them back.' : 'Full screen. The controls leave as you read. Scroll up to bring them back, or press Escape to exit.');
    } else { if (lock) lock.release(); if (document.fullscreenElement) document.exitFullscreen().catch(function () { /* already closed */ }); }
  }
  button.addEventListener('click', function () { set(!on(), true); });
  window.addEventListener('pagehide', function () { leaving = true; }); window.addEventListener('pageshow', function () { leaving = false; });
  document.addEventListener('visibilitychange', awake);
  document.addEventListener('fullscreenchange', function () {
    var native = !!document.fullscreenElement; requestAnimationFrame(settle);
    // Escape closes the browser's full screen first. Leave this view with it, but not when the reader is only opening another book.
    if (wasNative && !native) setTimeout(function () { if (!leaving && !document.fullscreenElement) set(false); }, 150);
    wasNative = native;
  });
  function busy() { return bar.querySelector(':focus-visible') || bar.querySelector('[aria-expanded="true"]'); }
  window.addEventListener('scroll', function () {
    var y = window.scrollY, by = y - lastY; if (Math.abs(by) < 8) return; lastY = y; if (on()) bar.classList.toggle('is-away', by > 0 && y > 160 && !busy());
  }, { passive: true });
  document.addEventListener('pointermove', function (event) { if (event.pointerType === 'mouse' && event.clientY < 70) bar.classList.remove('is-away'); }, { passive: true });
  bar.addEventListener('focusin', function () { bar.classList.remove('is-away'); });
  root.addEventListener('click', function (event) {
    if (!on() || bar.contains(event.target) || event.target.closest('a,button,input,select,textarea,summary,label') || String(window.getSelection())) return;
    bar.classList.toggle('is-away');
  });
  button.hidden = false;
  try { if (sessionStorage.getItem('vs_bible_full')) set(true, false); } catch (e) { /* private mode */ }
  return { on: on, leave: function () { set(false); button.focus({ preventScroll: true }); } };
}
