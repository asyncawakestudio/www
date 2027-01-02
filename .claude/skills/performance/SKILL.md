---
name: performance
description: Assess a web app's front-end and delivery performance — Core Web Vitals, load time, bundle size, caching, images and render path. Run when the owner requests a performance review, before launch, or after major UI or infrastructure changes.
---

# Performance Assessment

Audit the application's performance — how fast it loads, becomes interactive and
stays responsive — against Core Web Vitals and web-performance best practice.
This complements the responsive, accessibility and UX assessments; it focuses on
speed and resource efficiency.

## Context

- **Targets (Core Web Vitals, "good" thresholds):** LCP ≤ 2.5s, INP ≤ 200ms,
  CLS ≤ 0.1, measured at the 75th percentile.
- **Supporting metrics:** TTFB, First Contentful Paint, Total Blocking Time,
  Speed Index, time to interactive, transfer size and request count.
- **References:** Google Web Vitals, Lighthouse, the RAIL model, and
  web-performance optimisation best practice. Budgets matter most on mobile and
  low-bandwidth connections.
- **Scope:** both lab (synthetic, Lighthouse/WebPageTest) and, where available,
  field data (real-user CrUX/RUM).

## Step 1 — Scope

1. Identify the key routes/pages and the critical user journeys (first load,
   repeat load, main interaction).
1. Note the stack: framework, bundler, SSR/CSR/SSG, CDN, image pipeline, hosting.
1. Agree a performance budget (per-metric thresholds and a max transfer size)
   if none exists.

## Step 2 — Automated measurement

Run these where applicable (install any missing tool first):

```shell
# Lab metrics: Core Web Vitals, opportunities, diagnostics
npx lighthouse http://localhost:3000 --form-factor=mobile --throttling-method=simulate --output=json 2>/dev/null
npx lighthouse http://localhost:3000 --preset=desktop --output=json 2>/dev/null

# Bundle size and composition
npx vite-bundle-visualizer 2>/dev/null   # or source-map-explorer / webpack-bundle-analyzer
du -ah client/dist 2>/dev/null | sort -rh | head

# Static checks: render-blocking, unoptimised images, missing lazy-loading
grep -rInE "<script(?![^>]*\b(async|defer)\b)|<img(?![^>]*loading=)" client/ 2>/dev/null

# Response headers: compression, caching, HTTP version
curl -sI -H 'Accept-Encoding: br,gzip' http://localhost:3000 | grep -iE 'content-encoding|cache-control|vary|content-type'
```

## Step 3 — Manual review

- [ ] **Core Web Vitals** — LCP, INP and CLS within budget on mobile; identify
      the LCP element and what delays it.
- [ ] **Critical render path** — CSS/JS not needlessly render-blocking;
      above-the-fold CSS prioritised; scripts `async`/`defer`/module.
- [ ] **JavaScript** — bundle size reasonable; code-splitting per route; tree
      shaking; no large unused dependencies; third-party scripts deferred/limited.
- [ ] **Images & media** — correctly sized, modern formats (WebP/AVIF),
      `srcset`/`sizes`, lazy-loaded below the fold; explicit `width`/`height`
      to avoid layout shift.
- [ ] **Fonts** — subset, `font-display: swap`, preloaded where critical; no
      invisible-text flash.
- [ ] **Caching & delivery** — static assets fingerprinted with long
      `Cache-Control`; HTML revalidated; compression (Brotli/gzip) on; HTTP/2+;
      CDN in front of static assets.
- [ ] **Server / TTFB** — fast server response; SSR/edge caching where it helps;
      database/query latency not on the critical path.
- [ ] **Layout stability (CLS)** — reserved space for media, ads and embeds; no
      late-injected content pushing layout.
- [ ] **Interaction (INP)** — main thread not blocked by long tasks; heavy work
      chunked, deferred or moved off-thread.
- [ ] **Network** — request count reasonable; no redirect chains; preconnect/
      preload for critical origins and resources.

## Step 4 — Document each finding

Use this exact format for every finding:

````markdown
### [PERF-NNN] Finding Name

**Area:** Performance area (e.g. LCP, Bundle size, Caching) and the metric it
affects.

**Observation:** One-line description, with the measured value vs the budget.

**Risk / Impact:** One line on the user impact (which journey/device is slow).

**Severity:** Critical | High | Medium | Low | Informational

**Status:** Open | Fixed (until the next assessment verifies it)

**Steps to reproduce:**
1. Measure [page] with [tool, profile/throttling].
2. Observe [metric] = [value] against a budget of [target].

**Recommendation:** One-line fix recommendation.

**Patch:**
```diff
- old line
+ new line
```

**References:**
- Metric / technique (e.g. web.dev LCP, Lighthouse opportunity)
````

## Step 5 — Severity classification

| Severity | Meaning |
|---|---|
| Critical | A Core Web Vital fails badly on a key journey; the app feels broken/slow |
| High | A metric misses its budget on a common journey/device |
| Medium | Budget missed under specific conditions, or a clear regression risk |
| Low | Minor inefficiency; small saving |
| Informational | Enhancement; no measurable user impact |

## Step 6 — Assemble the report

Write the report with:

1. **Executive summary** — scope, date, devices/throttling tested, the budget,
   finding counts by severity, and headline Core Web Vitals.
1. **Findings** — ordered Critical → Informational, each in the format above.
1. **Appendix A** — Tools and versions used (and the test conditions).
1. **Appendix B** — Metrics table (each key page: LCP / INP / CLS / TTFB /
   transfer size vs budget, Pass/Fail).

## Rules

- Measure before claiming — every finding MUST cite a measured value against a
  stated budget, with the tool and throttling/profile used.
- Prefer mobile, throttled lab runs for the headline numbers; add field data
  when available.
- Every finding MUST include a diff patch or a concrete, specific fix.
- Cross-reference `responsive-design` for layout-shift issues tied to responsive
  media rather than duplicating them.
- Never fabricate numbers. If a page meets every budget, say so in the metrics
  table.
- Write the full report into `docs/performance-report.md`. Replace the existing
  report entirely — it always reflects the current state. Remove fixed findings,
  keep persistent ones with updated status, add new ones; the date, scope,
  conditions and counts must reflect the current run.
- Include these appendixes at the end of the report:

## Appendix A — Tools and Versions

List every tool used (Lighthouse, WebPageTest, bundle analyzer, curl, browser
devtools) with versions, and the exact test conditions (device, network
throttling, cold/warm cache).

## Appendix B — Metrics Table

| Page | LCP | INP | CLS | TTFB | Transfer | Result |
|---|---|---|---|---|---|---|

Record each key page's measured metrics against the budget, with Pass or Fail.
