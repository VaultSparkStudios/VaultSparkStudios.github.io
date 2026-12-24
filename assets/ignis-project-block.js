// IGNIS Project Block — live per-project intelligence widget
// S134/S283. Reads the committed public ecosystem feed client-side. Private
// IGNIS output is available only through an explicit localhost preview flag.
// Renders: vault status pill, health, current focus excerpt, freshness, IGNIS voice quote.
//
// Usage: drop <div class="ignis-project-block" data-project="<pulse-name>" data-voice="<voice-key>"></div>
// into a page. The widget auto-mounts on DOMContentLoaded.

(function () {
  'use strict';

  const PUBLIC_ECOSYSTEM_URL = '/api/ecosystem-state.json';
  const PRIVATE_ECOSYSTEM_URL = '/ignis/output/ecosystem-state.json';
  const PULSE_URL = '/ignis/output/portfolio-pulse.json';
  const VOICES_URL = '/ignis/output/project-voices.json';
  const localPreview = /^(?:localhost|127\.0\.0\.1)$/.test(location.hostname)
    && new URLSearchParams(location.search).get('oracleSource') === 'local';

  let _cache = null;
  async function loadData() {
    if (_cache) return _cache;
    try {
      // The Oracle page supplies a promise-cached feed spine. Other pages use
      // the same committed public artifact directly. Production never probes
      // gitignored IGNIS output or falls back to private voices.
      const eco = !localPreview && window.VSOracleFeeds?.ecosystem
        ? await window.VSOracleFeeds.ecosystem()
        : await fetch(localPreview ? PRIVATE_ECOSYSTEM_URL : PUBLIC_ECOSYSTEM_URL, { cache: 'force-cache' })
            .then((response) => response.ok ? response.json() : null)
            .catch(() => null);
      if (eco?.projects?.length) {
        const pulse = {
          entries: eco.projects.map(p => ({
            id: p.slug, name: p.name, health: p.health, vaultStatus: p.vaultStatus,
            currentFocus: p.currentFocus, blockerCount: p.blockerCount, voice: p.voice || "",
            // No work-recency passthrough: the public feed no longer
            // emits them, and this widget must not resurrect per-project work
            // recency from any other source (CANON-028 Founder Identity Privacy).
          })),
        };
        const voices = { voices: Object.fromEntries(eco.projects.filter(p => p.voice).map(p => [p.slug, p.voice])) };
        _cache = { pulse, voices };
        return _cache;
      }
      if (!localPreview) return { pulse: null, voices: null };
      const [pulseRes, voicesRes] = await Promise.all([
        fetch(PULSE_URL, { cache: 'force-cache' }),
        fetch(VOICES_URL, { cache: 'force-cache' }),
      ]);
      const pulse = pulseRes.ok ? await pulseRes.json() : null;
      const voices = voicesRes.ok ? await voicesRes.json() : null;
      _cache = { pulse, voices };
      return _cache;
    } catch (e) {
      return { pulse: null, voices: null };
    }
  }

  // A page names its project the way visitors read it ("The Scriptorium",
  // "Living Protocol"); the feed names it the way the registry does
  // ("Scriptorium", "The Living Protocol"). Compare without spacing, case or a
  // leading "The", and accept the page's voice key when it is the feed's slug.
  function nameKey(s) {
    return String(s || '').toLowerCase().replace(/[\s_-]/g, '').replace(/^the(?=.)/, '');
  }

  function findPulseEntry(pulse, name, voiceKey) {
    if (!pulse?.entries) return null;
    const lower = String(name || '').toLowerCase();
    const slug = String(voiceKey || '').toLowerCase();
    const key = nameKey(name);
    return (
      (lower && pulse.entries.find(e => String(e.name).toLowerCase() === lower)) ||
      (slug && pulse.entries.find(e => String(e.id || '').toLowerCase() === slug)) ||
      (lower && pulse.entries.find(e => String(e.id || '').toLowerCase().endsWith('\\' + lower))) ||
      (key && pulse.entries.find(e => nameKey(e.name) === key)) ||
      (slug && pulse.entries.find(e => nameKey(e.id) === nameKey(slug))) ||
      null
    );
  }

  function healthGlyph(h) {
    switch (String(h || '').toLowerCase()) {
      case 'green': return { dot: '#5ad28d', label: 'green' };
      case 'yellow': return { dot: '#f5b042', label: 'yellow' };
      case 'red': return { dot: '#ff5c5c', label: 'red' };
      default: return { dot: '#888', label: 'unknown' };
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function clipFocus(s, max = 200) {
    if (!s) return '';
    s = String(s).replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    return s.slice(0, max - 1).replace(/[\s,;.—-]+$/, '') + '…';
  }

  function publicText(s) {
    return String(s || '')
      .replace(/\bcommit counts?\b/gi, 'signal counts')
      .replace(/\bcommits?\b/gi, (match) => match.toLowerCase().endsWith('s') ? 'signals' : 'signal')
      .replace(/\bblocker counts?\b/gi, 'friction signals')
      .replace(/\bblockers?\b/gi, (match) => match.toLowerCase().endsWith('s') ? 'friction points' : 'friction point')
      .replace(/\binternal scoring\b/gi, 'studio scoring')
      .replace(/\binternal\b/gi, 'studio-side')
      .replace(/\bHuman Action Required\b/gi, 'Founder review needed')
      .replace(/\bHUMAN ACTION\b/gi, 'FOUNDER REVIEW')
      .replace(/\bHUMAN\b/g, 'FOUNDER')
      .replace(/\bhuman-blocked\b/gi, 'founder-review')
      .replace(/\boperator vocabulary\b/gi, 'studio vocabulary')
      .replace(/\boperator\b/gi, 'studio')
      .replace(/\b[A-Z][A-Z0-9_-]{2,}\.(?:json|md|mjs|js)\b/gi, 'studio record');
  }

  // An ago() helper used to live here, turning a per-project `lastUpdated` date
  // into "today" / "1d ago" / "Nd ago" for the card footer. Both it and the
  // footer are gone under CANON-028: the date it formatted was the day a private
  // individual last worked on that project.

  function evidenceChips(evidence) {
    if (!evidence) return '';
    const chips = [];
    if (evidence.regime) {
      chips.push(`<span class="ignis-evidence-chip" title="regime.json"><strong>regime</strong> ${escapeHtml(evidence.regime)}</span>`);
    }
    if (typeof evidence.trendPerCycle === 'number') {
      const sign = evidence.trendPerCycle > 0 ? '+' : '';
      const cls = evidence.trendPerCycle > 100 ? 'up' : evidence.trendPerCycle < -100 ? 'down' : 'flat';
      chips.push(`<span class="ignis-evidence-chip ignis-evidence-${cls}" title="regime.json cues"><strong>trend</strong> ${sign}${evidence.trendPerCycle}/cycle</span>`);
    }
    if (typeof evidence.mindScore === 'number' && evidence.mindScore > 0) {
      chips.push(`<span class="ignis-evidence-chip" title="mind-score.json"><strong>score</strong> ${evidence.mindScore.toLocaleString()}</span>`);
    }
    if (typeof evidence.coveragePct === 'number') {
      chips.push(`<span class="ignis-evidence-chip" title="regime.json cues"><strong>coverage</strong> ${evidence.coveragePct}%</span>`);
    }
    if (evidence.topAuthorityPillar) {
      chips.push(`<span class="ignis-evidence-chip" title="evidence-centrality.json"><strong>top pillar</strong> ${escapeHtml(evidence.topAuthorityPillar)}</span>`);
    }
    if (typeof evidence.openContradictions === 'number' && evidence.openContradictions > 0) {
      chips.push(`<span class="ignis-evidence-chip ignis-evidence-warn" title="contradiction-ledger.json"><strong>open contradictions</strong> ${evidence.openContradictions}</span>`);
    }
    if (evidence.recommendationUnchanged === true) {
      chips.push(`<span class="ignis-evidence-chip" title="recommendation-diff.json"><strong>top-rec</strong> held last cycle</span>`);
    }
    if (typeof evidence.feedbackReliabilityPct === 'number') {
      chips.push(`<span class="ignis-evidence-chip" title="feedback-loop.json"><strong>feedback reliability</strong> ${evidence.feedbackReliabilityPct}%</span>`);
    }
    return chips.join('');
  }

  // S136: redesigned for public-facing /oracle/ — voice quote is the centerpiece,
  // dev metadata (evidence chips, raw .json sources, version eyebrows, blocker
  // counts, staleness numbers) is gone. The card now reads like a curator's
  // note on a museum wall — status badge, project name, big serif quote, one
  // line of "what's underway right now", and a single primary CTA.
  function appendText(parent, tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text == null ? '' : String(text);
    parent.appendChild(node);
    return node;
  }

  function clear(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function render(el, pulseEntry, voiceEntry, fallback) {
    const health = healthGlyph(pulseEntry?.health || fallback?.health);
    // The status comes from the feed, or from the page when the page states one.
    // With neither, the card shows no status: the public feed leaves some
    // projects out on purpose, and "In The Forge" on a product that is live
    // would be a guess presented as a reading.
    const status = String(pulseEntry?.vaultStatus || fallback?.vaultStatus || '').toUpperCase();
    const focus = publicText(clipFocus(pulseEntry?.currentFocus || fallback?.focus || 'A new signal is being read…', 140));
    const _rawFocus = pulseEntry?.currentFocus || fallback?.focus || '';
    const _focusBrief = clipFocus(_rawFocus, 90).replace(/\.$/, '').toLowerCase();
    const _statusUpper = status;
    const _pName = el.getAttribute('data-project') || 'this world';
    // Last-resort line when the feed has no reading for this card. It must not restate the
    // focus text, which the card already shows under "Right now" (S422: every card echoed it).
    void _focusBrief;
    const _synthesizedQuote = _statusUpper === 'SPARKED'
      ? `${_pName} is live; IGNIS has not published a fresh reading for it yet.`
      : _statusUpper === 'VAULTED'
      ? `${_pName} is resting in the Vault.`
      : _statusUpper === 'FORGE'
      ? `${_pName} is in the forge; IGNIS has not published a fresh reading for it yet.`
      : `IGNIS has not published a reading for ${_pName} yet.`;
    // S422: the public feed carries each reading as a plain string (`voice`); older private
    // voice files used { quote }. Accept both, and fall back to the matched feed row's own
    // reading, so a page whose data-voice key differs from the registry slug still gets it.
    const feedVoice = typeof voiceEntry === 'string' ? voiceEntry : voiceEntry?.quote;
    const quote = publicText(feedVoice || pulseEntry?.voice || fallback?.quote || _synthesizedQuote);
    const projectName = el.getAttribute('data-project') || '';
    const statusAccent = status === 'SPARKED' ? '#FFC400'
                      : status === 'FORGE'   ? '#FF7A00'
                      : status === 'VAULTED' ? '#94a3b8'
                      :                         '#94a3b8';
    const statusLabel = status === 'SPARKED' ? '🔥 Sparked'
                     : status === 'FORGE'   ? '⚒ In The Forge'
                     : status === 'VAULTED' ? '🔒 Vaulted'
                     :                         status;
    const liveUrl = el.dataset.liveUrl || pulseEntry?.liveUrl || fallback?.liveUrl || '';

    clear(el);
    const frame = document.createElement('div');
    frame.className = 'ignis-block-frame';
    frame.style.setProperty('--status-accent', statusAccent);

    const header = document.createElement('div');
    header.className = 'ignis-block-header';
    if (status) {
      const pill = appendText(header, 'span', 'ignis-block-pill', statusLabel);
      pill.style.background = `${statusAccent}14`;
      pill.style.borderColor = `${statusAccent}44`;
      pill.style.color = statusAccent;
    }
    if (projectName) appendText(header, 'h3', 'ignis-block-title', projectName);
    frame.appendChild(header);

    const blockquote = document.createElement('blockquote');
    blockquote.className = 'ignis-block-quote';
    appendText(blockquote, 'p', '', quote);
    appendText(blockquote, 'footer', '', '— IGNIS, reading the vault');
    frame.appendChild(blockquote);

    if (focus) {
      const focusBox = document.createElement('div');
      focusBox.className = 'ignis-block-focus';
      appendText(focusBox, 'span', 'ignis-block-focus-label', 'Right now');
      appendText(focusBox, 'p', '', focus);
      frame.appendChild(focusBox);
    }

    const footer = document.createElement('div');
    footer.className = 'ignis-block-footer';
    if (liveUrl) {
      const link = appendText(footer, 'a', 'ignis-block-link ignis-block-live', 'Visit live →');
      link.href = liveUrl;
      link.target = '_blank';
      link.rel = 'noopener';
    }
    // No "Touched <N>d ago" meta line here: it published the day a private
    // individual last worked on this project (CANON-028). The footer carries the
    // live link only, and collapses to nothing when there is no link.
    frame.appendChild(footer);
    el.appendChild(frame);
  }
  async function mount(el) {
    const projectName = el.getAttribute('data-project');
    const voiceKey = el.getAttribute('data-voice') || projectName?.toLowerCase().replace(/\s+/g, '-');
    const fallback = {
      health: el.getAttribute('data-health') || 'green',
      vaultStatus: el.getAttribute('data-status') || '',
      focus: el.getAttribute('data-focus') || '',
      // data-updated is deliberately not read: a host page must not be able to
      // feed per-project work recency back into this card (CANON-028).
      quote: el.getAttribute('data-quote') || '',
    };

    const { pulse, voices } = await loadData();
    const pulseEntry = (projectName || voiceKey) ? findPulseEntry(pulse, projectName, voiceKey) : null;
    const voiceEntry = voiceKey && voices?.voices ? voices.voices[voiceKey] : null;
    render(el, pulseEntry, voiceEntry, fallback);
  }

  function init() {
    const blocks = document.querySelectorAll('.ignis-project-block:not([data-ignis-mounted])');
    for (const el of blocks) {
      el.setAttribute('data-ignis-mounted', '1');
      mount(el);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // expose for hot remount (Oracle page reuses this)
  window.IgnisProjectBlock = { mount, init };
})();
