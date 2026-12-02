/* ==========================================================
   QuadFind shared UI: header, footer, auth drawer, toast,
   drawer controller and small helpers used on every page.
   ========================================================== */
(function () {
  'use strict';

  var D = QF.data;
  var ui = {};

  /* ---------- helpers ---------- */
  ui.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  ui.relTime = function (ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    return Math.floor(h / 24) + 'd ago';
  };

  ui.statusBadge = function (status) {
    var cls = status === 'Found' ? 'badge-found' : status === 'Lost' ? 'badge-lost' : 'badge-returned';
    return '<span class="badge ' + cls + '">' + ui.esc(status) + '</span>';
  };

  // Item picture: the uploaded photo, or a themed illustration placeholder.
  ui.media = function (item, cls) {
    cls = cls || '';
    if (item.photo) {
      return '<img class="media ' + cls + '" src="' + ui.esc(item.photo) + '" alt="' + ui.esc(item.title) + '">';
    }
    var icon = D.CATEGORY_ICONS[item.category] || 'category';
    return '<div class="media thumb ' + cls + '" data-cat="' + ui.esc(item.category) + '" role="img" aria-label="' + ui.esc(item.title) + '">' +
      '<span class="material-symbols-outlined" aria-hidden="true">' + icon + '</span></div>';
  };

  ui.miniMedia = function (item) {
    if (item.photo) return '<img class="mini" src="' + ui.esc(item.photo) + '" alt="">';
    var icon = D.CATEGORY_ICONS[item.category] || 'category';
    return '<span class="thumb mini" data-cat="' + ui.esc(item.category) + '" aria-hidden="true"><span class="material-symbols-outlined">' + icon + '</span></span>';
  };

  ui.initials = function (name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };

  /* ---------- toast ---------- */
  var toastEl = null, toastTimer = null;
  ui.toast = function (message, icon) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = '<span class="material-symbols-outlined icon-18 fill" aria-hidden="true">' + (icon || 'info') + '</span><span>' + ui.esc(message) + '</span>';
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3200);
  };

  /* ---------- sliding tab glider & scroll reveals ---------- */
  ui.syncTabGlider = function (tablist, instant) {
    if (!tablist) return;
    var active = tablist.querySelector('.tab[aria-selected="true"]');
    if (!active || !active.offsetWidth) return;
    var glider = tablist.querySelector(':scope > .tab-glider');
    if (!glider) {
      glider = document.createElement('span');
      glider.className = 'tab-glider no-anim';
      glider.setAttribute('aria-hidden', 'true');
      tablist.insertBefore(glider, tablist.firstChild);
      instant = true;
    }
    if (instant) glider.classList.add('no-anim');
    glider.style.width = active.offsetWidth + 'px';
    glider.style.height = active.offsetHeight + 'px';
    glider.style.transform = 'translate3d(' + active.offsetLeft + 'px,' + active.offsetTop + 'px,0)';
    glider.style.opacity = '1';
    tablist.classList.add('has-glider');
    if (instant) {
      requestAnimationFrame(function () { glider.classList.remove('no-anim'); });
    }
  };

  ui.refreshTabGliders = function (scope, instant) {
    var root = scope || document;
    Array.prototype.forEach.call(root.querySelectorAll('.tabs'), function (tl) {
      ui.syncTabGlider(tl, instant);
    });
  };

  window.addEventListener('resize', function () { ui.refreshTabGliders(document, true); });

  var revealObs = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            revealObs.unobserve(en.target);
          }
        });
      }, { threshold: 0.12 })
    : null;

  ui.observeReveals = function (scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('.reveal:not(.is-visible)'), function (el) {
      if (revealObs) revealObs.observe(el);
      else el.classList.add('is-visible');
    });
  };

  /* ---------- drawer controller ---------- */
  var openStack = [];
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function visibleFocusables(root) {
    return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (el) {
      return el.offsetParent !== null;
    });
  }

  ui.drawer = function (backdrop) {
    var panel = backdrop.querySelector('.drawer');
    var lastFocus = null, closeTimer = null;
    var api = {
      el: backdrop,
      isOpen: function () { return backdrop.classList.contains('is-open'); },
      open: function () {
        clearTimeout(closeTimer);
        if (!api.isOpen()) lastFocus = document.activeElement;
        backdrop.classList.add('is-open');
        backdrop.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(function () {
          ui.refreshTabGliders(panel, true);
          requestAnimationFrame(function () { backdrop.classList.add('is-visible'); });
        });
        document.body.style.overflow = 'hidden';
        if (openStack.indexOf(api) === -1) openStack.push(api);
        setTimeout(function () {
          var list = visibleFocusables(panel).filter(function (el) { return !el.classList.contains('btn-icon'); });
          var target = list[0] || visibleFocusables(panel)[0];
          if (target) target.focus();
        }, 80);
      },
      close: function () {
        backdrop.classList.remove('is-visible');
        openStack = openStack.filter(function (x) { return x !== api; });
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          backdrop.classList.remove('is-open');
          backdrop.setAttribute('aria-hidden', 'true');
          if (!openStack.length) document.body.style.overflow = '';
          if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
        }, 320);
      }
    };
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) api.close(); });
    backdrop.setAttribute('aria-hidden', 'true');
    return api;
  };

  document.addEventListener('keydown', function (e) {
    if (!openStack.length) return;
    var top = openStack[openStack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); top.close(); return; }
    if (e.key === 'Tab') {
      var items = visibleFocusables(top.el.querySelector('.drawer'));
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- auth (demo: simulated in the browser) ---------- */
  var auth = {};
  auth.isEdu = function (email) { return /^[^\s@]+@[^\s@]+\.edu$/i.test(String(email).trim()); };
  auth.current = function () { return D.getSession(); };
  auth.signUp = function (name, email, password) {
    if (!name.trim()) return { ok: false, error: 'Enter your full name.' };
    if (!auth.isEdu(email)) return { ok: false, error: 'Use your campus .edu email address.' };
    if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
    if (D.findUser(email)) return { ok: false, error: 'An account with that email already exists. Try logging in.' };
    var user = D.addUser(name, email, password);
    D.setSession(user);
    return { ok: true, user: user };
  };
  auth.logIn = function (email, password) {
    if (!auth.isEdu(email)) return { ok: false, error: 'Use your campus .edu email address.' };
    var user = D.findUser(email);
    if (!user) return { ok: false, error: 'No account found for that email. Sign up first.' };
    if (!D.checkPassword(user, password)) return { ok: false, error: 'Incorrect password. Try again.' };
    D.setSession(user);
    return { ok: true, user: user };
  };
  auth.logOut = function () {
    D.clearSession();
    ui.renderHeader();
    ui.renderFooter();
    ui.toast('You have been logged out.', 'logout');
    document.dispatchEvent(new CustomEvent('qf:authchange'));
  };
  ui.auth = auth;

  ui.pending = null;
  ui.requireAuth = function (fn, mode) {
    if (auth.current()) { fn(); return; }
    ui.pending = fn;
    ui.openAuth(mode || 'login');
  };

  /* ---------- auth tabs + forms ---------- */
  ui.wireAuthTabs = function (root) {
    var tablist = root.querySelector('.tabs');
    var tabs = root.querySelectorAll('[role="tab"][data-mode]');
    var forms = root.querySelectorAll('form[data-mode]');
    function setMode(mode, instant) {
      Array.prototype.forEach.call(tabs, function (t) {
        var sel = t.getAttribute('data-mode') === mode;
        t.setAttribute('aria-selected', sel ? 'true' : 'false');
        t.tabIndex = sel ? 0 : -1;
      });
      Array.prototype.forEach.call(forms, function (f) { f.hidden = f.getAttribute('data-mode') !== mode; });
      ui.syncTabGlider(tablist, !!instant);
    }
    Array.prototype.forEach.call(tabs, function (t, i) {
      t.addEventListener('click', function () { setMode(t.getAttribute('data-mode'), false); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          n.focus(); setMode(n.getAttribute('data-mode'), false);
        }
      });
    });
    requestAnimationFrame(function () { ui.syncTabGlider(tablist, true); });
    return setMode;
  };

  ui.bindAuthForm = function (form, feedback, onDone) {
    var mode = form.getAttribute('data-mode');
    var err = form.querySelector('.form-error');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var el = form.elements[n]; return el ? el.value : ''; };
      var res = mode === 'signup' ? auth.signUp(v('name'), v('email'), v('password')) : auth.logIn(v('email'), v('password'));
      if (!res.ok) {
        err.querySelector('span:last-child').textContent = res.error;
        err.hidden = false;
        return;
      }
      err.hidden = true;
      form.reset();
      if (feedback) {
        feedback.querySelector('span:last-child').textContent = (mode === 'signup' ? 'Account created! ' : 'Verified! ') + 'Opening your campus feed...';
        feedback.hidden = false;
      }
      ui.renderHeader();
      ui.renderFooter();
      document.dispatchEvent(new CustomEvent('qf:authchange'));
      setTimeout(function () {
        if (feedback) feedback.hidden = true;
        var fn = ui.pending; ui.pending = null;
        if (document.body.dataset.page === 'index') {
          if (fn) { authDrawer.close(); fn(); } else { window.location.href = 'browse.html'; }
          return;
        }
        authDrawer.close();
        if (fn) setTimeout(fn, 380);
      }, 800);
    });
    form.addEventListener('input', function () { err.hidden = true; });
  };

  var authDrawer = null, authSetMode = null;

  function authFormsHtml(prefix) {
    return '' +
      '<form data-mode="signup" id="' + prefix + '-signup" class="auth-panel" novalidate>' +
        '<label class="field"><span class="label">Full name</span><input class="input" name="name" type="text" required placeholder="Maya Lin" autocomplete="name"></label>' +
        '<label class="field"><span class="label">University email</span>' +
          '<span class="input-icon"><span class="material-symbols-outlined" aria-hidden="true">school</span>' +
          '<input class="input" name="email" type="email" required placeholder="mlin@campus.edu" inputmode="email" autocomplete="email"></span>' +
          '<span class="hint">Requires an active .edu address</span></label>' +
        '<label class="field"><span class="label">Password</span><input class="input" name="password" type="password" required minlength="8" placeholder="At least 8 characters" autocomplete="new-password"></label>' +
        '<div class="form-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Create student account</button>' +
      '</form>' +
      '<form data-mode="login" id="' + prefix + '-login" class="auth-panel" hidden novalidate>' +
        '<label class="field"><span class="label">University email</span>' +
          '<span class="input-icon"><span class="material-symbols-outlined" aria-hidden="true">school</span>' +
          '<input class="input" name="email" type="email" required placeholder="mlin@campus.edu" inputmode="email" autocomplete="email"></span></label>' +
        '<label class="field"><span class="row between"><span class="label">Password</span>' +
          '<button class="btn-link small" type="button" data-action="forgot">Forgot password?</button></span>' +
          '<input class="input" name="password" type="password" required placeholder="Enter your password" autocomplete="current-password"></label>' +
        '<div class="form-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Log in with .edu</button>' +
      '</form>';
  }
  ui.authFormsHtml = authFormsHtml;

  function initAuthDrawer() {
    var wrap = document.createElement('div');
    wrap.id = 'auth-drawer-backdrop';
    wrap.className = 'drawer-backdrop';
    wrap.innerHTML =
      '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-heading">' +
        '<div>' +
          '<div class="row between" style="margin-bottom:24px">' +
            '<div class="row gap-sm"><img class="brand-logo sm" src="assets/logo-mark.png" alt="" width="30" height="30"><h2 id="drawer-heading" class="headline-md">Student access</h2></div>' +
            '<button type="button" class="btn-icon" data-action="close-auth" aria-label="Close dialog"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>' +
          '</div>' +
          '<div id="drawer-auth">' +
            '<div role="tablist" aria-label="Drawer authentication" class="tabs">' +
              '<button role="tab" type="button" class="tab" data-mode="signup" aria-selected="true">Sign up</button>' +
              '<button role="tab" type="button" class="tab" data-mode="login" aria-selected="false" tabindex="-1">Log in</button>' +
            '</div>' +
            authFormsHtml('drawer-panel') +
            '<div id="drawer-auth-feedback" class="feedback" role="status" hidden style="margin-top:16px"><span class="material-symbols-outlined fill" aria-hidden="true">check_circle</span><span></span></div>' +
          '</div>' +
        '</div>' +
        '<p class="drawer-foot">Only verified campus <span class="mono-sm text-primary">.edu</span> accounts can view exact desk locations and submit item claims.</p>' +
      '</aside>';
    document.body.appendChild(wrap);
    authDrawer = ui.drawer(wrap);
    authSetMode = ui.wireAuthTabs(wrap.querySelector('#drawer-auth'));
    Array.prototype.forEach.call(wrap.querySelectorAll('form[data-mode]'), function (f) {
      ui.bindAuthForm(f, wrap.querySelector('#drawer-auth-feedback'));
    });
  }

  ui.openAuth = function (mode) {
    authSetMode(mode || 'signup');
    authDrawer.open();
  };
  ui.closeAuth = function () { authDrawer.close(); };

  /* ---------- header / footer ---------- */
  ui.renderHeader = function () {
    var host = document.getElementById('site-header');
    if (!host) return;
    var page = document.body.dataset.page;
    var landing = page === 'index';
    var user = auth.current();

    var links = landing
      ? [['index.html', 'Home', 'index'], ['browse.html', 'Browse items', ''], ['#recent-finds', 'Recent finds', ''], ['#how-it-works', 'How it works', ''], ['#campus-desks', 'Campus desks', '']]
      : [['index.html', 'Home', ''], ['browse.html', 'Browse items', 'browse'], ['report.html', 'Report item', 'report'], ['my-claims.html', 'My claims', 'my-claims'], ['index.html#campus-desks', 'Campus desks', '']];
    var nav = links.map(function (l) {
      return '<a href="' + l[0] + '"' + (l[2] && l[2] === page ? ' aria-current="page"' : '') + '>' + l[1] + '</a>';
    }).join('');

    var actions;
    if (user) {
      actions =
        '<a class="btn btn-primary btn-pill-nav" href="report.html"><span class="material-symbols-outlined icon-18" aria-hidden="true">add_circle</span>Report item</a>' +
        '<span class="user-chip"><span class="avatar" aria-hidden="true">' + ui.esc(ui.initials(user.name)) + '</span><span class="label-sm">' + ui.esc(user.name) + '</span></span>' +
        '<button type="button" class="btn-link muted-link" data-action="logout">Log out</button>';
    } else {
      actions =
        '<button type="button" class="btn-nav-ghost" data-action="open-auth" data-mode="login">Log in</button>' +
        '<button type="button" class="btn-nav-pill" data-action="open-auth" data-mode="signup">Sign up</button>';
    }

    host.innerHTML =
      '<header class="site-header"><div class="container bar">' +
        '<a class="brand" href="index.html"><img class="brand-logo" src="assets/logo-mark.png" alt="QuadFind logo" width="38" height="38"><span class="brand-name">QUAD FIND</span></a>' +
        '<nav class="site-nav app" aria-label="Primary navigation">' + nav + '</nav>' +
        '<div class="header-actions">' + actions + '</div>' +
      '</div></header>';
  };

  ui.renderFooter = function () {
    var host = document.getElementById('site-footer');
    if (!host) return;
    var user = auth.current();
    var right = user
      ? '<a class="btn-link muted-link" href="report.html">Report an item</a><a class="btn-link muted-link" href="my-claims.html">My claims</a>'
      : '<button type="button" class="btn-link muted-link" data-action="open-auth" data-mode="signup">Student Sign Up</button>' +
        '<button type="button" class="btn-link muted-link" data-action="open-auth" data-mode="login">Student Log In</button>';
    host.innerHTML =
      '<footer class="site-footer"><div class="container row wrap between gap-md">' +
        '<div class="row gap-sm"><img class="brand-logo sm" src="assets/logo-mark.png" alt="" width="28" height="28"><span class="brand-name sm">QUAD FIND</span><span class="body-md muted">Campus Lost &amp; Found Network</span></div>' +
        '<div class="row gap-lg">' + right + '</div>' +
      '</div></footer>';
  };

  /* ---------- global click delegation ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t) return;
    var a = t.getAttribute('data-action');
    if (a === 'open-auth') { ui.pending = null; ui.openAuth(t.getAttribute('data-mode')); }
    else if (a === 'close-auth') ui.closeAuth();
    else if (a === 'logout') auth.logOut();
    else if (a === 'forgot') ui.toast('Password reset needs the backend planned for Phase 2.', 'lock_reset');
  });

  /* ---------- init ---------- */
  function init() {
    initAuthDrawer();
    ui.renderHeader();
    ui.renderFooter();
    ui.isReady = true;
    document.dispatchEvent(new CustomEvent('qf:ready'));
    requestAnimationFrame(function () {
      ui.refreshTabGliders(document, true);
      ui.observeReveals(document);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // Page scripts call QF.onReady(fn) to run once header/drawers exist.
  QF.onReady = function (fn) {
    if (ui.isReady) fn();
    else document.addEventListener('qf:ready', function () { fn(); }, { once: true });
  };

  QF.ui = ui;
})();
