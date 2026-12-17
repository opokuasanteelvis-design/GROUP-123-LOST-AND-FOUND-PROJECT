/* QuadFind home page: edge editorial hero, live metrics, recent campus feed */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  function goToItem(id) {
    window.location.href = 'browse.html?item=' + encodeURIComponent(id);
  }

  /* Hero inline search -> browse.html?q=... */
  var heroSearch = document.getElementById('hero-search-form');
  if (heroSearch) {
    heroSearch.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = (document.getElementById('hero-search-input').value || '').trim();
      window.location.href = q ? ('browse.html?q=' + encodeURIComponent(q)) : 'browse.html';
    });
  }

  function renderHome() {
    var items = D.getItems();
    var lost = items.filter(function (i) { return i.status === 'Lost'; }).length;
    var found = items.filter(function (i) { return i.status === 'Found'; }).length;
    var returned = items.filter(function (i) { return i.status === 'Returned'; }).length;
    var active = lost + found;

    document.getElementById('hero-feed-count').textContent =
      active + (active === 1 ? ' active campus post' : ' active campus posts');

    var mLost = document.getElementById('metric-lost');
    var mFound = document.getElementById('metric-found');
    var mRet = document.getElementById('metric-returned');
    if (mLost) mLost.textContent = String(lost);
    if (mFound) mFound.textContent = String(found);
    if (mRet) mRet.textContent = String(returned);

    /* Right editorial rail adapts to signed-in & student verification status */
    var user = ui.auth.current();
    var rTitle = document.getElementById('right-wing-title');
    var rDesc = document.getElementById('right-wing-desc');
    var rCta = document.getElementById('right-wing-cta');

    if (user && ui.auth.isStudentVerified()) {
      rTitle.textContent = 'Student status verified';
      rDesc.textContent = 'Signed in as ' + user.name + ' (ID: ' + user.studentId + '). You can report lost/found items and submit claims immediately.';
      rCta.innerHTML =
        '<a class="btn btn-primary" href="report.html?type=found">Report found item</a>' +
        '<button type="button" class="btn btn-secondary" data-action="open-settings"><span class="material-symbols-outlined icon-16" aria-hidden="true">settings</span>Settings</button>';
    } else if (user) {
      rTitle.textContent = 'Verify as a student in Settings';
      rDesc.textContent = 'Signed in as ' + user.email + '. Complete Student Verification in Settings before posting or claiming items.';
      rCta.innerHTML =
        '<button type="button" class="btn btn-primary" data-action="open-settings"><span class="material-symbols-outlined icon-16" aria-hidden="true">verified_user</span>Verify student status</button>';
    } else {
      rTitle.textContent = 'Get verified to post & claim';
      rDesc.textContent = 'Create your account with a 6-digit email OTP, then verify your Student ID in Settings before posting or claiming items.';
      rCta.innerHTML =
        '<button type="button" class="btn btn-primary" data-action="open-auth" data-mode="signup">Create account</button>' +
        '<button type="button" class="btn btn-secondary" data-action="open-auth" data-mode="login">Log in</button>';
    }

    /* Recent real items strip (hidden when 0 items exist — zero fake/trial items) */
    var strip = document.getElementById('recent-strip');
    var grid = document.getElementById('recent-grid');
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

  document.getElementById('recent-grid').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-claim]');
    if (!btn) return;
    var id = btn.getAttribute('data-claim');
    ui.requireVerifiedStudent(function () { goToItem(id); });
  });

  renderHome();
  document.addEventListener('qf:authchange', renderHome);
});
