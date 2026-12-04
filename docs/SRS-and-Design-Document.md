# QuadFind — Software Requirements Specification (SRS) & System Design Document

**Project:** QuadFind — Campus Lost & Found Portal  
**Team:** Group 123 (5 Members)  
**Repository:** `https://github.com/opokuasanteelvis-design/GROUP-123-LOST-AND-FOUND-PROJECT`  
**Version:** 2.0 (Final Week 8 Submission)

---

## 1. Introduction

### 1.1 Purpose
This document specifies the functional, non-functional, and architectural requirements for **QuadFind**, a web-based campus Lost & Found portal that helps students and staff report, search, verify, and reclaim lost or found items on campus.

### 1.2 Scope
QuadFind replaces fragmented WhatsApp groups and physical noticeboards with a centralized, `.edu`-verified web application featuring:
1. **Campus Account Onboarding with 6-Digit OTP Verification** and client-side profile picture cropping (`180×180` JPEG).
2. **Item Reporting (Lost & Found)** with category, campus location, date, description, and photo upload.
3. **Live Search & Multi-Faceted Filtering** (keyword, Lost/Found status, category, location).
4. **Structured Claim & Approval Workflow** where finders review proof-of-ownership answers before approving or rejecting claims.
5. **Cloud Database Persistence (Supabase PostgreSQL)** and **External Email Notifications (EmailJS)** with automatic offline/sandbox fallback.

### 1.3 Target Users
- **Student / Staff Reporter:** Posts lost or found items and reviews incoming claims.
- **Student / Staff Claimant:** Searches listings and submits ownership verification claims.
- **Unauthenticated Visitor:** Browses active listings; must sign in with a verified `.edu` account to post or claim.

---

## 2. Functional Requirements

| ID | Feature | Requirement Description |
| :--- | :--- | :--- |
| **FR-01** | `.edu` Registration & OTP | The system shall require a valid `.edu` email address during sign-up, generate a 6-digit OTP, dispatch it via EmailJS (or sandbox preview when unconfigured), and block account activation until the OTP is verified. |
| **FR-02** | Profile Picture & Drawer | Authenticated users shall be able to upload a profile picture (auto-cropped to `180×180` JPEG in the browser) and manage their profile from the Profile Drawer. |
| **FR-03** | Report Lost/Found Item | Authenticated users shall be able to create a Lost or Found listing with title, type (`lost`/`found`), category, campus location, date, description, and optional item photo. |
| **FR-04** | Browse, Search & Filter | Any user shall be able to filter listings by keyword, type (`all`/`lost`/`found`), category, and campus building in real time. |
| **FR-05** | Submit Ownership Claim | Authenticated users shall be able to submit a claim on an active item with a proof-of-ownership message, triggering an EmailJS notification to the item reporter. |
| **FR-06** | Approve / Reject Claims | The item reporter shall be able to approve or reject pending claims in `my-claims.html`; approving a claim marks the item as `resolved` and closes competing claims. |
| **FR-07** | Delete Own Listing | The item reporter shall be able to delete their own listing, cascading deletion to all associated claims. |
| **FR-08** | Cloud Database Sync | All users, items, and claims shall persist to Supabase PostgreSQL (`qf_users`, `qf_items`, `qf_claims`) via PostgREST and mirror to `localStorage` for instant UI rendering. |

---

## 3. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Usability** | Responsive dark-glass architectural UI (`Space Grotesk` + `DM Sans` + `JetBrains Mono`) usable on desktop and mobile viewports without horizontal overflow. |
| **Performance** | Zero-build static frontend (HTML5/CSS3/Vanilla JS) loads in under 1.5s; search and filter updates render in < 50ms client-side. |
| **Security & Privacy** | `.edu` email domain enforcement, 6-digit OTP verification on sign-up, client-side HTML escaping (`escapeHtml`) to prevent XSS, and Row-Level Security (RLS) policies on Supabase tables. |
| **Reliability** | Graceful degradation: if Supabase or EmailJS keys are not configured or offline, the app falls back cleanly to `localStorage` and on-screen OTP sandbox preview without crashing. |
| **Maintainability** | Modular separation of concerns across `js/config.js`, `js/email-service.js`, `js/storage.js`, `js/ui.js`, and page-specific controllers (`home.js`, `browse.js`, `report.js`, `my-claims.js`). |

