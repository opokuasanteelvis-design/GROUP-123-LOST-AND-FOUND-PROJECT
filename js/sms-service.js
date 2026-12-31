/* ==========================================================
   QuadFind SMS Notification Service (mNotify BMS API V2.0)
   - Exclusively for Claim & Pickup Approval notifications
     (Sign-up OTP remains Email-only via EmailJS)
   - Primary: Vercel Serverless Function (/api/send-sms) using
     MNOTIFY_API_KEY and MNOTIFY_SENDER_ID (defaults to
     pre-approved 'mNotify'; switch to 'QuadFind' once approved)
   - Fallback: Sandbox Preview mode when MNOTIFY_API_KEY is not
     set yet, logging recent SMS alerts locally.
   ========================================================== */
(function () {
  'use strict';

  var API_ROUTE = '/api/send-sms';
  var LOG_KEY = 'qf.v2.sms_log';
  var serverConfigured = false;
  var senderId = 'QuadFind';
  var probePromise = null;

  function normalizePhone(raw) {
    var cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');
    if (!cleaned) return '';
    if (cleaned.charAt(0) === '+') cleaned = cleaned.slice(1);
    if (cleaned.slice(0, 2) === '00') cleaned = cleaned.slice(2);

    if (/^2330[235]\d{8}$/.test(cleaned)) return '0' + cleaned.slice(4);
    if (/^233[235]\d{8}$/.test(cleaned)) return '0' + cleaned.slice(3);
    if (/^0[235]\d{8}$/.test(cleaned)) return cleaned;
    if (/^[235]\d{8}$/.test(cleaned)) return '0' + cleaned;

    if (!/^[1-9]\d{9,14}$/.test(cleaned)) return '';
    return cleaned;
  }

  function maskPhone(raw) {
    var norm = normalizePhone(raw);
    if (!norm) return String(raw || '');
    if (norm.length === 10 && norm.charAt(0) === '0') {
      return norm.slice(0, 3) + ' \u2022\u2022\u2022 \u2022' + norm.slice(-3);
    }
    if (norm.length <= 6) return '+' + norm;
    return '+' + norm.slice(0, 3) + ' \u2022\u2022\u2022 \u2022\u2022\u2022 ' + norm.slice(-3);
  }

  function readLog() {
    try {
      var raw = localStorage.getItem(LOG_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function appendLog(entry) {
    try {
      var list = readLog();
      list.unshift(entry);
      if (list.length > 6) list = list.slice(0, 6);
      localStorage.setItem(LOG_KEY, JSON.stringify(list));
      document.dispatchEvent(new CustomEvent('qf:smslog', { detail: entry }));
    } catch (e) { /* ignore quota errors */ }
  }

  function probeServer(force) {
    if (probePromise && !force) return probePromise;
    if (typeof fetch !== 'function' || window.location.protocol === 'file:') {
      probePromise = Promise.resolve(false);
      return probePromise;
    }
    probePromise = fetch(API_ROUTE, { method: 'GET', cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        serverConfigured = !!(data && data.configured);
        if (data && data.sender) senderId = String(data.sender);
        return serverConfigured;
      })
      .catch(function () {
        serverConfigured = false;
        return false;
      });
    return probePromise;
  }

  /* Probe non-blockingly on page load */
  probeServer();

  function isConfigured() {
    return serverConfigured;
  }

  function getStatus() {
    return {
      configured: serverConfigured,
      provider: 'mNotify SMS',
      sender: senderId
    };
  }

  function sendSms(params) {
    var norm = normalizePhone(params && params.to_phone);
    var msg = String((params && params.message) || '').trim();
    var kind = String((params && params.kind) || 'claim');
    if (!norm) {
      return Promise.resolve({ ok: false, mode: 'skip', error: 'Recipient does not have a valid phone number.' });
    }
    if (!msg) {
      return Promise.resolve({ ok: false, mode: 'skip', error: 'SMS message is empty.' });
    }

    return probeServer().then(function (srvReady) {
      if (!srvReady) {
        var sbEntry = {
          id: 'SMS-' + Date.now().toString(36),
          kind: kind,
          to: maskPhone(norm),
          message: msg,
          mode: 'sandbox',
          ok: true,
          createdAt: Date.now()
        };
        appendLog(sbEntry);
        return {
          ok: true,
          mode: 'sandbox',
          recipient: norm,
          masked: sbEntry.to,
          message: msg,
          detail: 'MNOTIFY_API_KEY not configured yet; logged in Sandbox Preview.'
        };
      }

      return fetch(API_ROUTE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: kind,
          to_phone: norm,
          message: msg
        })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          var ok = !!(res.ok && data && data.ok);
          var entry = {
            id: 'SMS-' + Date.now().toString(36),
            kind: kind,
            to: maskPhone(norm),
            message: msg,
            mode: (data && data.mode) || 'live',
            ok: ok,
            error: ok ? '' : (data.error || ('SMS API HTTP ' + res.status)),
            createdAt: Date.now()
          };
          appendLog(entry);
          if (!ok) {
            return { ok: false, mode: 'live', error: entry.error };
          }
          return {
            ok: true,
            mode: entry.mode,
            recipient: norm,
            masked: entry.to,
            message: msg,
            detail: data.detail || 'Sent via mNotify SMS.'
          };
        });
      }).catch(function (err) {
        return { ok: false, mode: 'live', error: String((err && err.message) || err) };
      });
    });
  }

  function trimText(str, max) {
    var s = String(str || '').replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    return s.slice(0, Math.max(0, max - 1)).trim() + '\u2026';
  }

  /**
   * Trigger 1: Text the item poster (finder or lost-item owner) when someone
   * submits an ownership claim or pickup location lead on browse.html.
   */
  function sendNewClaimAlert(posterUser, item, claimantName, answer, isLead) {
    if (!posterUser || !posterUser.phone) {
      return Promise.resolve({ ok: false, mode: 'skip', error: 'Poster has no phone number on file.' });
    }
    if (posterUser.smsAlerts === false) {
      return Promise.resolve({ ok: false, mode: 'muted', error: 'Poster muted SMS notifications.' });
    }
    var title = trimText(item && item.title, 34) || 'campus item';
    var who = trimText(claimantName, 22) || 'A verified student';
    var note = trimText(answer, 48);
    var code = (item && item.id) ? (' (' + item.id + ')') : '';
    var text = isLead
      ? ('QuadFind: Good news! ' + who + ' sent a pickup lead for "' + title + '"' + code + ': "' + note + '". Check Account & Claims.')
      : ('QuadFind: ' + who + ' submitted a claim on "' + title + '"' + code + '. Review their answer in Account & Claims.');

    return sendSms({
      kind: isLead ? 'lead' : 'claim',
      to_phone: posterUser.phone,
      message: text
    });
  }

  /**
   * Trigger 2: Text the claimant/owner when their claim is approved on my-claims.html.
   */
  function sendClaimApprovedAlert(claimantUser, item, claimType) {
    if (!claimantUser || !claimantUser.phone) {
      return Promise.resolve({ ok: false, mode: 'skip', error: 'Claimant has no phone number on file.' });
    }
    if (claimantUser.smsAlerts === false) {
      return Promise.resolve({ ok: false, mode: 'muted', error: 'Claimant muted SMS notifications.' });
    }
    var title = trimText(item && item.title, 34) || 'campus item';
    var desk = trimText((item && (item.building || item.location)) || 'the listed campus pickup desk', 42);
    var code = (item && item.id) ? (' (' + item.id + ')') : '';
    var text = claimType === 'lead'
      ? ('QuadFind: Thanks for helping return "' + title + '"' + code + '! The owner confirmed recovery on QuadFind.')
      : ('QuadFind: Your claim for "' + title + '"' + code + ' is APPROVED! Collect it at ' + desk + ' with your USTED Student ID.');

    return sendSms({
      kind: 'approved',
      to_phone: claimantUser.phone,
      message: text
    });
  }

  /**
   * Settings Test SMS helper: sends a real test message via mNotify (or previews in Sandbox).
   */
  function sendTestSms(phone, displayName) {
    var first = trimText(String(displayName || 'Student').split(' ')[0], 18) || 'Student';
    return sendSms({
      kind: 'test',
      to_phone: phone,
      message: 'QuadFind: Hi ' + first + ', your mNotify SMS notifications for campus item claims & pickup approvals are active!'
    });
  }

  window.QF = window.QF || {};
  window.QF.sms = {
    isConfigured: isConfigured,
    getStatus: getStatus,
    probeServer: probeServer,
    normalizePhone: normalizePhone,
    maskPhone: maskPhone,
    getRecentLog: readLog,
    sendSms: sendSms,
    sendNewClaimAlert: sendNewClaimAlert,
    sendClaimApprovedAlert: sendClaimApprovedAlert,
    sendTestSms: sendTestSms
  };
})();
