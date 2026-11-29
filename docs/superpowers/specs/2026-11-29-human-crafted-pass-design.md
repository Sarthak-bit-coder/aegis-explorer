# Human-crafted pass: design

Approved 2026-11-29 (approach C, "clean what we touch").

## Intent
Make Aegis Explorer look and feel built by people, not generated. The content already is (weight finding, proposed pin map, the AI declining to guess); the frame around it is not. Audit: `.impeccable/critique/2026-11-29T02-53-44Z__index-html.md` (28/40).

## Goals
1. Motion is feedback, not decoration: 150-250 ms ease-out, press states, one fade when a tab opens, nothing that replays on revisit, reduced motion honoured everywhere (including the page-title underline).
2. The 3D dock is the only signature visual. Remove the flight-path canvas, viewfinder corners, cursor glow, glass blur and radial stage gradient.
3. Controls use drawn SVG icons, never text glyphs (◀ ▶ ← → ☀ ☾ ▲ ▼). No focus ring around the whole content column. "Operate the dock" controls sit on aligned rows.
4. Build pages read like a ledger: Print gets the same page header as every other page; stat tiles become one tabular line; the PETG legend matches the drawing; blue appears only on things you can click.
5. The 14 copy rewrites from the audit, all grounded in facts already in the code and data.

## Non-goals
Dock control regrouping, Parts restructured by buy-when, Swap step animation consistency, practice layout on phones, sidebar gray labels, nested cards in the practice mock. Palette and fonts do not change.

## Anti-goals
Bouncy springs, hover lifts, floating elements, gradients, glass, new dependencies, any behaviour change to the 3D tools, practice logic, ticks in localStorage or deep links.

## Constraints
Static Vite 6 + Three.js, no new packages. All 17 unit and 28 browser tests keep passing (selectors in tests may be updated where the markup intentionally changes). WCAG AA contrast holds.

## Approaches
- A. Patch on top: append overrides. Fastest, but adds a fourth override layer. Rejected.
- B. Rewrite main.css. Cleanest, but a huge diff where unintended restyles hide. Rejected.
- C. Clean what we touch (chosen): motion tokens in `:root`, and for each finding delete the rules it replaces rather than overriding them.

## Decided
- Motion tokens: `--dur-fast: 150ms` (hover, press), `--dur: 200ms` (tab change, dialog), `--dur-slow: 250ms` (sidebar marker, phone sheet), `--ease-out: cubic-bezier(.22, .61, .36, 1)`.
- Tab change: the shown `.view` fades from opacity 0 / translateY(4px) over `--dur`. Titles are static text.
- Press: `:active` moves 1px down and darkens; primary uses `--accent-btn-hover`. Overview door cards tint on hover instead of lifting.
- Blue reserved for interactive: PETG beds and swatch in navy ink; waste figures, `mark` highlights and the Armed dot in ink. Links and pressed controls stay blue.
- Copy: see the plan's copy table; wording there is final.

## Left to the builder
Exact SVG paths (24px grid, 2px stroke, round caps), the ledger line's separators, and minor CSS ordering inside the touched rules.
