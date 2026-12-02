# QuadFind — Campus Lost & Found Web Application

QuadFind is a responsive campus lost-and-found web application built with plain **HTML5, CSS3, and vanilla JavaScript** (no framework or build step required).

## Quick Start (Local Preview)

From PowerShell in this directory, start the included static server:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080
```

Then open <http://localhost:8080/> in your browser.

## Project Structure

- `index.html` — Landing page (hero, `.edu` sign-up / log-in card, live marquee of recent campus turn-ins, interactive 3-step verification timeline, campus desk hours)
- `browse.html` — Campus feed with search, building filter, sort, status tabs (`All`, `Found`, `Lost`, `Returned`), category chips, and slide-over claim drawer
- `report.html` — Unified `Lost item` / `Found item` submission form with client-side validation and resized photo upload
- `my-claims.html` — Signed-in student dashboard to track submitted claims, simulate campus desk approval (demo), and manage reported items
- `assets/site-bg.jpg` — Widescreen indigo-violet wave background
- `css/`
  - `tokens.css` — Design tokens (colors, typography, spacing, radii, motion curves)
  - `base.css` — Reset, typography scale, layout utilities, keyframes, `prefers-reduced-motion`
  - `components.css` — Frosted-glass header, footer, cards, badges, tabs, chips, inputs, slide-over drawers, toast
  - `pages.css` — Page-specific layouts
- `js/`
  - `storage.js` — Dedicated `localStorage` data-access module (`QF.data`), ready to swap for a backend API in Phase 2
  - `ui.js` — Shared header/footer, accessible drawer focus trap, simulated `.edu` auth, and UI helpers
  - `home.js`, `browse.js`, `report.js`, `my-claims.js` — Page controllers
- `docs/`
  - `Project-Proposal.docx` — Formal 15-page project proposal for the 5-member team
  - `Project-Proposal.html` & `convert.ps1` — Editable proposal source and Word conversion script
