/* QuadFind home page: widescreen editorial hero, marquee, verification timeline, desks */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  function goToItem(id) {
    window.location.href = 'browse.html?item=' + encodeURIComponent(id);
  }

  /* ---------- hero ---------- */
  function renderHero() {
    var items = D.getItems();
    var returned = items.filter(function (i) { return i.status === 'Returned'; }).length;
    document.getElementById('hero-live').textContent =
      returned + (returned === 1 ? ' item' : ' items') + ' returned across campus this week';

    var active = items.filter(function (i) { return i.status !== 'Returned'; }).length;
    var metricEl = document.getElementById('metric-active');
    if (metricEl) metricEl.textContent = String(active);
    document.getElementById('browse-all').firstChild.textContent = 'Browse all ' + active + ' active items ';

    var recentFound = items.filter(function (i) { return i.status === 'Found'; }).slice(0, 2);
    var slots = [document.getElementById('float-left'), document.getElementById('float-right')];
    slots.forEach(function (slot, idx) {
      var it = recentFound[idx];
      if (!slot) return;
      if (!it) { slot.hidden = true; return; }
      slot.hidden = false;
      slot.innerHTML =
        ui.miniMedia(it) +
        '<div class="float-info">' +
          '<div class="row gap-xs"><span class="float-tag">Found</span><span class="mono-sm float-time">' + ui.esc(ui.relTime(it.createdAt)) + '</span></div>' +
          '<p class="label-lg float-title">' + ui.esc(it.title) + '</p>' +
          '<p class="mono-sm float-sub">' + ui.esc(it.building) + ' \u00B7 ' + ui.esc(it.id) + '</p>' +
        '</div>' +
        '<button type="button" class="float-cta" data-claim="' + ui.esc(it.id) + '" aria-label="Claim ' + ui.esc(it.title) + '">' +
          '<span class="material-symbols-outlined icon-18" aria-hidden="true">arrow_outward</span>' +
        '</button>';
    });
  }

  function renderHeroActions() {
    var host = document.getElementById('hero-actions');
    if (!host) return;
    var user = ui.auth.current();
    if (user) {
      host.innerHTML =
        '<a class="btn-hero-pill" href="browse.html">Explore campus feed</a>' +
        '<a class="btn-hero-solid" href="report.html"><span class="material-symbols-outlined icon-18" aria-hidden="true">add_circle</span>Report an item</a>';
    } else {
      host.innerHTML =
        '<a class="btn-hero-pill" href="browse.html">Explore campus feed</a>' +
        '<button type="button" class="btn-hero-solid" data-action="open-auth" data-mode="signup">Get started with .edu</button>';
    }
  }

  document.querySelector('.hero-showcase').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-claim]');
    if (!btn) return;
    var id = btn.getAttribute('data-claim');
    ui.requireAuth(function () { goToItem(id); }, 'login');
  });

  /* ---------- marquee ---------- */
  function cardHtml(item, dupe) {
    var action;
    if (item.status === 'Returned') action = '<span class="label-sm text-primary">Verified</span>';
    else action = '<button type="button" class="btn-link" data-claim="' + ui.esc(item.id) + '"' + (dupe ? ' tabindex="-1"' : '') + '>' +
      (item.status === 'Lost' ? 'I found this' : 'Claim item') + '</button>';
    return '<article class="glass item-card"' + (dupe ? ' aria-hidden="true"' : '') + '>' +
      ui.media(item, 'short') +
      '<div class="item-body"><div class="item-meta">' + ui.statusBadge(item.status) +
      '<span class="mono-sm muted">' + ui.esc(item.id) + ' \u00B7 ' + ui.esc(ui.relTime(item.createdAt)) + '</span></div>' +
      '<h3 class="item-title">' + ui.esc(item.title) + '</h3>' +
      '<p class="item-desc">' + ui.esc(item.location) + '</p></div>' +
      '<footer class="item-foot"><span class="label-sm muted">' + ui.esc(item.building) + '</span>' + action + '</footer></article>';
  }

  function renderMarquee() {
    var items = D.getItems()
      .filter(function (i) { return i.status === 'Found' || i.status === 'Returned'; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; })
      .slice(0, 8);
    var host = document.getElementById('marquee');
    host.innerHTML = items.map(function (i) { return cardHtml(i, false); }).join('') +
                     items.map(function (i) { return cardHtml(i, true); }).join('');
  }

  document.getElementById('marquee').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-claim]');
    if (!btn) return;
    var id = btn.getAttribute('data-claim');
    ui.requireAuth(function () { goToItem(id); }, 'login');
  });

  /* ---------- verification timeline ---------- */
  var steps = {
    1: { badge: 'Step 1 of 3', code: '#QF-FLOW-01', title: 'Tag the building, keep it simple', desc: 'Students who find an item drop it at the nearest desk or snap a photo. QuadFind automatically notifies anyone who posted a matching lost alert in that building.', icon: 'location_on', hlTitle: 'Science Library \u00B7 3rd Floor', hlSub: 'Instant alert sent to 3 matching students' },
    2: { badge: 'Step 2 of 3', code: '#QF-FLOW-02', title: 'Verify ownership in one quick question', desc: 'To prevent false claims, finders or desk staff set a private check\u2014like describing the sticker on a laptop or the last 4 digits on a student ID.', icon: 'verified_user', hlTitle: 'Private Detail Check', hlSub: 'Matched in under 2 minutes on average' },
    3: { badge: 'Step 3 of 3', code: '#QF-FLOW-03', title: 'Pick up at the campus desk', desc: 'Once verified, you receive a pickup pass with the exact building desk hours. Show your student ID and walk out with your gear.', icon: 'qr_code_2', hlTitle: 'Student Union Front Desk', hlSub: 'Pickup pass #QF-4082 ready until 11:00 PM' }
  };

  function showStep(n, animate) {
    var d = steps[n];
    Array.prototype.forEach.call(document.querySelectorAll('.step-btn'), function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-step') === String(n) ? 'true' : 'false');
    });
    var card = document.getElementById('timeline-card');
    function fill() {
      document.getElementById('step-badge').textContent = d.badge;
      document.getElementById('step-code').textContent = d.code;
      document.getElementById('step-title').textContent = d.title;
      document.getElementById('step-desc').textContent = d.desc;
      document.getElementById('step-icon').textContent = d.icon;
      document.getElementById('step-hl-title').textContent = d.hlTitle;
      document.getElementById('step-hl-sub').textContent = d.hlSub;
      card.style.opacity = '1';
      card.style.transform = 'translate3d(0,0,0)';
    }
    if (animate) {
      card.style.opacity = '0.25';
      card.style.transform = 'translate3d(0,8px,0)';
      setTimeout(fill, 130);
    } else fill();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.step-btn'), function (b) {
    b.addEventListener('click', function () { showStep(parseInt(b.getAttribute('data-step'), 10), true); });
  });

  function renderStartButton() {
    var slot = document.getElementById('start-slot');
    slot.innerHTML = ui.auth.current()
      ? '<a class="btn btn-primary" href="browse.html">Browse items</a>'
      : '<button type="button" class="btn btn-primary" data-action="open-auth" data-mode="signup">Get started</button>';
  }

  /* ---------- desks ---------- */
  function renderDesks() {
    document.getElementById('desk-grid').innerHTML = D.DESKS.map(function (d, i) {
      return '<article class="glass desk-card reveal" style="transition-delay:' + (i * 80) + 'ms"><div><h3 class="title-lg">' + ui.esc(d.name) + '</h3>' +
        '<p class="body-md muted" style="margin-top:4px">' + ui.esc(d.note) + '</p></div>' +
        '<p class="mono-sm text-primary">' + ui.esc(d.hours) + '</p></article>';
    }).join('');
    ui.observeReveals(document.getElementById('desk-grid'));
  }

  /* ---------- header scroll state on landing ---------- */
  function syncScroll() {
    document.body.classList.toggle('is-scrolled', window.scrollY > 18);
  }
  window.addEventListener('scroll', syncScroll, { passive: true });
  syncScroll();

  /* ---------- init ---------- */
  renderHero();
  renderHeroActions();
  renderMarquee();
  showStep(1, false);
  renderStartButton();
  renderDesks();

  document.addEventListener('qf:authchange', function () {
    renderHeroActions();
    renderStartButton();
  });
});
