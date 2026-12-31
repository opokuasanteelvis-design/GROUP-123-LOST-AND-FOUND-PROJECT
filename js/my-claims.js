/* QuadFind Account & Claims page: profile photo card, claims, and reports */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;
  var gate = document.getElementById('gate');
  var content = document.getElementById('content');
  var profileBanner = document.getElementById('profile-banner');
  var claimsList = document.getElementById('claims-list');
  var reportsList = document.getElementById('reports-list');

  function emptyRow(icon, title, text, linkHref, linkText) {
    return '<div class="empty"><span class="icon-wrap"><span class="material-symbols-outlined icon-28" aria-hidden="true">' + icon + '</span></span>' +
      '<div><h3 class="title-lg">' + title + '</h3><p class="body-md muted" style="margin-top:4px">' + text + '</p></div>' +
      '<a class="btn btn-primary" href="' + linkHref + '">' + linkText + '</a></div>';
  }

  function claimStatusBadge(status) {
    return status === 'Approved'
      ? '<span class="badge badge-returned">Approved \u00B7 Returned</span>'
      : '<span class="badge badge-pending">Pending verification</span>';
  }

  function renderProfile(user) {
    var isVer = ui.auth.isStudentVerified();
    var verifyBadge = isVer
      ? '<span class="badge badge-verified"><span class="material-symbols-outlined icon-14 fill" aria-hidden="true">verified</span>Verified Student \u00B7 ' + ui.esc(user.studentId) + '</span>'
      : '<span class="badge badge-warn"><span class="material-symbols-outlined icon-14 fill" aria-hidden="true">gpp_maybe</span>Student verification required</span>';
    var subMeta = isVer
      ? ui.esc(user.email) + ' \u00B7 ' + ui.esc(user.department) + (user.hall ? ' \u00B7 ' + ui.esc(user.hall) : '')
      : ui.esc(user.email) + ' \u00B7 Open Settings to verify before posting or claiming';
    profileBanner.innerHTML =
      '<div class="profile-banner-left">' +
        ui.avatarHtml(user, 'xl') +
        '<div>' +
          '<div class="row wrap gap-sm">' +
            '<h2 class="headline-md">' + ui.esc(user.name) + '</h2>' +
            verifyBadge +
          '</div>' +
          '<p class="mono-sm muted" style="margin-top:4px">' + subMeta + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="row wrap gap-sm">' +
        '<button type="button" class="btn ' + (isVer ? 'btn-secondary' : 'btn-primary') + '" data-action="open-settings"><span class="material-symbols-outlined icon-18" aria-hidden="true">' + (isVer ? 'settings' : 'verified_user') + '</span>' + (isVer ? 'Settings' : 'Verify student in Settings') + '</button>' +
        '<a class="btn ' + (isVer ? 'btn-primary' : 'btn-secondary') + '" href="report.html"><span class="material-symbols-outlined icon-18" aria-hidden="true">add</span>New report</a>' +
      '</div>';
  }

  function renderClaims(user) {
    var claims = D.getClaimsFor(user.email);
    if (!claims.length) {
      claimsList.innerHTML = emptyRow('inventory_2', 'No claims submitted yet', 'When you claim a found item or message an owner, it will appear here.', 'browse.html', 'Browse campus feed');
      return;
    }
    claimsList.innerHTML = claims.map(function (cl) {
      var item = D.getItem(cl.itemId);
      var kind = cl.type === 'lead' ? 'Location note sent' : 'Ownership answer';
      if (!item) {
        return '<article class="list-row"><div class="who"><div><p class="title-lg">Listing removed</p><p class="body-md muted">This item listing was removed by its poster.</p></div></div>' +
          '<div class="actions"><button type="button" class="btn btn-secondary btn-sm" data-cancel-claim="' + ui.esc(cl.id) + '">Remove</button></div></article>';
      }
      var actions = cl.status === 'Pending'
        ? '<button type="button" class="btn btn-secondary btn-sm" data-cancel-claim="' + ui.esc(cl.id) + '">Withdraw</button>'
        : '';
      var pickupNote = (cl.status === 'Approved' && cl.type !== 'lead')
        ? '<p class="body-sm" style="margin-top:6px;color:var(--success);display:flex;align-items:center;gap:5px"><span class="material-symbols-outlined icon-16" aria-hidden="true">sms</span><span>Approved for pickup at <strong>' + ui.esc(item.building || item.location) + '</strong> \u2014 bring your USTED Student ID.</span></p>'
        : '';
      return '<article class="list-row">' +
        '<div class="who">' + ui.miniMedia(item) +
          '<div><p class="title-lg">' + ui.esc(item.title) + '</p>' +
          '<p class="mono-sm muted">' + ui.esc(item.building) + ' \u00B7 ' + ui.esc(ui.relTime(cl.createdAt)) + '</p>' +
          '<p class="body-md muted" style="margin-top:4px">' + ui.esc(kind) + ': \u201C' + ui.esc(cl.answer) + '\u201D</p>' + pickupNote + '</div></div>' +
        '<div class="actions">' + claimStatusBadge(cl.status) + actions + '</div></article>';
    }).join('');
  }

  function renderReports(user) {
    var mine = D.getItems().filter(function (i) { return i.reporter === user.email; });
    if (!mine.length) {
      reportsList.innerHTML = emptyRow('add_location_alt', 'No reports posted yet', 'Publish a lost or found item report and manage incoming claims here.', 'report.html', 'Post a report');
      return;
    }
    var allClaims = D.getAllClaims();
    reportsList.innerHTML = mine.map(function (it) {
      var received = allClaims.filter(function (c) { return c.itemId === it.id; });
      var recvHtml = received.length
        ? '<div class="stack gap-xs" style="margin-top:10px">' + received.map(function (c) {
            var claimantUser = D.findUser(c.email);
            var hasSms = !!(claimantUser && claimantUser.phone && claimantUser.smsAlerts !== false);
            var approveLabel = hasSms ? 'Approve &amp; send pickup SMS' : 'Approve &amp; mark returned';
            var approveBtn = (c.status === 'Pending' && it.status !== 'Returned')
              ? ' <button type="button" class="btn-link small" data-approve="' + ui.esc(c.id) + '">' + approveLabel + '</button>'
              : '';
            return '<p class="body-sm muted"><strong style="color:var(--on-surface)">' + ui.esc(c.claimantName || c.email) + '</strong> (' + ui.esc(c.email) + '): \u201C' + ui.esc(c.answer) + '\u201D \u00B7 <span>' + ui.esc(c.status) + '</span>' + approveBtn + '</p>';
          }).join('') + '</div>'
        : '';
      var actions = (it.status !== 'Returned'
        ? '<button type="button" class="btn btn-secondary btn-sm" data-return="' + ui.esc(it.id) + '">Mark returned</button>' : '') +
        '<button type="button" class="btn btn-secondary btn-sm" data-delete="' + ui.esc(it.id) + '">Delete</button>';
      return '<article class="list-row">' +
        '<div class="who">' + ui.miniMedia(it) +
          '<div><p class="title-lg">' + ui.esc(it.title) + '</p>' +
          '<p class="mono-sm muted">' + ui.esc(it.building) + ' \u00B7 ' + ui.esc(ui.relTime(it.createdAt)) + '</p>' +
          '<p class="body-md muted" style="margin-top:4px">' + ui.esc(it.location) + '</p>' + recvHtml + '</div></div>' +
        '<div class="actions">' + ui.statusBadge(it.status) + actions + '</div></article>';
    }).join('');
  }

  function render() {
    var user = ui.auth.current();
    gate.hidden = !!user;
    content.hidden = !user;
    if (!user) return;
    renderProfile(user);
    renderClaims(user);
    renderReports(user);
  }

  content.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-approve]'))) {
      var claim = D.getAllClaims().filter(function (c) { return c.id === t.getAttribute('data-approve'); })[0];
      if (claim) {
        var approvedItem = D.getItem(claim.itemId);
        var claimant = D.findUser(claim.email);
        D.updateClaim(claim.id, { status: 'Approved' });
        D.updateItem(claim.itemId, { status: 'Returned' });
        ui.toast('Claim approved and item marked returned.', 'verified');
        if (claimant && claimant.phone && claimant.smsAlerts !== false && approvedItem && QF.sms && QF.sms.sendClaimApprovedAlert) {
          QF.sms.sendClaimApprovedAlert(claimant, approvedItem, claim.type).then(function (r) {
            if (r && r.ok) {
              var via = r.mode === 'live' ? 'Pickup SMS sent via mNotify' : 'Pickup SMS logged (Sandbox)';
              ui.toast(via + ' to ' + (claimant.name || claimant.email) + '.', 'sms');
            }
          });
        }
      }
    } else if ((t = e.target.closest('[data-cancel-claim]'))) {
      D.deleteClaim(t.getAttribute('data-cancel-claim'));
      ui.toast('Claim withdrawn.', 'delete');
    } else if ((t = e.target.closest('[data-return]'))) {
      D.updateItem(t.getAttribute('data-return'), { status: 'Returned' });
      ui.toast('Item marked as returned.', 'verified');
    } else if ((t = e.target.closest('[data-delete]'))) {
      if (window.confirm('Delete this report permanently?')) {
        D.deleteItem(t.getAttribute('data-delete'));
        ui.toast('Report deleted.', 'delete');
      }
    } else return;
    render();
  });

  render();
  document.addEventListener('qf:authchange', render);
});
