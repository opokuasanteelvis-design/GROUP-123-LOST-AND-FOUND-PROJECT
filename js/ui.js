/* ==========================================================
   QuadFind shared UI: architectural dark-glass header/footer,
   2-step .edu Sign-Up with 6-digit OTP verification,
   profile picture upload/cropper, profile drawer, and toast.
   ========================================================== */
(function () {
  'use strict';

  var D = QF.data;
  var ui = {};

  /* ---------- helpers ---------- */
  ui.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  ui.relTime = function (ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    return Math.floor(h / 24) + 'd ago';
  };

  ui.statusBadge = function (status) {
    var cls = status === 'Found' ? 'badge-found' : status === 'Lost' ? 'badge-lost' : 'badge-returned';
    return '<span class="badge ' + cls + '">' + ui.esc(status) + '</span>';
  };

  ui.media = function (item, cls) {
    cls = cls || '';
    if (item.photo) {
      return '<button type="button" class="media-zoom-btn" data-action="open-image" data-item-id="' + ui.esc(item.id) + '" aria-label="View full image of ' + ui.esc(item.title) + '">' +
        '<img class="media ' + cls + '" src="' + ui.esc(item.photo) + '" alt="' + ui.esc(item.title) + '">' +
        '<span class="media-zoom-pill" aria-hidden="true"><span class="material-symbols-outlined icon-16">open_in_full</span><span>View photo</span></span>' +
      '</button>';
    }
    var icon = D.CATEGORY_ICONS[item.category] || 'category';
    if (item.details) {
      var fullDesc = String(item.details || '').trim();
      var isLong = cls.indexOf('tall') === -1 && fullDesc.length > 135;
      var shortDesc = isLong ? (fullDesc.slice(0, 132).trim() + '\u2026') : fullDesc;
      var moreBtn = isLong
        ? '<button type="button" class="read-more-btn" data-toggle-more="thumb" aria-expanded="false">Read more</button>'
        : '';
      return '<div class="media thumb desc-thumb ' + cls + '" data-cat="' + ui.esc(item.category) + '"' +
        (isLong ? (' data-full-text="' + ui.esc(fullDesc) + '" data-short-text="' + ui.esc(shortDesc) + '"') : '') +
        ' role="region" aria-label="' + ui.esc(item.title) + ' description">' +
        '<div class="desc-thumb-head"><span class="material-symbols-outlined icon-18" aria-hidden="true">' + icon + '</span><span>Written description</span></div>' +
        '<p class="desc-thumb-body">' + ui.esc(shortDesc) + '</p>' +
        moreBtn +
      '</div>';
    }
    return '<div class="media thumb ' + cls + '" data-cat="' + ui.esc(item.category) + '" role="img" aria-label="' + ui.esc(item.title) + '">' +
      '<span class="material-symbols-outlined" aria-hidden="true">' + icon + '</span></div>';
  };

  ui.miniMedia = function (item) {
    if (item.photo) {
      return '<button type="button" class="mini-zoom-btn" data-action="open-image" data-item-id="' + ui.esc(item.id) + '" title="View full photo" aria-label="View full image of ' + ui.esc(item.title) + '">' +
        '<img class="mini" src="' + ui.esc(item.photo) + '" alt="">' +
      '</button>';
    }
    var icon = D.CATEGORY_ICONS[item.category] || 'category';
    return '<span class="thumb mini" data-cat="' + ui.esc(item.category) + '" aria-hidden="true"><span class="material-symbols-outlined">' + icon + '</span></span>';
  };

  /* ---------- Expandable "Read More" text + Skeleton Shimmer + Phone Mask helpers ---------- */
  ui.expandableTextHtml = function (text, maxChars, cls) {
    var full = String(text || '').replace(/\s+/g, ' ').trim();
    if (!full) return '';
    var limit = maxChars || 115;
    var pCls = cls || 'item-details-note';
    if (full.length <= limit) {
      return '<div class="expandable-wrap"><p class="' + pCls + '">' + ui.esc(full) + '</p></div>';
    }
    var shortTxt = full.slice(0, limit - 1).trim() + '\u2026';
    return '<div class="expandable-wrap" data-full-text="' + ui.esc(full) + '" data-short-text="' + ui.esc(shortTxt) + '">' +
      '<p class="' + pCls + ' expandable-body">' + ui.esc(shortTxt) + '</p>' +
      '<button type="button" class="read-more-btn" data-toggle-more="inline" aria-expanded="false">Read more</button>' +
    '</div>';
  };

  ui.formatPhoneMask = function (raw) {
    var s = String(raw || '');
    var hasPlus = /^\s*(\(\+|\+)/.test(s);
    var digits = s.replace(/\D/g, '');
    if (!digits) return hasPlus ? '(+' : '';
    if (hasPlus || digits.slice(0, 3) === '233') {
      var cc = digits.slice(0, 3);
      var rest = digits.slice(3, 12);
      if (digits.length <= 3) return '(+' + cc;
      var out = '(+' + cc + ') ' + rest.slice(0, 2);
      if (rest.length > 2) out += ' ' + rest.slice(2, 5);
      if (rest.length > 5) out += ' ' + rest.slice(5, 9);
      return out;
    }
    var loc = digits.slice(0, 10);
    var res = loc.slice(0, 3);
    if (loc.length > 3) res += ' ' + loc.slice(3, 6);
    if (loc.length > 6) res += ' ' + loc.slice(6, 10);
    return res;
  };

  ui.wirePhoneMask = function (inputEl) {
    if (!inputEl || inputEl.dataset.qfMasked) return;
    inputEl.dataset.qfMasked = '1';
    inputEl.addEventListener('input', function (e) {
      var it = e && e.inputType ? String(e.inputType) : '';
      if (it.indexOf('deleteContent') === 0) return;
      var formatted = ui.formatPhoneMask(inputEl.value);
      if (formatted && formatted !== inputEl.value) {
        inputEl.value = formatted;
      }
    });
    inputEl.addEventListener('blur', function () {
      var digits = String(inputEl.value || '').replace(/\D/g, '');
      if (digits.length >= 9) inputEl.value = ui.formatPhoneMask(inputEl.value);
    });
  };

  ui.skeletonCardsHtml = function (count) {
    var n = count || 6;
    var cards = [];
    for (var i = 0; i < n; i++) {
      cards.push(
        '<article class="item-card skeleton-card" aria-hidden="true">' +
          '<div class="skel-media skel-shimmer"></div>' +
          '<div class="item-body stack gap-sm">' +
            '<div class="row between"><span class="skel-pill skel-shimmer"></span><span class="skel-line xs skel-shimmer"></span></div>' +
            '<div class="skel-line lg skel-shimmer"></div>' +
            '<div class="skel-line md skel-shimmer"></div>' +
          '</div>' +
          '<footer class="item-foot"><span class="skel-line xs skel-shimmer"></span><span class="skel-pill skel-shimmer"></span></footer>' +
        '</article>'
      );
    }
    return cards.join('');
  };

  ui.skeletonSpotlightHtml = function () {
    return '<article class="d-spot-card skeleton-card" aria-hidden="true">' +
      '<div class="skel-media spot skel-shimmer"></div>' +
      '<div class="stack gap-sm">' +
        '<div class="skel-line xs skel-shimmer"></div>' +
        '<div class="skel-line lg skel-shimmer"></div>' +
        '<div class="skel-line md skel-shimmer"></div>' +
        '<div class="row between" style="margin-top:6px"><span class="skel-line xs skel-shimmer"></span><span class="skel-pill skel-shimmer"></span></div>' +
      '</div>' +
    '</article>';
  };

  ui.skeletonMobileTilesHtml = function (count) {
    var n = count || 3;
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push(
        '<article class="m-tile skeleton-card" aria-hidden="true">' +
          '<div class="m-tile-top">' +
            '<div class="skel-media mtile skel-shimmer" style="margin-bottom:8px"></div>' +
            '<div class="skel-line lg skel-shimmer"></div>' +
            '<div class="skel-line sm skel-shimmer" style="margin-top:4px"></div>' +
          '</div>' +
          '<div class="skel-line skel-shimmer" style="height:30px;border-radius:8px"></div>' +
        '</article>'
      );
    }
    return out.join('');
  };

  /* ---------- One-click Share (Copy Link / WhatsApp / Web Share API) ---------- */
  ui.getItemUrl = function (itemId) {
    var encoded = encodeURIComponent(String(itemId || ''));
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
      var basePath = window.location.pathname.replace(/[^/]*$/, '');
      return window.location.origin + basePath + 'browse.html?item=' + encoded;
    }
    return 'https://quadfind.vercel.app/browse.html?item=' + encoded;
  };

  ui.buildShareText = function (item) {
    if (!item) return '';
    var tag = item.status === 'Lost' ? 'Lost Item' : (item.status === 'Found' ? 'Found Item' : 'Returned Item');
    var loc = item.location || item.building || 'Campus';
    return 'QuadFind Campus Alert [' + tag + ']: ' + item.title + ' — ' + loc + '. View or respond here: ' + ui.getItemUrl(item.id);
  };

  ui.getWhatsAppShareUrl = function (item) {
    return 'https://wa.me/?text=' + encodeURIComponent(ui.buildShareText(item));
  };

  function copyTextFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  ui.copyItemLink = function (itemId) {
    var url = ui.getItemUrl(itemId);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(function () {
        ui.toast('Item link copied to clipboard.', 'link');
      }).catch(function () {
        var ok = copyTextFallback(url);
        ui.toast(ok ? 'Item link copied to clipboard.' : 'Copy this link: ' + url, ok ? 'link' : 'info');
      });
    } else {
      var ok = copyTextFallback(url);
      ui.toast(ok ? 'Item link copied to clipboard.' : 'Copy this link: ' + url, ok ? 'link' : 'info');
    }
  };

  ui.shareItemNative = function (itemId) {
    var item = D.getItem(itemId);
    if (!item) { ui.copyItemLink(itemId); return; }
    var url = ui.getItemUrl(item.id);
    if (navigator.share && typeof navigator.share === 'function') {
      navigator.share({
        title: 'QuadFind: ' + item.title,
        text: 'QuadFind Campus Alert [' + item.status + ']: ' + item.title + ' — ' + (item.location || item.building),
        url: url
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        ui.copyItemLink(item.id);
      });
    } else {
      ui.copyItemLink(item.id);
    }
  };

  ui.shareBarHtml = function (item, opts) {
    if (!item || !item.id) return '';
    opts = opts || {};
    var waUrl = ui.getWhatsAppShareUrl(item);
    var compact = !!opts.compact;
    if (compact) {
      return '<div class="card-share-group">' +
        '<button type="button" class="share-icon-btn" data-action="copy-item-link" data-item-id="' + ui.esc(item.id) + '" title="Copy item link" aria-label="Copy link for ' + ui.esc(item.title) + '">' +
          '<span class="material-symbols-outlined icon-16" aria-hidden="true">link</span>' +
        '</button>' +
        '<a class="share-icon-btn share-icon-btn--wa" href="' + ui.esc(waUrl) + '" target="_blank" rel="noopener noreferrer" title="Share on WhatsApp" aria-label="Share ' + ui.esc(item.title) + ' on WhatsApp">' +
          '<span class="material-symbols-outlined icon-16" aria-hidden="true">share</span>' +
        '</a>' +
      '</div>';
    }
    var nativeBtn = (typeof navigator !== 'undefined' && typeof navigator.share === 'function')
      ? '<button type="button" class="btn btn-secondary btn-sm" data-action="native-share-item" data-item-id="' + ui.esc(item.id) + '"><span class="material-symbols-outlined icon-16" aria-hidden="true">ios_share</span><span>More</span></button>'
      : '';
    return '<div class="share-actions">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="copy-item-link" data-item-id="' + ui.esc(item.id) + '"><span class="material-symbols-outlined icon-16" aria-hidden="true">link</span><span>Copy link</span></button>' +
      '<a class="btn btn-whatsapp btn-sm" href="' + ui.esc(waUrl) + '" target="_blank" rel="noopener noreferrer"><span class="material-symbols-outlined icon-16" aria-hidden="true">chat</span><span>Share on WhatsApp</span></a>' +
      nativeBtn +
    '</div>';
  };

  /* ---------- Smart Lost <-> Found Match List Renderer ---------- */
  ui.renderMatchesHtml = function (matches, opts) {
    if (!matches || !matches.length) return '';
    opts = opts || {};
    var interactive = !!opts.drawerSwitch;
    return matches.map(function (m) {
      var it = m.item;
      var tierCls = m.score >= 65 ? 'is-strong' : (m.score >= 42 ? 'is-good' : 'is-possible');
      var reasonText = m.reasons && m.reasons.length ? m.reasons.slice(0, 2).join(' \u00B7 ') : it.category;
      var actionHtml = interactive
        ? '<button type="button" class="btn btn-secondary btn-sm" data-open-match="' + ui.esc(it.id) + '">Inspect</button>'
        : '<a class="btn btn-secondary btn-sm" href="browse.html?item=' + encodeURIComponent(it.id) + '">View</a>';
      return '<article class="match-row">' +
        '<div class="match-row-left">' +
          ui.miniMedia(it) +
          '<div class="match-row-meta">' +
            '<div class="match-row-head">' +
              '<span class="match-score-pill ' + tierCls + '">' + ui.esc(m.label) + '</span>' +
              ui.statusBadge(it.status) +
            '</div>' +
            '<h4 class="match-row-title">' + ui.esc(it.title) + '</h4>' +
            '<p class="match-row-sub">' + ui.esc(it.building || it.location) + ' \u00B7 ' + ui.esc(ui.relTime(it.createdAt)) + '</p>' +
            '<p class="match-row-reason">' + ui.esc(reasonText) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="match-row-action">' + actionHtml + '</div>' +
      '</article>';
    }).join('');
  };

  /* ---------- full-screen zoomable lightbox for item images ---------- */
  var lightboxEl = null, lightboxZoomed = false;

  function closeLightbox() {
    if (!lightboxEl || lightboxEl.hidden) return;
    lightboxEl.hidden = true;
    lightboxZoomed = false;
    var img = lightboxEl.querySelector('#qf-lb-img');
    if (img) {
      img.classList.remove('is-zoomed');
      img.removeAttribute('src');
    }
  }

  ui.openImage = function (src, title, meta) {
    if (!src) return;
    if (!lightboxEl) {
      lightboxEl = document.createElement('div');
      lightboxEl.className = 'lightbox-backdrop';
      lightboxEl.hidden = true;
      lightboxEl.innerHTML =
        '<div class="lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby="qf-lb-title">' +
          '<header class="lightbox-head">' +
            '<div class="lightbox-meta">' +
              '<h3 id="qf-lb-title" class="title-lg"></h3>' +
              '<p id="qf-lb-sub" class="mono-sm muted"></p>' +
            '</div>' +
            '<div class="row gap-xs">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="qf-lb-zoom"><span class="material-symbols-outlined icon-16" aria-hidden="true">zoom_in</span><span>Zoom</span></button>' +
              '<a class="btn btn-secondary btn-sm" id="qf-lb-download" download="quadfind-item.jpg"><span class="material-symbols-outlined icon-16" aria-hidden="true">download</span><span>Save</span></a>' +
              '<button type="button" class="btn-icon" id="qf-lb-close" aria-label="Close image preview"><span class="material-symbols-outlined icon-18" aria-hidden="true">close</span></button>' +
            '</div>' +
          '</header>' +
          '<div class="lightbox-stage" id="qf-lb-stage">' +
            '<img id="qf-lb-img" alt="">' +
          '</div>' +
        '</div>';
      document.body.appendChild(lightboxEl);

      var zoomBtn = lightboxEl.querySelector('#qf-lb-zoom');
      var imgEl = lightboxEl.querySelector('#qf-lb-img');
      function toggleZoom() {
        lightboxZoomed = !lightboxZoomed;
        imgEl.classList.toggle('is-zoomed', lightboxZoomed);
        zoomBtn.querySelector('.material-symbols-outlined').textContent = lightboxZoomed ? 'zoom_out' : 'zoom_in';
        zoomBtn.querySelector('span:last-child').textContent = lightboxZoomed ? 'Fit' : 'Zoom';
      }

      lightboxEl.querySelector('#qf-lb-close').addEventListener('click', closeLightbox);
      zoomBtn.addEventListener('click', toggleZoom);
      imgEl.addEventListener('click', toggleZoom);
      lightboxEl.addEventListener('click', function (e) {
        if (e.target === lightboxEl || e.target.id === 'qf-lb-stage') closeLightbox();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && lightboxEl && !lightboxEl.hidden) {
          e.stopPropagation();
          closeLightbox();
        }
      }, true);
    }

    lightboxZoomed = false;
    var img = lightboxEl.querySelector('#qf-lb-img');
    img.classList.remove('is-zoomed');
    img.src = src;
    img.alt = title || 'Item photo';
    lightboxEl.querySelector('#qf-lb-title').textContent = title || 'Item photo';
    var subEl = lightboxEl.querySelector('#qf-lb-sub');
    subEl.textContent = meta || '';
    subEl.hidden = !meta;
    var dl = lightboxEl.querySelector('#qf-lb-download');
    dl.href = src;
    dl.download = ((title || 'quadfind-item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quadfind-item') + '.jpg';
    var zBtn = lightboxEl.querySelector('#qf-lb-zoom');
    zBtn.querySelector('.material-symbols-outlined').textContent = 'zoom_in';
    zBtn.querySelector('span:last-child').textContent = 'Zoom';
    lightboxEl.hidden = false;
    lightboxEl.querySelector('#qf-lb-close').focus();
  };

  ui.initials = function (name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };

  ui.avatarHtml = function (user, sizeClass) {
    var sc = sizeClass ? ' ' + sizeClass : '';
    if (user && user.avatar) {
      return '<img class="avatar-img' + sc + '" src="' + ui.esc(user.avatar) + '" alt="' + ui.esc(user.name || 'Profile') + '">';
    }
    return '<span class="avatar' + sc + '" aria-hidden="true">' + ui.esc(ui.initials(user ? user.name : '')) + '</span>';
  };

  /* ---------- square center-crop for profile photos ---------- */
  ui.cropAvatar = function (file, cb) {
    if (!file) { cb({ ok: false, error: 'No image selected.' }); return; }
    if (!/^image\//.test(file.type)) { cb({ ok: false, error: 'Please select a PNG, JPG, or WebP image.' }); return; }
    if (file.size > 5 * 1024 * 1024) { cb({ ok: false, error: 'Profile image must be 5 MB or smaller.' }); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var side = Math.min(img.width, img.height);
        var sx = Math.round((img.width - side) / 2);
        var sy = Math.round((img.height - side) / 2);
        var canvas = document.createElement('canvas');
        canvas.width = 180;
        canvas.height = 180;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, side, side, 0, 0, 180, 180);
        cb({ ok: true, dataUrl: canvas.toDataURL('image/jpeg', 0.84) });
      };
      img.onerror = function () { cb({ ok: false, error: 'Could not decode that image file.' }); };
      img.src = reader.result;
    };
    reader.onerror = function () { cb({ ok: false, error: 'Could not read that image file.' }); };
    reader.readAsDataURL(file);
  };

  /* ---------- aspect-preserving resize for USTED Student ID card uploads ---------- */
  ui.resizeIdCard = function (file, cb) {
    if (!file) { cb({ ok: false, error: 'No USTED ID image selected.' }); return; }
    if (!/^image\//.test(file.type)) { cb({ ok: false, error: 'USTED ID must be a PNG, JPG, or WebP image.' }); return; }
    if (file.size > 5 * 1024 * 1024) { cb({ ok: false, error: 'USTED ID image must be 5 MB or smaller.' }); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxSide = 900;
        var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        cb({ ok: true, dataUrl: canvas.toDataURL('image/jpeg', 0.82) });
      };
      img.onerror = function () { cb({ ok: false, error: 'Could not read that USTED ID image.' }); };
      img.src = reader.result;
    };
    reader.onerror = function () { cb({ ok: false, error: 'Could not load that USTED ID image.' }); };
    reader.readAsDataURL(file);
  };

  /* ---------- live camera capture for profile photos ---------- */
  var camModal = null, camStream = null, camFacing = 'user', camCallback = null;

  function stopCamStream() {
    if (camStream) {
      camStream.getTracks().forEach(function (t) { t.stop(); });
      camStream = null;
    }
  }

  function fallbackCameraInput(cb) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.setAttribute('capture', 'user');
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (f) ui.cropAvatar(f, cb);
    });
    inp.click();
  }

  function startCamStream(videoEl, errEl) {
    stopCamStream();
    errEl.hidden = true;
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: camFacing, width: { ideal: 640 }, height: { ideal: 640 } },
      audio: false
    }).then(function (stream) {
      camStream = stream;
      videoEl.srcObject = stream;
      videoEl.classList.toggle('is-mirrored', camFacing === 'user');
      videoEl.play().catch(function () {});
    }).catch(function () {
      closeCamModal();
      fallbackCameraInput(camCallback);
    });
  }

  function closeCamModal() {
    stopCamStream();
    if (camModal) {
      var v = camModal.querySelector('#qf-cam-video');
      if (v) v.srcObject = null;
      camModal.hidden = true;
    }
  }

  ui.openCamera = function (cb) {
    camCallback = cb;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      fallbackCameraInput(cb);
      return;
    }
    if (!camModal) {
      camModal = document.createElement('div');
      camModal.className = 'camera-modal-backdrop';
      camModal.hidden = true;
      camModal.innerHTML =
        '<div class="camera-modal" role="dialog" aria-modal="true" aria-label="Take profile photo">' +
          '<div class="row between">' +
            '<span class="headline-md">Take profile photo</span>' +
            '<button type="button" class="btn-icon" id="qf-cam-close" aria-label="Close camera"><span class="material-symbols-outlined icon-18" aria-hidden="true">close</span></button>' +
          '</div>' +
          '<div class="camera-viewport">' +
            '<video id="qf-cam-video" autoplay playsinline muted></video>' +
          '</div>' +
          '<div class="form-error" id="qf-cam-err" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
          '<div class="row between gap-sm">' +
            '<button type="button" class="btn btn-secondary" id="qf-cam-flip"><span class="material-symbols-outlined icon-18" aria-hidden="true">cameraswitch</span>Flip</button>' +
            '<button type="button" class="btn btn-primary" id="qf-cam-snap"><span class="material-symbols-outlined icon-18" aria-hidden="true">photo_camera</span>Capture photo</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(camModal);

      camModal.querySelector('#qf-cam-close').addEventListener('click', closeCamModal);
      camModal.addEventListener('click', function (e) { if (e.target === camModal) closeCamModal(); });
      camModal.querySelector('#qf-cam-flip').addEventListener('click', function () {
        camFacing = camFacing === 'user' ? 'environment' : 'user';
        startCamStream(camModal.querySelector('#qf-cam-video'), camModal.querySelector('#qf-cam-err'));
      });
      camModal.querySelector('#qf-cam-snap').addEventListener('click', function () {
        var video = camModal.querySelector('#qf-cam-video');
        if (!video.videoWidth || !video.videoHeight) return;
        var side = Math.min(video.videoWidth, video.videoHeight);
        var sx = Math.round((video.videoWidth - side) / 2);
        var sy = Math.round((video.videoHeight - side) / 2);
        var canvas = document.createElement('canvas');
        canvas.width = 180;
        canvas.height = 180;
        var ctx = canvas.getContext('2d');
        if (camFacing === 'user') {
          ctx.translate(180, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, sx, sy, side, side, 0, 0, 180, 180);
        var dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        var done = camCallback;
        closeCamModal();
        if (done) done({ ok: true, dataUrl: dataUrl });
      });
    }
    camFacing = 'user';
    camModal.hidden = false;
    startCamStream(camModal.querySelector('#qf-cam-video'), camModal.querySelector('#qf-cam-err'));
  };

  /* ---------- toast ---------- */
  var toastEl = null, toastTimer = null;
  ui.toast = function (message, icon) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = '<span class="material-symbols-outlined icon-18 fill" aria-hidden="true">' + (icon || 'info') + '</span><span>' + ui.esc(message) + '</span>';
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3600);
  };

  /* ---------- sliding tab glider & scroll reveals ---------- */
  ui.syncTabGlider = function (tablist, instant) {
    if (!tablist) return;
    var active = tablist.querySelector('.tab[aria-selected="true"]');
    if (!active || !active.offsetWidth) return;
    var glider = tablist.querySelector(':scope > .tab-glider');
    if (!glider) {
      glider = document.createElement('span');
      glider.className = 'tab-glider no-anim';
      glider.setAttribute('aria-hidden', 'true');
      tablist.insertBefore(glider, tablist.firstChild);
      instant = true;
    }
    if (instant) glider.classList.add('no-anim');
    glider.style.width = active.offsetWidth + 'px';
    glider.style.height = active.offsetHeight + 'px';
    glider.style.transform = 'translate3d(' + active.offsetLeft + 'px,' + active.offsetTop + 'px,0)';
    glider.style.opacity = '1';
    tablist.classList.add('has-glider');
    if (instant) {
      requestAnimationFrame(function () { glider.classList.remove('no-anim'); });
    }
  };

  ui.refreshTabGliders = function (scope, instant) {
    var root = scope || document;
    Array.prototype.forEach.call(root.querySelectorAll('.tabs'), function (tl) {
      ui.syncTabGlider(tl, instant);
    });
  };

  window.addEventListener('resize', function () { ui.refreshTabGliders(document, true); });

  var revealObs = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            revealObs.unobserve(en.target);
          }
        });
      }, { threshold: 0.12 })
    : null;

  ui.observeReveals = function (scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('.reveal:not(.is-visible)'), function (el) {
      if (revealObs) revealObs.observe(el);
      else el.classList.add('is-visible');
    });
  };

  /* ---------- drawer controller ---------- */
  var openStack = [];
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function visibleFocusables(root) {
    return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (el) {
      return el.offsetParent !== null;
    });
  }

  ui.drawer = function (backdrop) {
    var panel = backdrop.querySelector('.drawer');
    var lastFocus = null, closeTimer = null;
    var api = {
      el: backdrop,
      isOpen: function () { return backdrop.classList.contains('is-open'); },
      open: function () {
        clearTimeout(closeTimer);
        if (!api.isOpen()) lastFocus = document.activeElement;
        backdrop.classList.add('is-open');
        backdrop.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(function () {
          ui.refreshTabGliders(panel, true);
          requestAnimationFrame(function () { backdrop.classList.add('is-visible'); });
        });
        document.body.style.overflow = 'hidden';
        if (openStack.indexOf(api) === -1) openStack.push(api);
        setTimeout(function () {
          var list = visibleFocusables(panel).filter(function (el) { return !el.classList.contains('btn-icon'); });
          var target = list[0] || visibleFocusables(panel)[0];
          if (target) target.focus();
        }, 80);
      },
      close: function () {
        backdrop.classList.remove('is-visible');
        openStack = openStack.filter(function (x) { return x !== api; });
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () {
          backdrop.classList.remove('is-open');
          backdrop.setAttribute('aria-hidden', 'true');
          if (!openStack.length) document.body.style.overflow = '';
          if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
        }, 320);
      }
    };
    backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) api.close(); });
    backdrop.setAttribute('aria-hidden', 'true');
    return api;
  };

  document.addEventListener('keydown', function (e) {
    if (authLoaderEl && !authLoaderEl.hidden) return;
    if (!openStack.length) return;
    var top = openStack[openStack.length - 1];
    if (e.key === 'Escape') { e.preventDefault(); top.close(); return; }
    if (e.key === 'Tab') {
      var items = visibleFocusables(top.el.querySelector('.drawer'));
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- auth + 6-digit OTP verification ---------- */
  var auth = {};
  auth.isValidEmail = function (email) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(email).trim()); };
  auth.isValidPhone = function (phone) {
    var raw = String(phone || '').trim();
    if (!raw || !/^[+(\d][\d\s().+-]{7,22}$/.test(raw)) return false;
    var digits = raw.replace(/\D/g, '');
    return digits.length >= 9 && digits.length <= 15;
  };
  auth.isEdu = auth.isValidEmail;
  auth.current = function () { return D.getSession(); };
  auth.isStudentVerified = function () {
    var u = auth.current();
    return !!(u && u.studentVerified && String(u.studentId || '').trim() && u.studentIdCard);
  };

  auth.validateSignUpDetails = function (name, email, phone) {
    if (!String(name || '').trim()) return { ok: false, error: 'Enter your full name.' };
    if (!auth.isValidEmail(email)) return { ok: false, error: 'Use a valid personal email address.' };
    if (phone !== undefined && !auth.isValidPhone(phone)) return { ok: false, error: 'Enter a valid phone number (e.g., 024 123 4567).' };
    if (D.findUser(email)) return { ok: false, error: 'An account with that email already exists. Log in instead.' };
    return { ok: true };
  };

  auth.validatePassword = function (password, confirmPassword) {
    var pw = String(password || '');
    if (pw.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
    if (!/[A-Z]/.test(pw)) return { ok: false, error: 'Password must contain at least one uppercase letter (A–Z).' };
    if (!/[a-z]/.test(pw)) return { ok: false, error: 'Password must contain at least one lowercase letter (a–z).' };
    if (!/[^A-Za-z0-9\s]/.test(pw)) return { ok: false, error: 'Password must contain at least one symbol (e.g. !@#$%).' };
    if (confirmPassword !== undefined && pw !== String(confirmPassword || '')) {
      return { ok: false, error: 'Passwords do not match. Please retype your password.' };
    }
    return { ok: true };
  };

  auth.validateSignUp = function (name, email, password, confirmPassword, phone) {
    var d = auth.validateSignUpDetails(name, email, phone);
    if (!d.ok) return d;
    return auth.validatePassword(password, confirmPassword);
  };

  auth.logIn = function (email, password) {
    if (!auth.isValidEmail(email)) return { ok: false, error: 'Use a valid personal email address.' };
    var user = D.findUser(email);
    if (!user) return { ok: false, error: 'No account found for that email. Open an account first.' };
    if (!D.checkPassword(user, password)) return { ok: false, error: 'Incorrect password. Try again.' };
    D.setSession(user);
    return { ok: true, user: user };
  };

  auth.logOut = function () {
    D.clearSession();
    if (profileDrawer && profileDrawer.isOpen()) profileDrawer.close();
    ui.renderHeader();
    ui.renderFooter();
    ui.toast('Signed out of QuadFind.', 'logout');
    document.dispatchEvent(new CustomEvent('qf:authchange'));
  };
  ui.auth = auth;

  ui.pending = null;
  ui.requireAuth = function (fn, mode) {
    if (auth.current()) { fn(); return; }
    ui.pending = fn;
    ui.openAuth(mode || 'login');
  };
  ui.requireVerifiedStudent = function (fn, promptMsg) {
    var reason = promptMsg || 'Verify your USTED Student ID in Settings → My Profile before posting or claiming items.';
    if (!auth.current()) {
      ui.pending = function () {
        if (auth.isStudentVerified()) fn();
      };
      ui.openAuth('login');
      return;
    }
    if (auth.isStudentVerified()) {
      fn();
      return;
    }
    ui.toast(reason, 'verified_user');
  };

  function generateOtpCode() {
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return String(100000 + (arr[0] % 900000));
    }
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  /* ---------- Auth Drawer (Sign up — NO image upload + 6-digit OTP + Password | Log in) ---------- */
  var authDrawer = null, authSetMode = null;
  var pendingOtp = null; // { name, email, code, expiresAt, otpVerified }
  var otpCountdownTimer = null;

  ui.wireAuthTabs = function (root) {
    var tablist = root.querySelector('.tabs');
    var tabs = root.querySelectorAll('[role="tab"][data-mode]');
    var forms = root.querySelectorAll('form[data-mode]');
    function setMode(mode, instant) {
      var otpView = root.querySelector('#otp-step-view');
      var pwView = root.querySelector('#password-step-view');
      var mainView = root.querySelector('#auth-main-view');
      if (otpView) otpView.hidden = true;
      if (pwView) pwView.hidden = true;
      if (mainView) mainView.hidden = false;
      clearInterval(otpCountdownTimer);
      Array.prototype.forEach.call(tabs, function (t) {
        var sel = t.getAttribute('data-mode') === mode;
        t.setAttribute('aria-selected', sel ? 'true' : 'false');
        t.tabIndex = sel ? 0 : -1;
      });
      Array.prototype.forEach.call(forms, function (f) { f.hidden = f.getAttribute('data-mode') !== mode; });
      ui.syncTabGlider(tablist, !!instant);
    }
    Array.prototype.forEach.call(tabs, function (t, i) {
      t.addEventListener('click', function () { setMode(t.getAttribute('data-mode'), false); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          n.focus(); setMode(n.getAttribute('data-mode'), false);
        }
      });
    });
    requestAnimationFrame(function () { ui.syncTabGlider(tablist, true); });
    return setMode;
  };

  /* ---------- 5-Second Post-Auth Loading Overlay (Desktop & Mobile) ---------- */
  var authLoaderEl = null;
  var authLoaderTimer = null;

  function showAuthLoader(title, subtitle, durationMs, onDone) {
    durationMs = durationMs || 1150;
    if (!authLoaderEl) {
      authLoaderEl = document.createElement('div');
      authLoaderEl.id = 'qf-auth-loader';
      authLoaderEl.className = 'auth-loader-overlay';
      authLoaderEl.setAttribute('role', 'status');
      authLoaderEl.setAttribute('aria-live', 'polite');
      authLoaderEl.hidden = true;
      authLoaderEl.innerHTML =
        '<div class="auth-loader-box">' +
          '<img src="assets/logo-mark.png?v=2" alt="" width="44" height="44" style="object-fit:contain">' +
          '<h3 class="headline-md auth-loader-title" id="qf-loader-title"></h3>' +
          '<p class="body-md muted auth-loader-sub" id="qf-loader-sub"></p>' +
          '<div class="auth-skel-card" aria-hidden="true">' +
            '<div class="auth-skel-head">' +
              '<span class="skel-avatar skel-shimmer"></span>' +
              '<div class="auth-skel-head-lines">' +
                '<span class="skel-line lg skel-shimmer"></span>' +
                '<span class="skel-line sm skel-shimmer"></span>' +
              '</div>' +
            '</div>' +
            '<div class="auth-skel-block skel-shimmer"></div>' +
            '<span class="skel-line md skel-shimmer"></span>' +
          '</div>' +
          '<div class="auth-loader-track" aria-hidden="true"><div class="auth-loader-bar" id="qf-loader-bar"></div></div>' +
        '</div>';
      document.body.appendChild(authLoaderEl);
    }

    var titleEl = authLoaderEl.querySelector('#qf-loader-title');
    var subEl = authLoaderEl.querySelector('#qf-loader-sub');
    var barEl = authLoaderEl.querySelector('#qf-loader-bar');
    titleEl.textContent = title || 'Loading QuadFind...';
    subEl.textContent = subtitle || 'Preparing your campus workspace...';

    barEl.style.transition = 'none';
    barEl.style.width = '0%';
    authLoaderEl.hidden = false;
    authLoaderEl.classList.remove('is-visible');

    requestAnimationFrame(function () {
      authLoaderEl.classList.add('is-visible');
      requestAnimationFrame(function () {
        barEl.style.transition = 'width ' + durationMs + 'ms linear';
        barEl.style.width = '100%';
      });
    });

    clearTimeout(authLoaderTimer);
    authLoaderTimer = setTimeout(function () {
      authLoaderEl.classList.remove('is-visible');
      setTimeout(function () {
        authLoaderEl.hidden = true;
        if (onDone) onDone();
      }, 260);
    }, durationMs);
  }

  function finishAuthSuccess(feedbackEl, msg, isSignup) {
    if (feedbackEl) feedbackEl.hidden = true;
    var loaderTitle = isSignup ? 'Creating your account...' : 'Signing you in...';
    var loaderSub = msg || 'Preparing your QuadFind campus workspace...';

    showAuthLoader(loaderTitle, loaderSub, 1150, function () {
      ui.renderHeader();
      ui.renderFooter();
      document.dispatchEvent(new CustomEvent('qf:authchange'));
      var fn = ui.pending; ui.pending = null;
      authDrawer.close();
      ui.toast(isSignup ? 'Account created! Welcome to QuadFind.' : 'Signed in to QuadFind.', 'check_circle');
      if (fn) {
        setTimeout(fn, 360);
      }
    });
  }

  function initAuthDrawer() {
    var wrap = document.createElement('div');
    wrap.id = 'auth-drawer-backdrop';
    wrap.className = 'drawer-backdrop';
    wrap.innerHTML =
      '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-heading">' +
        '<div>' +
          '<div class="row between" style="margin-bottom:20px">' +
            '<div class="row gap-sm"><span class="gold-dot" aria-hidden="true"></span><img class="brand-logo sm" src="assets/logo-mark.png?v=2" alt="" width="28" height="28"><h2 id="drawer-heading" class="headline-md">Student account</h2></div>' +
            '<button type="button" class="btn-icon" data-action="close-auth" aria-label="Close dialog"><span class="material-symbols-outlined icon-18" aria-hidden="true">close</span></button>' +
          '</div>' +

          '<div id="drawer-auth">' +
            '<div id="auth-main-view">' +
              '<div role="tablist" aria-label="Student authentication" class="tabs">' +
                '<button role="tab" type="button" class="tab" data-mode="signup" aria-selected="true">Open account</button>' +
                '<button role="tab" type="button" class="tab" data-mode="login" aria-selected="false" tabindex="-1">Log in</button>' +
              '</div>' +

              /* Sign Up Step 1: Name + Personal Email + Phone Number (no image during account creation) */
              '<form data-mode="signup" id="drawer-signup-form" class="auth-panel" novalidate>' +
                '<label class="field"><span class="label">Full name</span>' +
                  '<input class="input" name="name" type="text" required placeholder="Enter your full name" autocomplete="name"></label>' +

                '<label class="field"><span class="label">Personal email</span>' +
                  '<span class="input-icon"><span class="material-symbols-outlined" aria-hidden="true">mail</span>' +
                  '<input class="input" name="email" type="email" required placeholder="you@gmail.com" inputmode="email" autocomplete="email"></span>' +
                  '<span class="hint">We will verify your email with a 6-digit OTP first</span></label>' +

                '<label class="field"><span class="label">Phone number</span>' +
                  '<span class="input-icon"><span class="material-symbols-outlined" aria-hidden="true">call</span>' +
                  '<input class="input" name="phone" type="tel" required placeholder="024 ___ ____ or (+233) __ ___ ____" inputmode="tel" autocomplete="tel" maxlength="22"></span></label>' +

                '<div class="form-error" id="signup-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
                '<button class="btn btn-primary btn-lg btn-block" type="submit">Submit</button>' +
              '</form>' +

              /* Log In Form */
              '<form data-mode="login" id="drawer-login-form" class="auth-panel" hidden novalidate>' +
                '<label class="field"><span class="label">Personal email</span>' +
                  '<span class="input-icon"><span class="material-symbols-outlined" aria-hidden="true">mail</span>' +
                  '<input class="input" name="email" type="email" required placeholder="you@gmail.com" inputmode="email" autocomplete="email"></span></label>' +

                '<label class="field"><span class="row between"><span class="label">Password</span>' +
                  '<button class="btn-link small" type="button" data-action="forgot">Forgot password?</button></span>' +
                  '<input class="input" name="password" type="password" required placeholder="Enter your password" autocomplete="current-password"></label>' +

                '<div class="form-error" id="login-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
                '<button class="btn btn-primary btn-lg btn-block" id="login-submit-btn" type="submit">Log in to QuadFind</button>' +
              '</form>' +
            '</div>' +

            /* Sign Up Step 2: 6-Digit OTP Verification */
            '<div id="otp-step-view" class="otp-panel" hidden>' +
              '<button type="button" class="btn-link small" id="otp-back-btn"><span class="material-symbols-outlined icon-18" aria-hidden="true">arrow_back</span>Edit account details</button>' +
              '<div>' +
                '<h3 class="headline-md">Enter verification code</h3>' +
                '<p class="body-md muted" style="margin-top:4px">We sent a 6-digit one-time code to <span class="mono-sm text-gold" id="otp-target-email"></span>.</p>' +
              '</div>' +

              '<div class="otp-inbox-card" id="otp-sandbox-card" role="status" aria-live="polite">' +
                '<div class="row between gap-sm">' +
                  '<span class="row gap-xs"><span class="material-symbols-outlined icon-18 text-gold" aria-hidden="true">mark_email_unread</span><span class="label-sm">Sandbox Preview OTP</span></span>' +
                  '<button type="button" class="btn-link small" id="otp-autofill-btn">Auto-fill code</button>' +
                '</div>' +
                '<p class="body-md" style="margin-top:4px">Your verification code is <strong class="mono-lg text-gold" id="otp-demo-code">------</strong></p>' +
              '</div>' +
              '<div class="otp-inbox-card" id="otp-live-card" role="status" aria-live="polite" hidden>' +
                '<div class="row gap-xs"><span class="material-symbols-outlined icon-18 text-gold" aria-hidden="true">forward_to_inbox</span><span class="label-sm" id="otp-live-title">Email Sent</span></div>' +
                '<p class="body-md" id="otp-live-desc" style="margin-top:4px">Check your inbox (and Spam folder) for your 6-digit verification code.</p>' +
              '</div>' +

              '<form id="otp-verify-form" class="stack gap-md" novalidate>' +
                '<div class="otp-boxes" role="group" aria-label="6-digit verification code">' +
                  '<input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 1 of 6" autocomplete="one-time-code">' +
                  '<input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 2 of 6">' +
                  '<input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 3 of 6">' +
                  '<input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 4 of 6">' +
                  '<input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 5 of 6">' +
                  '<input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 6 of 6">' +
                '</div>' +

                '<div class="row between">' +
                  '<span class="mono-sm muted" id="otp-timer-label">Code valid for 05:00</span>' +
                  '<button type="button" class="btn-link small" id="otp-resend-btn">Resend code</button>' +
                '</div>' +

                '<div class="form-error" id="otp-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
                '<div class="otp-actions">' +
                  '<button type="button" class="btn btn-secondary btn-lg btn-block" id="otp-cancel-btn">Cancel</button>' +
                  '<button type="submit" class="btn btn-primary btn-lg btn-block">Verify</button>' +
                '</div>' +
              '</form>' +
            '</div>' +

            /* Sign Up Step 3: Create & Confirm Password (after OTP verified) */
            '<div id="password-step-view" class="otp-panel" hidden>' +
              '<div>' +
                '<span class="badge badge-verified" style="margin-bottom:8px"><span class="material-symbols-outlined icon-14 fill" aria-hidden="true">verified</span>Email OTP Verified</span>' +
                '<h3 class="headline-md">Create your password</h3>' +
                '<p class="body-md muted" style="margin-top:4px">Set a strong password for <span class="mono-sm text-gold" id="pw-target-email"></span>.</p>' +
              '</div>' +

              '<form id="password-create-form" class="stack gap-md" novalidate>' +
                '<label class="field"><span class="label">Password</span>' +
                  '<input class="input" name="password" type="password" required minlength="8" placeholder="Create a strong password" autocomplete="new-password"></label>' +

                '<label class="field"><span class="label">Confirm password</span>' +
                  '<input class="input" name="confirmPassword" type="password" required minlength="8" placeholder="Retype your password" autocomplete="new-password"></label>' +

                '<ul class="pw-rules" id="pw-rules-list" aria-live="polite">' +
                  '<li class="pw-rule" data-rule="len">At least 8 characters</li>' +
                  '<li class="pw-rule" data-rule="upper">Contains an uppercase letter (A–Z)</li>' +
                  '<li class="pw-rule" data-rule="lower">Contains a lowercase letter (a–z)</li>' +
                  '<li class="pw-rule" data-rule="symbol">Contains a symbol (!@#$%^&amp;*)</li>' +
                  '<li class="pw-rule" data-rule="match">Passwords match</li>' +
                '</ul>' +

                '<div class="form-error" id="password-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
                '<button type="submit" id="password-submit-btn" class="btn btn-primary btn-lg btn-block">Create account</button>' +
              '</form>' +
            '</div>' +

            '<div id="drawer-auth-feedback" class="feedback" role="status" hidden style="margin-top:16px"><span class="material-symbols-outlined fill" aria-hidden="true">verified</span><span></span></div>' +
          '</div>' +
        '</div>' +
        '<p class="drawer-foot">Every account is protected with <span class="mono-sm text-gold">6-digit</span> OTP email verification.</p>' +
      '</aside>';

    document.body.appendChild(wrap);
    authDrawer = ui.drawer(wrap);
    authSetMode = ui.wireAuthTabs(wrap.querySelector('#drawer-auth'));

    var signupErr = wrap.querySelector('#signup-error');

    /* Wire OTP boxes */
    var otpBoxes = Array.prototype.slice.call(wrap.querySelectorAll('.otp-box'));
    var otpErr = wrap.querySelector('#otp-error');

    function clearOtpBoxes() {
      otpBoxes.forEach(function (b) { b.value = ''; });
      otpErr.hidden = true;
    }
    function readOtpBoxes() {
      return otpBoxes.map(function (b) { return b.value.trim(); }).join('');
    }
    function fillOtpBoxes(codeStr) {
      var digits = String(codeStr || '').replace(/\D/g, '').slice(0, 6).split('');
      otpBoxes.forEach(function (b, idx) { b.value = digits[idx] || ''; });
      otpErr.hidden = true;
      var lastIdx = Math.min(5, Math.max(0, digits.length - 1));
      if (otpBoxes[lastIdx]) otpBoxes[lastIdx].focus();
    }

    otpBoxes.forEach(function (box, idx) {
      box.addEventListener('input', function () {
        otpErr.hidden = true;
        var v = box.value.replace(/\D/g, '');
        if (v.length > 1) {
          fillOtpBoxes(v);
          return;
        }
        box.value = v;
        if (v && idx < 5) otpBoxes[idx + 1].focus();
      });
      box.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          otpBoxes[idx - 1].value = '';
          otpBoxes[idx - 1].focus();
        } else if (e.key === 'ArrowLeft' && idx > 0) {
          otpBoxes[idx - 1].focus();
        } else if (e.key === 'ArrowRight' && idx < 5) {
          otpBoxes[idx + 1].focus();
        }
      });
      box.addEventListener('paste', function (e) {
        var pasted = (e.clipboardData || window.clipboardData).getData('text');
        if (pasted && /\d/.test(pasted)) {
          e.preventDefault();
          fillOtpBoxes(pasted);
        }
      });
    });

    function startOtpCountdown() {
      clearInterval(otpCountdownTimer);
      var timerEl = wrap.querySelector('#otp-timer-label');
      function tick() {
        if (!pendingOtp) return;
        var rem = Math.max(0, Math.ceil((pendingOtp.expiresAt - Date.now()) / 1000));
        var mm = String(Math.floor(rem / 60)).padStart(2, '0');
        var ss = String(rem % 60).padStart(2, '0');
        timerEl.textContent = rem > 0 ? ('Code valid for ' + mm + ':' + ss) : 'Code expired — click Resend code';
      }
      tick();
      otpCountdownTimer = setInterval(tick, 1000);
    }

    function issueOtp() {
      pendingOtp.code = generateOtpCode();
      pendingOtp.expiresAt = Date.now() + 5 * 60 * 1000;
      wrap.querySelector('#otp-target-email').textContent = pendingOtp.email;
      var liveEmail = !!(QF.email && QF.email.isConfigured && QF.email.isConfigured());
      var sandboxCard = wrap.querySelector('#otp-sandbox-card');
      var liveCard = wrap.querySelector('#otp-live-card');
      var liveTitle = wrap.querySelector('#otp-live-title');
      var liveDesc = wrap.querySelector('#otp-live-desc');
      sandboxCard.hidden = liveEmail;
      liveCard.hidden = !liveEmail;
      if (liveEmail && liveTitle && liveDesc) {
        liveTitle.textContent = 'Sending Email…';
        liveDesc.textContent = 'Dispatching your 6-digit verification code to your inbox…';
      }
      wrap.querySelector('#otp-demo-code').textContent = liveEmail ? '••••••' : pendingOtp.code;
      clearOtpBoxes();
      startOtpCountdown();
      if (QF.email && QF.email.sendOtpEmail) {
        QF.email.sendOtpEmail(pendingOtp.email, pendingOtp.name, pendingOtp.code).then(function (r) {
          var isLive = !!(r && r.mode === 'live');
          sandboxCard.hidden = isLive;
          liveCard.hidden = !isLive;
          wrap.querySelector('#otp-demo-code').textContent = isLive ? '••••••' : (pendingOtp ? pendingOtp.code : '------');
          if (isLive && !r.ok) {
            if (liveTitle && liveDesc) {
              liveTitle.textContent = 'Delivery Error';
              liveDesc.textContent = 'We could not send the verification email. Check the error below and click Resend code.';
            }
            otpErr.querySelector('span:last-child').textContent = r.error || 'Could not send verification email. Check your EmailJS settings in js/config.js.';
            otpErr.hidden = false;
            return;
          }
          if (isLive && liveTitle && liveDesc) {
            liveTitle.textContent = 'Email Sent';
            liveDesc.textContent = 'Check your inbox (and Spam folder) for your 6-digit verification code.';
          }
          var via = (isLive && r.ok) ? 'to your inbox' : '(Sandbox Preview)';
          ui.toast('OTP code sent to ' + (pendingOtp ? pendingOtp.email : '') + ' ' + via, 'mark_email_read');
        });
      } else {
        ui.toast('OTP code ' + pendingOtp.code + ' sent to ' + pendingOtp.email, 'mark_email_read');
      }
      setTimeout(function () { if (otpBoxes[0]) otpBoxes[0].focus(); }, 60);
    }

    /* Step 1 Submit -> Move to OTP Step 2 (before creating password) */
    var signupForm = wrap.querySelector('#drawer-signup-form');
    signupForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = signupForm.elements.name.value;
      var email = signupForm.elements.email.value;
      var phone = signupForm.elements.phone.value;
      var check = auth.validateSignUpDetails(name, email, phone);
      if (!check.ok) {
        signupErr.querySelector('span:last-child').textContent = check.error;
        signupErr.hidden = false;
        return;
      }
      signupErr.hidden = true;
      pendingOtp = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        code: '',
        expiresAt: 0,
        otpVerified: false
      };
      wrap.querySelector('#auth-main-view').hidden = true;
      wrap.querySelector('#password-step-view').hidden = true;
      wrap.querySelector('#otp-step-view').hidden = false;
      issueOtp();
    });
    signupForm.addEventListener('input', function () { signupErr.hidden = true; });

    wrap.querySelector('#otp-back-btn').addEventListener('click', function () {
      clearInterval(otpCountdownTimer);
      wrap.querySelector('#otp-step-view').hidden = true;
      wrap.querySelector('#auth-main-view').hidden = false;
      requestAnimationFrame(function () { ui.refreshTabGliders(wrap, true); });
    });

    wrap.querySelector('#otp-resend-btn').addEventListener('click', function () {
      if (!pendingOtp) return;
      issueOtp();
    });

    wrap.querySelector('#otp-autofill-btn').addEventListener('click', function () {
      if (!pendingOtp) return;
      fillOtpBoxes(pendingOtp.code);
    });

    /* Step 2 OTP Verify Submit */
    wrap.querySelector('#otp-verify-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!pendingOtp) return;
      var entered = readOtpBoxes();
      if (entered.length < 6) {
        otpErr.querySelector('span:last-child').textContent = 'Enter all 6 digits of your verification code.';
        otpErr.hidden = false;
        return;
      }
      if (Date.now() > pendingOtp.expiresAt) {
        otpErr.querySelector('span:last-child').textContent = 'That OTP code expired. Click Resend code for a fresh one.';
        otpErr.hidden = false;
        return;
      }
      if (entered !== pendingOtp.code) {
        otpErr.querySelector('span:last-child').textContent = 'Invalid OTP code. Check the 6-digit code and try again.';
        otpErr.hidden = false;
        return;
      }
      otpErr.hidden = true;
      clearInterval(otpCountdownTimer);
      pendingOtp.otpVerified = true;
      wrap.querySelector('#otp-step-view').hidden = true;
      wrap.querySelector('#pw-target-email').textContent = pendingOtp.email;
      var pwForm = wrap.querySelector('#password-create-form');
      var pwErr = wrap.querySelector('#password-error');
      var pwBtn = wrap.querySelector('#password-submit-btn');
      pwForm.reset();
      pwErr.hidden = true;
      pwBtn.disabled = false;
      pwBtn.classList.remove('btn-success-loading');
      pwBtn.textContent = 'Create account';
      Array.prototype.forEach.call(wrap.querySelectorAll('#pw-rules-list .pw-rule'), function (li) { li.classList.remove('met'); });
      wrap.querySelector('#password-step-view').hidden = false;
      setTimeout(function () { if (pwForm.elements.password) pwForm.elements.password.focus(); }, 60);
    });

    /* Step 3 Create & Confirm Password */
    var pwForm = wrap.querySelector('#password-create-form');
    var pwErr = wrap.querySelector('#password-error');
    var pwBtn = wrap.querySelector('#password-submit-btn');

    function updatePwRulesUI() {
      var pw = pwForm.elements.password.value || '';
      var cpw = pwForm.elements.confirmPassword.value || '';
      var states = {
        len: pw.length >= 8,
        upper: /[A-Z]/.test(pw),
        lower: /[a-z]/.test(pw),
        symbol: /[^A-Za-z0-9\s]/.test(pw),
        match: pw.length > 0 && pw === cpw
      };
      Object.keys(states).forEach(function (k) {
        var el = wrap.querySelector('#pw-rules-list .pw-rule[data-rule="' + k + '"]');
        if (el) el.classList.toggle('met', states[k]);
      });
    }

    pwForm.addEventListener('input', function () {
      pwErr.hidden = true;
      updatePwRulesUI();
    });

    pwForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!pendingOtp || !pendingOtp.otpVerified) return;
      var pw = pwForm.elements.password.value;
      var cpw = pwForm.elements.confirmPassword.value;
      var check = auth.validatePassword(pw, cpw);
      if (!check.ok) {
        pwErr.querySelector('span:last-child').textContent = check.error;
        pwErr.hidden = false;
        return;
      }
      pwErr.hidden = true;
      pwBtn.disabled = true;
      pwBtn.classList.add('btn-success-loading');
      pwBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span>Creating account...';

      var created = D.addUser(pendingOtp.name, pendingOtp.email, pw, null, pendingOtp.phone);
      D.setSession(created);
      pendingOtp = null;
      signupForm.reset();
      pwForm.reset();
      wrap.querySelector('#password-step-view').hidden = true;
      wrap.querySelector('#auth-main-view').hidden = false;
      finishAuthSuccess(wrap.querySelector('#drawer-auth-feedback'), 'Setting up your QuadFind profile and campus feed...', true);
      setTimeout(function () {
        pwBtn.disabled = false;
        pwBtn.classList.remove('btn-success-loading');
        pwBtn.textContent = 'Create account';
      }, 5200);
    });

    /* Log In Submit */
    var loginForm = wrap.querySelector('#drawer-login-form');
    var loginErr = wrap.querySelector('#login-error');
    var loginBtn = wrap.querySelector('#login-submit-btn');
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var res = auth.logIn(loginForm.elements.email.value, loginForm.elements.password.value);
      if (!res.ok) {
        loginErr.querySelector('span:last-child').textContent = res.error;
        loginErr.hidden = false;
        return;
      }
      loginErr.hidden = true;
      if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.classList.add('btn-success-loading');
        loginBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span>Signing in...';
      }
      loginForm.reset();
      finishAuthSuccess(wrap.querySelector('#drawer-auth-feedback'), 'Welcome back! Loading your campus feed...', false);
      setTimeout(function () {
        if (loginBtn) {
          loginBtn.disabled = false;
          loginBtn.classList.remove('btn-success-loading');
          loginBtn.textContent = 'Log in to QuadFind';
        }
      }, 5200);
    });
    loginForm.addEventListener('input', function () { loginErr.hidden = true; });
  }

  ui.openAuth = function (mode) {
    authSetMode(mode || 'signup');
    authDrawer.open();
  };
  ui.closeAuth = function () { authDrawer.close(); };

  /* ---------- Settings Drawer (USTED Student Verification + Profile & Photo) ---------- */
  var profileDrawer = null;
  var profileAvatarDraft = null;
  var verifyIdCardDraft = null;

  function syncProfileDrawerFields(opts) {
    if (!profileDrawer) return;
    var user = auth.current();
    if (!user) return;
    opts = opts || {};
    var root = profileDrawer.el;
    profileAvatarDraft = user.avatar || null;
    verifyIdCardDraft = user.studentIdCard || null;

    var isVer = auth.isStudentVerified();
    var banner = root.querySelector('#settings-verify-banner');
    var bannerIcon = root.querySelector('#settings-verify-icon');
    var bannerText = root.querySelector('#settings-verify-banner-text');
    banner.classList.toggle('is-verified', isVer);
    bannerIcon.textContent = isVer ? 'verified' : 'gpp_maybe';
    if (isVer) {
      bannerText.textContent = 'USTED student verified (ID: ' + user.studentId + ' · ' + user.department + '). You can post lost/found items and submit claims.';
    } else {
      bannerText.textContent = opts.prompt || 'Not yet verified. Upload your USTED Student ID card and complete the form below before posting or claiming items.';
    }

    root.querySelector('#verify-student-id').value = user.studentId || '';
    root.querySelector('#verify-department').value = user.department || '';
    root.querySelector('#verify-hall').value = user.hall || '';
    root.querySelector('#verify-pledge').checked = isVer;

    var idPrev = root.querySelector('#verify-id-preview');
    var idLabel = root.querySelector('#verify-id-label');
    var idClear = root.querySelector('#verify-id-clear');
    var idInput = root.querySelector('#verify-id-card-input');
    if (idInput) idInput.value = '';
    if (verifyIdCardDraft) {
      idPrev.src = verifyIdCardDraft;
      idPrev.hidden = false;
      idLabel.textContent = 'USTED ID card uploaded (click to replace)';
      idClear.hidden = false;
    } else {
      idPrev.hidden = true;
      idPrev.removeAttribute('src');
      idLabel.textContent = 'Upload photo of your USTED Student ID card';
      idClear.hidden = true;
    }

    root.querySelector('#verify-submit-btn').textContent = isVer ? 'Update USTED verification' : 'Verify with USTED ID';
    root.querySelector('#verify-error').hidden = true;

    root.querySelector('#prof-avatar-slot').innerHTML = ui.avatarHtml(user, 'lg');
    root.querySelector('#prof-remove-photo').hidden = !user.avatar;
    root.querySelector('#prof-name-input').value = user.name || '';
    var profPhone = root.querySelector('#prof-phone-input');
    if (profPhone) profPhone.value = user.phone || '';
    root.querySelector('#prof-email-display').textContent = user.email || '';
    root.querySelector('#prof-error').hidden = true;
    var badgeEl = root.querySelector('#settings-profile-status');
    if (badgeEl) {
      badgeEl.className = 'badge ' + (isVer ? 'badge-verified' : 'badge-warn');
      badgeEl.textContent = isVer ? 'Verified' : 'Unverified';
    }

    var smsToggle = root.querySelector('#prof-sms-alerts-toggle');
    if (smsToggle) smsToggle.checked = user.smsAlerts !== false;
    var smsErr = root.querySelector('#prof-sms-error');
    if (smsErr) smsErr.hidden = true;
    refreshSmsDrawerStatus(root);
  }

  function refreshSmsDrawerStatus(root) {
    if (!root) return;
    var modeBadge = root.querySelector('#settings-sms-mode-badge');
    var logBox = root.querySelector('#settings-sms-last-log');
    var smsApi = window.QF && window.QF.sms;
    if (smsApi && smsApi.probeServer && modeBadge) {
      smsApi.probeServer().then(function (live) {
        modeBadge.className = 'badge ' + (live ? 'badge-verified' : 'badge-pending');
        modeBadge.textContent = live ? 'mNotify Live' : 'Sandbox Preview';
      });
    }
    if (smsApi && smsApi.getRecentLog && logBox) {
      var logs = smsApi.getRecentLog();
      if (!logs.length) {
        logBox.hidden = true;
        logBox.innerHTML = '';
      } else {
        var latest = logs[0];
        var tag = latest.mode === 'live' ? 'Delivered via mNotify' : 'Sandbox Preview';
        logBox.hidden = false;
        logBox.innerHTML =
          '<div class="row between gap-xs">' +
            '<span class="mono-sm text-gold">' + ui.esc(tag) + ' \u00B7 ' + ui.esc(latest.to || '') + '</span>' +
            '<span class="mono-sm muted">' + ui.esc(ui.relTime(latest.createdAt)) + '</span>' +
          '</div>' +
          '<p class="body-sm" style="margin-top:4px">' + ui.esc(latest.message || '') + '</p>';
      }
    }
  }

  function initProfileDrawer() {
    var wrap = document.createElement('div');
    wrap.id = 'profile-drawer-backdrop';
    wrap.className = 'drawer-backdrop';
    wrap.innerHTML =
      '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="prof-heading">' +
        '<div>' +
          '<div class="row between" style="margin-bottom:16px">' +
            '<div class="row gap-sm"><span class="material-symbols-outlined icon-22 text-primary" aria-hidden="true">settings</span><h2 id="prof-heading" class="headline-md">Settings</h2></div>' +
            '<button type="button" class="btn-icon" data-action="close-profile" aria-label="Close settings"><span class="material-symbols-outlined icon-18" aria-hidden="true">close</span></button>' +
          '</div>' +

          /* My Profile (contains Profile & Photo + USTED Student Verification nested under My Profile) */
          '<section class="settings-section settings-profile-group" aria-labelledby="settings-profile-title">' +
            '<div class="row between gap-sm">' +
              '<div class="row gap-sm">' +
                '<span class="material-symbols-outlined icon-20 text-primary" aria-hidden="true">account_circle</span>' +
                '<div>' +
                  '<h3 id="settings-profile-title" class="title-lg">My Profile</h3>' +
                  '<p class="mono-sm muted" id="prof-email-display" style="margin-top:1px"></p>' +
                '</div>' +
              '</div>' +
              '<span class="badge badge-warn" id="settings-profile-status">Unverified</span>' +
            '</div>' +

            '<div class="settings-avatar-row">' +
              '<div id="prof-avatar-slot"></div>' +
              '<div class="row wrap gap-xs">' +
                '<label for="prof-photo-input" class="btn btn-secondary btn-sm" style="cursor:pointer">' +
                  '<span class="material-symbols-outlined icon-16" aria-hidden="true">upload</span>Upload photo' +
                  '<input id="prof-photo-input" type="file" accept="image/*" class="sr-only">' +
                '</label>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="prof-open-camera">' +
                  '<span class="material-symbols-outlined icon-16" aria-hidden="true">photo_camera</span>Camera' +
                '</button>' +
                '<button type="button" class="btn-link small" id="prof-remove-photo" hidden>Remove</button>' +
              '</div>' +
            '</div>' +

            '<form id="prof-save-form" class="stack gap-md" novalidate>' +
              '<label class="field">' +
                '<span class="label">Display name</span>' +
                '<input class="input" id="prof-name-input" type="text" required maxlength="60" placeholder="Your full name">' +
              '</label>' +
              '<label class="field">' +
                '<span class="label">Phone number</span>' +
                '<input class="input" id="prof-phone-input" type="tel" maxlength="22" placeholder="024 ___ ____ or (+233) __ ___ ____" inputmode="tel" autocomplete="tel">' +
              '</label>' +
              '<div class="form-error" id="prof-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
              '<button type="submit" class="btn btn-secondary btn-block">Save profile changes</button>' +
            '</form>' +

            /* Nested under My Profile: mNotify Claim & Pickup SMS Notifications */
            '<div class="settings-subsection" id="settings-sms-subsection" aria-labelledby="settings-sms-title">' +
              '<div class="row between gap-sm">' +
                '<div class="row gap-xs">' +
                  '<span class="material-symbols-outlined icon-18 text-primary" aria-hidden="true">sms</span>' +
                  '<h4 id="settings-sms-title" class="title-lg">Claim &amp; Pickup SMS Alerts</h4>' +
                '</div>' +
                '<span class="badge badge-pending" id="settings-sms-mode-badge">Checking\u2026</span>' +
              '</div>' +
              '<p class="body-sm muted">Sends an mNotify text message when someone claims your posted item or when your claim is approved for campus desk pickup.</p>' +
              '<label class="check-row">' +
                '<input type="checkbox" id="prof-sms-alerts-toggle" checked>' +
                '<span class="body-sm">Receive SMS notifications on my saved phone number</span>' +
              '</label>' +
              '<div class="row wrap gap-sm">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="prof-send-test-sms">' +
                  '<span class="material-symbols-outlined icon-16" aria-hidden="true">send_to_mobile</span>Send test SMS' +
                '</button>' +
              '</div>' +
              '<div class="form-error" id="prof-sms-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
              '<div class="otp-inbox-card" id="settings-sms-last-log" role="status" aria-live="polite" hidden></div>' +
            '</div>' +

            /* Nested under My Profile: USTED Student Verification */
            '<div class="settings-subsection" id="settings-verify-subsection" aria-labelledby="settings-verify-title">' +
              '<div>' +
                '<h4 id="settings-verify-title" class="title-lg">USTED Student Verification</h4>' +
                '<p class="body-sm muted" style="margin-top:2px">Upload your USTED Student ID card (required) before posting or claiming items.</p>' +
              '</div>' +
              '<div class="settings-banner" id="settings-verify-banner" role="status">' +
                '<span class="material-symbols-outlined icon-18 fill" id="settings-verify-icon" aria-hidden="true">gpp_maybe</span>' +
                '<span id="settings-verify-banner-text"></span>' +
              '</div>' +
              '<form id="settings-verify-form" class="stack gap-md" novalidate>' +
                '<div class="field">' +
                  '<span class="label">USTED Student ID card <strong style="color:var(--error)">*</strong></span>' +
                  '<label for="verify-id-card-input" class="upload id-upload-box">' +
                    '<img id="verify-id-preview" class="preview id-card-preview" alt="Uploaded USTED Student ID preview" hidden>' +
                    '<span class="material-symbols-outlined icon-28 text-primary" aria-hidden="true">badge</span>' +
                    '<span class="label-lg" id="verify-id-label">Upload photo of your USTED Student ID card</span>' +
                    '<span class="body-sm muted">Required · PNG or JPG up to 5 MB</span>' +
                    '<input id="verify-id-card-input" type="file" accept="image/*" class="sr-only">' +
                  '</label>' +
                  '<div class="row between gap-xs">' +
                    '<span class="hint">Verification will fail without a USTED ID card image.</span>' +
                    '<button type="button" id="verify-id-clear" class="btn-link small" hidden>Remove ID</button>' +
                  '</div>' +
                '</div>' +
                '<label class="field">' +
                  '<span class="label">USTED Student ID number</span>' +
                  '<input class="input" id="verify-student-id" type="text" required maxlength="32" placeholder="e.g., 5240210132" autocomplete="off">' +
                '</label>' +
                '<label class="field">' +
                  '<span class="label">Department / Programme</span>' +
                  '<input class="input" id="verify-department" type="text" required maxlength="80" placeholder="e.g., BSc Computer Science">' +
                '</label>' +
                '<label class="field">' +
                  '<span class="label">Hall / Campus affiliation</span>' +
                  '<input class="input" id="verify-hall" type="text" required maxlength="80" placeholder="e.g., Opoku Ware Hall or Non-Resident">' +
                '</label>' +
                '<label class="check-row">' +
                  '<input type="checkbox" id="verify-pledge">' +
                  '<span class="body-sm">I confirm this is my valid USTED Student ID and I will submit honest lost &amp; found reports.</span>' +
                '</label>' +
                '<div class="form-error" id="verify-error" role="alert" hidden><span class="material-symbols-outlined" aria-hidden="true">error</span><span></span></div>' +
                '<button type="submit" id="verify-submit-btn" class="btn btn-primary btn-lg btn-block">Verify with USTED ID</button>' +
              '</form>' +
            '</div>' +
          '</section>' +
        '</div>' +

        '<div class="drawer-foot row between">' +
          '<a class="btn-link" href="my-claims.html">View my claims &amp; reports</a>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-action="logout">Log out</button>' +
        '</div>' +
      '</aside>';

    document.body.appendChild(wrap);
    profileDrawer = ui.drawer(wrap);

    /* USTED Student Verification Upload & Submit */
    var verifyForm = wrap.querySelector('#settings-verify-form');
    var verifyErr = wrap.querySelector('#verify-error');
    var idCardInput = wrap.querySelector('#verify-id-card-input');
    var idCardPrev = wrap.querySelector('#verify-id-preview');
    var idCardLabel = wrap.querySelector('#verify-id-label');
    var idCardClear = wrap.querySelector('#verify-id-clear');

    idCardInput.addEventListener('change', function () {
      var f = idCardInput.files && idCardInput.files[0];
      if (!f) return;
      ui.resizeIdCard(f, function (res) {
        if (!res.ok) {
          verifyErr.querySelector('span:last-child').textContent = res.error;
          verifyErr.hidden = false;
          idCardInput.value = '';
          return;
        }
        verifyErr.hidden = true;
        verifyIdCardDraft = res.dataUrl;
        idCardPrev.src = res.dataUrl;
        idCardPrev.hidden = false;
        idCardLabel.textContent = 'Attached: ' + f.name + ' (click to replace)';
        idCardClear.hidden = false;
      });
    });

    idCardClear.addEventListener('click', function () {
      verifyIdCardDraft = null;
      idCardInput.value = '';
      idCardPrev.hidden = true;
      idCardPrev.removeAttribute('src');
      idCardLabel.textContent = 'Upload photo of your USTED Student ID card';
      idCardClear.hidden = true;
    });

    verifyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = auth.current();
      if (!u) return;
      var sid = wrap.querySelector('#verify-student-id').value.trim();
      var dept = wrap.querySelector('#verify-department').value.trim();
      var hall = wrap.querySelector('#verify-hall').value.trim();
      var pledge = wrap.querySelector('#verify-pledge').checked;

      if (!verifyIdCardDraft) {
        verifyErr.querySelector('span:last-child').textContent = 'Verification failed: You must upload a clear photo of your USTED Student ID card.';
        verifyErr.hidden = false;
        return;
      }
      if (sid.length < 4) {
        verifyErr.querySelector('span:last-child').textContent = 'Verification failed: Enter a valid USTED Student ID number (at least 4 characters).';
        verifyErr.hidden = false;
        return;
      }
      if (!dept) {
        verifyErr.querySelector('span:last-child').textContent = 'Verification failed: Enter your department or programme.';
        verifyErr.hidden = false;
        return;
      }
      if (!hall) {
        verifyErr.querySelector('span:last-child').textContent = 'Verification failed: Enter your hall or campus affiliation.';
        verifyErr.hidden = false;
        return;
      }
      if (!pledge) {
        verifyErr.querySelector('span:last-child').textContent = 'Verification failed: Confirm the USTED student verification checkbox.';
        verifyErr.hidden = false;
        return;
      }
      verifyErr.hidden = true;
      var updated = D.updateUser(u.email, {
        studentVerified: true,
        studentId: sid,
        studentIdCard: verifyIdCardDraft,
        department: dept,
        hall: hall
      });
      if (!updated) {
        verifyErr.querySelector('span:last-child').textContent = 'Verification failed: Browser storage is full. Use a smaller USTED ID image.';
        verifyErr.hidden = false;
        return;
      }
      syncProfileDrawerFields();
      ui.renderHeader();
      ui.renderFooter();
      document.dispatchEvent(new CustomEvent('qf:authchange'));
      ui.toast('USTED student status verified! You can now post and claim items.', 'verified');

      var fn = ui.pending;
      ui.pending = null;
      if (fn) {
        profileDrawer.close();
        setTimeout(fn, 320);
      }
    });
    verifyForm.addEventListener('input', function () { verifyErr.hidden = true; });

    /* Profile Photo & Name Submit */
    var photoInput = wrap.querySelector('#prof-photo-input');
    var removeBtn = wrap.querySelector('#prof-remove-photo');
    var errEl = wrap.querySelector('#prof-error');

    photoInput.addEventListener('change', function () {
      var f = photoInput.files && photoInput.files[0];
      if (!f) return;
      ui.cropAvatar(f, function (res) {
        if (!res.ok) {
          errEl.querySelector('span:last-child').textContent = res.error;
          errEl.hidden = false;
          return;
        }
        errEl.hidden = true;
        profileAvatarDraft = res.dataUrl;
        var u = auth.current() || { name: '' };
        wrap.querySelector('#prof-avatar-slot').innerHTML = ui.avatarHtml({ name: u.name, avatar: profileAvatarDraft }, 'lg');
        removeBtn.hidden = false;
      });
    });

    removeBtn.addEventListener('click', function () {
      profileAvatarDraft = null;
      photoInput.value = '';
      var u = auth.current() || { name: '' };
      wrap.querySelector('#prof-avatar-slot').innerHTML = ui.avatarHtml({ name: u.name, avatar: null }, 'lg');
      removeBtn.hidden = true;
    });

    wrap.querySelector('#prof-open-camera').addEventListener('click', function () {
      ui.openCamera(function (res) {
        if (!res || !res.ok) return;
        errEl.hidden = true;
        profileAvatarDraft = res.dataUrl;
        var u = auth.current() || { name: '' };
        wrap.querySelector('#prof-avatar-slot').innerHTML = ui.avatarHtml({ name: u.name, avatar: profileAvatarDraft }, 'lg');
        removeBtn.hidden = false;
      });
    });

    wrap.querySelector('#prof-save-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var u = auth.current();
      if (!u) return;
      var newName = wrap.querySelector('#prof-name-input').value.trim();
      var newPhone = (wrap.querySelector('#prof-phone-input').value || '').trim();
      if (!newName) {
        errEl.querySelector('span:last-child').textContent = 'Enter a display name.';
        errEl.hidden = false;
        return;
      }
      if (newPhone && !auth.isValidPhone(newPhone)) {
        errEl.querySelector('span:last-child').textContent = 'Enter a valid phone number (e.g., 024 123 4567).';
        errEl.hidden = false;
        return;
      }
      var updated = D.updateUser(u.email, { name: newName, phone: newPhone, avatar: profileAvatarDraft });
      if (!updated) {
        errEl.querySelector('span:last-child').textContent = 'Browser storage is full. Try removing old photos first.';
        errEl.hidden = false;
        return;
      }
      errEl.hidden = true;
      ui.renderHeader();
      ui.renderFooter();
      document.dispatchEvent(new CustomEvent('qf:authchange'));
      ui.toast('Profile settings saved.', 'check_circle');
    });

    /* Wire Claim & Pickup SMS Preferences + Test SMS button */
    var smsToggleEl = wrap.querySelector('#prof-sms-alerts-toggle');
    var testSmsBtn = wrap.querySelector('#prof-send-test-sms');
    var smsErrEl = wrap.querySelector('#prof-sms-error');

    if (smsToggleEl) {
      smsToggleEl.addEventListener('change', function () {
        var u = auth.current();
        if (!u) return;
        D.updateUser(u.email, { smsAlerts: !!smsToggleEl.checked });
        ui.toast(smsToggleEl.checked ? 'Claim & pickup SMS alerts enabled.' : 'Claim & pickup SMS alerts muted.', 'sms');
      });
    }

    if (testSmsBtn) {
      testSmsBtn.addEventListener('click', function () {
        var u = auth.current();
        if (!u) return;
        smsErrEl.hidden = true;
        var typedPhone = (wrap.querySelector('#prof-phone-input').value || '').trim();
        var targetPhone = typedPhone || u.phone || '';
        if (!targetPhone || !auth.isValidPhone(targetPhone)) {
          smsErrEl.querySelector('span:last-child').textContent = 'Enter a valid Ghana phone number above (e.g., 024 123 4567) first.';
          smsErrEl.hidden = false;
          wrap.querySelector('#prof-phone-input').focus();
          return;
        }
        if (typedPhone && typedPhone !== u.phone) {
          D.updateUser(u.email, { phone: typedPhone });
        }
        if (!window.QF || !QF.sms || !QF.sms.sendTestSms) return;
        testSmsBtn.disabled = true;
        var prevHtml = testSmsBtn.innerHTML;
        testSmsBtn.textContent = 'Sending SMS\u2026';
        QF.sms.sendTestSms(targetPhone, u.name).then(function (r) {
          testSmsBtn.disabled = false;
          testSmsBtn.innerHTML = prevHtml;
          refreshSmsDrawerStatus(wrap);
          if (!r || !r.ok) {
            smsErrEl.querySelector('span:last-child').textContent = (r && r.error) || 'Could not send test SMS. Check MNOTIFY_API_KEY.';
            smsErrEl.hidden = false;
            return;
          }
          var via = r.mode === 'live' ? 'to your phone via mNotify' : '(Sandbox Preview \u2014 add MNOTIFY_API_KEY for live carrier delivery)';
          ui.toast('Test SMS sent ' + via, 'sms');
        });
      });
    }

    document.addEventListener('qf:smslog', function () {
      if (profileDrawer && profileDrawer.isOpen()) refreshSmsDrawerStatus(wrap);
    });
  }

  ui.openSettings = function (opts) {
    if (!auth.current()) {
      ui.pending = null;
      ui.openAuth('login');
      return;
    }
    syncProfileDrawerFields(opts);
    profileDrawer.open();
    if (opts && opts.focusVerify) {
      setTimeout(function () {
        var sid = profileDrawer.el.querySelector('#verify-student-id');
        if (sid) sid.focus();
      }, 120);
    }
  };
  ui.openProfile = ui.openSettings;
  ui.closeProfile = function () { if (profileDrawer) profileDrawer.close(); };
  ui.closeSettings = ui.closeProfile;

  /* ---------- Mobile Left-Slide Navigation Drawer (<= 767px) ---------- */
  var mobileNavDrawer = null;

  function renderMobileNavContents() {
    var host = document.getElementById('mobile-nav-body');
    if (!host) return;
    var page = document.body.dataset.page;
    var user = auth.current();
    var verified = auth.isStudentVerified();

    var userCard;
    if (user) {
      userCard =
        '<div class="mnav-user">' +
          ui.avatarHtml(user, 'lg') +
          '<div class="mnav-user-meta">' +
            '<strong class="title-lg">' + ui.esc(user.name) + '</strong>' +
            '<span class="body-sm muted">' + ui.esc(user.email) + '</span>' +
            '<span class="badge ' + (verified ? 'badge-verified' : 'badge-warn') + '" style="margin-top:4px">' +
              (verified ? 'USTED Verified' : 'Verify USTED ID') +
            '</span>' +
          '</div>' +
        '</div>';
    } else {
      userCard =
        '<div class="mnav-auth-cta">' +
          '<button type="button" class="btn btn-primary btn-block" data-action="mnav-auth" data-mode="signup">Create account</button>' +
          '<button type="button" class="btn btn-secondary btn-block" data-action="mnav-auth" data-mode="login">Log in</button>' +
        '</div>';
    }

    var navItems = [
      ['index.html', 'Home', 'home', page === 'index'],
      ['browse.html', 'Browse items', 'travel_explore', page === 'browse'],
      ['report.html?type=lost', 'Report lost item', 'search', false],
      ['report.html?type=found', 'Report found item', 'volunteer_activism', false],
      ['my-claims.html', 'My account & claims', 'badge', page === 'my-claims'],
      ['help.html', 'Help & campus guide', 'help', page === 'help']
    ];

    var pendingCount = user && D.getPendingIncomingCount ? D.getPendingIncomingCount(user.email) : 0;
    var badgeLabel = pendingCount > 99 ? '99+' : String(pendingCount);
    var mnavBadge = pendingCount > 0
      ? '<span class="nav-notif-badge mnav-notif-badge" aria-label="' + pendingCount + ' pending incoming ' + (pendingCount === 1 ? 'claim' : 'claims') + '">' + badgeLabel + '</span>'
      : '';

    var linksHtml = navItems.map(function (item) {
      var extraBadge = item[0] === 'my-claims.html' ? mnavBadge : '';
      return '<a class="mnav-link' + (item[3] ? ' is-active' : '') + '" href="' + item[0] + '"' + (item[3] ? ' aria-current="page"' : '') + '>' +
        '<span class="material-symbols-outlined icon-20" aria-hidden="true">' + item[2] + '</span>' +
        '<span>' + item[1] + '</span>' + extraBadge + '</a>';
    }).join('');

    host.innerHTML =
      userCard +
      '<nav class="mnav-links" aria-label="Mobile menu">' +
        linksHtml +
        '<button type="button" class="mnav-link" data-action="mnav-settings">' +
          '<span class="material-symbols-outlined icon-20" aria-hidden="true">settings</span>' +
          '<span>Settings</span>' +
        '</button>' +
      '</nav>' +
      (user
        ? '<div class="mnav-logout-wrap"><button type="button" class="btn btn-secondary btn-block" data-action="mnav-logout"><span class="material-symbols-outlined icon-18" aria-hidden="true">logout</span>Log out</button></div>'
        : '');
  }

  function initMobileNavDrawer() {
    var wrap = document.createElement('div');
    wrap.id = 'mobile-nav-backdrop';
    wrap.className = 'drawer-backdrop mobile-nav-backdrop';
    wrap.innerHTML =
      '<aside class="drawer mobile-nav-drawer" role="dialog" aria-modal="true" aria-labelledby="mnav-heading">' +
        '<div>' +
          '<div class="row between mnav-head">' +
            '<div class="row gap-sm">' +
              '<img class="brand-logo sm" src="assets/logo-mark.png?v=2" alt="" width="24" height="24">' +
              '<h2 id="mnav-heading" class="headline-md">QuadFind</h2>' +
            '</div>' +
            '<button type="button" class="btn-icon" data-action="close-mobile-nav" aria-label="Close navigation menu">' +
              '<span class="material-symbols-outlined icon-18" aria-hidden="true">close</span>' +
            '</button>' +
          '</div>' +
          '<div id="mobile-nav-body"></div>' +
        '</div>' +
        '<div class="drawer-foot">Campus Lost &amp; Found · 4 Official Pickup Desks</div>' +
      '</aside>';
    document.body.appendChild(wrap);
    mobileNavDrawer = ui.drawer(wrap);
  }

  ui.openMobileNav = function () {
    renderMobileNavContents();
    if (mobileNavDrawer) mobileNavDrawer.open();
  };
  ui.closeMobileNav = function () {
    if (mobileNavDrawer) mobileNavDrawer.close();
  };

  /* ---------- Edge-to-Edge Header (Desktop) + Solid App Bar (Mobile) ---------- */
  ui.renderHeader = function () {
    var host = document.getElementById('site-header');
    if (!host) return;
    var page = document.body.dataset.page;
    var user = auth.current();
    var pendingCount = user && D.getPendingIncomingCount ? D.getPendingIncomingCount(user.email) : 0;
    var badgeLabel = pendingCount > 99 ? '99+' : String(pendingCount);

    var links = [
      ['index.html', 'Home', 'index', 'home'],
      ['browse.html', 'Browse', 'browse', 'travel_explore'],
      ['report.html', 'Report', 'report', 'add_location_alt'],
      ['my-claims.html', 'Account', 'my-claims', 'badge'],
      ['help.html', 'Guide', 'help', 'menu_book']
    ];
    var nav = links.map(function (l) {
      var badgeHtml = (l[2] === 'my-claims' && pendingCount > 0)
        ? '<span class="nav-notif-badge" title="' + pendingCount + ' pending incoming ' + (pendingCount === 1 ? 'claim' : 'claims') + '" aria-label="' + pendingCount + ' pending incoming ' + (pendingCount === 1 ? 'claim' : 'claims') + '">' + badgeLabel + '</span>'
        : '';
      return '<a href="' + l[0] + '"' + (l[2] === page ? ' aria-current="page"' : '') + '>' +
        '<span class="material-symbols-outlined nav-ico" aria-hidden="true">' + l[3] + '</span>' +
        '<span>' + l[1] + '</span>' + badgeHtml + '</a>';
    }).join('');

    var actions;
    var mobileAccountBtn;
    if (user) {
      var isVer = auth.isStudentVerified();
      var dotCls = isVer ? 'verified-dot' : 'unverified-dot';
      var roleLbl = isVer ? 'Verified' : 'Verify ID';
      var roleCls = isVer ? 'is-verified' : 'is-unverified';
      var dotTitle = isVer ? 'Verified student — open Settings' : 'Student verification needed — open Settings';
      actions =
        '<a class="btn btn-primary btn-pill header-cta-btn" href="report.html"><span class="material-symbols-outlined icon-16" aria-hidden="true">add</span><span>Report item</span></a>' +
        '<button type="button" class="profile-trigger" data-action="open-settings" title="' + dotTitle + '">' +
          ui.avatarHtml(user, 'sm') +
          '<span class="profile-meta">' +
            '<span class="profile-name">' + ui.esc(user.name.split(' ')[0]) + '</span>' +
            '<span class="profile-status ' + roleCls + '"><span class="' + dotCls + '" aria-hidden="true"></span>' + roleLbl + '</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" class="header-icon-btn" data-action="logout" aria-label="Log out" title="Log out">' +
          '<span class="material-symbols-outlined" aria-hidden="true">logout</span>' +
        '</button>';
      mobileAccountBtn =
        '<button type="button" class="mobile-bar-btn mobile-bar-avatar" data-action="open-settings" aria-label="' + dotTitle + '">' +
          ui.avatarHtml(user, 'sm') +
          '<span class="mobile-status-dot ' + dotCls + '" aria-hidden="true"></span>' +
        '</button>';
    } else {
      actions =
        '<button type="button" class="header-icon-btn" data-action="open-settings" aria-label="Open Settings" title="Settings">' +
          '<span class="material-symbols-outlined" aria-hidden="true">settings</span>' +
        '</button>' +
        '<span class="header-v-divider" aria-hidden="true"></span>' +
        '<button type="button" class="btn-nav-ghost" data-action="open-auth" data-mode="login">Log in</button>' +
        '<button type="button" class="btn btn-primary btn-pill header-cta-btn" data-action="open-auth" data-mode="signup"><span>Create account</span><span class="material-symbols-outlined icon-16" aria-hidden="true">arrow_forward</span></button>';
      mobileAccountBtn =
        '<button type="button" class="mobile-bar-btn" data-action="open-auth" data-mode="login" aria-label="Account sign in">' +
          '<span class="material-symbols-outlined" aria-hidden="true">account_circle</span>' +
        '</button>';
    }

    var mobileMenuBadge = pendingCount > 0
      ? '<span class="mobile-menu-notif-badge" aria-label="' + pendingCount + ' pending incoming ' + (pendingCount === 1 ? 'claim' : 'claims') + '">' + badgeLabel + '</span>'
      : '';

    host.innerHTML =
      '<header class="site-header">' +
        '<div class="mobile-bar">' +
          '<button type="button" class="mobile-bar-btn" data-action="open-mobile-nav" aria-label="Open navigation menu">' +
            '<span class="material-symbols-outlined" aria-hidden="true">menu</span>' +
            mobileMenuBadge +
          '</button>' +
          '<a class="mobile-bar-brand" href="index.html">' +
            '<img class="brand-logo sm" src="assets/logo-mark.png?v=2" alt="QuadFind logo" width="24" height="24">' +
            '<span>QuadFind</span>' +
          '</a>' +
          mobileAccountBtn +
        '</div>' +
        '<div class="bar desktop-bar">' +
          '<a class="brand" href="index.html">' +
            '<span class="brand-logo-frame">' +
              '<img class="brand-logo" src="assets/logo-mark.png?v=2" alt="QuadFind logo" width="34" height="34">' +
            '</span>' +
            '<span class="brand-text">' +
              '<span class="brand-name">QUADFIND</span>' +
              '<span class="brand-sub">CAMPUS LOST <em>&amp; FOUND</em></span>' +
            '</span>' +
          '</a>' +
          '<nav class="site-nav app" aria-label="Primary navigation">' + nav + '</nav>' +
          '<div class="header-actions">' + actions + '</div>' +
        '</div>' +
      '</header>';

    renderMobileNavContents();
  };

  ui.renderFooter = function () {
    var host = document.getElementById('site-footer');
    if (!host) return;
    var user = auth.current();
    var right = user
      ? '<a class="footer-dot-link" href="browse.html"><span class="gold-dot sm" aria-hidden="true"></span>Browse feed</a>' +
        '<a class="footer-dot-link" href="report.html"><span class="gold-dot sm" aria-hidden="true"></span>Report item</a>' +
        '<button type="button" class="footer-dot-link" data-action="open-settings"><span class="gold-dot sm" aria-hidden="true"></span>Settings</button>' +
        '<a class="footer-dot-link" href="help.html"><span class="gold-dot sm" aria-hidden="true"></span>Help</a>'
      : '<a class="footer-dot-link" href="browse.html"><span class="gold-dot sm" aria-hidden="true"></span>Browse feed</a>' +
        '<button type="button" class="footer-dot-link" data-action="open-auth" data-mode="signup"><span class="gold-dot sm" aria-hidden="true"></span>Create account</button>' +
        '<button type="button" class="footer-dot-link" data-action="open-settings"><span class="gold-dot sm" aria-hidden="true"></span>Settings</button>' +
        '<a class="footer-dot-link" href="help.html"><span class="gold-dot sm" aria-hidden="true"></span>Help</a>';
    host.innerHTML =
      '<footer class="site-footer"><div class="footer-bar">' +
        '<div class="row gap-sm"><img class="brand-logo xs" src="assets/logo-mark.png?v=2" alt="" width="20" height="20"><span class="brand-name sm">QUADFIND</span><span class="body-sm muted">Campus Lost &amp; Found</span></div>' +
        '<div class="row wrap gap-lg">' + right + '</div>' +
      '</div></footer>';
  };

  /* ---------- global click delegation ---------- */
  document.addEventListener('click', function (e) {
    var moreBtn = e.target.closest('[data-toggle-more]');
    if (moreBtn) {
      var mode = moreBtn.getAttribute('data-toggle-more');
      var host = mode === 'thumb' ? moreBtn.closest('.desc-thumb') : moreBtn.closest('.expandable-wrap');
      if (host) {
        var expanded = moreBtn.getAttribute('aria-expanded') === 'true';
        var bodyEl = host.querySelector(mode === 'thumb' ? '.desc-thumb-body' : '.expandable-body');
        if (bodyEl) {
          bodyEl.textContent = expanded
            ? (host.getAttribute('data-short-text') || '')
            : (host.getAttribute('data-full-text') || '');
        }
        if (mode === 'thumb') host.classList.toggle('is-expanded', !expanded);
        moreBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        moreBtn.textContent = expanded ? 'Read more' : 'Show less';
      }
      return;
    }
    var t = e.target.closest('[data-action]');
    if (!t) return;
    var a = t.getAttribute('data-action');
    if (a === 'open-auth') { ui.pending = null; ui.openAuth(t.getAttribute('data-mode')); }
    else if (a === 'close-auth') ui.closeAuth();
    else if (a === 'open-profile' || a === 'open-settings') ui.openSettings();
    else if (a === 'close-profile' || a === 'close-settings') ui.closeSettings();
    else if (a === 'open-mobile-nav') ui.openMobileNav();
    else if (a === 'close-mobile-nav') ui.closeMobileNav();
    else if (a === 'mnav-auth') {
      var mode = t.getAttribute('data-mode');
      ui.closeMobileNav();
      setTimeout(function () { ui.pending = null; ui.openAuth(mode); }, 220);
    }
    else if (a === 'mnav-settings') {
      ui.closeMobileNav();
      setTimeout(function () { ui.openSettings(); }, 220);
    }
    else if (a === 'mnav-logout') {
      ui.closeMobileNav();
      setTimeout(function () { auth.logOut(); }, 180);
    }
    else if (a === 'open-image') {
      var item = D.getItem(t.getAttribute('data-item-id'));
      if (item && item.photo) {
        ui.openImage(item.photo, item.title, item.status + ' \u00B7 ' + item.building);
      }
    }
    else if (a === 'copy-item-link') {
      ui.copyItemLink(t.getAttribute('data-item-id'));
    }
    else if (a === 'native-share-item') {
      ui.shareItemNative(t.getAttribute('data-item-id'));
    }
    else if (a === 'logout') auth.logOut();
    else if (a === 'forgot') ui.toast('Password reset will connect to campus SSO in Phase 2.', 'lock_reset');
  });

  document.addEventListener('qf:datasync', function () {
    if (ui.isReady) ui.renderHeader();
  });

  /* ---------- init ---------- */
  function init() {
    initAuthDrawer();
    initProfileDrawer();
    initMobileNavDrawer();
    ui.wirePhoneMask(document.querySelector('#drawer-signup-form input[name="phone"]'));
    ui.wirePhoneMask(document.getElementById('prof-phone-input'));
    var otpCancel = document.getElementById('otp-cancel-btn');
    var otpBack = document.getElementById('otp-back-btn');
    if (otpCancel && otpBack) {
      otpCancel.addEventListener('click', function () { otpBack.click(); });
    }
    ui.renderHeader();
    ui.renderFooter();
    ui.isReady = true;
    document.dispatchEvent(new CustomEvent('qf:ready'));
    requestAnimationFrame(function () {
      ui.refreshTabGliders(document, true);
      ui.observeReveals(document);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  QF.onReady = function (fn) {
    if (ui.isReady) fn();
    else document.addEventListener('qf:ready', function () { fn(); }, { once: true });
  };

  QF.ui = ui;
})();
