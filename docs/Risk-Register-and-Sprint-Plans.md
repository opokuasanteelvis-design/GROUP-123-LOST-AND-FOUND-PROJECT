# QuadFind — Risk Register, Role Rotation & Sprint Plans

**Project:** QuadFind — Campus Lost & Found Portal  
**Duration:** 8 Weeks (4 Two-Week Sprints)  
**Team Size:** 4 Students (Group 123)

---

## 1. 3-Week Role Rotation Schedule

Per the group project brief, the 4 core roles (**Project Manager**, **Lead Developer**, **Tester**, and **Documentation Lead**) rotate every 3 weeks across the 8-week project so every member gains experience across management, engineering, QA, and documentation.

| Team Member | GitHub / Contact | Weeks 1–3 (Rotation 1) | Weeks 4–6 (Rotation 2) | Weeks 7–8 (Rotation 3) |
| :--- | :--- | :--- | :--- | :--- |
| **Elvis Opoku Asante** | `@opokuasanteelvis-design` | Project Manager | Lead Developer | Tester |
| **Godrules1211** | `@Godrules1211` | Lead Developer | Tester | Documentation Lead |
| **Natty Justin** | `@nattyjustinn-rgb` | Tester | Documentation Lead | Project Manager |
| **Samuel Sabbah** | `samuelsabbah198@gmail.com` | Documentation Lead | Project Manager | Lead Developer |

---

## 2. Risk Register

| ID | Risk Description | Likelihood (1–5) | Impact (1–5) | Score | Owner | Mitigation & Contingency Plan | Status |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| **R-01** | Supabase free-tier project pauses after 7 days of inactivity or keys expire before demo | 3 | 4 | **12** | Lead Dev | Keep project active weekly; `storage.js` automatically mirrors to `localStorage` so the live demo never crashes even offline. | Mitigated |
| **R-02** | EmailJS free-tier quota (200 emails/month) exhausted during testing | 2 | 3 | **6** | Tester | Use sandbox preview mode during routine QA; reserve live EmailJS keys for integration testing and the Week 8 demo. | Mitigated |
| **R-03** | Uneven GitHub commit history across team members | 3 | 5 | **15** | Project Manager | Enforce feature branches and require every member to commit their assigned sprint tasks and docs via GitHub. | Active |
| **R-04** | False ownership claims or spam listings | 3 | 4 | **12** | Lead Dev | Enforce `.edu` email + 6-digit OTP verification and require reporter approval before marking an item resolved. | Mitigated |
| **R-05** | Scope creep delaying Week 8 documentation | 2 | 4 | **8** | Docs Lead | Freeze new features at end of Sprint 3; dedicate Sprint 4 to automated testing, SRS/UML, and demo rehearsal. | Mitigated |
| **R-06** | Large uploaded item/profile photos exceeding browser storage limits | 2 | 3 | **6** | UI/UX Lead | Resize and compress profile photos client-side to `180×180` JPEG on canvas before saving. | Mitigated |

---

## 3. Sprint Plans (Weeks 1–8)

### Sprint 1 (Weeks 1–2): Discovery, Proposal & Core UI Shell
- **Goal:** Define problem statement, approve UI aesthetic, and scaffold responsive pages.
- **Deliverables:** `docs/Project-Proposal.docx`, `index.html`, `browse.html`, `report.html`, `my-claims.html`, dark-glass CSS design system (`tokens.css`, `base.css`, `components.css`, `pages.css`), custom wave background & brand logo.

### Sprint 2 (Weeks 3–4): Core Features — Auth, OTP, Profile & CRUD
- **Goal:** Implement end-to-end campus Lost & Found workflows with zero trial data.
- **Deliverables:** `.edu` sign-up with 6-digit OTP verification, `180×180` profile picture cropper & Profile Drawer, Lost/Found reporting form, live search/filter, and claim approval/rejection workflow.

### Sprint 3 (Weeks 5–6): Database, External Service & Promo Media
- **Goal:** Meet external service and database requirements and produce promotional video.
- **Deliverables:** Supabase PostgreSQL schema (`sql/schema.sql`), PostgREST sync in `js/storage.js`, EmailJS OTP & claim notification adapter (`js/email-service.js`), configuration module (`js/config.js`), and 30-second HTML5 promo reel (`promo.html`).

### Sprint 4 (Weeks 7–8): Automated Testing, Final Docs & Demo Prep
- **Goal:** Complete automated test suites, finalize all Week 8 submission documents, and rehearse 10-minute presentation.
- **Deliverables:** `tests/run-tests.ps1` (6 CLI tests), `tests/automated-tests.html` (14 browser tests), `docs/SRS-and-Design-Document.md`, `docs/Test-Plan-and-Results.md`, `docs/Risk-Register-and-Sprint-Plans.md`, `docs/Demo-Presentation-Outline.md`, and individual reflections.

---

## 4. Effort & Story-Point Estimates (Unit 9)

| Sprint | Key Work Packages | Story Points | Estimated Effort (Person-Hours) | Status |
| :--- | :--- | :---: | :---: | :--- |
| **Sprint 1 (Weeks 1–2)** | Proposal, dark-glass UI design system, 4 HTML pages, custom background & logo | 13 | 26 hrs | Completed |
| **Sprint 2 (Weeks 3–4)** | `.edu` OTP sign-up, `180×180` avatar cropper, item CRUD, search/filter, claims | 21 | 40 hrs | Completed |
| **Sprint 3 (Weeks 5–6)** | Supabase PostgreSQL schema & sync, EmailJS adapter, `promo.html` reel | 16 | 30 hrs | Completed |
| **Sprint 4 (Weeks 7–8)** | 20 automated tests, SRS/UML/Design doc, Refactoring log, Risk register & demo prep | 14 | 24 hrs | Completed |
| **Total** | **Full QuadFind Release v2.0** | **64 SP** | **120 hrs** (~30 hrs/member) | **On Track** |
