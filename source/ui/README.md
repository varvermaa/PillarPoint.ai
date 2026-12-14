# Eval app UI contract (V3)

The foundation owns this contract. Screen owners follow it and do not edit foundation files.
If you need a new token, shared component, helper or sample number, stop and ask the manager (`NEEDS FOUNDATION:`).

This is a **prototype on a labeled sample workspace**: every screen shows `SAMPLE_LABEL` and a "Prototype · sample data" tag (the shell draws both).

## Build order (`build.mjs`, fixed and explicit)

- Scripts, one classic script: `cases.js`, `core.js`, `ui/workspace.js`, `ui/helpers.js`, `ui/state.js`, `ui/policy.js`, `ui/overview.js`, `ui/findings.js`, `ui/conversations.js`, `ui/connections.js`, `ui/evaluations.js`, `ui/test-cases.js`, `ui/judge.js`, `ui/runs.js`, `ui/shell.js`. Top-level functions and `const`s are shared across files, so prefix your own names. `shell.js` must stay last: it boots the app.
- Styles, later wins ties: `tokens`, `base`, `shell`, `components`, `views-overview`, `views-findings`, `views-conversations`, `views-connections`, `views-evaluations`, `views-cases`, `views-judge`, `dialogs-runs`. Put media queries next to the component they change.
- Fonts: IBM Plex Sans 400/500/600/700 and IBM Plex Mono 400/500 (latin woff2 from `@fontsource`, unmodified, in `source/fonts/`, licence in `source/fonts/OFL.txt`). `build.mjs` inlines them as base64 `@font-face` rules, so the app is still one offline file. Never inline the licence text (it contains a URL and the no-`http` test would fail).
- `template.html` holds the page shell. There is no theme code and no storage anywhere (`test.mjs` enforces one script, no storage, no `http(s)://`).

## Routes and ownership

Hash routing: `#<view>/<id>?k=v`. The router calls `views[name].draw(id, query)` with `id` a string (`""` if absent) and `query` a plain object. Examples: `#findings?severity=critical&vendor=A`, `#findings/48213`, `#rules/R-07`, `#tests/R12`.

