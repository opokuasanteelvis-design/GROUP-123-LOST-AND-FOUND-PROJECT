/* QuadFind browse page: search, filters, item grid, claim drawer */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  var state = { status: 'all', category: 'all' };
  var el = {
    search: document.getElementById('search-input'),
    building: document.getElementById('building-select'),
    sort: document.getElementById('sort-select'),
    grid: document.getElementById('items-grid'),
    empty: document.getElementById('empty-state'),
    emptyIcon: document.getElementById('empty-icon'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    emptyActions: document.getElementById('empty-actions'),
    count: document.getElementById('count-label'),
    statusTabs: document.getElementById('status-tabs'),
    chips: document.getElementById('cat-chips')
  };

  D.BUILDINGS.forEach(function (b) {
    var o = document.createElement('option');
    o.value = b; o.textContent = b;
    el.building.appendChild(o);
  });

  function renderChips() {
    var cats = ['all'].concat(D.CATEGORIES);
    el.chips.innerHTML = cats.map(function (c) {
      return '<button type="button" class="chip" data-cat="' + ui.esc(c) + '" aria-pressed="' + (state.category === c) + '">' +
        (c === 'all' ? 'All categories' : ui.esc(c)) + '</button>';
    }).join('');
  }

  function syncStatusTabs() {
    Array.prototype.forEach.call(el.statusTabs.querySelectorAll('.tab'), function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-status') === state.status ? 'true' : 'false');
    });
    ui.syncTabGlider(el.statusTabs, false);
  }

  function resetFilters() {
    el.search.value = '';
    el.building.value = 'all';
    el.sort.value = 'newest';
    state.status = 'all';
    state.category = 'all';
    syncStatusTabs();
    renderChips();
    apply();
  }

  el.statusTabs.addEventListener('click', function (e) {
    var t = e.target.closest('.tab');
    if (!t) return;
    state.status = t.getAttribute('data-status');
    syncStatusTabs();
    apply();
  });
  el.chips.addEventListener('click', function (e) {
    var c = e.target.closest('.chip');
    if (!c) return;
    state.category = c.getAttribute('data-cat');
    Array.prototype.forEach.call(el.chips.querySelectorAll('.chip'), function (x) {
      x.setAttribute('aria-pressed', x === c ? 'true' : 'false');
    });
    apply();
  });
  el.search.addEventListener('input', apply);
  el.building.addEventListener('change', apply);
  el.sort.addEventListener('change', apply);
  el.emptyActions.addEventListener('click', function (e) {
    if (e.target.closest('#reset-filters')) resetFilters();
  });

  function apply() {
    var all = D.getItems();
    var q = el.search.value.trim().toLowerCase();
    var building = el.building.value;
    var list = all.filter(function (it) {
      if (state.status !== 'all' && it.status !== state.status) return false;
      if (state.category !== 'all' && it.category !== state.category) return false;
      if (building !== 'all' && it.building !== building) return false;
      if (q) {
        var hay = (it.title + ' ' + it.building + ' ' + it.category + ' ' + it.id + ' ' + it.location + ' ' + it.details).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    var sort = el.sort.value;
    if (sort === 'newest') list.sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (sort === 'oldest') list.sort(function (a, b) { return a.createdAt - b.createdAt; });
    if (sort === 'az') list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    render(list, all.length);
  }

  function render(list, total) {
    el.count.textContent = 'Showing ' + list.length + ' of ' + total + ' items';
    if (!list.length) {
      el.grid.innerHTML = '';
      el.empty.hidden = false;
      if (total === 0) {
        el.emptyIcon.textContent = 'inventory_2';
        el.emptyTitle.textContent = 'No campus items posted yet';
        el.emptyDesc.textContent = 'All trial data has been cleared. Report a lost or found item to populate the live feed.';
        el.emptyActions.innerHTML = '<a class="btn btn-primary" href="report.html">Post the first report</a>';
      } else {
        el.emptyIcon.textContent = 'search_off';
        el.emptyTitle.textContent = 'No matching campus items';
        el.emptyDesc.textContent = 'Try clearing a filter or searching by building name.';
        el.emptyActions.innerHTML = '<button type="button" class="btn btn-primary" id="reset-filters">Clear all filters</button>';
      }
      return;
    }
    el.empty.hidden = true;
    el.grid.innerHTML = list.map(function (it, idx) {
      var action = it.status === 'Returned'
        ? '<span class="label-sm text-gold">Returned</span>'
        : '<button type="button" class="btn-link" data-claim="' + ui.esc(it.id) + '">' + (it.status === 'Lost' ? 'I found this' : 'Claim item') + '</button>';
      return '<article class="glass item-card anim-card-rise" style="animation-delay:' + (idx * 45) + 'ms">' +
        ui.media(it) +
        '<div class="item-body"><div class="item-meta">' + ui.statusBadge(it.status) +
        '<span class="mono-sm muted">' + ui.esc(it.id) + ' \u00B7 ' + ui.esc(ui.relTime(it.createdAt)) + '</span></div>' +
        '<h2 class="item-title">' + ui.esc(it.title) + '</h2>' +
        '<p class="item-desc">' + ui.esc(it.location) + '</p></div>' +
        '<footer class="item-foot"><span class="label-sm muted">' + ui.esc(it.building) + '</span>' + action + '</footer></article>';
    }).join('');
  }

  el.grid.addEventListener('click', function (e) {
    var b = e.target.closest('[data-claim]');
    if (!b) return;
    var id = b.getAttribute('data-claim');
    ui.requireAuth(function () { openClaim(id); }, 'login');
  });

  var drawer = ui.drawer(document.getElementById('claim-backdrop'));
  var c = {
    code: document.getElementById('claim-code'),
    media: document.getElementById('claim-media'),
    title: document.getElementById('claim-title'),
    meta: document.getElementById('claim-meta'),
    details: document.getElementById('claim-details'),
    form: document.getElementById('claim-form'),
    label: document.getElementById('claim-label'),
    question: document.getElementById('claim-question'),
    answer: document.getElementById('claim-answer'),
    error: document.getElementById('claim-error'),
    submit: document.getElementById('claim-submit'),
    feedback: document.getElementById('claim-feedback'),
    foot: document.getElementById('claim-foot')
  };
  var current = null;

  document.getElementById('claim-close').addEventListener('click', function () { drawer.close(); });

  function showFeedback(text) {
    c.feedback.querySelector('span:last-child').textContent = text;
    c.feedback.hidden = false;
    c.form.hidden = true;
  }
  function showError(text) {
    c.error.querySelector('span:last-child').textContent = text;
    c.error.hidden = false;
  }

  function openClaim(id) {
    var item = D.getItem(id);
    if (!item) { ui.toast('That item is no longer available.', 'search_off'); return; }
    if (item.status === 'Returned') { ui.toast('This item has already been returned.', 'verified'); return; }
    current = item;
    var isLead = item.status === 'Lost';

    c.code.textContent = item.id;
    c.media.innerHTML = ui.media(item, 'tall');
    c.title.textContent = item.title;
    c.meta.textContent = item.building + ' \u00B7 ' + ui.relTime(item.createdAt);
    c.details.textContent = item.details || '';
    c.details.hidden = !item.details;
    c.answer.value = '';
    c.error.hidden = true;
    c.feedback.hidden = true;
    c.form.hidden = false;

    if (isLead) {
      c.label.textContent = 'Tell the owner where it is';
      c.question.textContent = 'Where can the owner pick it up? For example, handed in at the Student Union Desk.';
      c.answer.placeholder = 'e.g., Turned in at the desk';
      c.submit.textContent = 'Notify the owner';
      c.foot.textContent = 'The owner will see your message in their Account page.';
    } else {
      c.label.textContent = 'Ownership check';
      c.question.textContent = item.question || 'Describe a unique detail only the owner would know.';
      c.answer.placeholder = 'Describe a unique detail...';
      c.submit.textContent = 'Verify & claim item';
      c.foot.textContent = 'Pickup desk holds verified items for 14 days.';
    }

    var user = ui.auth.current();
    if (user && D.findClaim(item.id, user.email)) {
      showFeedback(isLead ? 'You already sent a location update for this item.' : 'You already submitted a claim on this item.');
    }
    drawer.open();
  }

  c.form.addEventListener('submit', function (e) {
    e.preventDefault();
    c.error.hidden = true;
    var answer = c.answer.value.trim();
    if (!answer) { showError('Please fill this in before continuing.'); c.answer.focus(); return; }
    var item = current;
    ui.requireAuth(function () {
      var user = ui.auth.current();
      if (item.reporter === user.email) { showError('This is your own report, so you cannot claim it.'); return; }
      if (D.findClaim(item.id, user.email)) { showFeedback('You already submitted a claim on this item.'); return; }
      var isLead = item.status === 'Lost';
      D.addClaim({ itemId: item.id, email: user.email, claimantName: user.name, type: isLead ? 'lead' : 'claim', answer: answer });
      if (QF.email && QF.email.sendClaimNotification && item.reporter) {
        QF.email.sendClaimNotification(item.reporter, item.title, item.id, user.name, answer);
      }
      showFeedback(isLead
        ? 'Message sent! The owner will see where to collect it.'
        : 'Claim submitted! Show your Student ID at the ' + item.building + ' desk.');
      ui.toast(isLead ? 'Owner notified.' : 'Claim submitted.', 'check_circle');
    }, 'login');
  });

  renderChips();
  apply();

  var wanted = new URLSearchParams(window.location.search).get('item');
  if (wanted) ui.requireAuth(function () { openClaim(wanted); }, 'login');

  document.addEventListener('qf:authchange', apply);
});
