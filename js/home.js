/* QuadFind home page: dual-wing hero, real live campus strip, hairline columns */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  function goToItem(id) {
    window.location.href = 'browse.html?item=' + encodeURIComponent(id);
  }

  function renderHome() {
    var items = D.getItems();
    var active = items.filter(function (i) { return i.status !== 'Returned'; }).length;
    var returned = items.filter(function (i) { return i.status === 'Returned'; }).length;

    document.getElementById('hero-feed-count').textContent =
      active + (active === 1 ? ' active campus post' : ' active campus posts');

    var colSum = document.getElementById('col-feed-summary');
    if (colSum) {
      colSum.textContent = items.length
        ? (active + ' active and ' + returned + ' returned across campus buildings.')
        : 'Clean live directory — post the first lost or found item to begin.';
    }

    /* Right Wing & Column 2 adapt to signed-in user */
    var user = ui.auth.current();
    var rTitle = document.getElementById('right-wing-title');
    var rDesc = document.getElementById('right-wing-desc');
    var rCta = document.getElementById('right-wing-cta');
    var colAuth = document.getElementById('col-auth-slot');

    if (user) {
      rTitle.textContent = 'Found something on campus?';
      rDesc.textContent = 'Signed in as ' + user.email + '. Log a found item with an ownership check question or update your profile photo.';
      rCta.innerHTML =
        '<div class="row wrap gap-sm">' +
          '<a class="btn btn-primary btn-lg" href="report.html?type=found">Report found item</a>' +
          '<button type="button" class="btn btn-secondary btn-lg" data-action="open-profile">Edit profile photo</button>' +
        '</div>';
      colAuth.innerHTML = '<button type="button" class="btn btn-secondary btn-sm" data-action="open-profile">Edit profile</button>';
    } else {
      rTitle.textContent = 'Open your student account';
      rDesc.innerHTML = 'Verify your university <span class="mono-sm text-gold">.edu</span> address with a 6-digit one-time code, upload your profile photo, and manage verified item claims.';
      rCta.innerHTML = '<button type="button" class="btn btn-primary btn-lg" data-action="open-auth" data-mode="signup">Open .edu account</button>';
      colAuth.innerHTML = '<button type="button" class="btn btn-secondary btn-sm" data-action="open-auth" data-mode="signup">Verify .edu</button>';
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
        ? '<span class="label-sm text-gold">Returned</span>'
        : '<button type="button" class="btn-link" data-claim="' + ui.esc(it.id) + '">' + (it.status === 'Lost' ? 'I found this' : 'Claim item') + '</button>';
      return '<article class="glass item-card anim-card-rise" style="animation-delay:' + (idx * 45) + 'ms">' +
        ui.media(it, 'short') +
        '<div class="item-body"><div class="item-meta">' + ui.statusBadge(it.status) +
        '<span class="mono-sm muted">' + ui.esc(it.id) + ' \u00B7 ' + ui.esc(ui.relTime(it.createdAt)) + '</span></div>' +
        '<h3 class="item-title">' + ui.esc(it.title) + '</h3>' +
        '<p class="item-desc">' + ui.esc(it.location) + '</p></div>' +
        '<footer class="item-foot"><span class="label-sm muted">' + ui.esc(it.building) + '</span>' + action + '</footer></article>';
    }).join('');
  }

  document.getElementById('recent-grid').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-claim]');
    if (!btn) return;
    var id = btn.getAttribute('data-claim');
    ui.requireAuth(function () { goToItem(id); }, 'login');
  });

  renderHome();
  document.addEventListener('qf:authchange', renderHome);
});
