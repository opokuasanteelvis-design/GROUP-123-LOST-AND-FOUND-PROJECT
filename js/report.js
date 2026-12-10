/* QuadFind report page: lost / found form, photo upload, save to localStorage */
QF.onReady(function () {
  'use strict';
  var D = QF.data, ui = QF.ui;

  var mode = 'lost';
  var category = D.CATEGORIES[0];
  var photoData = null;

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    form: $('report-form'), card: $('form-card'), success: $('success-card'),
    title: $('item-title'), building: $('building'), spot: $('spot'), date: $('date'),
    time: $('time'), details: $('details'), question: $('question'), questionField: $('question-field'),
    photo: $('photo'), preview: $('photo-preview'), uploadLabel: $('upload-label'),
    alerts: $('alerts'), alertEmail: $('alert-email'), error: $('form-error'), notice: $('login-notice')
  };

  /* ---------- setup ---------- */
  D.BUILDINGS.forEach(function (b) {
    var o = document.createElement('option');
    o.value = b; o.textContent = b;
    el.building.appendChild(o);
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
  });

  /* ---------- lost / found mode ---------- */
  var copy = {
    lost: {
      title: 'Report a lost item',
      subtitle: 'Post an alert to the campus feed. We\u2019ll notify you the moment a matching item is turned in.',
      titleLabel: 'What did you lose?',
      dateLabel: 'Date last seen',
      submit: 'Post lost item alert',
      spotPlaceholder: 'e.g., 3rd floor east tables'
    },
    found: {
      title: 'Report a found item',
      subtitle: 'Log an item you spotted on campus so its owner can verify and pick it up.',
      titleLabel: 'What did you find?',
      dateLabel: 'Date found',
      submit: 'Publish found item',
      spotPlaceholder: 'e.g., Left on the 3rd floor east tables, or handed in at the desk'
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
    $('date-label').textContent = t.dateLabel;
    $('submit-btn').textContent = t.submit;
    el.spot.placeholder = t.spotPlaceholder;
    el.questionField.hidden = mode !== 'found';
    el.error.hidden = true;
    if (changed) {
      var head = $('page-title').parentElement;
      head.classList.remove('anim-panel');
      void head.offsetWidth;
      head.classList.add('anim-panel');
    }
    modeReady = true;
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

  /* ---------- account hints ---------- */
  function syncAccount() {
    var user = ui.auth.current();
    el.notice.hidden = !!user;
    el.alertEmail.textContent = user ? user.email : 'your campus email';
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
    var spot = el.spot.value.trim();
    var details = el.details.value.trim();
    if (!title) { showError('Enter the item name.'); el.title.focus(); return; }
    if (!spot) { showError('Tell us the floor, room, or spot.'); el.spot.focus(); return; }
    if (!el.date.value) { showError('Choose a date.'); el.date.focus(); return; }
    if (el.date.value > todayIso()) { showError('The date cannot be in the future.'); el.date.focus(); return; }
    if (!details) { showError('Add a few distinguishing details.'); el.details.focus(); return; }

    var snapshot = {
      title: title, spot: spot, details: details, building: el.building.value,
      date: el.date.value, time: el.time.value, question: el.question.value.trim(),
      category: category, photo: photoData, mode: mode
    };

    ui.requireAuth(function () { save(snapshot); }, 'login');
  });

  function save(s) {
    var user = ui.auth.current();
    var found = s.mode === 'found';
    var res = QF.data.addItem({
      title: s.title,
      status: found ? 'Found' : 'Lost',
      category: s.category,
      building: s.building,
      location: s.spot + ', ' + s.building + '.',
      details: s.details,
      question: found ? (s.question || 'What unique detail can you describe about this item?') : '',
      photo: s.photo,
      reporter: user.email,
      reporterName: user.name,
      dateSeen: s.date,
      timeOfDay: s.time
    });
    if (!res.ok) { showError('Browser storage is full. Remove an old report and try again.'); return; }
    if (res.photoDropped) ui.toast('Photo was too large to store, so the report was saved without it.', 'warning');

    $('success-id').textContent = res.item.id;
    $('success-title').textContent = found ? 'Found item published' : 'Alert posted to campus feed';
    $('success-summary').textContent = found
      ? '\u201C' + s.title + '\u201D is now live on the campus feed for ' + s.building + '.'
      : (el.alerts.checked
          ? 'We\u2019ll email ' + user.email + ' as soon as anyone logs \u201C' + s.title + '\u201D near ' + s.building + '.'
          : '\u201C' + s.title + '\u201D is now on the campus feed for ' + s.building + '.');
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
    el.success.hidden = true;
    el.card.hidden = false;
    el.title.focus();
  });

  /* ---------- init ---------- */
  renderChips();
  setMode('lost');
  var wanted = new URLSearchParams(window.location.search).get('type');
  if (wanted === 'found') setMode('found');
});
