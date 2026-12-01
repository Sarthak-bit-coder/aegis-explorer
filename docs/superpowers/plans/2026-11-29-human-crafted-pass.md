# Human-crafted pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace decorative motion and chrome with restrained feedback, drawn icons, a ledger-style build view and plain copy, without changing any app behaviour.

**Architecture:** Approach C: motion tokens live in the top `:root` of `src/styles/main.css`; each task deletes the rules it replaces. Icons come from one small module. Copy changes live where the strings are.

**Tech Stack:** Vite 6, Three.js, vanilla JS modules, node:test, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-29-human-crafted-pass-design.md`

## Global Constraints
- Durations only from `--dur-fast: 150ms`, `--dur: 200ms`, `--dur-slow: 250ms`; easing `--ease-out: cubic-bezier(.22, .61, .36, 1)`. No springs, no hover lifts.
- No new npm packages. Palette and fonts unchanged. Blue only on interactive elements.
- Reduced motion: the existing `@media (prefers-reduced-motion: reduce)` block must cover `*, *::before, *::after`.
- Keep every `data-*` hook and aria-label that JS or tests use.

## Review Focus
1. Revisiting a tab: nothing replays except the single view fade. (e2e: h1 has no `.w` spans; `getAnimations()` on the view-head is empty.)
2. Reduced motion on: no animation runs anywhere, including `::after`. (e2e with `reducedMotion: 'reduce'`.)
3. Ctrl+K jump or keyboard nav: `main` shows no outline. (e2e computed `outline-style` is `none`.)
4. Practice abstain with 0 or 1 matching details reads as a sentence. (unit test on `recommend`.)
5. Palette snippets never start mid-word or end in "..". (unit test on `snip`.)

---

### Task 1: Motion system (tokens, tab fade, press states, remove title choreography)
**Files:** Modify `src/styles/main.css`, `src/main.js`, `src/views/overview.js`; Test `tests/e2e.spec.js`
- [ ] Add e2e `motion: titles are static, view fades once, reduced motion stops everything` (h1 has 0 `.w`; after Overview > Parts > Overview, `document.querySelector('#view-overview .view-head, #view-overview h1').getAnimations()` length 0; with `reducedMotion:'reduce'`, `document.getAnimations().length === 0` after load).
- [ ] Run it: fails (h1 has `.w`).
- [ ] CSS: add tokens to the first `:root`; delete `@keyframes rise`, `@keyframes draw`, `.hero-title .w`, `h1 .w`, `.view-head h1 .w`, `.view-head::after` animation (keep the static rule), `[data-reveal]` rules, `h2[data-reveal]`. Add `@keyframes view-in` (opacity 0, translateY 4px) on `.view:not([hidden])` for `--dur`. Transitions `background-color, border-color, color, box-shadow var(--dur-fast) var(--ease-out)` on `button, .btn, .pick, .chip, .tabs a, .plist button, .steps button, .queue button, .door a, .link-btn`; `:active:not(:disabled)` translateY(1px), primary to `--accent-btn-hover`, outline to `--surface-2`. `.door a:hover`: border `--accent-ink`, background `color-mix(in srgb, var(--accent) 4%, var(--surface))`, no transform. `.tab-ind` uses `--dur-slow`. Palette dialog `[open]` animates opacity + scale(.98) over `--dur`; phone `.side:not(.collapsed) > :not(.sheet-handle)` uses `view-in` over `--dur-slow`. Reduced-motion selector becomes `*, *::before, *::after, ::backdrop`.
- [ ] JS: `main.js` enhance() keeps only the next-link; delete the word split, `still`, `seen`, `wipes`, `wiper`. `overview.js`: render HEADLINE as plain text (drop `words`).
- [ ] `src/engine/interact.js`: drop the snap `pulse` scale (micro-bounce).
- [ ] Run e2e test: passes. Commit `Motion: tokens, one tab fade, press states; drop title choreography`.

### Task 2: Remove decorative chrome
**Files:** Delete `src/ui/background.js`; Modify `src/main.js`, `src/ui/palette.js`, `src/styles/main.css`
- [ ] Remove `startBackground` import/call and the file; `.bg-field` rules; `--field-color`/`--field-alpha` tokens.
- [ ] Remove `startSpotlight` (palette.js) and its call; delete the spotlight radial rules on `.stage`, `button:hover`, `.card`.
- [ ] `.stage`: flat `background: var(--stage)`; delete `.stage::before` corner brackets.
- [ ] Remove `backdrop-filter` from `.presets button`, `.check-card`, `.hint`, `.palette::backdrop`, `.top`; give them solid `var(--bg)`/`var(--surface)` (backdrop: `rgb(10 17 32 / .4)`).
- [ ] Build + full e2e smoke on dock/overview passes. Commit `Remove background canvas, stage corners, cursor glow and glass`.

### Task 3: Icons, focus ring, Operate-the-dock rows
**Files:** Create `src/ui/icons.js`; Modify `src/theme.js`, `src/views/dock.js`, `src/views/swap.js`, `src/views/explorer.js`, `src/ui/palette.js`, `src/styles/main.css`; Test `tests/e2e.spec.js`
**Interfaces:** Produces `icon(name: 'chevron-left'|'chevron-right'|'sun'|'moon'): string` (inline `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">`, stroke currentColor, 2px, round caps).
- [ ] e2e `icons: no glyph text in controls; main shows no focus ring after Ctrl+K`: no `button` textContent matches `/[◀▶←→☀☾▲▼]/`; after Ctrl+K → Enter, `getComputedStyle(main).outlineStyle === 'none'`.
- [ ] Run: fails.
- [ ] theme.js sets `btn.innerHTML = icon(isDark() ? 'sun' : 'moon')`. dock: buttons `icon('chevron-left') Slot` / `Slot icon('chevron-right')` (aria-labels unchanged). swap: `icon('chevron-left') Previous`, `Next icon('chevron-right')`. explorer build: `icon('chevron-left')`, `Next part icon('chevron-right')`. Sort arrows: replace `content:'▲'/'▼'` with a CSS-drawn chevron (border trick, rotate). palette help text "Arrow keys to move, Enter to open, Esc to close".
- [ ] CSS `main:focus-visible { outline: none; }`; icon alignment `button svg { vertical-align: -3px; }`.
- [ ] dock.js "Operate the dock": `<div class="mech-rows">` of rows `<div class="mech-row"><span>Label</span><div class="ctl">…</div><output>…</output></div>`; arms row control is `Closed <range> Open` (labels as `small muted`); keep `data-m`, `data-turn`, `data-slot-out`, `data-lift-out`, `data-pin`. CSS `.mech-row { display:grid; grid-template-columns: 130px minmax(0,1fr) 10em; gap:12px; align-items:center }`, single column under 560px.
- [ ] Run e2e (incl. existing carousel test at line ~248): passes. Commit `Drawn icons, no page-wide focus ring, aligned dock controls`.

