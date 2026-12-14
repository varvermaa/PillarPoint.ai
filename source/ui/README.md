# Eval app UI contract

Foundation (T0) owns this contract. View owners follow it and do not edit foundation files.
If you need a new token, shared component or helper, stop and ask the manager.

## Build order (`build.mjs`, fixed and explicit)

- Scripts, one classic script: `cases.js`, `core.js`, `ui/helpers.js`, `ui/state.js`, `ui/evaluations.js`, `ui/test-cases.js`, `ui/judge.js`, `ui/runs.js`, `ui/shell.js`. Top-level functions and `const`s are shared across files. `shell.js` must stay last: it boots the app.
- Styles, later wins ties: `tokens`, `base`, `shell`, `components`, `views-evaluations`, `views-cases`, `views-judge`, `dialogs-runs` (all in `source/styles/`). Put media queries next to the component they change.
- `template.html` holds the page shell. The `<head>` snippet `#theme-init` is the only code that touches storage.

## Who may edit what

| Owner | Files |
| --- | --- |
| Foundation (T0, frozen) | `helpers.js`, `state.js`, `shell.js`, `template.html`, `build.mjs`, `tokens.css`, `base.css`, `shell.css`, `components.css`, this README |
| T1 Evaluations | `ui/evaluations.js`, `styles/views-evaluations.css` (prefix `.ev-`) |
| T2 Test cases | `ui/test-cases.js`, `styles/views-cases.css` (prefix `.tc-`) |
| T3 Judge lab | `ui/judge.js`, `styles/views-judge.css` (prefix `.jl-`) |
| T4 Runs and dialogs | `ui/runs.js`, `styles/dialogs-runs.css` (prefix `.rn-`; the dialog frame classes belong to the foundation) |

Never edit `cases.js`, `core.js`, `test.mjs`, `scripts/`. Run `node build.mjs` and commit `index.html` with your change.

## Actions (replaces the old `doAction` switch)

Markup uses `data-do="key"`. Each view registers the keys it owns at the bottom of its file. Registering a key twice throws at load, so a clash shows up as a `pageerror`.

```js
registerActions({
  swap() { /* b is the clicked button: b.dataset.key, b.dataset.id */ },
  case: (b) => inspect(b.dataset.id),
});
```

Keys by owner. Foundation (`shell.js`): `close`, `theme`. Evaluations: `swap status quick clear next prev report`. Test cases: `case try dry branch add datasetDownload policy story`. Judge: `split resetJudge explain applyJudge importJudge clearJudge cell judgeExport blind human nextHuman`. Runs: `new mode replay import example copy offline guide`.

## Adding a view

1. Create `ui/<name>.js` with a `draw` function that fills `#app` (start with `pageHeader({...})`) and calls `setCrumb("Title", "context")`.
2. Add it to `scriptFiles` in `build.mjs` before `ui/shell.js`, and a CSS file to `styleFiles` before `dialogs-runs.css`.
3. Add an entry to `views` in `shell.js` (`{ title, draw }`) and a `.nav-item` link in `template.html`. `render()` sets `aria-current`, the tab title and the crumb.

## Helpers (`helpers.js`, signatures frozen)

`btn(label, doit, cls, ic, extra)` · `pill(word, tone)` · `badge(row)` · `pop(title, html, wide)` · `segments(values, v, act)` · `opt` · `icon(name)` · `toast` · `error` · `saveBlob` · `saveJSON`
New: `pageHeader({title, meta, actions})` · `kpi({label, value, sub, tone, act, key})` · `panel({title, tools, body})` · `callout(tone, html, icon, extraClass)` · `dataTable({heads, rows, cols, empty})` + `dtCell(head, html, cls)` · `setCrumb(...parts)` · `registerActions(map)` · `paginate(data, noun)` in `state.js`. Arguments named html are inserted raw, so `esc()` user text first. DOM IDs used by handlers are unchanged (`#app #results #list #find #cat #base #target #threshold #cut #jmetrics #matrix #jlist #panel #toast #answers #packed #rubric #trial #replay #against #runName #pack #upload`, plus `#dialogBody`, `#crumb`, `#themeToggle`).

## Tokens (`tokens.css`, the only place for colour values)

Theme: dark default, light via `<html data-theme="light">`, stored in `localStorage["pp-theme"]`.
Colour: `--bg --surface-1 --surface-2 --surface-3 --border --border-strong --border-control --text --text-muted --text-subtle --accent --accent-bg --accent-fg --accent-soft --ok --warn --danger --neutral` (each status has `-soft`) `--cat-refund --cat-promo --focus --overlay --shadow-pop`.
Other: `--font-sans --font-mono --fs-xs/sm/md/lg/xl/kpi --lh --sp-1..6 --r-sm/md/lg --sidebar-w --topbar-h`.
Green, amber and red mean status only. `neutral` is for Missing, No score, Unchanged and Standard, never ok or danger. Pill tones: `ok warn danger neutral accent`.

## Component classes (`components.css`, `shell.css`)

- Shell: `.app .app__sidebar .app__col .app__main .sidebar__brand .sidebar__nav .nav-item[aria-current=page] .sidebar__section .sidebar__foot .topbar .topbar__crumbs .topbar__actions .theme-toggle .skip`
- Page: `.page-header(__title|__meta|__actions) .toolbar(__tools) .filter-note .pager`
- Controls: `button` + `.primary .quiet .link .small .icon-btn`, `.seg`, `.search`, `.field(__label|--check)`, `select input textarea`, `.error` (role=alert)
- Data: `.kpi-grid .kpi(__label|__value|__sub) .kpi--ok|warn|danger|neutral .panel(__head|__body) .dt(__head|__row|__cell|__cell--main|__cell--status|__title|__more|__empty) .pill .pill--* .callout .callout--ok|warn|danger|info .callout--icon .num .mono .muted .eyebrow .tone-ok|warn|danger`
- Overlay: `dialog#panel .dialog__head .dialog__body`, `#toast`
- Tables: `.dt` columns come from `--dt-cols` (set by `dataTable({cols})`). Rows stay `<button class="dt__row" data-do="case">`. Header is sticky. At 640px and below rows become cards using each cell's `data-head`.

## Rules

- No hex or rgba colours outside `tokens.css` (the exported report's inline CSS in `runs.js` is the one exception).
- Keep every button label that README.md names exactly as written.
- No external requests, no new storage, no new dependencies.
- Contrast: text 4.5:1, UI borders and focus 3:1, in both themes.
