/* ==========================================================
   QuadFind External Services Configuration
   1. Supabase (PostgreSQL database):
      Create a free project at https://supabase.com, run sql/schema.sql
      in the SQL Editor, then paste your Project URL and anon public key.
   2. EmailJS (External OTP & Notification Email Service):
      Create a free account at https://www.emailjs.com, connect an email
      service, create an OTP template with {{to_email}}, {{to_name}},
      {{otp_code}}, {{message}}, then paste your keys below.

   When left blank, QuadFind automatically runs in local fallback /
   sandbox preview mode so development & offline demos always work.
   ========================================================== */
window.QF_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  EMAILJS_PUBLIC_KEY: '',
  EMAILJS_SERVICE_ID: '',
  EMAILJS_TEMPLATE_ID: ''
};
