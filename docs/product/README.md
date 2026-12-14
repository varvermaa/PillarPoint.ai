# PillarPoint.ai: SWE team package

Drop this folder into the repo (e.g. `docs/product/`) and point the SWE manager at `BRIEF.md`.

| File | Read it for |
|---|---|
| `BRIEF.md` | What to build, in what order, with what guarantees. **Start here.** |
| `DESIGN_SPEC.md` | Tokens, components, section order, copy rules and the app screen spec |
| `design/preview/landing.html` | Landing page: open in a browser (copy and visual source of truth) |
| `design/preview/app-*.html` | 6 app screens: open `app-overview.html` and click through the sidebar |
| `design/source/*.dc.html` | Original design-canvas files (reference only, don't ship) |

Suggested first prompt in Claude Code:

> Read `docs/product/BRIEF.md` and `docs/product/DESIGN_SPEC.md`, open both previews, then act as SWE manager: plan Phase A only and stop for my approval.

## Owner decisions (2026-12-14)

| # | Decision |
| --- | --- |
| 1 | Audit engine stack: **Python** (3.12, uv, pytest, Pydantic v2 contracts with exported JSON Schema). |
| 2 | The `learn/` Phase 7 simulated-customer slice is **paused**. Pre-release simulations run in the vendor's own simulator (BRIEF §1). |
| 3 | Adopt the **package theme** now: light, IBM Plex (self-hosted, never loaded from a CDN in the app), accent `#1F4FD6`, ".ai" in the accent blue. |
| 4 | Build **all six app screens now** as a full product UI on a clearly labeled sample workspace; real data replaces the samples as the engine phases land. |
