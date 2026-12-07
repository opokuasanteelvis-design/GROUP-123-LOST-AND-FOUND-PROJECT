# QuadFind — Process Model Justification (Unit 2)

**Project:** QuadFind — Campus Lost & Found Portal  
**Chosen Process Model:** Iterative Agile / Scrum (4 Two-Week Sprints across 8 Weeks)  
**Team:** Group 123 (4 Students, rotating roles every 3 weeks)

---

## 1. Why Iterative Agile / Scrum?
QuadFind is a student-built campus web application with evolving UI/UX expectations (custom dark-glass theme, 6-digit OTP sign-up, profile picture cropping, and cloud database/email integration) and a fixed 8–10 week academic schedule. **Iterative Agile / Scrum** was selected because it delivers a working, testable increment every two weeks while allowing our 4-person team to absorb feedback (such as removing trial data, changing typography, and integrating Supabase + EmailJS) without restarting the project.

### Key Fit Criteria
- **Early Working Increments:** By Sprint 1, stakeholders could interact with the live HTML/CSS pages; by Sprint 2, full auth/CRUD worked end-to-end.
- **Role Rotation Compatibility:** Rotating Project Manager, Lead Developer, Tester, and Documentation Lead every 3 weeks maps cleanly onto sprint boundaries and backlog ownership.
- **Continuous Risk Reduction:** Integrating external services (Supabase PostgreSQL and EmailJS) in Sprint 3 surfaced offline/quota risks early, allowing us to build a `localStorage` and sandbox preview fallback before final testing.

---

## 2. Comparison Against Alternative Process Models

| Process Model | Strengths | Why Not Chosen for QuadFind |
| :--- | :--- | :--- |
| **Waterfall** | Clear upfront documentation and sequential sign-off. | Too rigid for evolving UI/UX feedback; late integration would delay testing Supabase and EmailJS until Week 7–8. |
| **V-Model** | Strong emphasis on verification and test planning tied to each phase. | Assumes stable, unchanging requirements from Week 1; does not accommodate rapid UI prototyping. |
| **Spiral Model** | Strong explicit risk analysis in every cycle. | Overhead of formal risk-analysis prototypes per loop is excessive for a 4-student, 8-week campus project (we instead adopt a lightweight Risk Register inside Scrum). |
| **Iterative Agile / Scrum (Chosen)** | Short 2-week feedback loops, working software every sprint, easy role rotation, and continuous automated testing. | **Best fit** for a small team with evolving requirements and fixed academic milestones. |

---

## 3. How Scrum Ceremonies Operate in Group 123
- **Sprint Planning (Start of each 2-week sprint):** Break milestone goals into small GitHub tasks with story-point estimates.
- **Weekly Check-ins:** Track blockers, review GitHub commits from all 4 members, and update the Risk Register.
- **Sprint Review & Retrospective (End of each sprint):** Demo the working increment on `localhost:8080`, run `tests/run-tests.ps1` and `tests/automated-tests.html`, and hand off rotating roles cleanly.
