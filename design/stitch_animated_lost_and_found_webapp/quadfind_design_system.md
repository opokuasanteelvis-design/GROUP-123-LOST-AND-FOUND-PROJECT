---
name: "QuadFind"
description: "A warm, trustworthy collegiate design system for a campus lost-and-found web application."
---

## Overview

QuadFind is a campus lost-and-found web platform built for university students and campus staff. The visual language pairs **frosted glassmorphism** with **warm collegiate trustworthiness**: translucent, blurred glass panels float over a soft sage-and-amber tinted canvas, anchored by deep campus forest green for primary actions and warm amber accents for found-item alerts. Motion is responsive and tactile—cards lift smoothly on hover, floating campus item badges drift gently, and authentication drawers slide in with decelerating ease.

## Colors

The palette pairs a deep **Campus Forest** (`#004C22` / `#166534`) primary with a **Warm Amber** (`#D97706`) accent over a soft **Paper Quad** (`#F7FAF3`) surface.

- **Primary:** Deep forest green for primary CTAs, active tabs, and verified student badges.
- **Accent:** Warm amber used sparingly for "Found" status tags, live campus alerts, and key highlights.
- **Surfaces:** Layered off-white and sage-tinted neutrals (`surface`, `surface-container-low`, `surface-container`) create clear hierarchy without heavy drop shadows.

```yaml
colors:
  primary: "#004C22"
  on-primary: "#FFFFFF"
  primary-container: "#166534"
  on-primary-container: "#FFFFFF"
  secondary: "#49654D"
  on-secondary: "#FFFFFF"
  secondary-container: "#CBEBCC"
  on-secondary-container: "#1B3621"
  accent: "#D97706"
  on-accent: "#2A2A2A"
  accent-container: "#FFEDE3"
  on-accent-container: "#4D2600"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  background: "#F7FAF3"
  on-background: "#181D18"
  surface: "#F7FAF3"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5ED"
  surface-container: "#EBEFE8"
  surface-container-high: "#E6E9E2"
  on-surface: "#181D18"
  on-surface-variant: "#404940"
  outline: "#707A6F"
  outline-variant: "#BFC9BD"
  inverse-surface: "#2D322D"
  inverse-on-surface: "#EEF2EB"
```

## Typography

**Plus Jakarta Sans** drives expressive, friendly headlines with tight tracking. **Instrument Sans** handles all body copy, form labels, and navigation with high legibility. **Spline Sans Mono** is reserved for item IDs (`#QF-4082`), timestamps, and `.edu` verification codes.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 52px
    fontWeight: 800
    lineHeight: 58px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.6px
  display-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

The desktop web layout uses a **12-column Fixed-Max-Width Grid** (`max-w-7xl`, `1280px` max) with `24px` page margins on mobile and `48px` on desktop. Spacing follows a strict `4px` / `8px` base grid. Keep component internal padding distinct from section gaps (`64px`–`96px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies on **frosted glassmorphism** over a soft botanical-amber gradient canvas: translucent panels (`bg-surface-container-lowest/75` with `backdrop-blur-md`) paired with crisp semi-transparent `outline-variant/60` borders and subtle tinted ambient shadows (`shadow-lg shadow-primary/5`).

## Shapes

Corners are softly rounded to feel approachable yet structured: `12px` (`md`) for item cards and auth containers, `8px` (`DEFAULT`) for buttons and form inputs, and `9999px` (`full`) for status pills and category chips.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion gives QuadFind its lively campus energy while staying purposeful:
- **What moves:** Auth drawer slide-overs, Sign Up / Log In tab indicators, item cards lifting on hover, staggered entrance reveals for hero elements, and a continuous gentle marquee of recently returned campus items.
- **Duration rhythm:** Micro-interactions (`120ms`–`180ms`) feel snappy; drawers and surface entrances (`280ms`–`350ms`) decelerate smoothly.
- **Restraint:** Animate only `transform`, `opacity`, and color—never layout geometry. Honor `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-lift:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 320ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  drawer-slide:
    duration: 360ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Friendly, direct, and reassuring—like a helpful student union desk. No corporate buzzwords ("reimagine", "elevate", "seamlessly").
- **Capitalisation:** Sentence case for headings, labels, and navigation; title case only for proper campus building names (e.g., *Science Library*, *North Quad*).
- **Terminology:** Always say **Lost** and **Found** (never "Missing" or "Discovered"), **Claim** (never "Request Ownership"), and **Campus ID** or **`.edu` email**.
- **Action labels:** Verb-first outcomes (`Create student account`, `Log in with .edu`, `Report a found item`, `Verify & claim`).
- **Numbers & time:** Relative timestamps (`14m ago`, `2h ago`) and monospace item IDs (`#QF-4082`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
