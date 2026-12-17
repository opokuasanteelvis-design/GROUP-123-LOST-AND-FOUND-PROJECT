/* QuadFind home page: mobile app carousel/tiles + desktop edge editorial hero */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  function goToItem(id) {
    window.location.href = 'browse.html?item=' + encodeURIComponent(id);
  }

  /* Desktop & mobile search forms -> browse.html?q=... */
  function wireSearchForm(formId, inputId) {
    var form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById(inputId);
      var q = (inp ? inp.value : '').trim();
      window.location.href = q ? ('browse.html?q=' + encodeURIComponent(q)) : 'browse.html';
    });
  }
  wireSearchForm('hero-search-form', 'hero-search-input');
  wireSearchForm('mobile-search-form', 'mobile-search-input');

  /* ---------- Mobile Highlight Carousel (scroll-snap + accessible dots) ---------- */
  function initMobileCarousel() {
    var track = document.getElementById('m-carousel-track');
    var dotsNav = document.getElementById('m-carousel-dots');
    var statusEl = document.getElementById('m-carousel-status');
    if (!track || !dotsNav) return;

    var slides = Array.prototype.slice.call(track.children);
    if (!slides.length) return;

    var activeIdx = Math.min(2, slides.length - 1); /* Center slide 3 of 5 so both neighbors peek */
    var lastSettledIdx = activeIdx;
    var pendingIdx = null;
    var rafPending = false;
    var scrollFallbackTimer = null;

    /* Build native dot marker buttons */
    dotsNav.innerHTML = slides.map(function (slide, idx) {
      var label = slide.getAttribute('data-marker-name') || ('Slide ' + (idx + 1));
      return '<button type="button" class="m-dot" data-slide-index="' + idx + '" aria-label="Go to ' + ui.esc(label) + '"' +
        (idx === activeIdx ? ' aria-current="true"' : '') + '></button>';
    }).join('');

    var dotBtns = Array.prototype.slice.call(dotsNav.querySelectorAll('.m-dot'));

    function setActiveDot(idx) {
      if (idx === activeIdx && dotBtns[idx] && dotBtns[idx].getAttribute('aria-current') === 'true') return;
      activeIdx = idx;
      dotBtns.forEach(function (btn, i) {
        if (i === idx) btn.setAttribute('aria-current', 'true');
        else btn.removeAttribute('aria-current');
      });
    }

    function nearestSlideIndex() {
      var trackRect = track.getBoundingClientRect();
      if (!trackRect.width) return activeIdx;
      var center = trackRect.left + trackRect.width / 2;
      var bestIdx = 0, bestDist = Infinity;
      slides.forEach(function (slide, i) {
        var r = slide.getBoundingClientRect();
        var dist = Math.abs((r.left + r.width / 2) - center);
        if (dist < bestDist) { bestDist = dist; bestIdx = i; }
      });
      return bestIdx;
    }

    function scrollToSlide(idx, instant) {
      var slide = slides[idx];
      if (!slide) return;
      var targetLeft = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
      var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: (instant || prefersReduced) ? 'auto' : 'smooth' });
    }

    function onSettle(announce) {
      var idx = nearestSlideIndex();
      pendingIdx = null;
      setActiveDot(idx);
      if (announce && idx !== lastSettledIdx && statusEl) {
        statusEl.textContent = 'Slide ' + (idx + 1) + ' of ' + slides.length;
      }
      lastSettledIdx = idx;
    }

    dotsNav.addEventListener('click', function (e) {
      var btn = e.target.closest('.m-dot');
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-slide-index'), 10);
      if (isNaN(idx)) return;
      pendingIdx = idx;
      setActiveDot(idx);
      scrollToSlide(idx, false);
    });

    track.addEventListener('scroll', function () {
      if (pendingIdx !== null) return;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(function () {
          rafPending = false;
          setActiveDot(nearestSlideIndex());
        });
      }
      if (!('onscrollend' in window)) {
        clearTimeout(scrollFallbackTimer);
        scrollFallbackTimer = setTimeout(function () { onSettle(true); }, 140);
      }
    }, { passive: true });

    if ('onscrollend' in window) {
      track.addEventListener('scrollend', function () { onSettle(true); });
    }

    /* Center default middle slide on load (and if resizing into mobile) */
    var centeredOnce = false;
    function centerInitial() {
      if (centeredOnce || !track.clientWidth) return;
      centeredOnce = true;
      scrollToSlide(activeIdx, true);
      setActiveDot(activeIdx);
    }
    requestAnimationFrame(centerInitial);
    window.addEventListener('resize', centerInitial);
  }

  /* ---------- Mobile Primary Horizontal Row (Latest reports OR Quick actions) ---------- */
  function renderMobilePrimary(items) {
    var titleEl = document.getElementById('m-primary-title');
    var trackEl = document.getElementById('m-primary-track');
    if (!titleEl || !trackEl) return;

    if (items.length) {
      titleEl.textContent = 'Latest reports';
      var recent = items.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 6);
      trackEl.innerHTML = recent.map(function (it) {
        var art;
        if (it.photo) {
          art =
            '<button type="button" class="m-tile-photo-btn" data-action="open-image" data-item-id="' + ui.esc(it.id) + '" aria-label="View full photo of ' + ui.esc(it.title) + '">' +
              '<img class="m-tile-photo" src="' + ui.esc(it.photo) + '" alt="' + ui.esc(it.title) + '">' +
            '</button>';
        } else {
          var icon = D.CATEGORY_ICONS[it.category] || 'category';
          art =
            '<div class="m-tile-art m-tile-art--cat" data-cat="' + ui.esc(it.category) + '" aria-hidden="true">' +
              '<span class="material-symbols-outlined">' + icon + '</span>' +
            '</div>';
        }
        var btnHtml = it.status === 'Returned'
          ? '<a class="m-tile-btn m-tile-btn--returned" href="browse.html?item=' + encodeURIComponent(it.id) + '"><span class="material-symbols-outlined icon-16" aria-hidden="true">check_circle</span><span>Returned</span></a>'
          : '<button type="button" class="m-tile-btn" data-claim="' + ui.esc(it.id) + '">' +
              '<span class="material-symbols-outlined icon-16" aria-hidden="true">' + (it.status === 'Lost' ? 'volunteer_activism' : 'verified') + '</span>' +
              '<span>' + (it.status === 'Lost' ? 'I found this' : 'Claim item') + '</span>' +
            '</button>';

        return '<article class="m-tile">' +
          '<div class="m-tile-top">' +
            art +
            '<h3 class="m-tile-title">' + ui.esc(it.title) + '</h3>' +
            '<p class="m-tile-sub">' + ui.esc(it.status) + ' · ' + ui.esc(it.location) + '</p>' +
          '</div>' +
          btnHtml +
        '</article>';
      }).join('');
      return;
    }

    /* Zero live reports: show authentic quick actions (zero fake/trial items) */
    var verified = ui.auth.isStudentVerified();
    titleEl.textContent = 'Quick actions';
    trackEl.innerHTML =
      '<article class="m-tile">' +
        '<div class="m-tile-top">' +
          '<div class="m-tile-art m-tile-art--rose" aria-hidden="true"><span class="material-symbols-outlined">search</span></div>' +
          '<h3 class="m-tile-title">Report Lost Item</h3>' +
          '<p class="m-tile-sub">Alert campus students</p>' +
        '</div>' +
        '<a class="m-tile-btn" href="report.html?type=lost"><span class="material-symbols-outlined icon-16" aria-hidden="true">add_circle</span><span>Report lost</span></a>' +
      '</article>' +

      '<article class="m-tile">' +
        '<div class="m-tile-top">' +
          '<div class="m-tile-art m-tile-art--blue" aria-hidden="true"><span class="material-symbols-outlined">volunteer_activism</span></div>' +
          '<h3 class="m-tile-title">Report Found Item</h3>' +
          '<p class="m-tile-sub">Return to owner</p>' +
        '</div>' +
        '<a class="m-tile-btn" href="report.html?type=found"><span class="material-symbols-outlined icon-16" aria-hidden="true">add_circle</span><span>Report found</span></a>' +
      '</article>' +

      '<article class="m-tile">' +
        '<div class="m-tile-top">' +
          '<div class="m-tile-art m-tile-art--teal" aria-hidden="true"><span class="material-symbols-outlined">badge</span></div>' +
          '<h3 class="m-tile-title">USTED ID Verify</h3>' +
          '<p class="m-tile-sub">' + (verified ? 'Student verified' : 'Upload ID in Settings') + '</p>' +
        '</div>' +
        '<button type="button" class="m-tile-btn" data-action="open-settings"><span class="material-symbols-outlined icon-16" aria-hidden="true">settings</span><span>' + (verified ? 'View status' : 'Verify now') + '</span></button>' +
      '</article>' +

      '<article class="m-tile">' +
        '<div class="m-tile-top">' +
          '<div class="m-tile-art m-tile-art--indigo" aria-hidden="true"><span class="material-symbols-outlined">travel_explore</span></div>' +
          '<h3 class="m-tile-title">Browse Campus</h3>' +
          '<p class="m-tile-sub">Search all reports</p>' +
        '</div>' +
        '<a class="m-tile-btn" href="browse.html"><span class="material-symbols-outlined icon-16" aria-hidden="true">arrow_forward</span><span>Open feed</span></a>' +
      '</article>';
  }

  function renderHome() {
    var items = D.getItems();
    var lost = items.filter(function (i) { return i.status === 'Lost'; }).length;
    var found = items.filter(function (i) { return i.status === 'Found'; }).length;
    var returned = items.filter(function (i) { return i.status === 'Returned'; }).length;
    var active = lost + found;

    var countText = active + (active === 1 ? ' active campus post' : ' active campus posts');
    var heroCount = document.getElementById('hero-feed-count');
    if (heroCount) heroCount.textContent = countText;
    var mCount = document.getElementById('m-hero-count');
    if (mCount) mCount.textContent = active + (active === 1 ? ' active post' : ' active posts');

    /* Desktop Right Wing adapts cleanly to signed-in & USTED verification state */
    var user = ui.auth.current();
    var verified = ui.auth.isStudentVerified();
    var rTitle = document.getElementById('right-wing-title');
    var rDesc = document.getElementById('right-wing-desc');
    var rCta = document.getElementById('right-wing-cta');
    if (rTitle && rDesc && rCta) {
      if (user && verified) {
        rTitle.textContent = 'Found something on campus?';
        rDesc.textContent = 'Verified student (' + user.studentId + '). Log a found item with an ownership check question or manage your profile in Settings.';
        rCta.innerHTML =
          '<div class="row wrap gap-sm">' +
            '<a class="btn btn-primary btn-lg" href="report.html?type=found">Report found item</a>' +
            '<button type="button" class="btn btn-secondary btn-lg" data-action="open-settings">Settings</button>' +
          '</div>';
      } else if (user) {
        rTitle.textContent = 'Verify your USTED Student ID';
        rDesc.textContent = 'Signed in as ' + user.email + '. Upload your USTED Student ID card in Settings to unlock posting and claiming items.';
        rCta.innerHTML =
          '<div class="row wrap gap-sm">' +
            '<button type="button" class="btn btn-primary btn-lg" data-action="open-settings">Verify in Settings</button>' +
            '<a class="btn btn-secondary btn-lg" href="browse.html">Browse items</a>' +
          '</div>';
      } else {
        rTitle.textContent = 'Open your student account';
        rDesc.innerHTML = 'Verify your <span class="mono-sm text-gold">personal email</span> with a 6-digit OTP, then upload your USTED Student ID in Settings to post and claim items.';
        rCta.innerHTML = '<button type="button" class="btn btn-primary btn-lg" data-action="open-auth" data-mode="signup">Open account</button>';
      }
    }

    renderMobilePrimary(items);

    /* Desktop recent real items strip (hidden when 0 items exist — zero fake/trial items) */
    var strip = document.getElementById('recent-strip');
    var grid = document.getElementById('recent-grid');
    if (!strip || !grid) return;
    if (!items.length) {
      strip.hidden = true;
      grid.innerHTML = '';
      return;
    }
    strip.hidden = false;
    var recent = items.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 3);
    grid.innerHTML = recent.map(function (it, idx) {
      var action = it.status === 'Returned'
        ? '<span class="label-sm text-primary">Returned</span>'
        : '<button type="button" class="btn-link" data-claim="' + ui.esc(it.id) + '">' + (it.status === 'Lost' ? 'I found this' : 'Claim item') + '</button>';
      return '<article class="item-card anim-card-rise" style="animation-delay:' + (idx * 40) + 'ms">' +
        ui.media(it, 'short') +
        '<div class="item-body"><div class="item-meta">' + ui.statusBadge(it.status) +
        '<span class="mono-sm muted">' + ui.esc(ui.relTime(it.createdAt)) + '</span></div>' +
        '<h3 class="item-title">' + ui.esc(it.title) + '</h3>' +
        '<p class="item-desc">' + ui.esc(it.location) + '</p></div>' +
        '<footer class="item-foot"><span class="label-sm muted">' + ui.esc(it.building) + '</span>' + action + '</footer></article>';
    }).join('');
  }

  function onClaimClick(e) {
    var btn = e.target.closest('[data-claim]');
    if (!btn) return;
    var id = btn.getAttribute('data-claim');
    ui.requireVerifiedStudent(function () { goToItem(id); });
  }
  var recentGrid = document.getElementById('recent-grid');
  if (recentGrid) recentGrid.addEventListener('click', onClaimClick);
  var mPrimaryTrack = document.getElementById('m-primary-track');
  if (mPrimaryTrack) mPrimaryTrack.addEventListener('click', onClaimClick);

  initMobileCarousel();
  renderHome();
  document.addEventListener('qf:authchange', renderHome);
});
