# Enclosure, detail, STL downloads and collapsible sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an enclosure with an opening door, detailed small components, Blender renders and better live lighting, STL downloads, full wiring coverage and a collapsible sidebar, and deploy it.

**Architecture:** Parts stay code-built (`src/parts`), dimensions in `src/params.js`, refined through the Blender pass (`npm run models`). New data lives in `parts.json`, `prints.json` and `wiring.js`. Downloads and renders are static files in `public/` listed to the site by the Vite plugin.

**Tech Stack:** Vite 6, three.js 0.187, Blender 5.3 (headless), Playwright, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-07-enclosure-detail-stl-design.md`

## Global Constraints
- Must-have parts total stays under $400 (now $393); enclosure parts are tier `Optional`.
- Dock scene at most about 500,000 triangles; models folder at most about 10 MB.
- Add new keys to `src/params.js`; do not change existing dimension values without asking.
- Prices and specs carry a source and a "checked" date; unverified is marked unverified.
- Only Aegis (aegis-explorer); never touch other repos.
- Every task ends with `npm test` green; the full browser suite runs once before the PR.

## Review Focus
- Collapsed sidebar and keyboard focus: the reopen button must be reachable, and `[` must not fire while typing in an input.
- Phone width: the collapse control must not appear or must not hide the tab row.
- A part with no wire link and no "passive" mark must fail the coverage test.
- A part with an STL but no Blender model (or the reverse) must not show a broken button.
- Door open/closed state must reset with "Reset all" and not leave panels floating.

---

### Task 1: Lighten PR #8 and merge it
**Files:** Modify `src/parts/_kit.js`, `scripts/blender/refine.py`; regenerate `public/models`, `stl/`.
**Produces:** dock scene triangle count at most 500,000.
- [ ] Rebuild all models at the reduced detail (`npm run models`).
- [ ] `npm run models:check` passes; measure `buildDockScene` triangles (<= 500,000).
- [ ] `npx playwright test -g "dock: mechanisms"` passes, then the full suite passes.
- [ ] Commit, push `part-audit-holes-stl`, merge PR #8.

### Task 2: Collapsible sidebar
**Files:** Modify `index.html`, `src/main.js`, `src/styles/main.css`; Test `tests/e2e.spec.js`.
**Produces:** `html[data-nav="collapsed"]` state, `localStorage['aegis-nav']`, a `[data-nav-toggle]` button with `aria-expanded`.
- [ ] Test `sidebar: collapses, page widens, state survives reload, [ key toggles, not while typing`: assert `main` width grows by at least 200 px when collapsed, `localStorage` holds `collapsed`, a reload keeps it, and pressing `[` in the search box does nothing.
- [ ] Implement the toggle in `initNav()` in `src/main.js`; CSS `body { padding-left }` and a `.top` transform driven by `data-nav`; desktop only (min-width 1100px).
- [ ] Test passes; commit.

### Task 3: Enclosure and opening door
**Files:** Create `src/parts/enclosure-panels.js`, `front-door.js`, `door-hinges.js`; Modify `src/params.js` (add `enclosure: { panelT: 6, doorT: 3 }`), `src/data/parts.json` (meshes group `enclosure`, replace `opt-acrylic`; buy lines), `src/data/prints.json` (hinges, handle), `src/views/dock.js` (Open door control), `tests/data.test.js`.
**Interfaces:** `build(P)` per part; door state `goal.door` from 0 to 1 rotates `front-door` about the hinge axis.
- [ ] Update the data tests first (new totals; must-have 393; optional recomputed; mesh and print line counts) and see them fail.
- [ ] Add the parts, data lines (plywood sheet 2, acrylic door, magnets; all Optional) and the door control; tests pass.
- [ ] e2e: `dock: door opens and closes, Reset all closes it`.

### Task 4: Detailed small components
**Files:** Modify `src/parts/cart-lipo.js` (JST-PH housing, pins), `cart-charger.js` (USB-C shell, contacts), `cart-pogo-pads.js` and `slot-cups.js` (barrel, plunger, spring), `cart-servo.js` (3-pin plug), `cart-esp32.js`, `nfc-reader.js`; Create `src/parts/_detail.js` (helpers `jstPlug`, `usbC`, `pogoPin`).
**Produces:** `jstPlug(): THREE.Group`, `usbC(): THREE.Group`, `pogoPin(): THREE.Group`.
- [ ] Test: the dock scene stays under 500,000 triangles, and `npm run audit` passes.
- [ ] Implement the helpers and use them; rebuild models; checks pass.

### Task 5: Wiring coverage
**Files:** Create `tests/wiring-coverage.test.js`; Modify `src/data/wiring.js`, `src/parts/_routes.js`.
- [ ] Test: every mesh in group `electronics` appears as `from` or `to` of some link, or is in an explicit `PASSIVE` list with a reason. Run it and list the failures.
- [ ] Add the missing links and routes; `npm run audit` passes.

### Task 6: STL downloads
**Files:** Modify `vite.config.js` (also list `public/stl`), `src/views/explorer.js` (button in the detail panel); Create `src/models/downloads.js`, `scripts/zip-stl.py` (zips all STLs with OWNERSHIP.txt into `public/stl/aegis-stl.zip`); Test `tests/e2e.spec.js`.
**Produces:** `stlFor(id: string): string | null`.
- [ ] Test: selecting a printed part shows a `Download STL` link whose href ends `/stl/<id>.stl` and returns 200; a bought part with no STL shows no button; the zip link returns 200.
- [ ] Copy `stl/` to `public/stl/`; implement; tests pass.

### Task 7: Blender renders and live lighting
**Files:** Create `scripts/blender/render.py`, `scripts/renders.mjs`; Modify `src/views/explorer.js` (render thumbnail), `src/engine/stage.js` (soft shadows, contact shadow, environment intensity).
- [ ] Render one 512 px Cycles image per part to `public/renders/<id>.png`; show it lazily in the detail panel.
- [ ] Enable a soft shadow-casting light and a ground contact shadow; `npm run speed` frame rate stays within 20% of before.

### Task 8: Slicer check
- [ ] Open the STLs of the base, a printed part and a door hinge in the installed Anycubic Slicer (desktop control), screenshot, and compare with the site's 3D view; record differences in the PR.

### Task 9: Parts list, docs, ship
**Files:** `src/data/parts.json`, `README.md`, `docs/CAD-IMPORT.md`.
- [ ] The parts list reflects every change; totals tests updated; README mentions STL, renders and the enclosure.
- [ ] Full browser suite passes; push; open the PR; merge to `master`; confirm https://aegis-explorer.vercel.app/ serves the new files.
