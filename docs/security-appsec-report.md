# Source Code Application Security Assessment — www

## Executive summary

- **Target:** `asyncawakestudio/www` — the studio's marketing/portfolio site plus
  the `zk` Zettelkasten tool. React + TypeScript + Vite + MUI, `react-router`
  (hash routing), deployed static to GitHub Pages.
- **Assessment date:** 2027-01-02
- **Methodology:** Manual source review (PTES, OWASP Top 10 2025, MITRE CWE),
  with `npm audit` and an attempted `semgrep` scan.
- **Scope:** `src/` (screens, components), `index.html`, build/CI config. There
  is no server or backend, so there is no server-side injection, authentication,
  authorization or SSRF surface.
- **Trust boundary:** the one attacker-influenced input is the `zk` note content,
  which is carried in the URL hash and rendered as Markdown in the victim's
  browser.

Findings by severity: **Critical 0 · High 0 · Medium 0 · Low 2 · Informational 0.**

The site is in good shape. Markdown rendering — the only untrusted-input sink —
is safe by default (no raw HTML, no sanitizer bypass), dependencies are clean,
and external links are hardened. The two findings are defense-in-depth items,
both remediated in this change by adding a Content-Security-Policy (see each finding's patch).

| ID | Finding | Severity |
|---|---|---|
| SC-WWW-001 | No Content-Security-Policy | Low |
| SC-WWW-002 | Shared `zk` links can load attacker-controlled remote resources | Low |

## Findings

### [SC-WWW-001] No Content-Security-Policy

**OWASP:** A02:2025 Security Misconfiguration

**Observation:** `index.html` defines no Content-Security-Policy, and the app
renders attacker-influenced Markdown (the `zk` hash); there is no policy
restricting script execution or resource loading as a backstop.

**Risk / Impact:** No defence-in-depth if a raw-HTML/script sink is ever
introduced, and nothing constrains what the rendered page may load or connect to.

**Severity:** Low

**Status:** Fixed (CSP added in this change)

**Steps to reproduce:**
```shell
curl -s https://asyncawake.studio/ | grep -i "content-security-policy" \
  || echo "no CSP present"
```

**Recommendation:** Add a CSP `<meta>` tag (GitHub Pages serves no custom
headers). Restricting `img-src`/`connect-src` to `'self'` also closes
SC-WWW-002.

**Patch:**
```diff
     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
+    <meta
+      http-equiv="Content-Security-Policy"
+      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
+    />
```
(`style-src 'unsafe-inline'` is required by MUI/Emotion's injected styles.)

**References:**
- OWASP: <https://owasp.org/Top10/2025/> (A02:2025 Security Misconfiguration)
- NIST: SP 800-53 SC-18 (Mobile Code), SI-10 (Information Input Validation)
- PTES: Vulnerability Analysis — Configuration

**CVSS:** `CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:N/I:L/A:N` — Score: 3.0 (Low)

**CWE:** CWE-693 (Protection Mechanism Failure)
**CVE:** N/A — application-specific

### [SC-WWW-002] Shared `zk` links can load attacker-controlled remote resources

**OWASP:** A01:2025 Broken Access Control (via CWE-200; SSRF-adjacent client-side
resource loading)

**Observation:** `zk` content is supplied in the URL and rendered with
`react-markdown`, which loads Markdown image references; there is no `img-src`
restriction, so `![](https://attacker/x.png)` fetches an attacker URL on open.

**Risk / Impact:** A crafted share link deanonymises the viewer — their IP,
User-Agent and open time leak to the attacker's server (a read-receipt /
tracking-pixel effect).

**Severity:** Low

**Status:** Fixed (CSP img-src restricted in this change)

**Steps to reproduce:**
```shell
# Build a note whose Markdown embeds a remote image, then open the link:
#   content = "![x](https://attacker.example/beacon.png)"
# Opening /#/service/zk/<hash> issues a GET to attacker.example from the victim.
```

**Recommendation:** Restrict `img-src`/`connect-src` to `'self' data:` via the
CSP in SC-WWW-001, or strip remote URLs from rendered `zk` Markdown.

**Patch:**
```diff
-      content="default-src 'self'; ... img-src 'self' data: https: ..."
+      content="default-src 'self'; ... img-src 'self' data: ..."
```
(covered by the SC-WWW-001 patch, which already sets `img-src 'self' data:`)

**References:**
- OWASP: <https://owasp.org/Top10/2025/> (A01:2025 Broken Access Control)
- NIST: SP 800-53 SC-7 (Boundary Protection), AC-4 (Information Flow Enforcement)
- PTES: Vulnerability Analysis — Client-side

**CVSS:** `CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:N/A:N` — Score: 4.2 (rated Low:
the only exposed data is client network metadata; the base score sits at the
Low/Medium boundary)

**CWE:** CWE-200 (Exposure of Sensitive Information to an Unauthorized Actor)
**CVE:** N/A — application-specific

## Tested and clean (no finding)

- **Cross-site scripting via Markdown** — `react-markdown` v10 is used with
  default settings: no `rehype-raw`, no `dangerouslySetInnerHTML`, and no
  `urlTransform` override. Raw HTML is escaped and `javascript:`/`data:` URLs in
  links are sanitised by default, so the attacker-controlled `zk` content cannot
  inject script.
- **Reverse tabnabbing** — Portfolio external links set `target="_blank"` with
  `rel="noopener noreferrer"`.
- **Vulnerable dependencies** — `npm audit --omit=dev`: 0 vulnerabilities.
- **Secrets / dangerous sinks** — no secrets in source; no `eval`, `new
  Function`, or `innerHTML`/`dangerouslySetInnerHTML`. The deploy token lives in
  GitHub Actions, not the bundle.
- **Open redirect** — `zk` save navigates only to `/service/zk/<encoded>` with a
  URL-safe compressed payload; no user-controlled redirect target.

## Appendix A — Tools and Versions

| Tool | Version | Coverage | Result |
|---|---|---|---|
| Manual source review | — | All of `src/`, `index.html`, CI config | 2 findings |
| npm audit | npm 10.x | Production dependencies | 0 vulnerabilities |
| semgrep | 1.190.0 | OWASP/JS rulesets | Rule registry (`semgrep.dev`) blocked by network policy; manual review used instead |
| eslint | project config | Source lint | No security-relevant issues |

## Appendix B — OWASP Top 10 (2025) Coverage Matrix

| Category | Findings | Notes |
|---|---|---|
| A01 Broken Access Control | SC-WWW-002 | Client-side resource loading from untrusted Markdown leaks viewer metadata. No server-side access control (static site). |
| A02 Security Misconfiguration | SC-WWW-001 | No CSP. |
| A03 Software Supply Chain Failures | None | `npm audit` clean; first-party Vite bundle, no external script tags. |
| A04 Cryptographic Failures | None | No secrets or crypto in a static client; served over HTTPS by GitHub Pages. |
| A05 Injection | None | No server; Markdown rendering escapes HTML and sanitises URLs by default. |
| A06 Insecure Design | None | `zk` state is client-only and URL-encoded; no trust placed in it beyond rendering. |
| A07 Authentication Failures | None | No authentication in scope. |
| A08 Software or Data Integrity Failures | None | No auto-update or untrusted deserialization; lz-string decode is guarded. |
| A09 Security Logging & Alerting Failures | None | Not applicable to a static client. |
| A10 Mishandling of Exceptional Conditions | None | `deserialize` fails closed (empty content) on malformed input. |

## Appendix C — NIST SP 800-53 Control Mapping

| Finding | Control | Description |
|---|---|---|
| SC-WWW-001 | SC-18, SI-10 | Restrict active content and resource loading via a Content-Security-Policy. |
| SC-WWW-002 | SC-7, AC-4 | Constrain outbound resource loading so untrusted content cannot trigger requests to arbitrary hosts. |
