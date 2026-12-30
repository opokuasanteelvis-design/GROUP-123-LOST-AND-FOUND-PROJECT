/* QuadFind report page: lost / found form, free-text location, photo OR written description */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  var mode = 'lost';
  var mediaMode = 'photo'; // 'photo' | 'describe'
  var category = D.CATEGORIES[0];
  var photoData = null;

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    form: $('report-form'), card: $('form-card'), success: $('success-card'),
    title: $('item-title'), building: $('building'), locationList: $('campus-locations-list'),
    spot: $('spot'), deskField: $('desk-field'), pickupDesk: $('pickup-desk'),
    date: $('date'), time: $('time'),
    mediaTabs: $('media-choice-tabs'), tabPhoto: $('media-tab-photo'), tabDescribe: $('media-tab-describe'),
    photoWrap: $('photo-upload-wrap'), detailsField: $('details-field'),
    details: $('details'), question: $('question'), questionField: $('question-field'),
    photo: $('photo'), preview: $('photo-preview'), uploadLabel: $('upload-label'),
    alerts: $('alerts'), alertEmail: $('alert-email'), error: $('form-error'), notice: $('login-notice'),
    liveMatches: $('live-matches'), liveMatchesTitle: $('live-matches-title'),
    liveMatchesSub: $('live-matches-sub'), liveMatchesList: $('live-matches-list'),
    successShare: $('success-share'), successShareActions: $('success-share-actions'),
    successMatches: $('success-matches'), successMatchesTitle: $('success-matches-title'),
    successMatchesSub: $('success-matches-sub'), successMatchesList: $('success-matches-list')
  };

  /* ---------- live smart Lost <-> Found match suggestions ---------- */
  var liveMatchTimer = null;

  function updateLiveMatches() {
    if (!el.liveMatches || !el.liveMatchesList || !D.findMatches) return;
    var title = (el.title.value || '').trim();
    var bldg = (el.building.value || '').trim();
    var details = (el.details.value || '').trim();
    if (title.length < 3 && bldg.length < 3 && details.length < 5) {
      el.liveMatches.hidden = true;
      el.liveMatchesList.innerHTML = '';
      return;
    }
    var draft = {
      status: mode === 'found' ? 'Found' : 'Lost',
      title: title,
      category: category,
      building: bldg,
      location: el.spot.value ? (el.spot.value.trim() + ', ' + bldg) : bldg,
      details: details
    };
    var matches = D.findMatches(draft, { limit: 3 });
    if (!matches.length) {
      el.liveMatches.hidden = true;
      el.liveMatchesList.innerHTML = '';
      return;
    }
    var opposite = mode === 'found' ? 'lost alerts' : 'found items';
    el.liveMatchesTitle.textContent = matches.length === 1
      ? ('1 possible matching ' + (mode === 'found' ? 'lost alert' : 'found item') + ' already posted')
      : (matches.length + ' possible matching ' + opposite + ' already posted');
    el.liveMatchesSub.textContent = mode === 'found'
      ? 'Check if one of these students already reported losing this item.'
      : 'Someone may have already found your item — check these posts before submitting.';
    el.liveMatchesList.innerHTML = ui.renderMatchesHtml(matches);
    el.liveMatches.hidden = false;
  }

  function scheduleLiveMatches() {
    clearTimeout(liveMatchTimer);
    liveMatchTimer = setTimeout(updateLiveMatches, 220);
  }

  [el.title, el.building, el.spot, el.details].forEach(function (inp) {
    if (inp) inp.addEventListener('input', scheduleLiveMatches);
  });

  /* ---------- populate location suggestions & pickup desks ---------- */
  D.DESKS.forEach(function (d) {
    var opt = document.createElement('option');
    opt.value = d.name;
    el.locationList.appendChild(opt);

    var deskOpt = document.createElement('option');
    deskOpt.value = d.name + ' (' + d.hours + ')';
    deskOpt.textContent = d.name + ' \u2014 ' + d.hours;
    el.pickupDesk.appendChild(deskOpt);
  });

  function todayIso() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  el.date.value = todayIso();
  el.date.max = todayIso();

  function renderChips() {
    $('cat-chips').innerHTML = D.CATEGORIES.map(function (c) {
      return '<button type="button" class="chip" data-cat="' + ui.esc(c) + '" aria-pressed="' + (c === category) + '">' + ui.esc(c) + '</button>';
    }).join('');
  }
  $('cat-chips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    category = b.getAttribute('data-cat');
    Array.prototype.forEach.call($('cat-chips').querySelectorAll('.chip'), function (x) {
      x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
    });
    updateLiveMatches();
  });

  /* ---------- photo vs written description toggle ---------- */
  function setMediaMode(next, focusDetails) {
    mediaMode = next;
    var isDesc = mediaMode === 'describe';
    el.tabPhoto.setAttribute('aria-selected', isDesc ? 'false' : 'true');
    el.tabDescribe.setAttribute('aria-selected', isDesc ? 'true' : 'false');
    ui.syncTabGlider(el.mediaTabs, false);
    el.photoWrap.hidden = isDesc;
    el.detailsField.hidden = !isDesc;
    el.error.hidden = true;
    if (isDesc) {
      clearPhoto();
      if (focusDetails) el.details.focus();
    } else {
      el.details.value = '';
    }
  }
  el.tabPhoto.addEventListener('click', function () { setMediaMode('photo', false); });
  el.tabDescribe.addEventListener('click', function () { setMediaMode('describe', true); });

  /* ---------- lost / found mode ---------- */
  var copy = {
    lost: {
      title: 'Report a lost item',
      subtitle: 'Type where you lost it and attach a photo — or describe it in detail if you don\u2019t have a picture.',
      titleLabel: 'What did you lose?',
      locationLabel: 'Where was the item lost?',
      locationPlaceholder: 'Type location (e.g., Opoku Ware Hall, Lecture Room B2, Canteen...)',
      dateLabel: 'Date last seen',
      submit: 'Post lost item alert'
    },
    found: {
      title: 'Report a found item',
      subtitle: 'Type where you found it and select which pickup desk holds it so the owner can verify and collect it.',
      titleLabel: 'What did you find?',
      locationLabel: 'Where was the item found?',
      locationPlaceholder: 'Type location where you found it...',
      dateLabel: 'Date found',
      submit: 'Publish found item'
    }
  };

  var modeReady = false;
  function setMode(next) {
    var changed = modeReady && mode !== next;
    mode = next;
    var t = copy[mode];
    $('mode-lost').setAttribute('aria-selected', mode === 'lost' ? 'true' : 'false');
    $('mode-found').setAttribute('aria-selected', mode === 'found' ? 'true' : 'false');
    $('mode-lost').tabIndex = mode === 'lost' ? 0 : -1;
    $('mode-found').tabIndex = mode === 'found' ? 0 : -1;
    ui.syncTabGlider($('mode-lost').parentElement, !modeReady);
    $('page-title').textContent = t.title;
    $('page-subtitle').textContent = t.subtitle;
    $('title-label').textContent = t.titleLabel;
    $('location-label').textContent = t.locationLabel;
    el.building.placeholder = t.locationPlaceholder;
    $('date-label').textContent = t.dateLabel;
    $('submit-btn').textContent = t.submit;
    el.questionField.hidden = mode !== 'found';
    el.deskField.hidden = mode !== 'found';
    el.error.hidden = true;
    if (changed) {
      var head = $('page-title').parentElement;
      head.classList.remove('anim-panel');
      void head.offsetWidth;
      head.classList.add('anim-panel');
    }
    requestAnimationFrame(function () { ui.syncTabGlider(el.mediaTabs, true); });
    modeReady = true;
    updateLiveMatches();
  }
  ['mode-lost', 'mode-found'].forEach(function (id) {
    $(id).addEventListener('click', function () { setMode($(id).getAttribute('data-mode')); });
    $(id).addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var other = id === 'mode-lost' ? 'mode-found' : 'mode-lost';
        $(other).focus();
        setMode($(other).getAttribute('data-mode'));
      }
    });
  });

  /* ---------- account & student verification hints ---------- */
  var noticeText = $('login-notice-text');
  var noticeBtn = $('login-notice-btn');
  function syncAccount() {
    var user = ui.auth.current();
    var verified = ui.auth.isStudentVerified();
    el.alertEmail.textContent = user ? user.email : 'your personal email';
    if (!user) {
      el.notice.hidden = false;
      if (noticeText) noticeText.textContent = 'Log in and verify as a student in Settings before posting. You can fill in the form first.';
      if (noticeBtn) {
        noticeBtn.textContent = 'Log in';
        noticeBtn.setAttribute('data-action', 'open-auth');
        noticeBtn.setAttribute('data-mode', 'login');
      }
    } else if (!verified) {
      el.notice.hidden = false;
      if (noticeText) noticeText.textContent = 'Verify your student status in Settings before posting lost or found items.';
      if (noticeBtn) {
        noticeBtn.textContent = 'Verify in Settings';
        noticeBtn.setAttribute('data-action', 'open-settings');
        noticeBtn.removeAttribute('data-mode');
      }
    } else {
      el.notice.hidden = true;
    }
  }
  syncAccount();
  document.addEventListener('qf:authchange', syncAccount);

  /* ---------- photo: validate, resize, preview ---------- */
  function resizeImage(file, maxSide, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { cb(null); };
      img.src = reader.result;
    };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

  function clearPhoto() {
    photoData = null;
    el.photo.value = '';
    el.preview.hidden = true;
    el.preview.removeAttribute('src');
    el.uploadLabel.textContent = 'Click to attach a photo';
  }

  el.photo.addEventListener('change', function () {
    var file = el.photo.files && el.photo.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { showError('Please choose an image file (PNG or JPG).'); clearPhoto(); return; }
    if (file.size > 5 * 1024 * 1024) { showError('That photo is larger than 5 MB. Choose a smaller one.'); clearPhoto(); return; }
    el.error.hidden = true;
    resizeImage(file, 1200, function (data) {
      if (!data) { showError('We could not read that image. Try another one.'); clearPhoto(); return; }
      photoData = data;
      el.preview.src = data;
      el.preview.hidden = false;
      el.uploadLabel.textContent = 'Attached: ' + file.name + ' (click to change)';
    });
  });

  /* ---------- submit ---------- */
  function showError(text) {
    el.error.querySelector('span:last-child').textContent = text;
    el.error.hidden = false;
  }

  el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    el.error.hidden = true;

    var title = el.title.value.trim();
    var typedLocation = el.building.value.trim();
    var spot = el.spot.value.trim();
    var details = el.details.value.trim();
    if (!title) { showError('Enter the item name.'); el.title.focus(); return; }
    if (!typedLocation) { showError('Type the location where the item was ' + (mode === 'found' ? 'found.' : 'lost.')); el.building.focus(); return; }
    if (!el.date.value) { showError('Choose a date.'); el.date.focus(); return; }
    if (el.date.value > todayIso()) { showError('The date cannot be in the future.'); el.date.focus(); return; }
    if (mediaMode === 'photo' && !photoData) {
      showError('Attach a picture of the item, or choose \u201CNo picture \u2014 describe instead\u201D.');
      return;
    }
    if (mediaMode === 'describe' && !details) {
      showError('Please describe the item since no picture is attached.');
      el.details.focus();
      return;
    }

    var snapshot = {
      title: title,
      building: typedLocation,
      spot: spot,
      pickupDesk: mode === 'found' ? el.pickupDesk.value : '',
      details: mediaMode === 'describe' ? details : '',
      date: el.date.value,
      time: el.time.value,
      question: el.question.value.trim(),
      category: category,
      photo: mediaMode === 'describe' ? null : photoData,
      mode: mode
    };

    ui.requireVerifiedStudent(function () { save(snapshot); }, 'Verify as a student in Settings before posting a lost or found item.');
  });

  function save(s) {
    var user = ui.auth.current();
    var found = s.mode === 'found';
    var fullLocation = s.spot ? (s.spot + ', ' + s.building) : s.building;
    if (found && s.pickupDesk) {
      fullLocation += ' \u00B7 Pickup: ' + s.pickupDesk;
    }
    var res = QF.data.addItem({
      title: s.title,
      status: found ? 'Found' : 'Lost',
      category: s.category,
      building: s.building,
      location: fullLocation,
      details: s.details,
      question: found ? (s.question || 'What unique detail can you describe about this item?') : '',
      photo: s.photo,
      reporter: user.email,
      reporterName: user.name,
      dateSeen: s.date,
      timeOfDay: s.time
    });
    if (!res.ok) { showError('Browser storage is full. Remove an old report and try again.'); return; }
    if (res.photoDropped) ui.toast('Photo was too large to store, so the report was saved with your written description.', 'warning');

    $('success-id').textContent = '';
    $('success-title').textContent = found ? 'Found item published' : 'Lost item alert posted';
    $('success-summary').textContent = found
      ? '\u201C' + s.title + '\u201D (found at ' + s.building + ') is now live on the campus feed. Pickup desk: ' + s.pickupDesk + '.'
      : (el.alerts.checked
          ? 'Your alert for \u201C' + s.title + '\u201D near ' + s.building + ' is live. We\u2019ll email ' + user.email + ' when someone responds.'
          : '\u201C' + s.title + '\u201D (lost near ' + s.building + ') is now live on the campus feed.');

    if (el.successShare && el.successShareActions && res.item) {
      el.successShareActions.innerHTML = ui.shareBarHtml(res.item);
      el.successShare.hidden = false;
    }

    if (el.successMatches && el.successMatchesList && res.item && D.findMatches) {
      var postMatches = D.findMatches(res.item, { limit: 3 });
      if (postMatches.length) {
        el.successMatchesTitle.textContent = found
          ? 'Possible matching lost alerts (' + postMatches.length + ')'
          : 'Possible matching found items (' + postMatches.length + ')';
        el.successMatchesSub.textContent = found
          ? 'A student may have already reported losing this — view to notify them.'
          : 'Someone may have already turned this in — inspect to claim it.';
        el.successMatchesList.innerHTML = ui.renderMatchesHtml(postMatches);
        el.successMatches.hidden = false;
      } else {
        el.successMatches.hidden = true;
        el.successMatchesList.innerHTML = '';
      }
    }

    el.card.hidden = true;
    el.success.hidden = false;
    el.success.classList.remove('anim-pop');
    void el.success.offsetWidth;
    el.success.classList.add('anim-pop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $('post-another').addEventListener('click', function () {
    el.form.reset();
    el.date.value = todayIso();
    category = D.CATEGORIES[0];
    renderChips();
    clearPhoto();
    setMediaMode('photo', false);
    el.success.hidden = true;
    el.card.hidden = false;
    if (el.liveMatches) { el.liveMatches.hidden = true; el.liveMatchesList.innerHTML = ''; }
    if (el.successMatches) { el.successMatches.hidden = true; el.successMatchesList.innerHTML = ''; }
    if (el.successShare) { el.successShare.hidden = true; el.successShareActions.innerHTML = ''; }
    el.title.focus();
  });

  /* ---------- init ---------- */
  renderChips();
  setMediaMode('photo', false);
  setMode('lost');
  var wanted = new URLSearchParams(window.location.search).get('type');
  if (wanted === 'found') setMode('found');
});
