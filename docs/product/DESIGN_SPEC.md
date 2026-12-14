# PillarPoint.ai: design spec (landing page + app)

The approved design lives in `design/`:

| File | What it is |
|---|---|
| `design/preview/landing.html` | **Standalone preview** of the landing page. Open it in a browser. This is the visual and copy source of truth. |
| `design/preview/app-*.html` | Standalone previews of the 6 app screens: Overview, Findings, Compare vendors, Test cases, Rules, Connections. The sidebar links between them work. |
| `design/source/*.dc.html` | Original design-canvas source (Claude Design format). Reference only; **don't ship it**: rebuild in the real stack. |

Rebuild the landing page in `website/` (Next.js + Tailwind). Copy goes in `website/src/content/site.ts` only (AGENTS.md rule). Match the preview **pixel-close at 1440 px and at 390 px**.

## 1. Tokens

| Token | Value | Use |
|---|---|---|
| `ink` | `#0E1726` | Text, dark band (Independence section) |
| `ink-muted` | `#475467` | Secondary text (passes 4.5:1 on white and on `paper`) |
| `ink-soft` | `#344054` | Chips, labels |
| `paper` | `#F6F7F5` | Page background |
| `surface` | `#FFFFFF` | Cards, header, alternating sections |
| `line` | `#E2E5EA` | Borders and dividers |
| `line-strong` | `#D0D5DD` | Secondary button borders |
| `accent` | `#1F4FD6` | Primary buttons, links, active nav, the ".ai" in the wordmark |
| `accent-soft` | `#EEF2FF` | Banner, selected rows, agent chat bubbles |
| `critical` / `critical-bg` / `critical-text` | `#B42318` / `#FEE4E2` / `#912018` | Critical findings, mismatched facts |
| `major` / `major-bg` / `major-text` | `#B54708` / `#FEF0C7` / `#7A2E0E` | Major findings |
| `ok` / `ok-bg` / `ok-text` | `#067647` / `#DCFAE6` / `#05603A` | Matched facts, passed checks |
| `neutral-bg` | `#F2F4F7` | Minor findings, neutral chips, customer bubbles |
| `on-dark-accent` | `#A4BCFD` | Eyebrows and numbers on the dark band |

**One colour meaning everywhere:** red = critical / mismatch, amber = major, grey = minor or not evaluable, green = matches the fact. Never use status colours decoratively.

**Type:** IBM Plex Sans (400/500/600/700) for everything; IBM Plex Mono (400/500) for eyebrows, IDs, numbers, method badges and rule versions.

| Role | Size / line height / weight |
|---|---|
| H1 | 56 / 1.08 / 700, letter-spacing −0.02em (scale down to ~38 on phones) |
| H2 | 40 / 1.15 / 700 (36 for Security and FAQ) |
| H3 | 18–24 / 1.3 / 600 |
| Lead | 18–20 / 1.5 |
| Body | 15–17 / 1.5 |
| Eyebrow | Mono 13, uppercase, +0.04em, `accent` |
| Small print | 12–14 |

**Radii:** 8 buttons, 10–12 cards, 16 large panels, 999 pills. **Layout:** max-width 1200, side padding 32, section padding 96 vertical (80 for Security). Card grids use `repeat(auto-fit, minmax(240–300px, 1fr))` with a 20–24 gap.

## 2. Brand

