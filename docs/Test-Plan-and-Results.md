# QuadFind — Test Plan & Automated Test Results

**Project:** QuadFind — Campus Lost & Found Portal  
**Version:** 2.0 (Week 8 Submission)

---

## 1. Test Strategy
QuadFind uses a two-layer testing strategy to verify both static project integrity and live runtime logic:
1. **Automated CLI Regression Suite (`tests/run-tests.ps1`)**: 6 PowerShell assertions verifying file presence, script wiring across all HTML pages, PostgreSQL schema integrity, absence of trial/seed data, OTP/avatar/EmailJS hooks, and brand assets.
2. **Automated Browser Unit & Integration Suite (`tests/automated-tests.html`)**: 14 in-browser JavaScript assertions (`AT-01` through `AT-14`) that execute directly against `js/config.js`, `js/email-service.js`, and `js/storage.js` (backing up and restoring `localStorage` automatically so user data is never touched).
3. **Manual Exploratory & UI Testing**: End-to-end verification of responsive layout, OTP flow, profile photo upload, item reporting, and claim approval on desktop and mobile viewports.

---

## 2. How to Run the Automated Tests

### A. CLI Automated Suite (PowerShell)
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tests/run-tests.ps1
```

### B. Browser Automated Suite
1. Start the local server: `powershell -NoProfile -ExecutionPolicy Bypass -File serve.ps1`
2. Open `http://localhost:8080/tests/automated-tests.html` in any browser.
3. All 14 tests run automatically on page load and display a live Pass/Fail report.

---

## 3. Automated Test Results

### 3.1 CLI Suite Results (`tests/run-tests.ps1`)
Executed on `2026-12-04` — **6 passed, 0 failed (100% pass rate)**.

| Test ID | Test Case | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **CLI-01** | Core HTML pages exist | `index.html`, `browse.html`, `report.html`, `my-claims.html`, `promo.html` present | All 5 files verified | **PASS** |
| **CLI-02** | Script wiring across app pages | All 4 app pages load `config.js`, `email-service.js`, `storage.js`, `ui.js` | All 4 pages wired | **PASS** |
| **CLI-03** | PostgreSQL schema definition | `sql/schema.sql` defines `qf_users`, `qf_items`, and `qf_claims` | All 3 tables present | **PASS** |
| **CLI-04** | Zero trial/seed data | No hardcoded sample items in `js/storage.js` | Clean initial state | **PASS** |
| **CLI-05** | OTP, avatar & EmailJS hooks | `js/ui.js` contains OTP, avatar cropper, and `sendOtpEmail` | All hooks verified | **PASS** |
| **CLI-06** | Brand & background assets | `assets/logo-mark.png` and `assets/site-bg.jpg` exist | Both assets verified | **PASS** |

### 3.2 Browser Unit & Integration Suite (`tests/automated-tests.html`)

| Test ID | Module | Test Description | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **AT-01** | `storage.js` | Clean initial state | `getItems()` returns `[]` (0 trial items) |
| **AT-02** | `storage.js` | Reject non-`.edu` email | `createUser()` rejects `@gmail.com` |
| **AT-03** | `storage.js` | Accept `.edu` registration | `createUser()` creates verified user record |
| **AT-04** | `storage.js` | Prevent duplicate email | Second registration with same `.edu` fails |
| **AT-05** | `storage.js` | Update profile picture | `updateUserAvatar()` persists data URL |
| **AT-06** | `storage.js` | User login & session | `loginUser()` authenticates and sets current user |
| **AT-07** | `storage.js` | Create Lost item | `createItem()` persists Lost listing with `active` status |
| **AT-08** | `storage.js` | Create Found item | `createItem()` persists Found listing with `active` status |
| **AT-09** | `storage.js` | Submit ownership claim | `createClaim()` creates `pending` claim linked to item |
| **AT-10** | `storage.js` | Approve claim resolves item | `updateClaimStatus('approved')` sets item to `resolved` |
| **AT-11** | `storage.js` | Reject claim keeps item active | `updateClaimStatus('rejected')` leaves item `active` |
| **AT-12** | `email-service.js` | EmailJS adapter loaded | `QF.email.sendOtpEmail` & `sendClaimNotification` exist |
| **AT-13** | `email-service.js` | Sandbox fallback when unconfigured | Returns `{ ok: true, mode: 'sandbox' }` without throwing |
| **AT-14** | `storage.js` | Cascading item deletion | `deleteItem()` removes item and all linked claims |

---

## 4. Defect Log & Resolution Summary

| Defect ID | Description | Root Cause | Fix Applied | Status |
| :--- | :--- | :--- | :--- | :--- |
| **DEF-01** | Legacy trial data reappeared on reload | Old `localStorage` key (`qf_v1_items`) still cached | Bumped storage prefix to `qf_v2_` and purged legacy keys on boot | **Closed** |
| **DEF-02** | External EmailJS call failed when API keys were blank | Missing guard for empty `QF_CONFIG` keys | Added `QF.email.isConfigured()` check with graceful sandbox preview fallback | **Closed** |
| **DEF-03** | Supabase network calls blocked offline testing | Synchronous dependency on remote DB | Made Supabase PostgREST sync asynchronous with `localStorage` mirror | **Closed** |
