# QuadFind — Refactoring Log & Technical Debt List (Unit 8)

**Project:** QuadFind — Campus Lost & Found Portal  
**Version:** 2.0

---

## 1. Refactoring Log
This log records structural improvements made to QuadFind without breaking existing user functionality, verified by `tests/run-tests.ps1` (6/6 passing) and `tests/automated-tests.html` (14/14 passing).

| Ref ID | Date / Sprint | Area / Files | Before Refactoring | After Refactoring | Benefit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REF-01** | Sprint 2 | `js/storage.js` | Hardcoded trial/seed items (`qf_v1_items`) loaded on every fresh visit. | Removed all seed data, bumped storage prefix to `qf_v2_`, and added automatic purge of legacy `v1` keys. | Clean production-ready initial state with zero fake listings. |
| **REF-02** | Sprint 2 | `js/ui.js`, `css/pages.css` | Single-step mock sign-up with no avatar support. | Refactored into a 2-step `.edu` OTP modal + client-side `180×180` Canvas avatar cropper and Profile Drawer. | Enforces campus-only verification and keeps avatar payloads under ~15 KB. |
| **REF-03** | Sprint 3 | `js/config.js`, `js/email-service.js` | External API settings were coupled to UI logic. | Extracted `window.QF_CONFIG` and a dedicated `QF.email` adapter (`sendOtpEmail`, `sendClaimNotification`) with sandbox fallback. | Clean Separation of Concerns; easy key swap without touching UI code. |
| **REF-04** | Sprint 3 | `js/storage.js`, `sql/schema.sql` | Data persisted only in browser `localStorage`. | Added asynchronous Supabase PostgREST sync (`qf_users`, `qf_items`, `qf_claims`) while preserving `localStorage` as a fast local mirror. | Real PostgreSQL persistence with zero UI latency and offline resilience. |
| **REF-05** | Sprint 4 | `tests/run-tests.ps1`, `tests/automated-tests.html` | Manual browser clicking was required to verify regressions. | Added 20 automated assertions (6 CLI + 14 browser) with automatic `localStorage` backup/restore. | Repeatable regression checks in under 5 seconds. |

---

## 2. Technical Debt List
Known shortcuts or limitations intentionally deferred for post-Week 10 evolution, prioritized by risk and effort.

| Debt ID | Item | Category | Severity | Impact | Planned Resolution |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **TD-01** | Client-side password storage in `qf_users` | Security | **High** | Passwords are stored in plain text in the demo schema instead of salted hashes. | Migrate authentication to Supabase Auth (`supabase.auth.signUp` / OTP magic links). |
| **TD-02** | Permissive RLS policies in `sql/schema.sql` | Security | **High** | Public anon key can read/write tables directly for classroom demo simplicity. | Restrict RLS policies to `auth.uid() = reporter_id` once Supabase Auth is enabled. |
| **TD-03** | Base64 item/avatar photos stored in DB text columns | Performance | **Medium** | Large numbers of base64 images increase row size and bandwidth. | Move image uploads to Supabase Storage buckets and store only public URLs. |
| **TD-04** | No CI workflow running tests on GitHub Pull Requests | QA / DevOps | **Low** | Automated tests must currently be run locally before pushing. | Add a `.github/workflows/test.yml` GitHub Action to run `tests/run-tests.ps1` on every PR. |
| **TD-05** | Static CSS/JS loaded without bundling or minification | Performance | **Low** | Multiple small HTTP requests on initial page load. | Add an optional Vite/esbuild production build step if traffic scales campus-wide. |
