# QuadFind — Campus Lost & Found Web Application

QuadFind is a responsive campus lost-and-found web application built with **HTML5, CSS3, and vanilla JavaScript**, backed by **Supabase (PostgreSQL)** and **EmailJS** for 6-digit OTP verification and claim alert emails (with automatic `localStorage` and sandbox preview fallback when offline).

## Quick Start (Local Preview)

From PowerShell in this directory, start the included static server:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080
```

Then open <http://localhost:8080/> in your browser.

## 5-Minute Cloud Setup (Supabase + EmailJS)

1. **Supabase PostgreSQL Database:**
   - Create a free project at <https://supabase.com>.
   - Open **SQL Editor**, paste and run `sql/schema.sql` (creates `qf_users`, `qf_items`, and `qf_claims` with RLS policies).
   - Copy your **Project URL** and **Anon Public Key** into `js/config.js` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
2. **EmailJS External Email Service:**
   - Create a free account at <https://www.emailjs.com>, add an email service, and create a template with `{{to_email}}`, `{{subject}}`, and `{{message}}`.
   - Paste your `EMAILJS_PUBLIC_KEY`, `EMAILJS_SERVICE_ID`, and `EMAILJS_TEMPLATE_ID` into `js/config.js`.
   - Leave them blank to run in **Sandbox Preview Mode** (OTP codes display on-screen).

## Automated Tests

- **CLI Regression Suite (6 assertions):**
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\tests\run-tests.ps1
  ```
- **Browser Unit & Integration Suite (14 assertions):**
  Start `serve.ps1` and open <http://localhost:8080/tests/automated-tests.html>.

## Week 8 Submission Documentation (`docs/`)

- `docs/SRS-and-Design-Document.md` — Final SRS, architecture, and 4 Mermaid UML diagrams (Use Case, ERD, Sequence, Activity)
- `docs/Test-Plan-and-Results.md` — Test plan, test cases, and automated test results
- `docs/Risk-Register-and-Sprint-Plans.md` — Risk register, 3-week role rotation schedule, and Sprints 1–4
- `docs/Demo-Presentation-Outline.md` — 10-minute demo script split across 5 team members
- `docs/Individual-Reflection-Template.md` — One-page individual reflection template linking ≥ 2 course units
- `docs/Project-Proposal.docx` — Formal 15-page project proposal (`Project-Proposal.html` & `convert.ps1`)

## Project Structure

- `index.html`, `browse.html`, `report.html`, `my-claims.html`, `promo.html`
- `sql/schema.sql` — PostgreSQL tables & RLS policies
- `js/config.js` — Supabase & EmailJS configuration
- `js/email-service.js` — EmailJS REST adapter (OTP & claim alerts)
- `js/storage.js` — Supabase PostgREST sync + `localStorage` cache (zero trial data)
- `js/ui.js`, `js/home.js`, `js/browse.js`, `js/report.js`, `js/my-claims.js`
- `css/tokens.css`, `css/base.css`, `css/components.css`, `css/pages.css`
- `tests/run-tests.ps1` & `tests/automated-tests.html`
- `assets/logo-mark.png`, `assets/site-bg.jpg`
