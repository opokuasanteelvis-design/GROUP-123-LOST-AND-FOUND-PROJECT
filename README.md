# QuadFind — Campus Lost & Found Portal

**Live Production App (Vercel):** <https://quadfind.vercel.app>  
**GitHub Repository:** <https://github.com/opokuasanteelvis-design/GROUP-123-LOST-AND-FOUND-PROJECT>

> Students and campus staff can report, search, verify, and reclaim lost or found items in one centralized OTP-verified portal so that misplaced belongings are returned quickly and securely across mobile and desktop devices.

## The problem
Students and staff frequently lose ID cards, laptops, keys, and textbooks across lecture halls, libraries, and hostels. Today, they cope by posting in fragmented WhatsApp groups or checking physical noticeboards, where posts get buried within hours and ownership cannot be verified. This matters because replacing lost academic devices and IDs is costly, stressful, and disrupts campus life.

## Core features
1. **3-Step OTP-First Account Sign-Up, Strong Password Rules & Live Camera Profile Photo** — see [docs/SRS-and-Design-Document.md](docs/SRS-and-Design-Document.md)
2. **Report Lost or Found Items** (with category, campus building, date, description, and zoomable high-res photo lightbox) — see [docs/SRS-and-Design-Document.md](docs/SRS-and-Design-Document.md)
3. **Live Search & Multi-Faceted Filtering** (keyword, Lost/Found/Returned status, category, and building across mobile & desktop)
4. **Structured Ownership Claim & Reporter Approval Workflow** (claimants submit proof of ownership; reporters approve/reject in `my-claims.html`)
5. **Cross-Device Cloud PostgreSQL Sync & Serverless Email Alerts** (Neon PostgreSQL via `/api/data` + Gmail SMTP via `/api/send-email`, with automatic offline/sandbox fallback)

Later (out of scope for now): Native mobile app push notifications, QR-code sticker tags for student devices, and campus security desk barcode check-in.

## External service and data
- **External service:** Vercel Serverless Function (`api/send-email.mjs` via Gmail SMTP / `nodemailer`) and optional EmailJS adapter (`js/email-service.js`) for 6-digit OTP verification emails and item claim alert notifications (falls back to on-screen Sandbox Preview when SMTP env vars are not set).
- **Data stored:** Shared **Neon Serverless PostgreSQL (`quadfind-db`)** via Vercel Function (`api/data.mjs`, schema in `sql/schema.sql`) storing `qf_users` (OTP-verified accounts and `180×180` profile avatars), `qf_items` (lost/found listings, photos, and resolution status), and `qf_claims` (ownership verification claims and approval decisions), mirrored to `localStorage` for instant UI rendering across all devices.

## Team (roles rotate every 3 weeks)
| Name | GitHub / Contact | Weeks 1–3 | Weeks 4–6 | Weeks 7–8 |
|------|------------------|-----------|-----------|-----------|
| Elvis Opoku Asante | @opokuasanteelvis-design | Project manager | Lead developer | Tester |
| Godrules1211 | @Godrules1211 | Lead developer | Tester | Documentation lead |
| Natty Justin | @nattyjustinn-rgb | Tester | Documentation lead | Project manager |
| Samuel Sabbah | samuelsabbah198@gmail.com | Documentation lead | Project manager | Lead developer |

*(Full 3-week rotation schedule across Weeks 1–8 is tracked in [docs/Risk-Register-and-Sprint-Plans.md](docs/Risk-Register-and-Sprint-Plans.md).)*

## Process model
**Iterative Agile / Scrum (4 two-week sprints across 8 weeks)** — see [docs/Process-Model-Justification.md](docs/Process-Model-Justification.md)

## Documentation
| File / Folder | Contents |
|---------------|----------|
| [docs/Project-Proposal.docx](docs/Project-Proposal.docx) | Unit 1: Problem statement, scope, and team proposal |
| [docs/Process-Model-Justification.md](docs/Process-Model-Justification.md) | Unit 2: 1-page Agile/Scrum process model justification |
| [docs/SRS-and-Design-Document.md](docs/SRS-and-Design-Document.md) | Units 3–5: Final SRS, design principles/patterns, and 5 UML diagrams (Class, Use Case, ERD, Sequence, Activity) |
| [docs/Test-Plan-and-Results.md](docs/Test-Plan-and-Results.md) | Unit 7: Test plan and 20 automated CLI/browser test cases & results |
| [docs/Refactoring-Log-and-Technical-Debt.md](docs/Refactoring-Log-and-Technical-Debt.md) | Unit 8: Refactoring log and prioritized technical debt list |
| [docs/Risk-Register-and-Sprint-Plans.md](docs/Risk-Register-and-Sprint-Plans.md) | Unit 9: Risk register, 3-week role rotation, sprint plans, and effort estimates |
| [docs/Demo-Presentation-Outline.md](docs/Demo-Presentation-Outline.md) | Unit 10: 10-minute demo and presentation script |
| [docs/Individual-Reflection-Template.md](docs/Individual-Reflection-Template.md) | Unit 10: One-page individual reflection template linking ≥ 2 course units |

## How to run & collaborate

### 1. Live Production Site
Open <https://quadfind.vercel.app> on any phone, tablet, or desktop. Every push to `main` on GitHub automatically deploys to Vercel.

### 2. Collaborator Setup (Clone / Pull Latest Updates)
```bash
# First time:
git clone https://github.com/opokuasanteelvis-design/GROUP-123-LOST-AND-FOUND-PROJECT.git
cd GROUP-123-LOST-AND-FOUND-PROJECT
npm install

# Before starting new work, always pull the latest updates:
git pull origin main
```

### 3. Local Preview
From PowerShell in the project root:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080
```
Then open <http://localhost:8080/> (or run `vercel dev` to test `/api/data` and `/api/send-email` locally).

### 4. Run Automated Tests
- **CLI Suite (6 assertions):**
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\tests\run-tests.ps1
  ```
- **Browser Unit & Integration Suite (14 assertions):**
  Open <http://localhost:8080/tests/automated-tests.html> (or <https://quadfind.vercel.app/tests/automated-tests.html>).
