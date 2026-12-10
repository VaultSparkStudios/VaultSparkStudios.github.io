/* Keep one primary sign-in action. Where the website already owns that action,
 * identify its provider without adding the seal's second sign-in button. */
(function () {
  'use strict';
  function hasWebsiteAction(mount) {
    try {
      var target = new URL(mount.getAttribute('data-login-url') || '', window.location.href);
      if (target.origin !== window.location.origin || !/^\/login\/?$/.test(target.pathname)) return false;
      return Array.from(document.querySelectorAll('a[href]')).some(function (link) {
        return !mount.contains(link) && new URL(link.getAttribute('href'), window.location.href).href === target.href;
      });
    } catch (_) { return false; }
  }
  function usePassiveProviderNotes() {
    document.querySelectorAll('[data-obelisk-seal]').forEach(function (mount) {
      if (!hasWebsiteAction(mount)) return;
      var note = document.createElement('p');
      note.className = 'access-identity-note';
      note.setAttribute('data-obelisk-provider-note', '');
      var copy = document.createElement('span');
      copy.appendChild(document.createTextNode('One Studio account. Secure sign-in with '));
      var link = document.createElement('a');
      link.className = 'access-provider-link';
      link.href = 'https://obeliskgate.com/';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', 'About Obelisk account security (opens in a new tab)');
      link.textContent = 'Obelisk';
      copy.appendChild(link);
      note.appendChild(copy);
      mount.replaceWith(note);
    });
  }
  function theme() { return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function syncTheme() {
    document.querySelectorAll('[data-obelisk-seal]').forEach(function (mount) {
      mount.setAttribute('data-theme', theme());
      var frame = mount.querySelector('iframe');
      if (!frame) return;
      try {
        var url = new URL(frame.src);
        if (url.origin !== 'https://obeliskgate.com' || url.pathname !== '/embed/v1/seal') return;
        if (url.searchParams.get('theme') !== theme()) { url.searchParams.set('theme', theme()); frame.src = url.href; }
      } catch (_) {}
    });
  }
  function init() {
    usePassiveProviderNotes();
    if (!document.querySelector('[data-obelisk-seal]')) return;
    syncTheme();
    var loader = document.createElement('script');
    loader.src = 'https://obeliskgate.com/embed/seal.js';
    loader.async = true;
    document.head.appendChild(loader);
    window.addEventListener('vs:theme-changed', syncTheme);
  }
  if (document.readyState === 'loading' || document.readyState === 'interactive') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
