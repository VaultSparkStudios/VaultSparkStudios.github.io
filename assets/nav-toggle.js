/* nav-toggle.js — mobile hamburger menu + backdrop + dropdown toggle + desktop keyboard a11y */
(function () {
  var hamburger = document.getElementById('hamburger');
  var navMenu   = document.getElementById('nav-menu');
  if (!hamburger || !navMenu) return;

  /* Remember nav-menu's home so we can restore it on desktop / on close.
     We portal to <body> only while the mobile drawer is open — see
     openMenu/closeMenu below. The header stacking-context trap
     (`.site-header { position: sticky; z-index: 100 }`) bounds any
     fixed descendant at z:100 in document order, so the z:199 backdrop
     would render ABOVE the drawer and swallow taps. Portaling to <body>
     makes drawer + backdrop siblings in the root stacking context. */
  var navHome = navMenu.parentNode;
  var navHomeNext = navMenu.nextSibling;

  /* ── Backdrop overlay (tap outside to close) ── */
  var backdrop = document.createElement('div');
  backdrop.id = 'nav-backdrop';
  document.body.appendChild(backdrop);

  /* S274: the in-drawer close button was removed — the header hamburger stays
     visible above the drawer (drawer top = --nav-height) and already morphs
     into an X, so two stacked close affordances read as UI noise. */

  function isMobile() {
    return window.getComputedStyle(hamburger).display !== 'none';
  }

  /* iOS-safe scroll lock: `overflow:hidden` on body can swallow taps on
     fixed overlays in iOS Safari. Pin body with `position:fixed` + restored
     scroll offset on close — drawer stays fully interactive. */
  var savedScrollY = 0;
  function lockScroll() {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.style.position = 'fixed';
    document.body.style.top = '-' + savedScrollY + 'px';
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
  }
  function unlockScroll() {
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    window.scrollTo(0, savedScrollY);
  }

  function drawerLinks() {
    return Array.prototype.filter.call(navMenu.querySelectorAll('a[href], button:not(:disabled), [tabindex]'), function (el) {
      return el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
    });
  }

  function openMenu() {
    /* Portal to <body> so the drawer escapes the header stacking context */
    if (navMenu.parentNode !== document.body) document.body.appendChild(navMenu);
    navMenu.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    lockScroll();
    backdrop.classList.add('visible');
    navMenu.scrollTop = 0;
    var first = drawerLinks()[0];
    if (first) first.focus({ preventScroll: true });
  }

  function closeMenu() {
    navMenu.classList.remove('open');
    /* Restore to original parent so desktop nav still renders inline */
    if (navHome && navMenu.parentNode !== navHome) {
      navHome.insertBefore(navMenu, navHomeNext);
    }
    hamburger.setAttribute('aria-expanded', 'false');
    unlockScroll();
    backdrop.classList.remove('visible');
    navMenu.querySelectorAll('.nav-item.dropdown-open').forEach(function (item) {
      item.classList.remove('dropdown-open');
      var trigger = item.querySelector(':scope > a');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
    });
  }

  hamburger.addEventListener('click', function () {
    navMenu.classList.contains('open') ? closeMenu() : openMenu();
  });
  backdrop.addEventListener('click', closeMenu);

  // Restore the drawer's place in the header when rotation crosses the breakpoint.
  window.addEventListener('resize', function () {
    if (navMenu.classList.contains('open') && !isMobile()) closeMenu();
  });

  /* ── Dropdown triggers: ARIA + keyboard a11y ──
     - aria-haspopup + aria-expanded on each trigger <a>
     - Mobile: tap toggles
     - Desktop: Enter/Space follows the link (parent page is the natural target)
     - Desktop: ArrowDown opens dropdown and moves focus to the first item
     - ESC closes any open dropdown and returns focus to the trigger */
  var dropdownItems = navMenu.querySelectorAll('.nav-item.has-dropdown');
  // Hover, keyboard focus and touch must agree on one visible panel.
  function collapse(item) {
    item.classList.remove('dropdown-open');
    item.classList.add('dropdown-dismissed');
    item.querySelector(':scope > a').setAttribute('aria-expanded', 'false');
  }
  function selectDropdown(item, explicit) {
    dropdownItems.forEach(function (other) {
      if (other !== item && (other.matches(':hover, :focus-within') || other.classList.contains('dropdown-open'))) collapse(other);
    });
    item.classList.remove('dropdown-dismissed');
    if (explicit) item.classList.add('dropdown-open');
    item.querySelector(':scope > a').setAttribute('aria-expanded', 'true');
  }

  dropdownItems.forEach(function (item) {
    var trigger = item.querySelector(':scope > a');
    var dropdown = item.querySelector(':scope > .nav-dropdown');
    if (!trigger || !dropdown) return;

    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    if (!dropdown.id) dropdown.id = 'nav-dropdown-' + Math.random().toString(36).slice(2, 8);
    trigger.setAttribute('aria-controls', dropdown.id);

    function dismissDropdown() {
      item.classList.remove('dropdown-open');
      item.classList.add('dropdown-dismissed');
      trigger.focus();
      trigger.setAttribute('aria-expanded', 'false');
    }

    item.addEventListener('pointerenter', function (e) {
      if (isMobile() || e.pointerType !== 'mouse') return;
      // Moving a pointer across the nav must not hide an actively focused link.
      if (!item.contains(document.activeElement) && navMenu.querySelector('.nav-dropdown :focus')) {
        collapse(item);
        return;
      }
      selectDropdown(item, false);
    });
    item.addEventListener('pointerleave', function () {
      if (!isMobile() && !item.contains(document.activeElement)) {
        item.classList.remove('dropdown-open', 'dropdown-dismissed');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });

    trigger.addEventListener('click', function (e) {
      if (!isMobile()) {
        // Tablets can show the desktop row without a hover pointer. On touch,
        // first open the list, then let a second tap follow the parent link.
        if (e.pointerType === 'touch' && !item.classList.contains('dropdown-open')) {
          e.preventDefault();
          selectDropdown(item, true);
          trigger.focus();
        }
        return;
      }
      e.preventDefault();
      if (item.classList.contains('dropdown-open')) collapse(item);
      else selectDropdown(item, true);
    });

    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectDropdown(item, true);
        var first = dropdown.querySelector('a');
        if (first) first.focus();
      } else if (e.key === 'Escape') {
        dismissDropdown();
      }
    });

    dropdown.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissDropdown();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var links = Array.prototype.slice.call(dropdown.querySelectorAll('a'));
        var idx = links.indexOf(document.activeElement);
        if (idx === -1) idx = 0;
        else idx += (e.key === 'ArrowDown') ? 1 : -1;
        if (idx < 0) idx = links.length - 1;
        if (idx >= links.length) idx = 0;
        if (links[idx]) links[idx].focus();
      }
    });

    item.addEventListener('focusin', function () {
      if (!isMobile() && !item.classList.contains('dropdown-dismissed')) selectDropdown(item, false);
    });
    item.addEventListener('focusout', function (e) {
      if (!item.contains(e.relatedTarget)) {
        trigger.setAttribute('aria-expanded', 'false');
        item.classList.remove('dropdown-open', 'dropdown-dismissed');
        if (!isMobile() && item.matches(':hover')) item.classList.add('dropdown-dismissed');
      }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (navMenu.classList.contains('open')) {
      if (e.key === 'Escape') {
        closeMenu();
        hamburger.focus({ preventScroll: true });
      } else if (e.key === 'Tab') {
        // The drawer is portaled after the page. Keep covered content out of
        // its Tab order and include the header's close button in both directions.
        var links = drawerLinks();
        var first = links[0], last = links[links.length - 1], active = document.activeElement;
        if (active === hamburger || links.indexOf(active) < 0) {
          e.preventDefault();
          ((e.shiftKey ? last : first) || hamburger).focus();
        } else if (active === (e.shiftKey ? first : last)) {
          e.preventDefault();
          hamburger.focus({ preventScroll: true });
        }
      }
    } else if (e.key === 'Escape' && !isMobile()) {
      dropdownItems.forEach(function (item) {
        if (item.matches(':hover, .dropdown-open, :focus-within')) collapse(item);
      });
    }
  });

  /* ── Close menu on link click (mobile) ── */
  navMenu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!navMenu.classList.contains('open') || link.parentElement.classList.contains('has-dropdown')) return;
      closeMenu();
    });
  });
})();

/* ── Dynamic copyright year ── */
document.querySelectorAll('.copyright-year').forEach(function (el) {
  el.textContent = new Date().getFullYear();
});