### Task 4: Print header, ledger lines, blue for interactive only
**Files:** Modify `src/views/print.js`, `src/views/parts.js`, `src/views/practice.js`, `src/styles/main.css`; Test `tests/e2e.spec.js`
- [ ] Update e2e line ~83: `.ledger` contains `1,303 g` and `2,045 g`; add: `#view-print .view-head h1` visible; bed PETG rect stroke is not the accent colour.
- [ ] Run: fails.
- [ ] print.js: wrap h1+lead in `.view-head`; replace `.stats` with `<p class="ledger">` (PLA 1,303 g · PETG 438 g · with waste PLA 2,045 g · PETG 780 g, tabular, ink); h2 gets `section-title`, drop inline margin; PETG fill/stroke `var(--ink)`; legend uses swatches: "PLA gray, PETG navy".
- [ ] parts.js: `.stats` → `.ledger` line (Must-have $497 · Optional $144 · All $641 · Ticked $<span id="p-ordered">), keep `#p-ordered`.
- [ ] CSS: `.ledger` (display face figures, tabular-nums, ink, wraps on phones); delete `.stats`, `.stat*`, `.num-badge`; `mark` background `color-mix(in srgb, var(--ink) 10%, transparent)`; `.dot.on` ink; in tables `.link-btn` no underline until hover/focus.
- [ ] Run e2e: passes. Commit `Print page header, ledger lines, blue only for what you can click`.

### Task 5: Copy
**Files:** Modify `src/practice/logic.js`, `src/views/practice.js`, `src/views/print.js`, `src/views/dock.js`, `src/views/why.js`, `src/views/explorer.js`, `src/views/overview.js`, `src/main.js`, `src/ui/palette.js`, `index.html`; Test `tests/practice.test.js`, `tests/palette.test.js`
- [ ] Unit tests: `recommend('a person is hurt')` abstain reason is `'Nothing in the call points to one module.'` when 0 hits, `'Only one detail in the call points to a module.'` when 1 hit (pick inputs from the keyword list); `verifyToken` ok reason `'signature, module, drone, expiry and one-time number all match'`; `snip('The carousel holds five cartridges.', 'holds')` has no leading partial word and does not end in `..`.
- [ ] Run: fail. Export `snip` from palette.js.
- [ ] Apply the copy table; run unit + e2e; commit `Plain copy: abstain reasons, plurals, labels, footer, Why heading`.

| # | Where | New text |
|---|---|---|
| 1 | logic.js abstain | 0 hits: "Nothing in the call points to one module." 1 hit: "Only one detail in the call points to a module." |
| 2 | logic.js ok + practice.js:93 | reason "signature, module, drone, expiry and one-time number all match"; line "`${id}` checked the token: `${reason}`. Latch armed." |
| 3 | print.js legend | "PLA gray, PETG navy" (matches drawing) |
| 4 | print.js h3/figcaption | pluralize "part"/"parts" |
| 5 | practice.js:30 | "Reads the call and suggests a module the drone can carry." (header keeps "advisory only") |
| 6 | dock.js intro | "Select a part to see what it does, where it goes and what it costs. Optional parts start hidden; open Show or hide part groups below to show them." |
| 7 | dock.js lead | "The full bench dock with an X10-class drone (approximate shape, published size) and its clamp bracket landed, next to the workbench of tools and spares. Drag any part out, run the lift and carousel, or build it in assembly order. Dimensions are placeholders until CAD." |
| 8 | index.html footer h2 | "What is not proven yet" |
| 9 | main.js BLURBS.overview | "Three claims and a 2-minute tour" |
| 10 | why.js heading | "Two locks on the drop" |
| 11 | dock.js arms | "Closed" / "Open" at the slider ends (Task 3) |
| 12 | explorer.js hint | "Drag to turn · drag a part to pull it out · click to select" |
| 13 | palette.js snip | start and end on word boundaries; no "…" after a full stop |
| 14 | overview.js CTA | "Pull the dock apart" |

### Task 6: Verify and polish
- [ ] `npm test`, `npm run build`, `npx playwright test` all pass.
- [ ] Impeccable `detect --json --changed` and screenshots of all routes at 1440 / 390 / dark; fix what one look shows.
- [ ] Push branch, open PR.
