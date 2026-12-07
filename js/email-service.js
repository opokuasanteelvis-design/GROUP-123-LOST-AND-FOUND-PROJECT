/* ==========================================================
   QuadFind External Email Service (EmailJS REST API)
   Sends real 6-digit OTP verification emails and claim alerts
   when EMAILJS_* keys are configured in js/config.js.
   Falls back gracefully to Sandbox Preview mode when unconfigured.
   ========================================================== */
(function () {
  'use strict';

  var ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';

  function cfg() {
    return window.QF_CONFIG || {};
  }

  function isConfigured() {
    var c = cfg();
    return !!(c.EMAILJS_PUBLIC_KEY && c.EMAILJS_SERVICE_ID && c.EMAILJS_TEMPLATE_ID);
  }

  function sendEmail(params) {
    if (!isConfigured()) {
      return Promise.resolve({ ok: true, mode: 'sandbox', detail: 'EmailJS keys not set; delivered via Sandbox Preview.' });
    }
    var c = cfg();
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: c.EMAILJS_SERVICE_ID,
        template_id: c.EMAILJS_TEMPLATE_ID,
        user_id: c.EMAILJS_PUBLIC_KEY,
        template_params: params
      })
    }).then(function (res) {
      if (!res.ok) return { ok: false, mode: 'live', detail: 'EmailJS HTTP ' + res.status };
      return { ok: true, mode: 'live', detail: 'Sent via EmailJS.' };
    }).catch(function (err) {
      return { ok: false, mode: 'live', detail: String(err && err.message || err) };
    });
  }

  function sendOtpEmail(email, name, otpCode) {
    return sendEmail({
      to_email: email,
      to_name: name || 'Student',
      otp_code: otpCode,
      subject: 'Your QuadFind Verification Code: ' + otpCode,
      message: 'Your 6-digit QuadFind email verification code is ' + otpCode + '. It expires in 5 minutes.'
    });
  }

  function sendClaimNotification(toEmail, itemTitle, itemId, claimantName, answer) {
    return sendEmail({
      to_email: toEmail,
      to_name: 'QuadFind Member',
      otp_code: itemId,
      subject: 'New claim on ' + itemTitle + ' (' + itemId + ')',
      message: (claimantName || 'A verified student') + ' submitted an ownership check for ' + itemTitle + ': "' + answer + '".'
    });
  }

  window.QF = window.QF || {};
  window.QF.email = {
    isConfigured: isConfigured,
    sendOtpEmail: sendOtpEmail,
    sendClaimNotification: sendClaimNotification
  };
})();
