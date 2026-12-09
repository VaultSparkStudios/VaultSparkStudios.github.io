/**
 * account-chip — signed-in nav-right account button + dropdown menu.
 *
 * When a Supabase session is active, renders an avatar pill (initials +
 * tier badge) into `.nav-right` AND hides the anonymous "Sign In" /
 * "Join The Vault" CTAs. Clicking the pill opens a dropdown with the
 * member-area links (portal, settings, leaderboards, sign out).
 *
 * When no session: the script exits silently — the existing CTAs stay.
 *
 * Tier source: `subscriptions.plan` by exact plan key (active + unexpired),
 * falling back to `vault_members.plan_key` / `is_sparked`. Free
 * members get a generic "MEMBER" badge so signed-in always renders SOMETHING
 * (S160 F17 — the "still showing Create account / Join the Vault while
 * signed in" bug was the chip-only-for-paid-tier filter that S113 shipped).
 *
 * Requires: VSSupabase (loaded by supabase-client.js or supplied via
 * VSIdentity wrapper). Exits silently if absent.
 */
(function () {
  'use strict';

  // D-S368.1 — tier comes from the exact plan key, never a substring match.
  // The old indexOf('pro') test labelled PromoGrind Pro (promogrind_pro)
  // members as ETERNAL. Plan keys are internal: vault_sparked → VaultSparked,
  // vault_sparked_pro → VaultSparked Eternal. Anything else is a free member
  // for the purposes of the studio chip.
  var PLAN_TIER = { vault_sparked: 'SPARKED', vault_sparked_pro: 'ETERNAL' };
  var TIER_NAME = { MEMBER: 'Vault Member', SPARKED: 'VaultSparked', ETERNAL: 'VaultSparked Eternal', UNKNOWN: 'VaultSpark account' };

  function planTier(plan) {
    if (!plan) return null;
    var key = String(plan).trim().toLowerCase();
    if (window.VSMembership && typeof window.VSMembership.normalizePlanKey === 'function') {
      key = window.VSMembership.normalizePlanKey(key);
    }
    return PLAN_TIER[key] || null;
  }

  // A subscription row only counts while it is active and its paid period has
  // not ended. Mirrors VSMembership.isSubscriptionActive().
  function subscriptionActive(subscription) {
    if (!subscription) return false;
    if (subscription.status && subscription.status !== 'active') return false;
    if (subscription.current_period_end) {
      var end = new Date(subscription.current_period_end).getTime();
      if (isFinite(end) && end <= Date.now()) return false;
    }
    return true;
  }

  function tierLabel(member, subscription) {
    if (subscription) {
      // The subscription row is authoritative when it exists.
      return subscriptionActive(subscription) ? (planTier(subscription.plan) || 'MEMBER') : 'MEMBER';
    }
    var fromRow = planTier(member && member.plan_key);
    if (fromRow) return fromRow;
    if (member && member.is_sparked) return 'SPARKED';
    // Signed-in but no paid tier → still surface presence. Founder S160 ask:
    // the chip must show whenever a session exists, not only for paid users.
    return 'MEMBER';
  }

  function normalizeTier(tier) {
    var t = String(tier || '').toUpperCase();
    return (t === 'SPARKED' || t === 'ETERNAL' || t === 'UNKNOWN') ? t : 'MEMBER';
  }

  function findMountPoint() {
    return document.querySelector('.nav-right') || document.querySelector('.site-header .nav-end') || document.querySelector('.inv-nav-actions') || document.querySelector('.inv-entry-mast') || null;
  }

  function escape(text) {
    return String(text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureStyles() {
    if (document.getElementById('vs-account-chip-styles')) return;
    var st = document.createElement('style');
    st.id = 'vs-account-chip-styles';
    st.textContent =
      '.vs-account-control{position:relative;display:inline-flex;min-width:0;font:600 .82rem/1.4 Inter,system-ui,sans-serif}' +
      '.vs-account-chip{position:relative;display:inline-flex;align-items:center;gap:.5rem;padding:.32rem .68rem .32rem .38rem;border-radius:999px;border:1px solid var(--header-border,rgba(255,255,255,0.07));background:rgba(255,255,255,0.03);color:var(--text);font:600 .82rem/1 Inter,system-ui,sans-serif;min-height:36px;cursor:pointer}' +
      '.vs-account-chip:hover{border-color:rgba(255,196,0,0.35);background:rgba(255,196,0,0.05)}' +
      '.vs-account-chip__avatar{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#1FA2FF 0%,#FFC400 100%);color:#07080f;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:.78rem}' +
      '.vs-account-chip__tier{font-size:.66rem;letter-spacing:.08em;padding:.15rem .42rem;border-radius:999px;background:rgba(255,196,0,0.12);color:var(--text);border:1px solid rgba(255,196,0,0.25)}' +
      '.vs-account-chip__tier.tier-ETERNAL{background:rgba(139,92,246,0.12);color:var(--text);border-color:rgba(139,92,246,0.3)}' +
      '.vs-account-chip__tier.tier-MEMBER,.vs-account-chip__tier.tier-UNKNOWN{background:rgba(168,180,208,0.1);color:var(--muted);border-color:rgba(168,180,208,0.2)}' +
      '.vs-account-chip__caret{font-size:.55rem;opacity:.65;margin-left:.1rem}' +
      // The shared tablet cap is too narrow for the full badge and caret.
      '@media(min-width:641px) and (max-width:768px){.nav-right .vs-account-chip{max-width:180px}}' +
      // Keep all four mobile header controls reachable after the rank orb mounts.
      // The full name and tier remain in the existing account button aria-label.
      '@media(max-width:640px){.nav-right .vs-account-chip{box-sizing:border-box;flex:0 0 44px;width:44px;min-width:44px;max-width:44px;height:44px;min-height:44px;max-height:44px;padding:0;gap:0;justify-content:center}.nav-right .vs-account-chip__tier,.nav-right .vs-account-chip__caret{display:none}}' +
      '.vs-account-menu{position:absolute;top:calc(100% + 8px);right:0;min-width:220px;background:var(--nav-dropdown-bg,rgba(8,9,19,0.99));border:1px solid var(--nav-dropdown-border,rgba(255,255,255,0.07));border-radius:12px;padding:.5rem;box-shadow:0 18px 60px rgba(0,0,0,0.55);opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-4px);transition:opacity 160ms ease,transform 160ms ease;z-index:2147483640}' +
      '.vs-account-control[data-open="true"] .vs-account-menu{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}' +
      '.vs-account-menu__head{padding:.55rem .7rem .6rem;border-bottom:1px solid var(--nav-divider,rgba(255,255,255,0.06));margin-bottom:.4rem}' +
      '.vs-account-menu__name{font-weight:700;font-size:.9rem;color:var(--text)}' +
      '.vs-account-menu__email{font-size:.74rem;color:var(--muted);margin-top:.15rem;word-break:break-all}' +
      '.vs-account-menu a,.vs-account-menu button{display:flex;align-items:center;gap:.55rem;padding:.55rem .7rem;border-radius:8px;color:var(--text);font-size:.86rem;font-weight:500;text-decoration:none;background:transparent;border:0;width:100%;text-align:left;cursor:pointer;font-family:inherit}' +
      '.vs-account-menu a:hover,.vs-account-menu button:hover{background:var(--nav-hover-bg,rgba(124,92,252,0.08))}' +
      '.vs-account-menu__sep{height:1px;background:var(--nav-divider,rgba(255,255,255,0.05));margin:.35rem 0}' +
      '.vs-account-menu__danger{color:#fca5a5}' +
      // Bound the account popover below the existing header/wire tokens.
      '.nav-right .vs-account-menu{box-sizing:border-box;max-height:calc(100dvh - var(--nav-height,78px) - var(--desk-wire-offset,0px) - 16px);overflow-y:auto;overscroll-behavior:contain}.nav-right .vs-account-menu a,.nav-right .vs-account-menu button{box-sizing:border-box;min-height:44px}' +
      '/* hide anonymous CTAs when chip is mounted */' +
      '.nav-right:has(.vs-account-chip) .nav-signin,' +
      '.nav-right:has(.vs-account-chip) .button.button-sm[href*="register"],' +
      '.nav-right:has(.vs-account-chip) [data-vs-join]{display:none !important}' +
      // Older browsers without :has() fall back to a body data-attr the script sets.
      'body[data-vs-signed-in="true"] .nav-right .nav-signin,' +
      'body[data-vs-signed-in="true"] .nav-right .button.button-sm[href*="register"],' +
      'body[data-vs-signed-in="true"] .mobile-nav-footer .mobile-nav-signin,' +
      'body[data-vs-signed-in="true"] .mobile-nav-footer .mobile-nav-join[href*="register"],' +
      // S368: Join/invite CTAs carry data-vs-join so hiding never depends on the link target.
      'body[data-vs-signed-in="true"] [data-vs-join],' +
      'html[data-vs-signed-in="true"] [data-vs-join]{display:none !important}' +
      '.inv-nav-actions:has(.vs-account-chip)>#navUserName,.inv-nav-actions:has(.vs-account-chip)>#signOutBtn{display:none}' +
      '.inv-nav-actions .vs-account-control{flex-shrink:0}.inv-nav-actions .vs-account-chip,.inv-entry-mast .vs-account-chip{min-height:44px}' +
      '@media(max-width:640px){.inv-nav-actions .vs-account-chip,.inv-entry-mast .vs-account-chip{box-sizing:border-box;width:44px;min-width:44px;max-width:44px;height:44px;padding:0;gap:0;justify-content:center}.inv-nav-actions .vs-account-chip__tier,.inv-nav-actions .vs-account-chip__caret,.inv-entry-mast .vs-account-chip__tier,.inv-entry-mast .vs-account-chip__caret{display:none}}' +
      '@media(min-width:1100px){.inv-nav-actions .vs-account-menu{top:auto;bottom:calc(100% + 8px);left:0;right:auto}}' +
      '.vs-account-menu{max-width:calc(100vw - 32px);max-height:calc(100dvh - 100px);overflow-y:auto;overscroll-behavior:contain}.vs-account-menu a,.vs-account-menu button{min-height:44px}' +
      '.vs-account-menu{background-color:var(--bg-soft,#0c0e18);background-image:linear-gradient(var(--nav-dropdown-bg,transparent),var(--nav-dropdown-bg,transparent))}' +
      '@media(prefers-reduced-motion:reduce){.vs-account-menu{transition:none}}' +
      '';
    document.head.appendChild(st);
  }

  function render(profile) {
    var host = findMountPoint();
    if (!host) return;

    var name = profile.name || (profile.email ? profile.email.split('@')[0] : 'Member');
    var initials = (name.trim().charAt(0) || 'V').toUpperCase();
    var tier = normalizeTier(profile.tier);
    var email = profile.email || '';
    var returnTo = window.location.pathname + window.location.search + window.location.hash;
    var switchHref = '/login?intent=signin&return=' + encodeURIComponent(returnTo);
    var existing = host.querySelector('.vs-account-chip');
    if (existing) {
      existing.setAttribute('aria-label', 'Account menu — signed in as ' + name + ' (' + TIER_NAME[tier] + ')');
      existing.querySelector('.vs-account-chip__avatar').textContent = initials;
      var badge = existing.querySelector('.vs-account-chip__tier');
      badge.textContent = tier === 'UNKNOWN' ? 'ACCOUNT' : tier;
      badge.className = 'vs-account-chip__tier tier-' + tier;
      badge.title = TIER_NAME[tier];
      var head = existing.parentElement.querySelector('.vs-account-menu__head');
      head.querySelector('.vs-account-menu__name').textContent = name;
      var emailLine = head.querySelector('.vs-account-menu__email');
      if (emailLine) emailLine.textContent = email;
      return;
    }

    var control = document.createElement('div');
    control.className = 'vs-account-control';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vs-account-chip';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-controls', 'vs-account-menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Account menu — signed in as ' + name + ' (' + TIER_NAME[tier] + ')');
    btn.innerHTML =
      '<span class="vs-account-chip__avatar" aria-hidden="true">' + escape(initials) + '</span>' +
      '<span class="vs-account-chip__tier tier-' + escape(tier) + '" title="' + escape(TIER_NAME[tier]) + '">' + escape(tier === 'UNKNOWN' ? 'ACCOUNT' : tier) + '</span>' +
      '<span class="vs-account-chip__caret" aria-hidden="true">▾</span>';
    control.appendChild(btn);
    var menu = document.createElement('div');
    menu.id = 'vs-account-menu';
    menu.className = 'vs-account-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Account');
    menu.innerHTML =
        '<div class="vs-account-menu__head">' +
          '<div class="vs-account-menu__name">' + escape(name) + '</div>' +
          (email ? '<div class="vs-account-menu__email">' + escape(email) + '</div>' : '') +
        '</div>' +
        '<a role="menuitem" href="/vault-member/">Vault Member portal</a>' +
        '<a role="menuitem" href="/investor-portal/">Investor Relations</a>' +
        '<a role="menuitem" href="/community/#wall">Vault Wall</a>' +
        '<a role="menuitem" href="/ranks/">Ranks &amp; points</a>' +
        '<a role="menuitem" href="/leaderboards/">Leaderboards</a>' +
        '<a role="menuitem" href="/vault-member/#settings">Settings</a>' +
        '<a role="menuitem" href="/api/auth/account">Manage Obelisk account</a>' +
        '<a role="menuitem" href="' + escape(switchHref) + '">Use another Obelisk account</a>' +
        '<div class="vs-account-menu__sep" role="separator" aria-hidden="true"></div>' +
        '<a role="menuitem" href="/membership/#checkout-availability">Membership plans</a>' +
        '<a role="menuitem" href="/changelog/#requests">Feedback loop</a>' +
        '<div class="vs-account-menu__sep" role="separator" aria-hidden="true"></div>' +
        '<button type="button" role="menuitem" class="vs-account-menu__danger" data-vs-signout>Sign out</button>';
    control.appendChild(menu);

    // Insert before the hamburger so it sits in the natural CTA slot.
    var hamburger = host.querySelector('.hamburger');
    if (hamburger) host.insertBefore(control, hamburger);
    else host.appendChild(control);

    // body[data-vs-signed-in] is now owned by signed-in-state.js (set earlier,
    // before member queries complete). Only set here as a safety fallback.
    if (!document.body.hasAttribute('data-vs-signed-in')) {
      document.body.setAttribute('data-vs-signed-in', 'true');
    }
    document.documentElement.setAttribute('data-vs-signed-in', 'true');

    function setOpen(open) {
      btn.setAttribute('aria-expanded', String(open));
      control.setAttribute('data-open', String(open));
      if (open) {
        var anchor = control.getBoundingClientRect();
        var upward = host.classList.contains('inv-nav-actions') && window.innerWidth >= 1100;
        menu.style.maxHeight = Math.max(0, upward ? anchor.top - 16 : window.innerHeight - anchor.bottom - 16) + 'px';
      }
    }
    window.addEventListener('resize', function () {
      if (btn.getAttribute('aria-expanded') === 'true') setOpen(true);
    });
    btn.addEventListener('click', function () {
      setOpen(btn.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('click', function (e) {
      if (!control.contains(e.target)) setOpen(false);
    });
    control.addEventListener('focusout', function () {
      setTimeout(function () { if (!control.contains(document.activeElement)) setOpen(false); }, 0);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        var restoreFocus = control.contains(document.activeElement);
        setOpen(false);
        if (restoreFocus) btn.focus({ preventScroll: true });
      }
      if (control.contains(document.activeElement) && /^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)) {
        e.preventDefault();
        var items = Array.from(menu.querySelectorAll('[role="menuitem"]'));
        var index = items.indexOf(document.activeElement);
        setOpen(true);
        var next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 :
          e.key === 'ArrowDown' ? (index + 1) % items.length : (index < 0 ? items.length - 1 : (index - 1 + items.length) % items.length);
        items[next].focus();
      }
    });

    var signoutBtn = menu.querySelector('[data-vs-signout]');
    if (signoutBtn) signoutBtn.addEventListener('click', async function () {
      signoutBtn.disabled = true;
      signoutBtn.textContent = 'Signing out…';
      try {
        var result;
        if (window.VSIdentity && window.VSIdentity.signOut) result = await window.VSIdentity.signOut();
        else if (window.VSSupabase && window.VSSupabase.auth) result = await window.VSSupabase.auth.signOut();
        else {
          var response = await window.fetch('/api/auth/logout', {
            method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json' }
          });
          if (!response.ok) throw new Error('logout_failed');
        }
        if (result && (result.error || result.ok === false)) throw new Error('logout_failed');
      } catch (_) {
        signoutBtn.disabled = false;
        signoutBtn.textContent = 'Sign out';
        var status = menu.querySelector('[data-vs-signout-status]');
        if (!status) {
          status = document.createElement('p');
          status.setAttribute('data-vs-signout-status', '');
          status.setAttribute('role', 'alert');
          menu.appendChild(status);
        }
        status.textContent = 'Sign out could not be confirmed. Please try again.';
        return;
      }
      try {
        Object.keys(localStorage).forEach(function (key) {
          if (/^sb-.*-auth-token$/.test(key) || key === 'supabase.auth.token') localStorage.removeItem(key);
        });
      } catch (_) {}
      window.location.href = '/';
    });
  }

  async function load(rawSession) {
    var sb = window.VSSupabase;
    try {
      // Prefer session from vs:session-ready event; fall back to direct query.
      var session = rawSession || null;
      if (!session && sb) {
        var auth = await sb.auth.getSession();
        session = auth && auth.data && auth.data.session;
      }
      if (!session && window.VSSignedInState) session = window.VSSignedInState.getSession();
      if (!session) return;
      var user = session.user || {};
      var userId = user.id || session.userId;
      if (!userId) return;
      var email = user.email || session.email || '';
      var meta = user.user_metadata || {};

      ensureStyles();

      // The edge /me projection is enough to render an honest member chip on
      // every public page; portal pages with the in-memory compatibility client
      // can enrich it with username and tier data below.
      if (!sb) {
        return render({ email: email, name: session.displayName || email.split('@')[0] || 'Member', tier: 'UNKNOWN' });
      }
      // Identity presence must not wait on best-effort billing/profile reads.
      render({ email: email, name: session.displayName || meta.display_name || meta.username || email.split('@')[0] || 'Member', tier: 'UNKNOWN' });

      // Best-effort tier lookup. Free members still get rendered — see tierLabel.
      var member = null, subscription = null, lookupFailed = false;
      try {
        var memberRes = await sb.from('vault_members').select('plan_key, is_sparked, username').eq('id', userId).maybeSingle();
        member = memberRes && memberRes.data;
        if (!memberRes || memberRes.error) lookupFailed = true;
      } catch (_) { lookupFailed = true; }
      try {
        var subRes = await sb.from('subscriptions').select('plan, status, current_period_end').eq('user_id', userId).maybeSingle();
        subscription = subRes && subRes.data;
        if (!subRes || subRes.error) lookupFailed = true;
      } catch (_) { lookupFailed = true; }

      var tier = lookupFailed || (!member && !subscription) ? 'UNKNOWN' : tierLabel(member, subscription);
      var name = (member && member.username) || meta.display_name || meta.username || (email.split('@')[0]) || 'Member';

      if (window.VSSignedInState) {
        var current = window.VSSignedInState.getSession();
        if (!current || current.userId !== userId) return;
      }
      render({ email: email, name: name, tier: tier });
    } catch (err) {
      // Silent — nav stays anonymous.
      console.debug('[account-chip] no session', err && err.message);
    }
  }

  // Listen for centralized session event from signed-in-state.js.
  // Falls back to DOMContentLoaded + direct query if event fires before listener attaches.
  var sessionEventFired = false;
  document.addEventListener('vs:session-ready', function (e) {
    sessionEventFired = true;
    var detail = (e && e.detail) || {};
    if (detail.signedIn && detail.session && (detail.session.raw || detail.session._raw)) {
      load(detail.session.raw || detail.session._raw);
    } else if (detail.signedIn) {
      load(null);
    }
  });
  // Fallback: if vs:session-ready already fired or signed-in-state.js not present.
  if (document.readyState !== 'loading') {
    setTimeout(function () { if (!sessionEventFired) load(null); }, 50);
  } else {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(function () { if (!sessionEventFired) load(null); }, 50);
    });
  }
})();
