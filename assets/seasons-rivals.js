/*
 * seasons-rivals.js — Seasons countdown + nearest-rival callout (S83).
 *
 * Reads /data/seasons.json for the active window and pending season. Renders:
 *   [data-season-countdown]  — live countdown or the pending season requirement
 *   [data-nearest-rival]     — "You're N points behind {rival}" callout
 *                              (only if VSPublic session + current-user
 *                              profile + leaderboard are available)
 *
 * Honest empty state when no active season is declared or no rival
 * can be computed. No fabricated rivals.
 */

(function () {
  'use strict';

  var SEASONS_URL = '/data/seasons.json';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function parseDate(s) {
    if (!s) return null;
    var d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function pointsOf(row) {
    return Number((row && (row.vault_points != null ? row.vault_points : row.points)) || 0);
  }

  // Smallest positive gap above `myPoints`. Rows at or below are ignored, and
  // the caller's own row (is_me / same username) never counts as a rival.
  function findNearestRival(myPoints, rows, myUsername) {
    var mePts = Number(myPoints || 0);
    var rival = null;
    if (!Array.isArray(rows)) return null;
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (!row || row.is_me) continue;
      if (myUsername && row.username && String(row.username).toLowerCase() === String(myUsername).toLowerCase()) continue;
      var pts = pointsOf(row);
      if (pts <= mePts) continue;
      if (!rival || pts < pointsOf(rival)) rival = row;
    }
    return rival;
  }

  // The season a surface should talk about: the declared active one, else the
  // most recently ended one that had a real window. Never invents a season.
  function pickSeason(feed) {
    var list = feed && Array.isArray(feed.seasons) ? feed.seasons : [];
    var active = list.find(function (s) { return s && s.active; });
    if (active) return active;
    var ended = list.filter(function (s) { return s && parseDate(s.startedAt) && parseDate(s.endsAt || s.endedAt); });
    ended.sort(function (a, b) { return parseDate(b.endsAt || b.endedAt) - parseDate(a.endsAt || a.endedAt); });
    return ended[0] || null;
  }

  // The undated policy is separate from the seasonal windows and results.
  function pendingSeason(feed) {
    var upcoming = feed && feed.upcoming;
    if (!upcoming || typeof upcoming.label !== 'string' || !upcoming.label.trim()
        || !Number.isSafeInteger(upcoming.minimumEligibleMembers) || upcoming.minimumEligibleMembers < 1) return null;
    return {
      label: upcoming.label.trim(),
      requirement: 'The new window requires ' + upcoming.minimumEligibleMembers.toLocaleString('en-US')
        + ' distinct Vault Members with completed profiles on the live site. Founder, staff, and test accounts do not count.'
    };
  }

  // 'none' | 'upcoming' | 'active' | 'ended', judged by the clock and not by
  // the active flag alone, so a season whose endsAt has passed reads as ended
  // before anyone edits the feed.
  function seasonPhase(season, now) {
    if (!season) return 'none';
    var t = now instanceof Date ? now.getTime() : (typeof now === 'number' ? now : Date.now());
    var start = parseDate(season.startedAt);
    var end = parseDate(season.endsAt || season.endedAt);
    if (!end) return season.active ? 'active' : 'none';
    if (start && t < start.getTime()) return 'upcoming';
    if (t >= end.getTime()) return 'ended';
    return season.active ? 'active' : 'ended';
  }

  // Vault Points for a declared reward tier (e.g. 'participant'), else null.
  function seasonReward(season, tier) {
    var rewards = season && Array.isArray(season.rewards) ? season.rewards : [];
    var hit = rewards.find(function (r) { return r && r.tier === tier; });
    return hit && Number(hit.vaultPoints) > 0 ? Number(hit.vaultPoints) : null;
  }

  function fmtDuration(ms) {
    if (ms <= 0) return 'Season ended';
    var secs = Math.floor(ms / 1000);
    var days = Math.floor(secs / 86400);
    var hrs  = Math.floor((secs % 86400) / 3600);
    var mins = Math.floor((secs % 3600) / 60);
    if (days >= 2) return days + 'd ' + pad(hrs) + 'h';
    if (days >= 1) return days + 'd ' + pad(hrs) + 'h ' + pad(mins) + 'm';
    return pad(hrs) + 'h ' + pad(mins) + 'm';
  }

  function renderCountdown(root, season) {
    if (!root) return;
    if (!season || !season.active) {
      root.innerHTML = [
        '<div class="sc-inactive">',
        '  <span class="sc-eyebrow">Seasons</span>',
        '  <p class="sc-inactive-body">No active season. The next vault season launches when the studio ships its next season arc — we announce before it starts, we don\u2019t backdate.</p>',
        '</div>'
      ].join('\n');
      root.setAttribute('data-state', 'inactive');
      return;
    }
    var end = parseDate(season.endsAt);
    if (!end) {
      root.innerHTML = '<p class="sc-inactive-body">Season end date malformed.</p>';
      root.setAttribute('data-state', 'error');
      return;
    }
    var label = esc(season.label || 'Current Season');
    var tagline = esc(season.tagline || '');
    root.innerHTML = [
      '<div class="sc-card">',
      '  <span class="sc-eyebrow">' + label + '</span>',
      tagline ? '  <p class="sc-tagline">' + tagline + '</p>' : '',
      '  <div class="sc-count" data-sc-count aria-live="polite">—</div>',
      '  <p class="sc-ends">Ends ' + esc(end.toUTCString().replace(/ GMT$/, ' UTC')) + '</p>',
      '</div>'
    ].join('\n');
    root.setAttribute('data-state', 'active');

    var countEl = root.querySelector('[data-sc-count]');
    function tick() {
      var ms = end.getTime() - Date.now();
      countEl.textContent = fmtDuration(ms);
      if (ms <= 0) clearInterval(handle);
    }
    tick();
    var handle = setInterval(tick, 60 * 1000); // minute ticks are plenty
  }

  function renderPendingSeason(root, pending) {
    var card = document.createElement('div');
    card.className = 'sc-inactive';
    var label = document.createElement('span');
    label.className = 'sc-eyebrow';
    label.textContent = pending.label + ' · Pending';
    var description = document.createElement('p');
    description.className = 'sc-inactive-body';
    description.textContent = pending.requirement;
    card.append(label, description);
    root.replaceChildren(card);
    root.setAttribute('data-state', 'pending');
  }

  async function loadSeasons() {
    try {
      var res = await fetch(SEASONS_URL, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function renderRival(root, me, leaderboard) {
    if (!root) return;
    if (!me || !Array.isArray(leaderboard) || leaderboard.length === 0) {
      root.innerHTML = [
        '<div class="sr-anon">',
        '  <p>Sign in to see your nearest rival. The vault ranks every member — you always have someone one rung up to chase.</p>',
        '  <a class="button-secondary" href="/vault-member/#login">Sign In</a>',
        '</div>'
      ].join('\n');
      root.setAttribute('data-state', 'anon');
      return;
    }
    var mePts = Number(me.vault_points || me.points || 0);
    var rival = findNearestRival(mePts, leaderboard, me.username);
    if (!rival) {
      root.innerHTML = [
        '<div class="sr-top">',
        '  <span class="sr-eyebrow">Top of the Vault</span>',
        '  <p>No rival above you. You\u2019re leading the vault. The studio will try harder to ship something that humbles you.</p>',
        '</div>'
      ].join('\n');
      root.setAttribute('data-state', 'top');
      return;
    }
    var rivalPts = Number(rival.vault_points || rival.points || 0);
    var delta = rivalPts - mePts;
    root.innerHTML = [
      '<div class="sr-card">',
      '  <span class="sr-eyebrow">Nearest Rival</span>',
      '  <p class="sr-body">You\u2019re <strong>' + delta.toLocaleString() + '</strong> points behind <strong>' + esc(rival.username || 'Vault Member') + '</strong>.</p>',
      '  <p class="sr-rank">' + esc(rival.rank_title || '') + '</p>',
      '</div>'
    ].join('\n');
    root.setAttribute('data-state', 'ready');
  }

  async function resolveUserAndBoard() {
    // Guarded: only attempts if VSPublic exposes the needed helpers.
    if (!window.VSPublic) return { me: null, board: [] };
    var me = null, board = [];
    try {
      if (typeof window.VSPublic.getCurrentMember === 'function') {
        me = await window.VSPublic.getCurrentMember();
      }
    } catch (e) { /* silent */ }
    try {
      if (typeof window.VSPublic.getLeaderboard === 'function') {
        board = await window.VSPublic.getLeaderboard({ limit: 50 }) || [];
      }
    } catch (e) { /* silent */ }
    return { me: me, board: board };
  }

  async function init() {
    var cdRoot = document.querySelector('[data-season-countdown]');
    var rivalRoot = document.querySelector('[data-nearest-rival]');

    if (cdRoot) {
      var seasons = await loadSeasons();
      var active = null;
      if (seasons && Array.isArray(seasons.seasons)) {
        active = seasons.seasons.find(function (s) { return s && s.active; }) || null;
      }
      var pending = pendingSeason(seasons);
      var phase = seasonPhase(active);
      if (pending && (phase === 'none' || phase === 'ended')) renderPendingSeason(cdRoot, pending);
      else renderCountdown(cdRoot, active);
    }

    if (rivalRoot) {
      var ctx = await resolveUserAndBoard();
      renderRival(rivalRoot, ctx.me, ctx.board);
    }
  }

  var api = {
    parseDate: parseDate,
    fmtDuration: fmtDuration,
    findNearestRival: findNearestRival,
    pickSeason: pickSeason,
    pendingSeason: pendingSeason,
    seasonPhase: seasonPhase,
    seasonReward: seasonReward,
    loadSeasons: loadSeasons,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.VSSeasons = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
