# QuadFind — 10-Minute Demo & Presentation Outline

**Total Time:** 10 Minutes (2 minutes per team member)  
**Setup Checklist Before Presenting:**
- Start local server (`serve.ps1`) or open the live GitHub Pages URL.
- Have `index.html`, `tests/automated-tests.html`, `promo.html`, and Supabase Table Editor open in browser tabs.

---

## Presentation Flow

| Time | Presenter | Section | Key Talking Points & Live Actions |
| :--- | :--- | :--- | :--- |
| **0:00 – 1:30** | **Member 1** | **1. Problem & Vision** | Explain why campus WhatsApp groups and physical noticeboards fail for lost items. Play the 30-second `promo.html` intro reel (or show the landing page hero). |
| **1:30 – 3:30** | **Member 2** | **2. Live Demo — Onboarding & OTP** | Register a new `.edu` account live, show the 6-digit OTP verification via EmailJS (or sandbox preview), and upload a profile picture in the Profile Drawer. |
| **3:30 – 6:00** | **Member 3** | **3. Live Demo — Report, Search & Claim** | Post a Found item in `report.html`, filter/find it in `browse.html`, submit a proof-of-ownership claim, and approve it in `my-claims.html` (showing status change to `resolved`). |
| **6:00 – 8:00** | **Member 4** | **4. Architecture, Database & External Service** | Walk through the System Architecture & UML diagrams (`docs/SRS-and-Design-Document.md`), show rows persisted in Supabase PostgreSQL (`qf_users`, `qf_items`, `qf_claims`), and explain the EmailJS integration. |
| **8:00 – 10:00** | **Member 5** | **5. Automated Testing, Risk & Lessons Learned** | Open `tests/automated-tests.html` (14/14 passing) and show `tests/run-tests.ps1` (6/6 passing). Summarize 3-week role rotation, key risks mitigated, and Q&A. |
