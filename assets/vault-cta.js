/**
 * VaultSpark sticky "Join the Vault" CTA bar for public pages.
 * Shows after 4s if the visitor is not a signed-in vault member.
 * Dismisses on click-X (remembers for 24h via localStorage).
 */
(function () {
  var SB = 'https://fjnpzjjyhnpmunfoycrp.supabase.co';
  var KEY = 'sb_publishable_thM93D_GVKW5qzAiZpNl1w_AVGILCij';
  var DISMISS_KEY = 'vs_cta_dismissed';

  function isDismissed() {
    var ts = parseInt(localStorage.getItem(DISMISS_KEY) || '0', 10);
    return ts && Date.now() - ts < 24 * 60 * 60 * 1000;
  }

  function showCTA() {
    if (isDismissed()) return;
    if (document.getElementById('vs-cta-bar')) return;

    var bar = document.createElement('div');
    bar.id = 'vs-cta-bar';
    bar.style.cssText = [
      'position:fixed', 'bottom:0', 'left:0', 'right:0', 'z-index:8800',
      'background:rgba(10,13,22,0.97)',
      'border-top:1px solid rgba(255,196,0,0.25)',
      'padding:0.75rem 1.25rem',
      'display:flex', 'align-items:center', 'justify-content:space-between',
      'gap:1rem', 'flex-wrap:wrap',
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
      'backdrop-filter:blur(8px)',
      '-webkit-backdrop-filter:blur(8px)',
      'animation:vs-cta-in 0.3s ease',
    ].join(';');

    var style = document.createElement('style');
    // Both navigation variants expose the same expanded state. Keep the
    // delayed bar out of the mobile navigation, including late insertion.
    style.textContent = '@keyframes vs-cta-in{from{transform:translateY(100%)}to{transform:translateY(0)}}' +
      '@media(max-width:1024px){body:has(#hamburger[aria-expanded="true"]) #vs-cta-bar{display:none!important}}';
    document.head.appendChild(style);

    bar.innerHTML =
      '<div style="flex:1;min-width:160px;">' +
        '<div style="font-size:0.88rem;font-weight:800;color:#fff;margin-bottom:0.1rem;">Website membership</div>' +
        '<div style="font-size:0.76rem;color:rgba(255,255,255,0.5);line-height:1.4;">Explore member features and current enrollment.</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:0.6rem;flex-shrink:0;">' +
        '<a href="/membership/" style="display:inline-block;padding:0.45rem 1.1rem;background:#FFC400;color:#000;font-weight:800;font-size:0.84rem;border-radius:9px;text-decoration:none;white-space:nowrap;">See membership</a>' +
        '<a href="/vault-member/#login" style="font-size:0.8rem;color:rgba(255,255,255,0.7);text-decoration:none;white-space:nowrap;">Sign in</a>' +
        '<button id="vs-cta-close" aria-label="Dismiss" style="padding:0.3rem 0.55rem;background:transparent;border:1px solid rgba(255,255,255,0.12);color:rgba(255,255,255,0.75);font-size:0.78rem;border-radius:7px;cursor:pointer;font-family:inherit;">✕</button>' +
      '</div>';

    document.body.appendChild(bar);

    // Reserve the actual wrapped height so the final footer remains reachable.
    var spacer = document.createElement('div');
    spacer.id = 'vs-cta-spacer';
    spacer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(spacer);
    function reserveHeight() {
      spacer.style.height = Math.ceil(bar.getBoundingClientRect().height) + 'px';
    }
    // The page also observes the body. Writing its spacer inside the bar's
    // resize callback can trigger a second layout in the same delivery cycle.
    var frame = null;
    function scheduleHeight() {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(function () {
        frame = null;
        reserveHeight();
      });
    }
    var resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleHeight) : null;
    if (resizeObserver) resizeObserver.observe(bar);
    window.addEventListener('resize', scheduleHeight);
    reserveHeight();

    document.getElementById('vs-cta-close').addEventListener('click', function () {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
      if (resizeObserver) resizeObserver.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', scheduleHeight);
      spacer.remove();
      bar.remove();
    });
  }

  // Consult the edge-verified identity state. Credential persistence is never
  // treated as authentication evidence.
  function checkAndShow() {
    function decide(signedIn) {
      if (!signedIn) setTimeout(showCTA, 4000);
    }
    if (window.VSSignedInState && window.VSSignedInState.whenReady) {
      window.VSSignedInState.whenReady().then(function (identity) {
        decide(!!(identity && identity.userId));
      }).catch(function () { decide(false); });
      return;
    }
    var settled = false;
    function onReady(event) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      document.removeEventListener('vs:session-ready', onReady);
      decide(!!(event && event.detail && event.detail.signedIn === true));
    }
    document.addEventListener('vs:session-ready', onReady);
    var timer = setTimeout(function () {
      if (!settled) {
        settled = true;
        document.removeEventListener('vs:session-ready', onReady);
        decide(false);
      }
    }, 10000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAndShow);
  } else {
    checkAndShow();
  }
})();



