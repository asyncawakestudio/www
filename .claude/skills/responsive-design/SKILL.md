---
name: responsive-design
description: Assess a web UI's responsiveness across viewports, devices and orientations — breakpoints, fluid layout, touch targets, media and typography. Run when the owner requests a responsive/cross-device review, before launch, or after major UI changes.
---

# Responsive Design Assessment

Audit the client UI for responsiveness — that it adapts cleanly across viewport
sizes, devices, orientations and input types. This complements the accessibility
(WCAG) and usability (UX) assessments; it focuses on layout behaviour rather
than conformance or heuristics.

## Context

- **Goal:** One codebase that is usable and legible from small phones to large
  desktops, in both orientations, on touch and pointer.
- **References:** responsive web design best practice (fluid grids, flexible
  media, media/container queries); the mobile-relevant WCAG 2.2 criteria —
  1.4.10 Reflow, 1.3.4 Orientation, 1.4.4 Resize Text, 2.5.8 Target Size
  (cross-reference `compliance-wcag`, don't duplicate).
- **Target range:** 320px up to large desktop widths; portrait and landscape;
  touch and mouse/keyboard.

## Step 1 — Scope

1. Identify every page/route and key interactive component (nav, tables, forms,
   modals, media, data grids).
1. List the UI framework and CSS approach (Tailwind, CSS modules, etc.) and any
   component library.
1. Note the declared breakpoints and the target devices/browsers.

## Step 2 — Automated scanning

Run these where applicable (install any missing tool first):

```shell
# Mobile performance + viewport/tap-target audit
npx lighthouse http://localhost:3000 --preset=desktop --output=json 2>/dev/null
npx lighthouse http://localhost:3000 --form-factor=mobile --output=json 2>/dev/null

# Render each route at a range of widths and flag horizontal overflow
npx playwright test 2>/dev/null   # with a viewport matrix: 320, 375, 768, 1024, 1440

# Static checks: viewport meta, fixed px widths, non-fluid media
grep -rInE "width:\s*[0-9]+px|<meta name=\"viewport\"|overflow-x" client/ 2>/dev/null
```

## Step 3 — Manual review

Check across at least 320 / 375 / 768 / 1024 / 1440px, portrait and landscape:

- [ ] **Viewport meta** — `width=device-width, initial-scale=1`; no
      `user-scalable=no` / `maximum-scale=1` that blocks zoom.
- [ ] **No horizontal scroll / overflow** at any width down to 320px.
- [ ] **Reflow (WCAG 1.4.10)** — content reflows to a single column at 320px
      without loss of content or function.
- [ ] **Breakpoints** — layout changes are driven by content, not a handful of
      device-specific widths; no dead zones between breakpoints.
- [ ] **Fluid layout** — grids/flex adapt; no fixed-px container widths that
      overflow small screens.
- [ ] **Flexible media** — images/video/iframes scale (`max-width:100%`),
      use responsive `srcset`/sizes, and don't push layout.
- [ ] **Typography** — readable sizes on mobile; fluid/rem units; line length
      stays comfortable; text resizes to 200% (WCAG 1.4.4) without clipping.
- [ ] **Touch targets (WCAG 2.5.8)** — interactive targets ≥ 24×24 CSS px
      (ideally ≥ 44px), with adequate spacing.
- [ ] **Navigation** — the nav collapses to an accessible mobile pattern
      (drawer/menu) that is keyboard- and screen-reader-operable.
- [ ] **Tables & data grids** — wrap, scroll within a container, or restructure
      on small screens rather than breaking the page.
- [ ] **Forms** — inputs and labels stack cleanly; correct `inputmode`/`type`
      for mobile keyboards; no zoom-on-focus trap from sub-16px inputs on iOS.
- [ ] **Orientation (WCAG 1.3.4)** — works in both portrait and landscape;
      not locked unless essential.
- [ ] **Sticky/fixed elements** — headers/footers/modals don't obscure content
      or the focused element on small viewports.
- [ ] **Hover/pointer** — no function available only on hover; works on touch.

## Step 4 — Document each finding

Use this exact format for every finding:

````markdown
### [RWD-NNN] Finding Name

**Area:** Responsive area (e.g. Reflow, Touch targets, Media), with the aligned
WCAG criterion where one applies.

**Observation:** One-line description of what was found, with the viewport(s).

**Risk / Impact:** One line on the user impact (which devices/users are affected).

**Severity:** Critical | High | Medium | Low | Informational

**Status:** Open | Fixed (until the next assessment verifies it)

**Steps to reproduce:**
1. Open [page] at [viewport, orientation].
2. [Action].
3. [What breaks].

**Recommendation:** One-line fix recommendation.

**Patch:**
```diff
- old line
+ new line
```

**References:**
- Responsive area / technique
- WCAG (if applicable): the aligned success criterion
````

## Step 5 — Severity classification

| Severity | Meaning |
|---|---|
| Critical | Page unusable at a common viewport (content cut off, controls unreachable) |
| High | Major breakage at a common viewport; workaround is unreasonable |
| Medium | Degraded layout under specific conditions |
| Low | Minor visual issue |
| Informational | Enhancement; no functional impact |

## Step 6 — Assemble the report

Write the report with:

1. **Executive summary** — scope, date, viewport/device matrix tested, finding
   counts by severity.
1. **Findings** — ordered Critical → Informational, each in the format above.
1. **Appendix A** — Tools and versions used (and the viewport matrix).
1. **Appendix B** — Viewport coverage matrix (each key page × each tested width:
   Pass / Fail, finding IDs).

## Rules

- Test the full width range down to 320px, in both orientations.
- Every finding MUST name the viewport(s) where it occurs and include a diff
  patch or concrete fix.
- Cross-reference `compliance-wcag` for reflow, orientation, resize-text and
  target-size criteria rather than duplicating those findings.
- Never fabricate findings. If a page is fully responsive, mark it Pass in the
  coverage matrix.
- Write the full report into `docs/responsive-report.md`. Replace the existing
  report entirely — the file always reflects the current state. Remove fixed
  findings, keep persistent ones with updated status, add new ones; the date,
  scope and counts must reflect the current run.
- Include these appendixes at the end of the report:

## Appendix A — Tools and Versions

List every tool used (manual review, Lighthouse, Playwright, grep checks,
browser devtools device emulation) with versions and what each covered. Note any
tool attempted but unavailable, and the exact viewport matrix tested.

## Appendix B — Viewport Coverage Matrix

| Page / Component | 320 | 375 | 768 | 1024 | 1440 | Findings |
|---|---|---|---|---|---|---|

Record Pass or Fail per page per width, with finding IDs.
