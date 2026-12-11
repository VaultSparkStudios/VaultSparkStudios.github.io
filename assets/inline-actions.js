/* inline-actions.js — CSP-safe replacements for inline on* handlers (S422).
 *
 * The site's Content-Security-Policy allows scripts by hash and 'self' only, so an
 * inline handler attribute (on-click and friends) never runs: the browser logs a
 * CSP violation and the button does nothing. A live crawl on 2026-12-11 found 34
 * public pages whose FAQ toggles, journal filters, copy-link buttons, member lookup
 * and archive search were dead for that reason.
 *
 * Markup now carries data attributes and this one delegated listener performs them:
 *   data-vs-click|input|change|submit="fnName(this)" | "fnName(event)" | "fnName()"
 *       calls the page's global function; a submit handler returning false prevents
 *       the default submission (the old `return fn(event)` contract).
 *   data-vs-toggle-next      shows/hides the next sibling; the inner <span> reads + or −
 *   data-vs-copy="url"       copies url, shows "Copied!" for two seconds
 *   data-vs-hover="prop:value" data-vs-rest="prop:value"   hover style swap
 *   data-vs-ignis-query      membership "ask IGNIS" form: beacon + navigate to /ignis/
 *
 * Only a bare identifier call is accepted: nothing here evaluates markup as code.
 */
(function () {
  'use strict';
  if (window.__vsInlineActions) return;
  window.__vsInlineActions = true;

  var CALL = /^\s*([A-Za-z_$][\w$]*)\s*\(\s*(this|event)?\s*\)\s*;?\s*$/;

  function invoke(spec, el, ev) {
    var m = CALL.exec(spec || '');
    if (!m) return undefined;
    var fn = window[m[1]];
    if (typeof fn !== 'function') return undefined;
    return fn.call(el, m[2] === 'this' ? el : m[2] === 'event' ? ev : undefined);
  }

  function closest(ev, selector) {
    var t = ev.target;
    return t && t.closest ? t.closest(selector) : null;
  }

  ['click', 'input', 'change', 'submit'].forEach(function (type) {
    var attr = 'data-vs-' + type;
    document.addEventListener(type, function (ev) {
      var el = closest(ev, '[' + attr + ']');
      if (!el) return;
      var result = invoke(el.getAttribute(attr), el, ev);
      if (type === 'submit' && result === false) ev.preventDefault();
    });
  });

  document.addEventListener('click', function (ev) {
    var toggle = closest(ev, '[data-vs-toggle-next]');
    if (toggle) {
      var body = toggle.nextElementSibling;
      if (body) {
        var open = body.style.display !== 'none';
        body.style.display = open ? 'none' : 'block';
        var mark = toggle.querySelector('span');
        if (mark) mark.textContent = open ? '+' : '−';
        toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      }
      return;
    }
    var copy = closest(ev, '[data-vs-copy]');
    if (copy) {
      var label = copy.getAttribute('data-vs-copy-label') || copy.textContent;
      copy.setAttribute('data-vs-copy-label', label);
      var done = function () {
        copy.textContent = 'Copied!';
        setTimeout(function () { copy.textContent = label; }, 2000);
      };
      try {
        var p = navigator.clipboard && navigator.clipboard.writeText(copy.getAttribute('data-vs-copy'));
        if (p && p.then) p.then(done, function () {}); else done();
      } catch (_) { /* clipboard unavailable: leave the label unchanged */ }
    }
  });

  function applyStyle(el, attr) {
    var spec = el.getAttribute(attr);
    if (!spec) return;
    var i = spec.indexOf(':');
    if (i < 1) return;
    el.style.setProperty(spec.slice(0, i).trim(), spec.slice(i + 1).trim());
  }
  document.addEventListener('mouseover', function (ev) {
    var el = closest(ev, '[data-vs-hover]');
    if (el && !el.contains(ev.relatedTarget)) applyStyle(el, 'data-vs-hover');
  });
  document.addEventListener('mouseout', function (ev) {
    var el = closest(ev, '[data-vs-rest]');
    if (el && !el.contains(ev.relatedTarget)) applyStyle(el, 'data-vs-rest');
  });

  document.addEventListener('submit', function (ev) {
    var form = closest(ev, '[data-vs-ignis-query]');
    if (!form) return;
    ev.preventDefault();
    var input = form.querySelector('.mem-ignis-input');
    var q = input ? input.value.trim() : '';
    if (!q) return;
    try {
      navigator.sendBeacon('/v/rum', JSON.stringify({ ux: 'funnel:membership_ignis_query', route: '/membership/', ts: Date.now() }));
    } catch (_) { /* best effort */ }
    window.location.href = '/ignis/?q=' + encodeURIComponent('Which Vault Membership tier is right for me? ') + encodeURIComponent(q);
  });
})();
