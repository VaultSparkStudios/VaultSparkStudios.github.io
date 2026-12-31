// One editorial notice for returning homepage visitors. New changelog entries
// stay in the changelog unless deliberately selected for this slot.
(function () {
  'use strict';

  var PUBLISHED = '2026-10-28';
  var TITLE = 'A clearer studio, from the Vault to the investor room';
  var ENTRY = 'entry-' + PUBLISHED + '-a-clearer-studio-from-th';
  var DISMISSED = 'vs_signal_strip_dismissed';
  var SESSION_MARK = 'vs_signal_strip_session';

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (_) { return null; } }
  function remember() { try { window.localStorage.setItem(DISMISSED, ENTRY); } catch (_) {} }
  function emitUx(e) { try { var b = new XMLHttpRequest(); b.open('POST', '/v/rum', true); b.setRequestHeader('Content-Type', 'application/json'); b.send(JSON.stringify({ n: e, ts: Date.now() })); } catch (_) {} }

  if (window.location.pathname !== '/' || document.querySelector('.vs-signal-strip')) return;
  if (lsGet(DISMISSED) === ENTRY) return;

  // Spark keeps the automatic digest off. Its stored last visit is the
  // newest baseline. Only a digest that actually ran in this session has
  // advanced that timestamp and handed the prior one to the strip.
  var consumed = false;
  try { consumed = window.sessionStorage.getItem('vs_rv_digest_session') === '1'; } catch (_) {}
  var count = Number(lsGet('vs_visit_count'));
  var last = lsGet('vs_last_visit_ts');
  var useLast = !consumed && last !== null;
  var previous = Number(useLast ? last : lsGet('vs_prev_visit_ts'));
  if (!Number.isSafeInteger(count) || count < (useLast ? 1 : 2)) return;
  if (!Number.isSafeInteger(previous) || previous <= 0 || previous >= Date.parse(PUBLISHED)) return;
  try {
    if (window.sessionStorage.getItem(SESSION_MARK)) return;
    window.sessionStorage.setItem(SESSION_MARK, '1');
  } catch (_) {}

  var style = document.createElement('style');
  style.id = 'vs-signal-strip-styles';
  style.textContent = [
    '.vs-signal-strip{display:flex;align-items:center;justify-content:center;gap:8px;width:fit-content;max-width:calc(100% - 2rem);',
    'border-bottom:1px solid var(--header-border);color:var(--text);margin-inline:auto}',
    '.vs-signal-strip__cta{display:flex;align-items:center;min-height:44px;min-width:0;',
    'padding-block:4px;font-size:.9rem;line-height:1.45;overflow-wrap:anywhere;text-wrap:balance;',
    'color:inherit;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--muted)}',
    '.vs-signal-strip__cta:hover{text-decoration-color:currentColor}',
    '.vs-signal-strip__dismiss{flex:0 0 44px;height:44px;padding:0;border:0;border-radius:6px;',
    'background:transparent;color:inherit;cursor:pointer;font:400 1.375rem/1 system-ui,sans-serif}',
    '.vs-signal-strip__dismiss:hover{background:var(--header-border)}',
    '.vs-signal-strip :focus-visible{outline:2px solid currentColor;outline-offset:-2px}'
  ].join('');
  document.head.appendChild(style);

  var notice = document.createElement('aside');
  notice.className = 'container vs-signal-strip';
  notice.setAttribute('aria-label', 'Studio update');

  var link = document.createElement('a');
  link.className = 'vs-signal-strip__cta';
  link.href = '/changelog/#' + ENTRY;
  link.textContent = TITLE;
  link.addEventListener('click', function () {
    remember();
    emitUx('strip:changelog_click');
  });
  notice.appendChild(link);

  var dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'vs-signal-strip__dismiss';
  dismiss.setAttribute('aria-label', 'Dismiss studio update');
  dismiss.textContent = '×';
  dismiss.addEventListener('click', function () {
    notice.remove();
    remember();
    emitUx('strip:dismissed');
  });
  notice.appendChild(dismiss);

  // Keep The Desk in the persistent header, separate from this optional row.
  var header = document.querySelector('body > .site-header, body > header');
  if (header) header.after(notice);
  else (document.querySelector('main') || document.body).prepend(notice);
  emitUx('strip:signal_shown');
}());