| Route | Sidebar | Draws | Owner (files) |
| --- | --- | --- | --- |
| `#overview` (default) | Audit > Overview | `drawOverview(id, query)` | Overview: `ui/overview.js`, `styles/views-overview.css` (`.ov-`) |
| `#findings` | Audit > Findings (count badge) | `drawFindings(id, query)` | Findings: `ui/findings.js`, `styles/views-findings.css` (`.fi-`) |
| `#conversations` | Audit > Conversations | `drawConversations(id, query)` | `ui/conversations.js`, `styles/views-conversations.css` (`.cv-`) |
| `#compare` | Audit > Compare vendors | `home()` (today's Evaluations) | `ui/evaluations.js`, `styles/views-evaluations.css` (`.ev-`) |
| `#rules` | Setup > Rules | `judge()` (today's Judge lab) | `ui/judge.js`, `styles/views-judge.css` (`.jl-`) |
| `#tests` | Setup > Test cases | `dataset()` (today's Test cases) | `ui/test-cases.js`, `styles/views-cases.css` (`.tc-`) |
| `#connections` | Setup > Connections | `drawConnections(id, query)` | `ui/connections.js`, `styles/views-connections.css` (`.cx-`) |

Old hashes redirect with `history.replaceState` (no extra history entry): `#evaluations` to `#compare/pre-release`, `#dataset` to `#tests`, `#judge` to `#rules/judge`. An empty or unknown hash goes to `#overview`. `tab` (shared state) holds the route name (`compare`, `tests`, `rules`, ...).

Foundation-owned (frozen for screen owners): `helpers.js`, `workspace.js`, `state.js`, `shell.js`, `template.html`, `build.mjs`, `tokens.css`, `base.css`, `shell.css`, `components.css`, `test.mjs`, this README. `runs.js` and `dialogs-runs.css` keep their current owner. Never edit `cases.js`, `core.js`, `scripts/`. Run `node build.mjs` and commit `index.html` with your change.

The four new views are **stubs**: replace the body of `drawX()`. Start with `auditTitleRow("Title", actions)`, read data from `workspace.js`, register your own `data-do` keys with `registerActions({...})` at the bottom of your file (a key registered twice throws at load).

## Sample data (`workspace.js`)

Seeds (counts, cents, a few stored intervals) live in `WORKSPACE`; every rate, CI, sum, per-1K figure and the Holm-corrected scorecard markers are derived by functions. Never type a number into a view. Money is integer cents; fact sources are `manual | order_system | ledger | helpdesk | contacts`.

Top-level keys of `WORKSPACE`: `name systems readOnly period ruleSet vendors issueTypes verifiedContacts rrsDeltaPp findingGroups overCiCents underCiCents billedRateCents drift health weeks filters rules ruleDetail conversations datasets sideBySide testCases connections`.

Also exported: `SAMPLE_LABEL`, `PROTOTYPE_TAG`, formatters `fmtInt fmtPct1 fmtUsdK fmtUsd`, and derived readers:

| Function | Returns |
| --- | --- |
| `findingsTotal()` | The sidebar badge: the sum of all finding groups |
| `groupCount(g, vendor?)`, `groupCents(g, vendor?)` | One group's count / cents, optionally for one vendor id (`A`, `B`, `H`) |
| `groupsFor({severity, issueType, check, ruleRef})`, `findingsCount(filter, vendor?)` | Filtered groups / their total count |
| `moneyCents("over" \| "under", vendor?)`, `criticalCount(vendor?)` | Dollar and critical totals |
| `contactsTotal()`, `passAllRate()`, `billedTotals()` | Contacts, share passing all three checks, billed vs returned |
| `issueTypeRow(t)`, `rateText(cell)` | Checks-by-issue-type cells `{pct, ci, tone}` and "95.1% ±0.4" (or "—") |
| `kpiData(key, variant)` | `{label, value, sub, tone}` for `contacts rrs overpaid underpaid billedBack`; variant `"overview"` or `"findings"` |
| `driftAlert()` | `{tag, boldText, text, count, linkLabel, href, significant}` |
| `healthCards()`, `judgeAgreement()` | The four Evaluation health cards; judge agreement as a 0-1 rate |
| `weeklyBars()` | `{label, cents, text, heightPx, emphasis}` for the overpaid-by-week chart |
| `scorecard()` | `{columns, rows: [{metric, cells: [{v, mark}]}], note}`; `mark` is `best \| worst \| same \| ""` |
| `ruleFindings(id)`, `ruleDisputes(id)`, `coverageGaps()`, `testCaseTotal(type)` | Rule and test-case counts |

Where the approved previews contradicted each other the data is fixed, not copied (see the comment at the top of `workspace.js`). `test.mjs` has an invariant test for the main ones.

## Shared helpers (`helpers.js`)

Plain text arguments are escaped inside each helper with `esc()`. Arguments named `html` (or `eyebrowHtml`, `tools`, `body`, `foot`, `actions`) are inserted raw, so `esc()` user text first.

**V3 components (match `docs/product/design/preview/app-*.html`):**

| Helper | Signature | Notes |
| --- | --- | --- |
| `titleRow` | `({eyebrow, mono, eyebrowHtml, title, actions})` | Eyebrow line (muted), optional `mono` text after " · ", H1, right-aligned raw `actions` |
| `auditTitleRow` | `(title, actions)` | `titleRow` with "Audit · December 2026 · rules v3 locked Dec 1" |
| `periodChip` | `()` | Non-interactive "Dec 1 – Dec 31" label (one period only) |
| `kpiTile` | `({label, value, sub, tone})` | `tone`: `""`, `"critical"`, `"major"`. Put tiles in `<div class="kpi-grid">` |
| `kpiStrip` | `(keys, variant)` | A `.kpi-grid` from `kpiData`; keys `contacts rrs overpaid underpaid billedBack` |
| `severityTag` | `(severity, label?, size?)` | `critical major minor pass`; text always; `size` `"lg"` for the evidence header |
| `methodBadge` | `(method)` | `rule` (solid), `judge` (outline), `estimate` (dashed), mono |
| `findingRow` | `({severity, title, count, amount, meta, href, selected, key})` | A link row; shows "214 · $3.1K"; `selected` sets `aria-current` |
| `verdictTriplet` (alias `rrsStrip`) | `({right, real, stuck})` | Each `{ok: true \| false \| null, text}`; adds a check, cross or ellipsis |
| `factChip` (alias `chip`) | `(text, tone)` | `match mismatch neutral accent` |
| `chatBubble` | `(role, text, claim?)` | `customer` (grey, left) or `agent` (blue, right); `claim` is highlighted. Wrap in `<div class="chat">` |
| `panel` | `({title, sub, tools, body, foot, id, flush})` | Card with a header; `flush` removes body padding for tables and lists |
| `dataTable` | `({heads, rows, mono, rowHead, minWidth, foot, label})` | **Array rows**: real `<table>`; `heads` are strings or `{label, align:"right", w}`; a cell is text or `{text, html, tone, align}`. **String rows** (old shape, with `cols`, `dtCell`): the button-row grid used by Evaluations and Test cases |
| `scrollTable` | `(html, label)` | Horizontal scroll inside a focusable region (no page-level scroll); `dataTable` already uses it |
| `filterPill` | `({label, act, key, pressed, variant})` | `variant` `"filter"` or `"toggle"` (pressed = filled ink) |
| `btn` | `(label, doit, cls, ic, extra)` | `cls`: `primary` (blue), none = secondary (white, grey border), plus `quiet link small icon-btn` |
| `statusTag` | `(kind)` | `working sample planned`; use `planned` for anything not built |
| `sampleNote` / `setSampleNote(suffix)` | | The shell already shows the sample label and the prototype tag; call `setSampleNote("vendors anonymized")` to add a short suffix |

**Registered action:** `auditReport` ("Export audit report"): `btn("Export audit report", "auditReport", "primary")` downloads a local HTML report of the sample workspace, labeled sample. It is owned by `shell.js`.

**Earlier helpers (signatures unchanged):** `btn pill badge pop segments opt icon toast error saveBlob saveJSON kpi pageHeader callout dtCell setCrumb registerActions paginate`. `pageHeader({title, meta, actions})` now renders the same title row (`meta` becomes the raw eyebrow). `setCrumb` is a no-op (the breadcrumb is gone). `kpi` renders the same tile; its `tone` `danger`/`warn` look like `critical`/`major`.

DOM IDs used by handlers are unchanged (`#app #results #list #find #cat #base #target #threshold #cut #jmetrics #matrix #jlist #panel #toast #answers #packed #rubric #trial #replay #against #runName #pack #upload`, plus `#dialogBody`, `#findingsBadge`, `#sidebarFoot`, `#sampleNote`).

## Tokens (`tokens.css`, the only place for colour values)

Light theme only. Spec names (DESIGN_SPEC section 1): `--ink --ink-muted --ink-soft --paper --surface --line --line-strong --accent --accent-soft --critical(-bg|-text) --major(-bg|-text) --ok(-bg|-text) --neutral-bg`. Extra tints from the previews: `--critical-tint --critical-line --critical-bar --critical-bar-soft --major-tint --major-line --major-label`, and `--border-control` (input edges, 3:1). The old names (`--bg --surface-1..3 --border --text --text-muted --accent-bg --warn --danger --neutral ...`) are mapped onto the spec tokens so earlier views keep rendering; use the spec names in new code.
Other: `--font-sans --font-mono --fs-xs/sm/md/lg/xl/kpi --lh --sp-1..6 --r-sm(4) --r-md(8) --r-lg(12) --r-tile(10) --r-panel(16) --r-pill --sidebar-w(232px)`.
One colour meaning everywhere: red = critical or mismatch, amber = major, grey = minor or not evaluable, green = matches or passes. Never decorative. Status is never colour-only (always a text tag or a mark).

## Component classes (`components.css`, `shell.css`)

- Shell: `.app .app__sidebar .app__col .app__main .app__sample .sidebar__brand .sidebar__nav .nav-item[aria-current=page] .nav-count .sidebar__section .sidebar__foot .proto-tag .skip`. Sidebar is 232px and not sticky; at 760px and below it stacks above the content and its links wrap (no `100vh`).
- Title row: `.title-row(__eyebrow|__actions)`.
- Controls: `button` (secondary) `.primary .quiet .link .small .icon-btn`, `.seg`, `.search`, `.field(__label|--check)`, `.fpill(--toggle)`, `.error` (role=alert). At 760px and below controls are 44px tall.
- Data: `.kpi-grid .kpi(__label|__value|__sub) .kpi--critical|major|ok .panel(__head|__sub|__body|__body--flush|__foot) .dtable .dt(...) .scroll-table .sev(--critical|major|minor|pass|lg) .method(--rule|judge|estimate) .chip(--match|mismatch|accent) .frow(--on) .chat .bubble(--agent|customer) .claim .rrs .status(--working|sample|planned) .period-chip .callout .pill`.
- Overlay: `dialog#panel .dialog__head .dialog__body`, `#toast`. Old tables (`.dt`) keep their card layout at 640px.

## Actions

Markup uses `data-do="key"`. Each view registers the keys it owns at the bottom of its file. Foundation (`shell.js`): `close`, `auditReport`. Evaluations: `swap status quick clear next prev report`. Test cases: `case try dry branch add datasetDownload policy story`. Judge: `split resetJudge explain applyJudge importJudge clearJudge cell judgeExport blind human nextHuman`. Runs: `new mode replay import example copy offline guide`.

## Rules

- No hex or rgba colours outside `tokens.css` (the exported reports in `runs.js` and `shell.js` carry their own inline CSS).
- Keep every button label that README.md names exactly as written.
- No external requests, no storage, no new dependencies.
- Contrast: text 4.5:1, UI borders and focus 3:1.
- Anything not built is disabled with a one-line reason or tagged `statusTag("planned")`; never show a setting as "On" when nothing implements it.