- **Logo mark:** exactly `source/mark.svg` from the repo (navy circle, amber flag, light pillar, violet base). Don't redraw it.
- **Wordmark:** "PillarPoint" in `ink` + ".ai" in `accent` (owner's choice; this changes the old amber ".ai" on the light theme). Update the app and website mark usages together.

## 3. Landing page: section order and IDs

| # | Section | `id` | Notes |
|---|---|---|---|
| 0 | Header (**sticky**) | — | Logo, nav (Product, How it works, Methodology, Pricing, Security), "Open the app ↗" (→ `/app/`, new tab), Sign in, "Book an audit" |
| 1 | Announcement banner | — | Design-partner line + "Book an audit →". Copy is a placeholder until the owner confirms. |
| 2 | Hero | `top` | Eyebrow, H1, lead, 2 CTAs, trust line; **FindingCard** on the right |
| 3 | Vendor strip | — | **Ship only the vendor names that have a tested importer** (AGENTS.md: no integration claims) |
| 4 | Problem: "Your AI vendor grades its own homework." | `product` | 3 cards |
| 5 | What we check: Right / Real / Stuck | — | 3 numbered cards with "Checked against" |
| 6 | How it works: 4 steps | `how` | Ordered list |
| 7 | Methodology: Rule / Judge / Estimate | `methodology` | 3 cards with **MethodBadge** |
| 8 | Monthly audit sample | `report` | KPI tiles + **FindingRow** list, labeled "Illustrative sample" |
| 9 | Independence (dark band) | — | 5 commitments |
| 10 | Pricing | `pricing` | 4 cards; Verified card has a 2 px accent border |
| 11 | Security | `security` | 4 items; "SOC 2: [STATUS]" stays a visible placeholder |
| 12 | FAQ | — | 4 Q&As |
| 13 | Closing CTA | `book` | |
| 14 | Footer | — | |

**Scroll-spy:** the nav link for the section in view turns `accent`, 600 weight, 2 px underline, `aria-current="location"`. Mapping: sections 4–5 → Product, 6 → How it works, 7–9 → Methodology, 10 → Pricing, 11–13 → Security. Use `IntersectionObserver` in a small client component; the preview has a reference implementation at the bottom of `landing.html`.

## 4. Components to build (website)

| Component | Spec |
|---|---|
| `Header` | Sticky, white, 1 px bottom line, z-index above content; wraps on phones |
| `Banner` | `accent-soft` band, centered text + link |
| `FindingCard` | Conversation header (ID · issue type · tier), 2 chat bubbles with the wrong claim underlined in `critical`, fact chips (mismatch / match / neutral), finding box (severity tag + title + rule + method), 3-column Right/Real/Stuck footer, "Illustrative example" caption |
| `SectionHeader` | Eyebrow + H2 + optional lead, max-width 760 |
| `FeatureCard` | White card, 1 px line, radius 12, padding 28 |
| `StepList` | 3 px `ink` top border, mono "Step N", H3, text |
| `MethodBadge` | Mono 13: **Rule** (solid ink), **Judge** (outline), **Estimate** (dashed outline) |
| `KpiTile` | Label, mono 26–32 value, sub-line; critical/major variants use the status palette |
| `FindingRow` | Severity tag, title, count/$, method; wraps on phones |
| `PricingCard` | Name, mono price, unit, description, footer note or CTA |

**Accessibility:** real `<a>`/`<button>` only; visible focus rings; touch targets ≥ 44 px; status is never colour-only (always a text tag). Run pa11y and Lighthouse (`npm run qc:full`).

## 5. Copy rules

- All copy is in `design/preview/landing.html`. Move it verbatim into `site.ts`; don't rewrite.
- **Placeholders that must stay visibly marked until the owner fills them:** prices (hypotheses), "SOC 2: [STATUS]", banner wording, booking link (`#book`), sign-in link.
- **Claims that must be true before launch:** read-only access, PII redaction before any model call, pinned model + rule versions per finding, "same input → same verdict." If any isn't built yet, remove that line and flag it to the owner.
- All sample numbers carry the "Illustrative sample · not customer data" label.

## 6. App screens (`design/preview/app-*.html`)

These are the **target UI for the audit app**. Restyle the existing eval app to these tokens now; build the new views as their data arrives (see BRIEF.md phases). All six share the same sidebar and title row.

| Screen | File | Key elements | Built in phase |
|---|---|---|---|
| Overview | `app-overview.html` | 5 KPI tiles (incl. underpaid $ with CI), drift alert (vendor × issue type × check, significance), **checks-by-issue-type table** (pass rate ± CI, method; "—" = no fact source, not billed), evaluation health (extraction precision with n and CI, judge agreement, review queue, disputes), weekly overpaid bars | C |
| Findings | `app-findings.html` | See below | A + D |
| Compare vendors | `app-compare-vendors.html` | Production / pre-release toggle; **scorecard table** (▲/▼ only when significant at 95%, ≈ otherwise; Holm-corrected; $ CIs by bootstrap); same test case side by side across vendors with verdicts. Vendors anonymized in samples. | C |
| Test cases | `app-test-cases.html` | Issue-type list; case editor (customer message, **typed fact rows with source + drag handle + remove**, drop zone with keyboard "Add" alternative, acceptable answers, severity, why, **consistency badge vs rules**); fact palette (search, Add buttons, "define a new fact"); **variant generator** (unlabeled variants in amber with rule suggestion, never auto-labeled); **coverage table** (fact × resolution, 0 = gap) | B |
| Rules | `app-rules.html` | Lock banner (period, pre-registration time, edits → next version); rule list grouped by issue type with severity, method, tier; rule detail: plain English, **logic block**, facts ← sources, Verified tier trigger, findings / test cases / disputes counts, version history | A + D |
| Connections | `app-connections.html` | Read-only connection cards with scopes + sync time; a "not connected" warning that explains what can't be checked; transcript import (drop zone, **column mapping table**, last import result with per-row errors and "download error rows"); data handling (PII redaction, region, retention, extraction model family, training opt-in off) | B + F |

### Findings screen details

- **Layout:** left sidebar (232 px, white) + fluid main; on phones the sidebar stacks above the content (no sticky or `100vh` sidebar).
- **Sidebar IA:**
  - *Audit:* Overview, **Findings**, Conversations, Compare vendors
  - *Setup:* Rules, Test cases, Connections
  - Footer: workspace name, connection status, "Read-only"
- **Main:**
  - title row: period + locked rule version, date-range button, "Export audit report"
  - KPI strip (same tiles as the landing page)
  - **Finding groups** (filters: severity, issue type, vendor): severity tag · title · count · $ · issue type · tier · method; the judge row shows its human-agreement %
  - **Evidence panel:**
    - conversation ID · issue type · vendor · time, plus a severity tag
    - Right/Real/Stuck row
    - transcript with the claim highlighted
    - evidence list: claim vs. each fact, with its **source system**
    - rule ID + version + plain-English rule
    - method + extraction agreement
    - Dispute / Export evidence actions
- Existing views (Evaluations, Test cases, Judge lab) map to: Compare vendors, Test cases, and Rules/judge calibration respectively.