---

## 4. System Architecture & External Interfaces

- **Frontend:** Static HTML5 (`index.html`, `browse.html`, `report.html`, `my-claims.html`, `promo.html`), modular CSS (`tokens.css`, `base.css`, `components.css`, `pages.css`), and Vanilla JS.
- **Database (Supabase PostgreSQL):** Connected via PostgREST (`REST /rest/v1/qf_users`, `/rest/v1/qf_items`, `/rest/v1/qf_claims`) configured in `js/config.js` and defined in `sql/schema.sql`.
- **External Service (EmailJS):** REST API (`https://api.emailjs.com/api/v1.0/email/send`) wrapped in `js/email-service.js` for 6-digit OTP emails and claim alert emails.

---

## 5. UML Diagrams

### 5.1 Use Case Diagram
```mermaid
flowchart LR
    Visitor["Visitor (Unauthenticated)"]
    Student["Verified .edu User"]
    EmailJS["EmailJS API (External Service)"]
    Supabase["Supabase PostgreSQL (Database)"]

    UC1["Browse & Filter Items"]
    UC2["Sign Up with .edu + 6-Digit OTP"]
    UC3["Upload Profile Picture"]
    UC4["Report Lost or Found Item"]
    UC5["Submit Ownership Claim"]
    UC6["Approve / Reject Claims"]

    Visitor --> UC1
    Visitor --> UC2
    Student --> UC1
    Student --> UC3
    Student --> UC4
    Student --> UC5
    Student --> UC6

    UC2 --> EmailJS
    UC5 --> EmailJS
    UC2 --> Supabase
    UC4 --> Supabase
    UC5 --> Supabase
    UC6 --> Supabase
```

### 5.2 Entity-Relationship Diagram (PostgreSQL Schema)
```mermaid
erDiagram
    QF_USERS {
        text id PK
        text name
        text email UK
        text password
        text avatar
        boolean verified
        timestamptz created_at
    }
    QF_ITEMS {
        text id PK
        text type
        text title
        text category
        text location
        text date_occurred
        text description
        text photo
        text status
        text reporter_id FK
        text reporter_name
        text reporter_email
        timestamptz created_at
    }
    QF_CLAIMS {
        text id PK
        text item_id FK
        text item_title
        text claimant_id FK
        text claimant_name
        text claimant_email
        text message
        text status
        timestamptz created_at
    }

    QF_USERS ||--o{ QF_ITEMS : "reports"
    QF_USERS ||--o{ QF_CLAIMS : "submits"
    QF_ITEMS ||--o{ QF_CLAIMS : "receives"
```

### 5.3 Sequence Diagram — OTP Sign-Up & Claim Notification
```mermaid
sequenceDiagram
    actor User
    participant UI as "QuadFind UI (ui.js / browse.js)"
    participant Email as "EmailJS Service (email-service.js)"
    participant Store as "Storage Layer (storage.js)"
    participant DB as "Supabase PostgreSQL"

    User->>UI: Enter name, .edu email, password
    UI->>Email: sendOtpEmail(email, 6-digit OTP)
    Email-->>User: Deliver OTP email (or Sandbox Preview)
    User->>UI: Submit 6-digit OTP
    UI->>Store: createUser(userRecord)
    Store->>DB: POST /rest/v1/qf_users
    DB-->>Store: 201 Created
    Store-->>UI: Session active

    User->>UI: Submit claim on found item
    UI->>Store: createClaim(claimRecord)
    Store->>DB: POST /rest/v1/qf_claims
    UI->>Email: sendClaimNotification(reporterEmail, itemTitle)
    Email-->>UI: 200 OK
```

### 5.4 Activity Diagram — Claim Resolution Workflow
```mermaid
flowchart TD
    A["Claimant opens item in browse.html"] --> B{"Signed in with .edu?"}
    B -- No --> C["Open Auth Modal & Verify OTP"]
    C --> D["Submit Proof-of-Ownership Claim"]
    B -- Yes --> D
    D --> E["Save Claim (status: pending) & Email Reporter"]
    E --> F["Reporter opens my-claims.html"]
    F --> G{"Reporter Decision"}
    G -- Approve --> H["Claim -> approved; Item -> resolved"]
    G -- Reject --> I["Claim -> rejected; Item remains active"]
```
