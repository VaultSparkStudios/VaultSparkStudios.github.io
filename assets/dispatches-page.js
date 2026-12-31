/**
 * Vault Dispatches archive (/journal/dispatches/).
 *
 * Reads the JSON Feed written by scripts/generate-vault-narrative.mjs and shows
 * each dispatch with a link to its story. Also opens the member notes when the
 * page reports a signed-in member. Ships as a hashed shell asset so the page and
 * its script always arrive together.
 */
(function () {
  'use strict';
  var SOURCE = '/api/news-desk-dispatches.json';
  var listEl = document.getElementById('disp-list');
  var statusEl = document.getElementById('disp-status');
  var emptyEl = document.getElementById('disp-empty');
  if (!listEl || !statusEl || !emptyEl) return;

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Dispatch days are UTC days, so the label matches the link anchor everywhere.
  function dayLabel(iso) {
    var at = new Date(iso);
    if (isNaN(at)) return '';
    return at.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function age(iso) {
    var at = Date.parse(iso);
    if (!at) return '';
    var hours = Math.max(0, Math.floor((Date.now() - at) / 3600000));
    if (hours < 1) return 'just now';
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    var days = Math.floor(hours / 24);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }

  /** Only link to this site. The feed is ours, but a bad entry must not send readers away. */
  function storyPath(value) {
    try {
      var url = new URL(value, location.origin);
      var known = url.origin === location.origin || url.origin === 'https://vaultsparkstudios.com';
      return known && url.pathname.charAt(0) === '/' ? url.pathname : null;
    } catch (_) { return null; }
  }

  // Reactions stay in this browser. Nothing is sent anywhere.
  var REACTIONS = [
    { emoji: '⚡', label: 'Sparked', key: 'sparked' },
    { emoji: '🔥', label: 'Forged', key: 'forged' },
    { emoji: '🤯', label: 'Vault Break', key: 'vault-break' }
  ];
  var STORE = 'vs_dispatch_reactions';

  function loadReactions() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (_) { return {}; }
  }

  function buildReactions(day) {
    var saved = loadReactions()[day] || {};
    var wrap = make('div', 'disp-reactions');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Your reactions, saved in this browser');
    REACTIONS.forEach(function (reaction) {
      var mine = !!(saved[reaction.key] && saved[reaction.key].mine);
      var button = make('button', 'disp-reaction-btn' + (mine ? ' reacted' : ''));
      button.type = 'button';
      button.title = reaction.label;
      button.setAttribute('aria-label', reaction.label);
      button.setAttribute('aria-pressed', String(mine));
      button.appendChild(make('span', '', reaction.emoji));
      button.addEventListener('click', function () {
        var all = loadReactions();
        var entry = all[day] || (all[day] = {});
        var next = !(entry[reaction.key] && entry[reaction.key].mine);
        entry[reaction.key] = { count: next ? 1 : 0, mine: next };
        try { localStorage.setItem(STORE, JSON.stringify(all)); } catch (_) {}
        button.classList.toggle('reacted', next);
        button.setAttribute('aria-pressed', String(next));
      });
      wrap.appendChild(button);
    });
    return wrap;
  }

  function buildCard(item) {
    var day = String(item.date_published || '').slice(0, 10);
    var card = make('article', 'disp-card');
    card.setAttribute('role', 'listitem');
    card.id = day;
    card.appendChild(make('div', 'disp-card__date', dayLabel(item.date_published)));
    card.appendChild(make('div', 'disp-card__body', item.content_text));
    var path = storyPath(item.url);
    if (path && item.title) {
      var link = make('a', 'disp-card__story');
      link.href = path;
      link.appendChild(make('span', 'disp-card__story-label', path.indexOf('/news/') === 0 ? 'Read the story' : 'See the change'));
      link.appendChild(make('span', 'disp-card__story-title', item.title));
      card.appendChild(link);
    }
    card.appendChild(make('div', 'disp-card__meta', age(item.date_published)));
    card.appendChild(buildReactions(day));
    return card;
  }

  function showEmpty(message) {
    statusEl.textContent = message;
    listEl.hidden = true;
    emptyEl.hidden = false;
  }

  fetch(SOURCE, { cache: 'no-cache' })
    .then(function (response) { if (!response.ok) throw new Error('unavailable'); return response.json(); })
    .then(function (feed) {
      var items = feed && Array.isArray(feed.items) ? feed.items.filter(function (item) { return item && item.content_text; }) : [];
      if (!items.length) { showEmpty('No dispatches yet'); return; }
      var cards = document.createDocumentFragment();
      items.forEach(function (item) { cards.appendChild(buildCard(item)); });
      listEl.replaceChildren(cards);
      statusEl.textContent = items.length + (items.length === 1 ? ' dispatch' : ' dispatches') + ' · newest ' + age(items[0].date_published);
      // The cards arrive after the browser has already looked for #YYYY-MM-DD.
      var target = /^#\d{4}-\d{2}-\d{2}$/.test(location.hash) && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    })
    .catch(function () { showEmpty('Dispatches could not load'); });

  // Member notes: plain-language background on past releases.
  var lockEl = document.getElementById('disp-classified-lock');
  var contentEl = document.getElementById('disp-classified-content');
  if (!lockEl || !contentEl) return;
  var NOTES = [
    { label: 'Release note', date: '2026-06-15T00:00:00Z', body: 'Five things shipped together: the membership advisor, a browsing filter, a rebuilt FAQ, shareable rank cards and these member notes. The build paused partway through and picked up exactly where it left off.' },
    { label: 'Forge status', date: '2026-06-14T00:00:00Z', body: 'IGNIS gained a memory that stays in your browser. The ember background now checks what your device can handle before it draws. Search engines can also read the path to 29 more pages.' },
    { label: 'Vault signal', date: '2026-06-08T00:00:00Z', body: 'AI assistants can now read a plain list of what this site offers and what it does not. A check of 108 pages found no broken ones, and the script shared by every page shrank by 23%.' }
  ];

  function openNotes(rank) {
    lockEl.hidden = true;
    var cards = document.createDocumentFragment();
    cards.appendChild(make('p', 'disp-classified__rank-note', 'Viewing as ' + (rank || 'Vault Member')));
    NOTES.forEach(function (note) {
      var card = make('article', 'disp-card disp-card--classified');
      card.appendChild(make('div', 'disp-card__date', note.label + ' · ' + dayLabel(note.date)));
      card.appendChild(make('div', 'disp-card__body', note.body));
      cards.appendChild(card);
    });
    contentEl.replaceChildren(cards);
    contentEl.hidden = false;
    try {
      navigator.sendBeacon('/v/rum', JSON.stringify({ ux: 'engagement:classified_intel_view', route: location.pathname, ts: Date.now() }));
    } catch (_) {}
  }

  document.addEventListener('vs:session-ready', function (event) {
    if (!event || !event.detail || !event.detail.signedIn) return;
    var rank = null;
    try { rank = JSON.parse(sessionStorage.getItem('vs-rank-bar-data') || 'null').rank; } catch (_) {}
    openNotes(rank);
  });
})();
