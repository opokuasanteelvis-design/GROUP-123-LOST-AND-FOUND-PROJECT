/* ==========================================================
   QuadFind External Email Service
   1. Primary: Vercel Serverless Function (/api/send-email) via Gmail SMTP
   2. Secondary: EmailJS REST API (if configured in js/config.js)
   3. Fallback: Sandbox Preview mode when neither is configured
   ========================================================== */
(function () {
  'use strict';

  var API_ROUTE = '/api/send-email';
  var EMAILJS_ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';
  var serverConfigured = false;
  var probePromise = null;

  function cfg() {
    return window.QF_CONFIG || {};
  }

  function hasEmailJs() {
    var c = cfg();
    return !!(
      String(c.EMAILJS_PUBLIC_KEY || '').trim() &&
      String(c.EMAILJS_SERVICE_ID || '').trim() &&
      String(c.EMAILJS_TEMPLATE_ID || '').trim()
    );
  }

  function probeServer() {
    if (probePromise) return probePromise;
    if (typeof fetch !== 'function' || window.location.protocol === 'file:') {
      probePromise = Promise.resolve(false);
      return probePromise;
    }
    probePromise = fetch(API_ROUTE, { method: 'GET', cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        serverConfigured = !!(data && data.configured);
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
    return serverConfigured || hasEmailJs();
  }

  function sendViaServer(params) {
    return fetch(API_ROUTE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || !data.ok) {
          return { ok: false, mode: 'live', error: data.error || ('Email API HTTP ' + res.status) };
        }
        return { ok: true, mode: 'live', detail: data.detail || 'Sent via Vercel Function.' };
      });
    }).catch(function (err) {
      return { ok: false, mode: 'live', error: String(err && err.message || err) };
    });
  }

  function sendViaEmailJs(params) {
    var c = cfg();
    return fetch(EMAILJS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: String(c.EMAILJS_SERVICE_ID || '').trim(),
        template_id: String(c.EMAILJS_TEMPLATE_ID || '').trim(),
        user_id: String(c.EMAILJS_PUBLIC_KEY || '').trim(),
        template_params: params
      })
    }).then(function (res) {
      if (!res.ok) {
        return res.text().catch(function () { return ''; }).then(function (txt) {
          var detail = String(txt || '').trim();
          return {
            ok: false,
            mode: 'live',
            error: detail ? ('EmailJS error (' + res.status + '): ' + detail) : ('EmailJS HTTP ' + res.status)
          };
        });
      }
      return { ok: true, mode: 'live', detail: 'Sent via EmailJS.' };
    }).catch(function (err) {
      return { ok: false, mode: 'live', error: String(err && err.message || err) };
    });
  }

  function sendEmail(params) {
    return probeServer().then(function (srvReady) {
      if (srvReady) return sendViaServer(params);
      if (hasEmailJs()) return sendViaEmailJs(params);
      return { ok: true, mode: 'sandbox', detail: 'SMTP/EmailJS not configured; delivered via Sandbox Preview.' };
    });
  }

  function formatExpiryTime(minutesFromNow) {
    var d = new Date(Date.now() + (minutesFromNow || 5) * 60 * 1000);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function sendOtpEmail(email, name, otpCode) {
    var cleanEmail = String(email || '').trim();
    var cleanName = String(name || 'Student').trim() || 'Student';
    var expiryClock = formatExpiryTime(5);
    return sendEmail({
      kind: 'otp',
      to_email: cleanEmail,
      email: cleanEmail,
      user_email: cleanEmail,
      recipient: cleanEmail,
      to_name: cleanName,
      name: cleanName,
      user_name: cleanName,
      from_name: 'QuadFind Campus Lost & Found',
      otp_code: otpCode,
      passcode: otpCode,
      code: otpCode,
      otp: otpCode,
      time: expiryClock + ' (5 minutes)',
      subject: 'Your QuadFind Verification Code: ' + otpCode,
      message: 'Your 6-digit QuadFind email verification code is ' + otpCode + '. It expires in 5 minutes.'
    });
  }

  function sendClaimNotification(toEmail, itemTitle, itemId, claimantName, answer) {
    var cleanEmail = String(toEmail || '').trim();
    var msg = (claimantName || 'A verified member') + ' submitted an ownership check for ' + itemTitle + ': "' + answer + '".';
    return sendEmail({
      kind: 'claim',
      to_email: cleanEmail,
      email: cleanEmail,
      user_email: cleanEmail,
      recipient: cleanEmail,
      to_name: 'QuadFind Member',
      name: 'QuadFind Member',
      from_name: 'QuadFind Campus Lost & Found',
      otp_code: itemId,
      passcode: itemId,
      code: itemId,
      time: formatExpiryTime(60),
      subject: 'New claim on ' + itemTitle,
      message: msg
    });
  }

  window.QF = window.QF || {};
  window.QF.email = {
    isConfigured: isConfigured,
    probeServer: probeServer,
    sendOtpEmail: sendOtpEmail,
    sendClaimNotification: sendClaimNotification
  };
})();
