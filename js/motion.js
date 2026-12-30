/* ==========================================================
   QuadFind Motion — GSAP 3 + ScrollTrigger
   - Responsive choreography via gsap.matchMedia()
       desktop/tablet: (min-width: 640px)
       mobile:         (max-width: 639px)
   - Respects prefers-reduced-motion (no animation at all)
   - Dynamic lists (items, claims, reports, mobile rows) animate
     only when their content actually changes, so the 20s
     background data poll never re-plays animations.
   ========================================================== */
(function () {
  'use strict';

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  if (!gsap) return;
  if (ST) gsap.registerPlugin(ST);

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceQuery.matches) return;

  var docEl = document.documentElement;
  docEl.classList.add('qf-gsap');
  gsap.defaults({ duration: 0.6, ease: 'power3.out' });

  var BP_DESKTOP = '(min-width: 640px)';
  var BP_MOBILE = '(max-width: 639px)';
  var page = (document.body && document.body.dataset.page) || '';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function visible(list) {
    return list.filter(function (el) {
      return el && el.nodeType === 1 && !el.hidden && el.getClientRects().length > 0;
    });
  }
  function isMobile() { return window.matchMedia(BP_MOBILE).matches; }

  /* ---------- Headline word split (accessible, no plugin needed) ---------- */
  function splitWords(el) {
    if (!el) return [];
    if (!el.dataset.qfSplit) {
      var text = el.textContent.replace(/\s+/g, ' ').trim();
      el.setAttribute('aria-label', text);
      el.innerHTML = text.split(' ').map(function (w) {
        var safe = w.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return '<span class="qf-word-mask" aria-hidden="true"><span class="qf-word">' + safe + '</span></span>';
      }).join(' ');
      el.dataset.qfSplit = '1';
    }
    return $$('.qf-word', el);
  }

  /* ---------- Scroll-revealed batches ---------- */
  function revealOnScroll(targets, fromVars) {
    targets = visible(targets);
    if (!targets.length) return [];
    var from = Object.assign({ autoAlpha: 0, y: 26 }, fromVars || {});
    gsap.set(targets, from);
    var reveal = function (batch) {
      gsap.to(batch, {
        autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: 0,
        duration: 0.6, stagger: 0.07, ease: 'power3.out', overwrite: true,
        clearProps: 'transform,opacity,visibility'
      });
    };
    if (!ST) { reveal(targets); return []; }
    return ST.batch(targets, { start: 'clamp(top 92%)', once: true, onEnter: reveal });
  }

  /* ---------- Header (desktop bar / mobile app bar) ---------- */
  function headerIntro(tl, desktop) {
    var items = desktop
      ? visible($$('.desktop-bar .brand, .desktop-bar .site-nav > *, .desktop-bar .header-actions > *'))
      : visible($$('.mobile-bar > *'));
    if (!items.length) return;
    tl.from(items, {
      autoAlpha: 0, y: desktop ? -16 : -10, duration: 0.5, stagger: desktop ? 0.045 : 0.07,
      clearProps: 'transform,opacity,visibility'
    }, 0);
  }

  /* ---------- Generic inner page head ---------- */
  function pageHeadIntro(tl, at) {
    var head = visible($$('.edge-page-head .page-head > div > *, .edge-page-head .page-head > .pill'));
    if (!head.length) return;
    tl.from(head, {
      autoAlpha: 0, y: 22, duration: 0.6, stagger: 0.08,
      clearProps: 'transform,opacity,visibility'
    }, at);
  }

  /* ---------- Page choreography ---------- */
  function homeDesktop(tl) {
    var words = splitWords($('.studio-headline'));
    if (words.length) {
      tl.from(words, {
        yPercent: 115, rotation: 4, duration: 0.85, stagger: 0.055, ease: 'power4.out',
        clearProps: 'transform'
      }, 0.1);
    }
    var search = $('.studio-search');
    if (search) {
      tl.from(search, {
        autoAlpha: 0, y: 24, scale: 0.97, duration: 0.7,
        clearProps: 'transform,opacity,visibility'
      }, '-=0.45');
    }
    var actions = visible($$('#desktop-hero-actions > *'));
    if (actions.length) {
      tl.from(actions, {
        autoAlpha: 0, y: 16, duration: 0.5, stagger: 0.08,
        clearProps: 'transform,opacity,visibility'
      }, '-=0.4');
    }
    var spot = $('#desktop-spotlight');
    if (spot) {
      tl.from(spot, {
        autoAlpha: 0, x: 70, rotationY: -14, transformPerspective: 1000,
        transformOrigin: 'left center', duration: 1.1, ease: 'expo.out',
        clearProps: 'opacity,visibility',
        onComplete: function () { enableSpotTilt(spot); }
      }, 0.25);

      /* Gentle scroll parallax on the spotlight card */
      if (ST) {
        gsap.to(spot, {
          yPercent: -10, ease: 'none',
          scrollTrigger: { trigger: '.studio-hero', start: 'top top', end: 'bottom top', scrub: 1 }
        });
      }
    }
    revealOnScroll($$('.hairline-band .h-col'), { y: 34 });
  }

  function enableSpotTilt(spot) {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    gsap.set(spot, { transformPerspective: 1000, rotationY: 0, rotationX: 0 });
    var rx = gsap.quickTo(spot, 'rotationX', { duration: 0.6, ease: 'power3' });
    var ry = gsap.quickTo(spot, 'rotationY', { duration: 0.6, ease: 'power3' });
    spot.addEventListener('pointermove', function (e) {
      var r = spot.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 8);
      rx(py * -6);
    });
    spot.addEventListener('pointerleave', function () { rx(0); ry(0); });
  }

  function homeMobile(tl) {
    var searchWrap = $('.m-search-wrap');
    if (searchWrap) {
      tl.from(searchWrap, {
        autoAlpha: 0, y: -18, duration: 0.55,
        clearProps: 'transform,opacity,visibility'
      }, 0.1);
    }
    var carousel = $('.m-carousel-section');
    if (carousel) {
      tl.from(carousel, {
        autoAlpha: 0, y: 26, scale: 0.94, duration: 0.8, ease: 'back.out(1.4)',
        clearProps: 'transform,opacity,visibility'
      }, '-=0.3');
    }
    var heads = visible($$('.mobile-home .m-section-head'));
    if (heads.length) {
      tl.from(heads, {
        autoAlpha: 0, x: -18, duration: 0.5, stagger: 0.12,
        clearProps: 'transform,opacity,visibility'
      }, '-=0.45');
    }
    revealOnScroll($$('#m-desks-section .m-tile'), { x: 46, y: 0 });
  }

  function browseIntro(tl) {
    var controls = $('.controls');
    if (controls) {
      tl.from(controls, {
        autoAlpha: 0, y: 20, duration: 0.6,
        clearProps: 'transform,opacity,visibility'
      }, 0.25);
    }
    var pills = visible($$('#status-tabs .tab, #cat-chips > *'));
    if (pills.length) {
      tl.from(pills, {
        autoAlpha: 0, scale: 0.85, duration: 0.4, stagger: 0.03, ease: 'back.out(2)',
        clearProps: 'transform,opacity,visibility',
        onComplete: function () {
          if (window.QF && QF.ui && QF.ui.refreshTabGliders) QF.ui.refreshTabGliders(document, true);
        }
      }, '-=0.3');
    }
  }

  function accountIntro(tl) {
    var gate = $('#gate:not([hidden])');
    if (gate) {
      tl.from(visible($$('#gate > *')), {
        autoAlpha: 0, y: 20, duration: 0.55, stagger: 0.09,
        clearProps: 'transform,opacity,visibility'
      }, 0.3);
    }
    var banner = $('#content:not([hidden]) #profile-banner');
    if (banner) {
      tl.from(banner, {
        autoAlpha: 0, y: 26, scale: 0.98, duration: 0.7,
        clearProps: 'transform,opacity,visibility'
      }, 0.3);
    }
    revealOnScroll($$('.account-section-head'), { x: -20, y: 0 });
  }

  function reportIntro(tl) {
    var notice = $('#login-notice:not([hidden])');
    if (notice) {
      tl.from(notice, { autoAlpha: 0, y: 14, duration: 0.5, clearProps: 'transform,opacity,visibility' }, 0.25);
    }
    var card = $('#form-card');
    if (card) {
      tl.from(card, {
        autoAlpha: 0, y: 34, duration: 0.75,
        clearProps: 'transform,opacity,visibility'
      }, 0.3);
      var fields = visible($$('#form-card > .tabs, #report-form > *'));
      if (fields.length) {
        tl.from(fields, {
          autoAlpha: 0, y: 14, duration: 0.45, stagger: 0.045,
          clearProps: 'transform,opacity,visibility',
          onComplete: function () {
            if (window.QF && QF.ui && QF.ui.refreshTabGliders) QF.ui.refreshTabGliders(document, true);
          }
        }, '-=0.45');
      }
    }
  }

  function helpIntro() {
    revealOnScroll($$('.help-section-head'), { y: 20 });
    revealOnScroll($$('.help-card, .help-shell article:not(.help-card)'), { y: 30, scale: 0.97 });
  }

  function footerReveal() {
    revealOnScroll($$('.site-footer .footer-bar > *'), { y: 16 });
  }

  /* ---------- Dynamic list animation (content-aware) ---------- */
  var listState = {};
  var listTriggers = {};
  function nodeKey(el) {
    return (el.className || '') + '|' + (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  }

  function animateList(container, opts) {
    var id = container.id;
    var kids = visible(Array.prototype.slice.call(container.children));
    var keys = kids.map(nodeKey);
    var prev = listState[id];
    listState[id] = keys;
    if (!kids.length) return;

    var targets;
    if (!prev) {
      targets = kids;
    } else {
      var prevSet = {};
      prev.forEach(function (k) { prevSet[k] = true; });
      var fresh = kids.filter(function (_, i) { return !prevSet[keys[i]]; });
      if (fresh.length) targets = fresh;
      else if (prev.join('\n') !== keys.join('\n')) targets = kids; // filtered / re-ordered
      else return; // identical background re-render: stay still
    }

    var from = opts.horizontal
      ? { autoAlpha: 0, x: 44, y: 0 }
      : { autoAlpha: 0, y: opts.y || 28, scale: opts.scale || 1 };
    (listTriggers[id] || []).forEach(function (t) { t.kill(); });
    listTriggers[id] = [];
    if (opts.immediate || !ST) {
      gsap.fromTo(targets, from, {
        autoAlpha: 1, x: 0, y: 0, scale: 1, duration: 0.55,
        stagger: { each: 0.06, from: 'start' }, ease: 'power3.out', overwrite: true,
        clearProps: 'transform,opacity,visibility'
      });
    } else {
      listTriggers[id] = revealOnScroll(targets, from);
    }
  }

  function watchList(selector, opts) {
    var el = $(selector);
    if (!el) return;
    animateList(el, opts);
    new MutationObserver(function () { animateList(el, opts); })
      .observe(el, { childList: true });
  }

  function watchLists() {
    if (page === 'browse') watchList('#items-grid', { y: 24, scale: 0.98, immediate: true });
    if (page === 'my-claims') {
      watchList('#claims-list', { y: 22 });
      watchList('#reports-list', { y: 22 });
    }
    if (page === 'index') {
      watchList('#m-primary-track', { horizontal: true, immediate: true });
    }
  }

  /* ---------- Drawer content stagger (auth, settings, claim, mobile nav) ---------- */
  function watchDrawers() {
    $$('.drawer-backdrop').forEach(function (backdrop) {
      var wasVisible = backdrop.classList.contains('is-visible');
      new MutationObserver(function () {
        var nowVisible = backdrop.classList.contains('is-visible');
        if (nowVisible && !wasVisible) {
          var panel = $('.drawer', backdrop) || backdrop.firstElementChild;
          if (panel) {
            var inner = visible(Array.prototype.slice.call(panel.children));
            if (inner.length === 1 && inner[0].children.length > 1) {
              inner = visible(Array.prototype.slice.call(inner[0].children));
            }
            gsap.fromTo(inner, { autoAlpha: 0, y: isMobile() ? 22 : 14 }, {
              autoAlpha: 1, y: 0, duration: 0.45, delay: 0.08, stagger: 0.05,
              ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity,visibility'
            });
          }
        }
        wasVisible = nowVisible;
      }).observe(backdrop, { attributes: true, attributeFilter: ['class'] });
    });
  }

  /* ---------- Tactile press feedback (touch + mouse) ---------- */
  var PRESS_SEL = '.btn, .btn-pill, .m-tile-btn, .mobile-bar-btn, .m-search-btn, .tab, .chip, .nav-btn, .profile-trigger, .btn-icon, .header-icon-btn, .site-nav a';
  function wirePress() {
    var active = null;
    function release() {
      if (!active) return;
      var el = active;
      active = null;
      gsap.to(el, {
        scale: 1, duration: 0.4, ease: 'back.out(3)', overwrite: 'auto',
        clearProps: 'transform'
      });
    }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest(PRESS_SEL);
      if (!el || el.disabled) return;
      active = el;
      gsap.to(el, { scale: 0.95, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
    }, { passive: true });
    ['pointerup', 'pointercancel', 'dragstart'].forEach(function (type) {
      document.addEventListener(type, release, { passive: true });
    });
    window.addEventListener('blur', release);
  }

  /* ---------- Boot ---------- */
  function boot() {
    var mm = gsap.matchMedia();
    mm.add({ isDesktop: BP_DESKTOP, isMobile: BP_MOBILE }, function (ctx) {
      var desktop = !!ctx.conditions.isDesktop;
      var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      headerIntro(tl, desktop);

      if (page === 'index') {
        if (desktop) homeDesktop(tl); else homeMobile(tl);
      } else {
        pageHeadIntro(tl, 0.15);
        if (page === 'browse') browseIntro(tl);
        if (page === 'my-claims') accountIntro(tl);
        if (page === 'report') reportIntro(tl);
        if (page === 'help') helpIntro();
      }
      footerReveal();
    });

    watchLists();
    watchDrawers();
    wirePress();

    if (ST) {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
      window.addEventListener('load', function () { ST.refresh(); });
    }
  }

  if (window.QF && typeof QF.onReady === 'function') QF.onReady(boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
