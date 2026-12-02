/* QuadFind "My claims" page: the signed-in student's claims and reports */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;
  var gate = document.getElementById('gate');
  var content = document.getElementById('content');
  var claimsList = document.getElementById('claims-list');
  var reportsList = document.getElementById('reports-list');

  function emptyRow(icon, title, text, linkHref, linkText) {
    return '<div class="empty"><span class="icon-wrap"><span class="material-symbols-outlined icon-28" aria-hidden="true">' + icon + '</span></span>' +
      '<div><h3 class="title-lg">' + title + '</h3><p class="body-md muted" style="margin-top:4px">' + text + '</p></div>' +
      '<a class="btn btn-primary" href="' + linkHref + '">' + linkText + '</a></div>';
  }

  function claimStatusBadge(status) {
    return status === 'Approved'
      ? '<span class="badge badge-ok">Approved \u00B7 picked up</span>'
      : '<span class="badge badge-pending">Pending desk check</span>';
  }

  function renderClaims(user) {
    var claims = D.getClaimsFor(user.email);
    if (!claims.length) {
      claimsList.innerHTML = emptyRow('inventory_2', 'No claims yet', 'When you claim a found item, you can follow it here.', 'browse.html', 'Browse items');
      return;
    }
    claimsList.innerHTML = claims.map(function (cl) {
      var item = D.getItem(cl.itemId);
      var kind = cl.type === 'lead' ? 'You told the owner where it is' : 'Claim on a found item';
      if (!item) {
        return '<article class="glass list-row"><div class="who"><div><p class="title-lg">Item removed</p><p class="body-md muted">' + ui.esc(cl.itemId) + ' is no longer on the feed.</p></div></div>' +
          '<div class="actions"><button type="button" class="btn btn-secondary" data-cancel-claim="' + ui.esc(cl.id) + '">Remove</button></div></article>';
      }
      var actions = cl.status === 'Pending'
        ? '<button type="button" class="btn btn-primary" data-approve="' + ui.esc(cl.id) + '" title="Demo only: pretends the campus desk verified you">Simulate desk approval (demo)</button>' +
          '<button type="button" class="btn btn-secondary" data-cancel-claim="' + ui.esc(cl.id) + '">Cancel</button>'
        : '';
      return '<article class="glass list-row">' +
        '<div class="who">' + ui.miniMedia(item) +
          '<div><p class="title-lg">' + ui.esc(item.title) + '</p>' +
          '<p class="mono-sm muted">' + ui.esc(item.id) + ' \u00B7 ' + ui.esc(item.building) + ' \u00B7 ' + ui.esc(ui.relTime(cl.createdAt)) + '</p>' +
          '<p class="body-md muted" style="margin-top:4px">' + ui.esc(kind) + ': \u201C' + ui.esc(cl.answer) + '\u201D</p></div></div>' +
        '<div class="actions">' + claimStatusBadge(cl.status) + actions + '</div></article>';
    }).join('');
  }

  function renderReports(user) {
    var mine = D.getItems().filter(function (i) { return i.reporter === user.email; });
    if (!mine.length) {
      reportsList.innerHTML = emptyRow('add_circle', 'No reports yet', 'Report a lost or found item and it will show up here.', 'report.html', 'Report an item');
      return;
    }
    var allClaims = D.getAllClaims();
    reportsList.innerHTML = mine.map(function (it) {
      var received = allClaims.filter(function (c) { return c.itemId === it.id; });
      var recvHtml = received.length
        ? '<ul style="margin:8px 0 0;padding-left:18px" class="body-md muted">' + received.map(function (c) {
            return '<li>' + ui.esc(c.email) + ': \u201C' + ui.esc(c.answer) + '\u201D (' + ui.esc(c.status.toLowerCase()) + ')</li>';
          }).join('') + '</ul>'
        : '';
      var actions = (it.status !== 'Returned'
        ? '<button type="button" class="btn btn-secondary" data-return="' + ui.esc(it.id) + '">Mark as returned</button>' : '') +
        '<button type="button" class="btn btn-secondary" data-delete="' + ui.esc(it.id) + '">Delete</button>';
      return '<article class="glass list-row">' +
        '<div class="who">' + ui.miniMedia(it) +
          '<div><p class="title-lg">' + ui.esc(it.title) + '</p>' +
          '<p class="mono-sm muted">' + ui.esc(it.id) + ' \u00B7 ' + ui.esc(ui.relTime(it.createdAt)) + '</p>' +
          '<p class="body-md muted" style="margin-top:4px">' + ui.esc(it.location) + '</p>' + recvHtml + '</div></div>' +
        '<div class="actions">' + ui.statusBadge(it.status) + actions + '</div></article>';
    }).join('');
  }

  function render() {
    var user = ui.auth.current();
    gate.hidden = !!user;
    content.hidden = !user;
    if (!user) return;
    renderClaims(user);
    renderReports(user);
  }

  content.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-approve]'))) {
      var claim = D.getAllClaims().filter(function (c) { return c.id === t.getAttribute('data-approve'); })[0];
      if (claim) {
        D.updateClaim(claim.id, { status: 'Approved' });
        D.updateItem(claim.itemId, { status: 'Returned' });
        ui.toast('Demo: the desk approved your claim.', 'verified');
      }
    } else if ((t = e.target.closest('[data-cancel-claim]'))) {
      D.deleteClaim(t.getAttribute('data-cancel-claim'));
      ui.toast('Claim removed.', 'delete');
    } else if ((t = e.target.closest('[data-return]'))) {
      D.updateItem(t.getAttribute('data-return'), { status: 'Returned' });
      ui.toast('Marked as returned.', 'verified');
    } else if ((t = e.target.closest('[data-delete]'))) {
      if (window.confirm('Delete this report? This cannot be undone.')) {
        D.deleteItem(t.getAttribute('data-delete'));
        ui.toast('Report deleted.', 'delete');
      }
    } else return;
    render();
  });

  render();
  document.addEventListener('qf:authchange', render);
});
