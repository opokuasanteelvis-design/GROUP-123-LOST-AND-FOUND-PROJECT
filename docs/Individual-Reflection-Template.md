# Individual One-Page Reflection — QuadFind

**Student Name:** [Your Full Name]  
**Student ID:** [Your Student ID]  
**Group:** Group 123 — QuadFind (Campus Lost & Found Portal)  
**Roles Held Across Rotations:**  
- Weeks 1–3: [Role]  
- Weeks 4–6: [Role]  
- Weeks 7–8: [Role]

---

## 1. My Contributions to QuadFind
*(1 short paragraph: describe the specific features, files, tests, or documentation you owned and committed to GitHub.)*

During the 8-week development of QuadFind, I contributed to [e.g., implementing the 6-digit OTP verification and EmailJS integration / designing the Supabase PostgreSQL schema / authoring the automated test suite and SRS UML diagrams]. My commits on the team repository (`GROUP-123-LOST-AND-FOUND-PROJECT`) focused on [specific module or deliverable].

---

## 2. Link to Course Unit 1: [e.g., Requirements Engineering & System Modeling]
*(1 short paragraph: connect a specific concept from this unit to a concrete decision in QuadFind.)*

Applying the concepts from [Unit Name], our team translated the campus lost-and-found problem into formal functional requirements (`FR-01` to `FR-08`) and UML models (Use Case, ERD, and Sequence diagrams) in `docs/SRS-and-Design-Document.md`. Modeling the claim-approval state transition before coding prevented edge-case bugs such as two claimants simultaneously resolving the same item.

---

## 3. Link to Course Unit 2: [e.g., Software Testing, Quality Assurance & Risk Management]
*(1 short paragraph: connect a second course unit to your project experience.)*

From [Unit Name], we implemented both a CLI regression script (`tests/run-tests.ps1`) and an automated browser test suite (`tests/automated-tests.html`) covering `.edu` validation, item CRUD, and cascading deletes. Maintaining a live Risk Register also led us to design a graceful `localStorage` and OTP sandbox fallback so external API outages (Supabase/EmailJS) could never break the user experience.

---

## 4. Key Takeaway & What I Would Improve Next Time
*(3–4 sentences: reflect on rotating roles every 3 weeks, team collaboration on GitHub, and one technical or process improvement you would make in future projects.)*

Rotating roles every 3 weeks gave me a clearer appreciation for how upstream requirements and risk tracking directly affect development and testing velocity. Working on a shared GitHub repository taught me the value of small, atomic commits and clear documentation. In a future iteration, I would add server-side password hashing via Supabase Auth and automated CI checks on every pull request.
