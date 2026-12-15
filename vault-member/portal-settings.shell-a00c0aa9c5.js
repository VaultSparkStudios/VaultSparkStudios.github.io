

    async function exportMyData() {
      if (window.VSAccountData) return window.VSAccountData.exportData();
      const message = document.getElementById('account-data-message');
      if (message) { message.hidden = false; message.setAttribute('role', 'alert'); message.textContent = 'Your data controls could not load. Please reload the page.'; }
    }

    function requestDeleteAccount() {
      if (window.VSAccountData) return window.VSAccountData.openDeleteDialog();
      const message = document.getElementById('account-data-message');
      if (message) { message.hidden = false; message.setAttribute('role', 'alert'); message.textContent = 'Your deletion controls could not load. Please reload the page.'; }
    }

    async function refreshPointsDisplay() {
      try {
        const uid = _currentMember?._id;
        if (!uid) return;
        const { data: row } = await VSSupabase.from('vault_members').select('points').eq('id', uid).single();
        if (!row) return;
        const pts  = row.points;
        const rank = VS.getRank(pts);
        const prog = VS.getRankProgress(pts);
        document.getElementById('profile-pts').textContent  = pts + ' pts';
        document.getElementById('stat-pts').textContent     = pts;
        document.getElementById('info-pts').textContent     = pts + ' pts';
        document.getElementById('stat-rank').textContent    = rank.name;
        document.getElementById('info-rank').textContent    = rank.name;
        document.getElementById('progress-fill').style.width = prog + '%';
        const nxt = VS.getNextRank(pts);
        document.getElementById('pb-current-rank').textContent = rank.name;
        document.getElementById('pb-next').textContent = nxt ? '→ ' + nxt.name + ' at ' + nxt.min + ' pts' : '✦ Maximum rank achieved';
        updateRankProgress(pts);
        loadPointEvents();
      } catch (_) {}
    }

    // ── Vault Member Card (Canvas) ───────────────────────────────
    function rrect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    // ── Card background themes ───────────────────────────────────────
    const CARD_THEMES = [
      { id: 'default',   label: 'Default',   rankReq: 0, accentColor: null,      bg: ['#08080f','#060810','#0c0d18'], glowColor: null        },
      { id: 'rift',      label: 'Rift Blue',  rankReq: 2, accentColor: '#10B981', bg: ['#030e1a','#04111e','#061420'], glowColor: '#1FA2FF'   },
      { id: 'breacher',  label: 'Void',       rankReq: 4, accentColor: '#8B5CF6', bg: ['#0a0414','#090213','#0e0520'], glowColor: '#8B5CF6'   },
      { id: 'forge',     label: 'Forge Fire', rankReq: 7, accentColor: '#D62828', bg: ['#150604','#160505','#1c0807'], glowColor: '#FF7A00'   },
      { id: 'sparked',   label: 'Sparked',    rankReq: 8, accentColor: '#FFC400', bg: ['#0f0b00','#120d00','#180f00'], glowColor: '#FFC400'   },
    ];

    function getCardTheme() {
      return localStorage.getItem('vs_card_theme') || 'default';
    }

    function buildCardThemeRow(member) {
      const row = document.getElementById('card-theme-row');
      if (!row) return;
      const rankIdx = VS.RANKS.findIndex(r => r.name === VS.getRank(member.points).name);
      const active  = getCardTheme();
      row.innerHTML = '';
      CARD_THEMES.forEach(function(t) {
        const locked = rankIdx < t.rankReq;
        const btn = document.createElement('button');
        btn.className = 'card-theme-btn' + (t.id === active ? ' active' : '') + (locked ? ' locked' : '');
        btn.setAttribute('aria-label', t.label + (locked ? ' (locked — requires rank ' + t.rankReq + ')' : ''));
        btn.disabled = locked;
        if (t.id === active) btn.style.background = t.accentColor || '#FFC400';
        else if (!locked && t.accentColor) btn.style.borderColor = t.accentColor + '55';
        btn.innerHTML = t.label + (locked ? '<span class="card-theme-rank-req">Rank ' + t.rankReq + '+</span>' : '');
        if (!locked) {
          btn.addEventListener('click', function() {
            localStorage.setItem('vs_card_theme', t.id);
            buildCardThemeRow(member);
            generateMemberCard(member);
          });
        }
        row.appendChild(btn);
      });
    }

    function generateMemberCard(member) {
      const canvas = document.getElementById('vault-card-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const W = 680, H = 380;
      canvas.width = W; canvas.height = H;

      const rank   = VS.getRank(member.points);
      const av     = VS.getAvatar(member.avatar_id || 'spark');
      const themeId = getCardTheme();
      const theme   = CARD_THEMES.find(t => t.id === themeId) || CARD_THEMES[0];
      const accent  = theme.accentColor || member.accent || '#FFC400';
      const glowC   = theme.glowColor   || accent;

      // Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, theme.bg[0]); bgGrad.addColorStop(0.6, theme.bg[1]); bgGrad.addColorStop(1, theme.bg[2]);
      ctx.fillStyle = bgGrad;
      rrect(ctx, 0, 0, W, H, 22); ctx.fill();

      // Grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.022)'; ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Accent glow blob
      const glowGrad = ctx.createRadialGradient(130, H/2, 0, 130, H/2, 140);
      glowGrad.addColorStop(0, glowC + '30'); glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad; ctx.fillRect(0, 0, W, H);
      // Secondary right-side glow for themed cards
      if (themeId !== 'default') {
        const glowGrad2 = ctx.createRadialGradient(W, 0, 0, W, 0, 200);
        glowGrad2.addColorStop(0, glowC + '18'); glowGrad2.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGrad2; ctx.fillRect(0, 0, W, H);
      }

      // Left accent bar
      const barGrad = ctx.createLinearGradient(0, 0, 0, H);
      barGrad.addColorStop(0, accent); barGrad.addColorStop(1, accent + '44');
      ctx.fillStyle = barGrad; rrect(ctx, 0, 0, 5, H, [22, 0, 0, 22]); ctx.fill();

      // Avatar circle
      ctx.save();
      ctx.beginPath(); ctx.arc(125, H/2, 64, 0, Math.PI*2);
      ctx.fillStyle = av.bg; ctx.fill();
      ctx.strokeStyle = accent + '70'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();

      // Avatar emoji
      ctx.font = '54px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(av.emoji, 125, H/2 + 4);

      // "VAULT MEMBER" label
      ctx.font = 'bold 10px system-ui,sans-serif'; ctx.fillStyle = accent + 'bb';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('VAULT MEMBER', 215, 38);

      // Member number (top right)
      if (member.member_number) {
        ctx.font = '600 10px system-ui,sans-serif';
        ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillText('#' + member.member_number, W - 28, 38);
      }

      // Username
      ctx.font = 'bold 40px system-ui,sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
      let uname = member.username || 'VaultMember';
      while (ctx.measureText(uname).width > W - 245 && uname.length > 3) uname = uname.slice(0,-1);
      ctx.fillText(uname, 215, H/2 - 35);

      // Rank pill
      ctx.font = 'bold 10.5px system-ui,sans-serif';
      const rt = rank.name.toUpperCase();
      const rw = ctx.measureText(rt).width + 24;
      ctx.fillStyle = accent + '1e'; rrect(ctx, 215, H/2 - 4, rw, 22, 5); ctx.fill();
      ctx.strokeStyle = accent + '44'; ctx.lineWidth = 1; rrect(ctx, 215, H/2 - 4, rw, 22, 5); ctx.stroke();
      ctx.fillStyle = accent; ctx.textBaseline = 'middle'; ctx.fillText(rt, 227, H/2 + 7);

      // Points
      ctx.font = '600 12px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillText(member.points + ' pts', 215 + rw + 12, H/2 + 7);

      // Founding badge (if applicable)
      if (member.member_number && member.member_number <= 100) {
        ctx.font = 'bold 9px system-ui,sans-serif';
        const fb = '✦ FOUNDING MEMBER';
        const fw = ctx.measureText(fb).width + 18;
        rrect(ctx, 215 + rw + 60, H/2 - 4, fw, 22, 4);
        ctx.fillStyle = 'rgba(255,196,0,0.1)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,196,0,0.22)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#FFC400'; ctx.textBaseline = 'middle';
        ctx.fillText(fb, 215 + rw + 69, H/2 + 7);
      }

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(215, H/2 + 28); ctx.lineTo(W - 28, H/2 + 28); ctx.stroke();

      // Member since
      const since = new Date(member.createdAt).toLocaleDateString('en-US',{month:'short',year:'numeric'});
      ctx.font = '500 11px system-ui,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.textBaseline = 'top'; ctx.fillText('Member since ' + since, 215, H/2 + 36);

      // Bottom branding
      ctx.font = '600 10px system-ui,sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillText('VAULTSPARKSTUDIOS.COM', 215, H - 26);
      ctx.textAlign = 'right'; ctx.fillStyle = accent + '55';
      ctx.fillText('THE VAULT IS SPARKED', W - 28, H - 26);

      // Card border
      ctx.strokeStyle = 'rgba(255,255,255,0.055)'; ctx.lineWidth = 1;
      rrect(ctx, 0.5, 0.5, W - 1, H - 1, 21.5); ctx.stroke();
    }

    // ── Feature 5: Achievement progress tracking ─────────────────

    // progress_max values keyed by achievement id (mirrors DB, used client-side)
    const ACHIEVEMENT_PROGRESS_MAX = {
      first_100:        100,
      patron:           5,
      recruiter:        1,
      joined:           1,
      subscribed:       1,
      visit_game:       1,
      lore_read:        1,
      social:           1,
      profile_complete: 1,
    };

    function getAchievementProgress(defId, member, completedChallenges) {
      // Returns { current, max } for display
      const max = ACHIEVEMENT_PROGRESS_MAX[defId] || 1;
      if (max <= 1) return { current: 0, max: 1 };
      switch (defId) {
        case 'first_100':
          return { current: Math.min(member.points, max), max };
        case 'patron':
        case 'recruiter': {
          // Count how many members member's invite code has brought in
          // We don't have that count client-side; use achievement list as proxy
          return { current: 0, max };
        }
        default:
          return { current: 0, max };
      }
    }

    function renderAchievementsGrid(member, achEarned) {
      const grid = document.getElementById('achievement-grid');
      if (!grid) return;
      grid.innerHTML = '';
      VS.ACHIEVEMENT_DEFS.forEach(def => {
        const earned = achEarned.includes(def.id);
        const max    = ACHIEVEMENT_PROGRESS_MAX[def.id] || 1;
        const { current } = getAchievementProgress(def.id, member, []);
        const el = document.createElement('div');
        el.className = 'achievement' + (earned ? '' : ' locked');

        let progressHtml = '';
        if (!earned && max > 1) {
          const pct = Math.min(100, Math.round((current / max) * 100));
          progressHtml = `
            <div style="margin-top:0.5rem;">
              <div style="display:flex;justify-content:space-between;font-size:0.65rem;color:var(--dim);margin-bottom:0.2rem;">
                <span>${current} / ${max}</span>
                <span>${pct}%</span>
              </div>
              <div style="height:4px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden;">
                <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--gold),#fff6c0);border-radius:2px;transition:width 0.6s ease;"></div>
              </div>
            </div>`;
        } else if (earned && max > 1) {
          progressHtml = `
            <div style="margin-top:0.5rem;">
              <div style="display:flex;justify-content:space-between;font-size:0.65rem;color:#34d399;margin-bottom:0.2rem;">
                <span>${max} / ${max}</span><span>✓ Complete</span>
              </div>
              <div style="height:4px;background:rgba(52,211,153,0.15);border-radius:2px;overflow:hidden;">
                <div style="height:100%;width:100%;background:linear-gradient(90deg,#10B981,#34d399);border-radius:2px;"></div>
              </div>
            </div>`;
        } else if (earned) {
          progressHtml = `<div style="margin-top:0.3rem;height:3px;background:linear-gradient(90deg,#10B981,#34d399);border-radius:2px;opacity:0.5;"></div>`;
        }

        const achIconHtml = def.icon && def.icon.startsWith('/')
          ? `<img src="${def.icon}" alt="${def.name}" width="32" height="32" style="display:block;margin:0 auto 0.1rem;">`
          : def.icon;
        el.innerHTML = `
          <div class="ach-icon">${achIconHtml}</div>
          <div class="ach-name">${def.name}</div>
          <div class="ach-desc">${earned ? def.desc : 'Locked — keep playing to unlock'}</div>
          ${progressHtml}
          ${(!earned && max <= 1) ? '<div style="margin-top:.3rem;font-size:.7rem;color:var(--dim);">🔒 Locked</div>' : ''}
        `;
        // S66: Share button for earned achievements (VSShare may load deferred — check at click)
        if (earned) {
          const shareBtn = document.createElement('button');
          shareBtn.type = 'button';
          shareBtn.className = 'ach-share-btn';
          shareBtn.textContent = '⚡ Share';
          shareBtn.setAttribute('aria-label', 'Share ' + def.name + ' achievement');
          shareBtn.addEventListener('click', function() {
            if (typeof window.VSShare !== 'undefined') {
              window.VSShare.openSharePanel(def, member.username || 'VaultMember');
            } else {
              alert('Share not available — please try again in a moment.');
            }
          });
          el.appendChild(shareBtn);
        }
        grid.appendChild(el);
      });
    }

    // ── Rank progress bar (Vault Stats panel) — S66 enhanced ─────
    function updateRankProgress(points) {
      const rank    = VS.getRank(points);
      const next    = VS.getNextRank(points);
      const bar     = document.getElementById('rankProgressBar');
      const pct     = document.getElementById('rankProgressPct');
      const label   = document.getElementById('rankNextLabel');
      const heading = document.getElementById('rankProgressLabel');
      const track   = document.getElementById('rankProgressTrack');
      if (!bar) return;

      // Determine rank color for CSS variable (blue→gold gradient by rank index)
      const RANK_COLORS = [
        '#1FA2FF', // Spark Initiate
        '#38bdf8', // Vault Runner
        '#818cf8', // Rift Scout
        '#a78bfa', // Vault Guard
        '#f472b6', // Vault Breacher
        '#fb923c', // Void Operative
        '#FFC400', // Vault Keeper
        '#FFC400', // Forge Master
        '#FFC400', // The Sparked
      ];
      const rankIdx  = VS.RANKS ? VS.RANKS.findIndex(r => r.name === rank.name) : 0;
      const rankColor = RANK_COLORS[Math.max(0, rankIdx)] || '#FFC400';
      if (track) track.style.setProperty('--rank-color', rankColor);

      if (!next) {
        bar.style.width      = '100%';
        bar.style.background = '#FFC400';
        bar.setAttribute('aria-valuenow', '100');
        if (pct)     pct.textContent     = 'MAX';
        if (label)   label.textContent   = 'Top rank achieved — ' + points.toLocaleString() + ' pts';
        if (heading) heading.textContent = 'Rank progress';
        if (track)   track.classList.add('progress-near-max');
        return;
      }

      const range    = rank.max - rank.min + 1;
      const progress = Math.min(100, Math.round(((points - rank.min) / range) * 100));
      const ptsToNext = next.min - points;

      bar.style.width = progress + '%';
      bar.setAttribute('aria-valuenow', String(progress));
      // Color shift: low rank = blue→purple, high rank = orange→gold
      bar.style.background = rankIdx >= 6
        ? 'linear-gradient(90deg,' + rankColor + ',#fff9e0)'
        : 'linear-gradient(90deg,' + rankColor + ',#8B5CF6)';

      if (pct)     pct.textContent   = progress + '%';
      if (label)   label.textContent =
        points.toLocaleString() + ' / ' + next.min.toLocaleString() + ' pts to ' + next.name
        + ' — ' + ptsToNext.toLocaleString() + ' to go';
      if (heading) heading.textContent = 'Progress to ' + next.name;

      // Shimmer when >80% full
      if (track) track.classList.toggle('progress-near-max', progress > 80);
    }

    // ── Season XP dashboard mini-widget ──────────────────────────
    function updateSeasonXpWidget(member) {
      const widget = document.getElementById('season-xp-widget');
      if (!widget) return;
      const xp = member.season_xp || 0;
      if (xp === 0 && !member.current_season_id) { widget.style.display = 'none'; return; }
      widget.style.display = '';
      const valEl   = document.getElementById('season-xp-val');
      const barEl   = document.getElementById('season-xp-bar');
      const labelEl = document.getElementById('season-xp-label');
      if (valEl)   valEl.textContent  = xp.toLocaleString() + ' XP';
      // Cap bar at 2000 XP (max season tier approximation until we have live season data)
      const pct = Math.min(100, Math.round((xp / 2000) * 100));
      if (barEl)   barEl.style.width  = pct + '%';
      if (labelEl) labelEl.textContent = xp > 0
        ? 'Season XP earned this season — open Season Pass for tier rewards'
        : 'Play games and complete challenges to earn Season XP';
    }

    // ── Studio Pulse notice banner ────────────────────────────────
    async function loadPulseNotice() {
      try {
        const { data } = await VSSupabase
          .from('studio_pulse')
          .select('message, type, created_at')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (data) {
          const notice = document.getElementById('pulseNotice');
          const text   = document.getElementById('pulseNoticeText');
          const date   = document.getElementById('pulseNoticeDate');
          if (notice && text) {
            text.textContent = data.message || '';
            if (date) date.textContent = new Date(data.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
            const dismissed = sessionStorage.getItem('pulse-dismissed-' + data.created_at);
            if (!dismissed) {
              notice.style.display = 'block';
              const closeBtn = notice.querySelector('button');
              if (closeBtn) {
                closeBtn.addEventListener('click', () => {
                  sessionStorage.setItem('pulse-dismissed-' + data.created_at, '1');
                });
              }
            }
          }
        }
      } catch (_) {}
    }

    // ── Init: restore session ────────────────────────────────────
    (async function init() {
      const urlParams = new URLSearchParams(window.location.search);
      let sessionResolved = false;
      let signedOut = false;
      const authError = urlParams.get('auth_error');
      function showSigninError() {
        let authIntent = urlParams.get('auth_intent');
        if (authIntent !== 'signup' && authIntent !== 'signin') {
          try { authIntent = sessionStorage.getItem('vs_member_auth_intent'); } catch (_) {}
        }
        const recoveryMode = authIntent === 'signup' ? 'register' : 'login';
        switchTab(recoveryMode);
        const errorNode = document.getElementById(recoveryMode === 'register' ? 'reg-error' : 'login-error');
        const messages = {
          provider_denied: 'Obelisk sign-in was cancelled.',
          flow_expired: 'That sign-in request expired. Please start again.',
          state_invalid: 'The sign-in response could not be verified. Please start again.',
          bridge_failed: 'Your Obelisk identity was verified, but VaultSpark could not attach the member data profile. Please try again.',
        };
        // S303: specific recovery guidance per failure family (bounded enum set
        // by the Worker — never free text). Falls back to the generic message.
        const detailMessages = {
          identity_email_duplicate: 'Two accounts share your email address. Contact support and we’ll merge them — nothing is lost.',
          identity_email_conflict: 'Your identity and email resolve to different accounts. Contact support and we’ll link them safely.',
          identity_subject_duplicate: 'This identity is already linked to another account. Sign in with your original account, or contact support.',
          supabase_user_scan_limit: 'Sign-in is temporarily over capacity. Please try again in a few minutes — your account is fine.',
          token_exchange_failed: 'The identity provider didn’t complete the handshake. Please try signing in again.',
          id_token_invalid: 'The identity response could not be validated. Please try signing in again.',
          supabase_session_failed: 'Your identity checked out but the member session could not start. Please try again.',
        };
        if (errorNode) {
          const detail = urlParams.get('auth_detail');
          errorNode.textContent = (detail && detailMessages[detail]) || messages[authError] || 'Identity sign-in could not be completed.';
          errorNode.classList.add('show');
        }
      }
      // Show referral banner when arriving via ?ref=username
      const refUsername = urlParams.get('ref');
      if (refUsername && /^[a-zA-Z0-9_]{1,32}$/.test(refUsername)) {
        try { sessionStorage.setItem('vs_ref', refUsername); } catch (_) {}
        const banner = document.getElementById('referral-banner');
        if (banner) {
          banner.innerHTML = '✦ You were invited by <strong>' + refUsername.replace(/[<>&"]/g, function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c];}) + '</strong> — create your free account below to join the Vault!';
          banner.style.display = '';
        }
      }

      // Handle nav Sign In / Join clicks when the user is already on this page
      // (same-page hash changes don't re-run init).
      window.addEventListener('hashchange', function() {
        const h = window.location.hash;
        if (h === '#login') switchTab('login');
        else if (h === '#register') switchTab('register');
      });

      function showGuestEntry() {
        showAuth('guest');
        const entryTab = window.location.hash.slice(1);
        if (authError) showSigninError();
        else switchTab(['login', 'register', 'forgot'].includes(entryTab) ? entryTab : 'login');
        if (['login', 'register', 'forgot'].includes(entryTab)) {
          document.querySelector('.auth-card')?.scrollIntoView({ block: 'center' });
        }
        const appName = window.VSGate?.getNextAppName();
        const heroP = document.querySelector('.member-page-hero p');
        if (appName && heroP) heroP.textContent = `Sign in or create your Vault Member account to access ${appName}.`;
      }

      async function showEntryWithoutDataSession() {
        // A missing or cleared compatibility session says nothing about the
        // Obelisk cookie. Only the edge can confirm this is a guest visit.
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        let identity;
        try {
          const response = await fetch('/api/auth/me', {
            credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, signal: controller.signal,
          });
          const payload = response.ok ? await response.json() : null;
          if (payload?.ok === true) identity = payload.identity;
        } catch (_) {
          // An unavailable projection leaves the portal in a retryable state.
        } finally { clearTimeout(timeout); }

        const headerSession = window.VSSignedInState?.getSession?.();
        if (identity === null && !headerSession) {
          showGuestEntry();
          return;
        }
        const verified = headerSession || (identity?.sub && identity?.supabaseUserId);
        showAuth(verified ? 'unavailable' : 'session-unavailable');
        switchTab('membership-unavailable');
      }

      if (!window.VSSupabase?.auth) {
        await showEntryWithoutDataSession();
        return;
      }

      VSSupabase.auth.onAuthStateChange(function(event, session) {
        if (event === 'SIGNED_OUT' && !session && sessionResolved && !signedOut) {
          signedOut = true;
          showAuth('checking');
          switchTab('membership-checking');
          // Run after the SDK releases its auth callback lock.
          setTimeout(showEntryWithoutDataSession, 0);
        }
      });

      let authority;
      try { authority = await VSSupabase.auth.getSession(); } catch (_) { /* The edge projection determines the entry state. */ }
      sessionResolved = true;
      const session = authority?.data?.session;

      if (session) {
        // Consult the authoritative website tombstone before cached progress,
        // bootstrap side effects or profile completion can recreate a membership.
        if (!window.VSAccountData || !await window.VSAccountData.allowEnrollment()) {
          if (!window.VSAccountData) {
            showAuth('unavailable');
            switchTab('membership-unavailable');
          }
          return;
        }
        if (signedOut) return;
        // Instant pre-render: show cached member immediately while fresh data loads
        if (typeof VSMemberCache !== 'undefined') {
          const cached = await VSMemberCache.get(session.user.id);
          if (signedOut) return;
          if (cached) showDashboard(cached);
        }

        // Phase 38: single bootstrap RPC combines vault_members + recent point_events
        let boot, bootstrapError;
        try {
          const result = await VSSupabase.rpc('get_member_bootstrap');
          boot = result && result.data;
          bootstrapError = !result || result.error || !boot || (boot.error && boot.error !== 'no_member');
        } catch (_) { bootstrapError = true; }
        if (signedOut) return;
        if (bootstrapError || (!boot.member && boot.error !== 'no_member')) {
          showAuth('unavailable');
          switchTab('membership-unavailable');
          return;
        }
        const row = boot?.member || null;

        if (row) {
          if (window.VSMemberEntry && window.VSMemberEntry.resumeAfterProfile()) return;
          // Cache prefetched events so loadPointEvents() can skip an extra round-trip
          if (Array.isArray(boot.events) && boot.events.length > 0) {
            window._prefetchedEvents = boot.events;
          }
          // Phase 7: auto-save discord_id if user has a Discord identity not yet stored.
          // This handles both Discord OAuth users and returning "Connect Discord" linkers.
          if (!row.discord_id) {
            const discordIdentity = session.user.identities?.find(i => i.provider === 'discord');
            if (discordIdentity) {
              const did = String(discordIdentity.id || discordIdentity.user_id || '');
              if (did) {
                // Wrapped: a bare builder has no .catch; the TypeError aborted init.
                await Promise.resolve(VSSupabase.rpc('save_discord_id', { p_discord_id: did })).catch(() => {});
                row.discord_id = did;
              }
            }
          }
          if (localStorage.getItem('vs_link_discord') === '1') {
            localStorage.removeItem('vs_link_discord');
          }
          if (signedOut) return;
          const freshMember = buildMember(session.user, row);
          showDashboard(freshMember);
          if (typeof VSMemberCache !== 'undefined') VSMemberCache.put(freshMember);

          // Phase 44: gift checkout success toast
          const qp = new URLSearchParams(window.location.search);
          if (qp.get('gift') === 'success') {
            const toName = qp.get('to') ? ' to ' + escHtml(qp.get('to')) : '';
            setTimeout(() => showToast('🎁 Gift sent' + toName + '! +50 XP', { emoji: '' }), 600);
            history.replaceState(null, '', window.location.pathname);
          }

          // S343 — `create-checkout` has always redirected back with
          // `?checkout=success&plan=…`, and nothing anywhere read it. A member
          // completed a purchase and returned to a portal that acknowledged
          // nothing: no toast, no receipt, no confirmation the payment landed.
          // The gift flow above got this right, which is why the omission reads
          // as an oversight rather than a decision. Same shape, same cleanup.
          if (qp.get('checkout') === 'success') {
            const planLabel = qp.get('plan') === 'eternal' ? 'VaultSparked Eternal' : 'VaultSparked';
            setTimeout(() => showToast('⚡ Welcome to ' + planLabel + ' — your access is live.', { emoji: '' }), 600);
            history.replaceState(null, '', window.location.pathname);
          }

          return;
        }

        // Obelisk-authenticated identity without a Vault Membership profile → complete site-owned onboarding
        showAuth('verified');
        switchTab('oauth-complete');
        // Pre-fill the handle from verified Obelisk/Supabase compatibility metadata when available
        const oauthName = window.VSObeliskIdentity?.name || session.user.user_metadata?.display_name || session.user.user_metadata?.full_name || session.user.user_metadata?.name || '';
        if (oauthName) {
          const handle = oauthName.replace(/[^a-zA-Z0-9_]/g,'').slice(0,24);
          const userInput = document.getElementById('oauth-username');
          if (userInput && !userInput.value) userInput.value = handle;
        }
        return;
      }

      await showEntryWithoutDataSession();
    })();

    // ── Vault Wall public profile toggle ─────────────────────────────────────
    async function savePublicProfileToggle(checked) {
      try {
        const { data: { session } } = await VSSupabase.auth.getSession();
        if (!session) return;
        await VSSupabase.from('vault_members')
          .update({ public_profile: !!checked })
          .eq('id', session.user.id);
        if (_currentMember) _currentMember.public_profile = !!checked;
        if (typeof showToast === 'function') {
          showToast(checked ? 'Profile visible on Vault Wall' : 'Profile hidden from Vault Wall',
            { emoji: checked ? '✓' : '🔒', duration: 2400 });
        }
      } catch (_) {}
    }

    // Wire toggle after DOM ready
    (function () {
      var toggle = document.getElementById('toggle-public-profile');
      if (toggle) {
        toggle.addEventListener('change', function () {
          savePublicProfileToggle(toggle.checked);
        });
      }
    })();
