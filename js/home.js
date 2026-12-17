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
  var mobileCarouselState = null;

  var lastCarouselSig = null;

  function renderMobileCarousel(items) {
    var track = document.getElementById('m-carousel-track');
    var dotsNav = document.getElementById('m-carousel-dots');
    if (!track || !dotsNav) return;

    var active = items.filter(function (i) { return i.status !== 'Returned'; }).length;
    var activeLabel = active + (active === 1 ? ' active post' : ' active posts');
    var sorted = items.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 5);
    var sig = active + '|' + sorted.map(function (i) { return i.id + ':' + i.status + ':' + (i.photo ? '1' : '0') + ':' + i.title; }).join(',');
    if (sig === lastCarouselSig) return;
    lastCarouselSig = sig;

    var slideHtmlList = [];

    if (sorted.length) {
      sorted.forEach(function (it, idx) {
        var total = Math.max(sorted.length, 3);
        var bgClass = it.status === 'Lost' ? 'm-slide--lost' : (it.status === 'Returned' ? 'm-slide--verify' : 'm-slide--feed');
        var icon = D.CATEGORY_ICONS[it.category] || 'inventory_2';
        var visual = it.photo
          ? '<img class="m-slide-bg-img" src="' + ui.esc(it.photo) + '" alt="' + ui.esc(it.title) + '">'
          : '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">' + icon + '</span></div>';
        slideHtmlList.push(
          '<a class="m-slide ' + bgClass + '" href="browse.html?item=' + encodeURIComponent(it.id) + '" role="group" aria-roledescription="slide" aria-label="' + (idx + 1) + ' of ' + total + '" data-marker-name="' + ui.esc(it.title) + '">' +
            visual +
            '<div class="m-slide-badge">' + ui.esc(it.status) + ' · ' + ui.esc(ui.relTime(it.createdAt)) + '</div>' +
            '<div class="m-slide-scrim">' +
              '<span class="m-slide-title">' + ui.esc(it.title) + '</span>' +
              '<span class="m-slide-sub">' + ui.esc(it.location) + '</span>' +
            '</div>' +
          '</a>'
        );
      });
      /* If fewer than 3 posted items exist, pad with campus action slides so left/right peeking works nicely */
      var padSlides = [
        '<a class="m-slide m-slide--lost" href="report.html?type=lost" role="group" aria-roledescription="slide" data-marker-name="Report Lost Item">' +
          '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">manage_search</span></div>' +
          '<div class="m-slide-scrim"><span class="m-slide-title">Report Lost Item</span></div></a>',
        '<a class="m-slide m-slide--found" href="report.html?type=found" role="group" aria-roledescription="slide" data-marker-name="Report Found Item">' +
          '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">volunteer_activism</span></div>' +
          '<div class="m-slide-scrim"><span class="m-slide-title">Report Found Item</span></div></a>'
      ];
      while (slideHtmlList.length < 3 && padSlides.length) {
        slideHtmlList.push(padSlides.shift());
      }
      /* Normalize slide aria-labels */
      var totalCount = slideHtmlList.length;
      track.innerHTML = slideHtmlList.join('');
      Array.prototype.forEach.call(track.children, function (el, i) {
        el.setAttribute('aria-label', (i + 1) + ' of ' + totalCount);
      });
      if (mobileCarouselState) mobileCarouselState.rebuild(sorted.length >= 3 ? 0 : Math.min(1, totalCount - 1));
      return;
    }

    /* Zero posted items: keep the 5 clean campus highlight slides */
    track.innerHTML =
      '<a class="m-slide m-slide--lost" href="report.html?type=lost" role="group" aria-roledescription="slide" aria-label="1 of 5" data-marker-name="Report Lost Item">' +
        '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">manage_search</span></div>' +
        '<div class="m-slide-scrim"><span class="m-slide-title">Report Lost Item</span></div></a>' +
      '<a class="m-slide m-slide--found" href="report.html?type=found" role="group" aria-roledescription="slide" aria-label="2 of 5" data-marker-name="Report Found Item">' +
        '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">volunteer_activism</span></div>' +
        '<div class="m-slide-scrim"><span class="m-slide-title">Report Found Item</span></div></a>' +
      '<a class="m-slide m-slide--feed" href="browse.html" role="group" aria-roledescription="slide" aria-label="3 of 5" data-marker-name="Campus Lost and Found">' +
        '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">travel_explore</span></div>' +
        '<div class="m-slide-badge" id="m-hero-count">' + ui.esc(activeLabel) + '</div>' +
        '<div class="m-slide-scrim"><span class="m-slide-title">Campus Lost &amp; Found</span></div></a>' +
      '<button type="button" class="m-slide m-slide--verify" data-action="open-settings" role="group" aria-roledescription="slide" aria-label="4 of 5" data-marker-name="USTED ID Verification">' +
        '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">badge</span></div>' +
        '<div class="m-slide-scrim"><span class="m-slide-title">USTED ID Verification</span></div></button>' +
      '<a class="m-slide m-slide--desks" href="#m-desks-section" role="group" aria-roledescription="slide" aria-label="5 of 5" data-marker-name="Campus Pickup Desks">' +
        '<div class="m-slide-art" aria-hidden="true"><span class="material-symbols-outlined">location_on</span></div>' +
        '<div class="m-slide-scrim"><span class="m-slide-title">4 Official Pickup Desks</span></div></a>';

    if (mobileCarouselState) mobileCarouselState.rebuild(2);
  }

  function initMobileCarousel() {
    var track = document.getElementById('m-carousel-track');
    var dotsNav = document.getElementById('m-carousel-dots');
    var statusEl = document.getElementById('m-carousel-status');
    if (!track || !dotsNav) return;

    var slides = [];
    var dotBtns = [];
    var activeIdx = 2;
    var lastSettledIdx = 2;
    var pendingIdx = null;
    var rafPending = false;
    var scrollFallbackTimer = null;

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
      if (!trackRect.width || !slides.length) return activeIdx;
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
      if (announce && idx !== lastSettledIdx && statusEl && slides.length) {
        statusEl.textContent = 'Slide ' + (idx + 1) + ' of ' + slides.length;
      }
      lastSettledIdx = idx;
    }

    function rebuild(defaultIdx) {
      slides = Array.prototype.slice.call(track.children);
      if (!slides.length) { dotsNav.innerHTML = ''; dotBtns = []; return; }
      activeIdx = Math.max(0, Math.min(defaultIdx != null ? defaultIdx : 0, slides.length - 1));
      lastSettledIdx = activeIdx;
      pendingIdx = null;

      dotsNav.innerHTML = slides.map(function (slide, idx) {
        var label = slide.getAttribute('data-marker-name') || ('Slide ' + (idx + 1));
        return '<button type="button" class="m-dot" data-slide-index="' + idx + '" aria-label="Go to ' + ui.esc(label) + '"' +
          (idx === activeIdx ? ' aria-current="true"' : '') + '></button>';
      }).join('');
      dotBtns = Array.prototype.slice.call(dotsNav.querySelectorAll('.m-dot'));

      requestAnimationFrame(function () {
        if (track.clientWidth) {
          scrollToSlide(activeIdx, true);
          setActiveDot(activeIdx);
        }
      });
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

    window.addEventListener('resize', function () {
      if (track.clientWidth && slides.length) scrollToSlide(activeIdx, true);
    });

    mobileCarouselState = { rebuild: rebuild };
    rebuild(2);
  }

  /* ---------- Mobile Posted Items Horizontal Preview Row ---------- */
  function renderMobilePrimary(items) {
    var titleEl = document.getElementById('m-primary-title');
    var trackEl = document.getElementById('m-primary-track');
    if (!titleEl || !trackEl) return;

    titleEl.textContent = 'Posted items';

    if (items.length) {
      var recent = items.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).slice(0, 10);
      trackEl.innerHTML = recent.map(function (it) {
        var statusSlug = it.status === 'Lost' ? 'lost' : (it.status === 'Returned' ? 'returned' : 'found');
        var statusPill = '<span class="m-tile-status-pill m-tile-status-pill--' + statusSlug + '">' + ui.esc(it.status) + '</span>';
        var mediaHtml;

        if (it.photo) {
          mediaHtml =
            '<div class="m-tile-media-wrap">' +
              '<button type="button" class="m-tile-photo-btn" data-action="open-image" data-item-id="' + ui.esc(it.id) + '" aria-label="View full photo of ' + ui.esc(it.title) + '">' +
                '<img class="m-tile-photo" src="' + ui.esc(it.photo) + '" alt="' + ui.esc(it.title) + '">' +
              '</button>' +
              statusPill +
            '</div>';
        } else if (it.details) {
          mediaHtml =
            '<div class="m-tile-media-wrap">' +
              '<a class="m-tile-desc-preview" href="browse.html?item=' + encodeURIComponent(it.id) + '">' +
                '<p>' + ui.esc(it.details) + '</p>' +
              '</a>' +
              statusPill +
            '</div>';
        } else {
          var icon = D.CATEGORY_ICONS[it.category] || 'category';
          mediaHtml =
            '<div class="m-tile-media-wrap">' +
              '<a class="m-tile-art m-tile-art--cat" data-cat="' + ui.esc(it.category) + '" href="browse.html?item=' + encodeURIComponent(it.id) + '" aria-label="Preview ' + ui.esc(it.title) + '">' +
                '<span class="material-symbols-outlined" aria-hidden="true">' + icon + '</span>' +
              '</a>' +
              statusPill +
            '</div>';
        }

        var btnHtml = it.status === 'Returned'
          ? '<a class="m-tile-btn m-tile-btn--returned" href="browse.html?item=' + encodeURIComponent(it.id) + '"><span class="material-symbols-outlined icon-16" aria-hidden="true">check_circle</span><span>View item</span></a>'
          : '<button type="button" class="m-tile-btn" data-claim="' + ui.esc(it.id) + '">' +
              '<span class="material-symbols-outlined icon-16" aria-hidden="true">' + (it.status === 'Lost' ? 'volunteer_activism' : 'verified') + '</span>' +
              '<span>' + (it.status === 'Lost' ? 'I found this' : 'Claim item') + '</span>' +
            '</button>';

        var excerpt = it.building && it.building !== it.location
          ? '<p class="m-tile-excerpt">' + ui.esc(it.building) + '</p>'
          : '';

        return '<article class="m-tile m-item-tile">' +
          '<div class="m-tile-top">' +
            mediaHtml +
            '<a href="browse.html?item=' + encodeURIComponent(it.id) + '"><h3 class="m-tile-title">' + ui.esc(it.title) + '</h3></a>' +
            '<div class="m-tile-meta-row">' +
              '<p class="m-tile-sub">' + ui.esc(it.location) + '</p>' +
              '<span class="m-tile-time">' + ui.esc(ui.relTime(it.createdAt)) + '</span>' +
            '</div>' +
            excerpt +
          '</div>' +
          btnHtml +
        '</article>';
      }).join('');
      return;
    }

    /* Zero posted items yet — clean empty preview state (zero fake/trial items) */
    trackEl.innerHTML =
      '<div class="m-empty-tile">' +
        '<span class="m-empty-ico" aria-hidden="true"><span class="material-symbols-outlined">inventory_2</span></span>' +
        '<h3 class="m-tile-title">No posted items yet</h3>' +
        '<p class="m-tile-sub">Lost and found items posted by students will preview here.</p>' +
        '<div class="m-empty-actions">' +
          '<a class="m-tile-btn" href="report.html?type=lost"><span class="material-symbols-outlined icon-16" aria-hidden="true">search</span><span>Report lost</span></a>' +
          '<a class="m-tile-btn m-tile-btn--outline" href="report.html?type=found"><span class="material-symbols-outlined icon-16" aria-hidden="true">volunteer_activism</span><span>Report found</span></a>' +
        '</div>' +
      '</div>';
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

    renderMobileCarousel(items);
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
  document.addEventListener('qf:datasync', renderHome);
});
