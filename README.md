# Aegis Explorer

An interactive 3D site for the Aegis drone-as-first-responder dock, made for our Conrad Challenge (Aerospace & Aviation) entry. You can take the dock and the smart cartridge apart, see every part and where it goes, watch the eight-step cartridge swap, and try a mock dispatcher app.

This is a bench design. Nothing has flown. Skydio figures are unverified and prices are estimates.

## Scripts

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (`three`, plus `vite` and Playwright for development) |
| `npm run dev` | Start the local dev server |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm test` | Data, totals and practice-run logic tests (Node's built-in test runner) |
| `npm run e2e` | Playwright browser tests; saves screenshots to `shots/` |
| `npm run fit` | Fit and clearance sweep: steps the dock through the swap and lists parts whose bounding boxes overlap |

Run `npx playwright install chromium` once before `npm run e2e`.

## Deploy

The build is static and uses relative paths, so `dist/` works on GitHub Pages (including project URLs) and on Vercel (build command `npm run build`, output folder `dist`). It needs no network access once built.

## Where things are

- `src/params.js`: every dimension, in mm. Change dimensions here only.
- `src/data/parts.json`: buy lines and the 3D part catalog (what each part does, where it goes, how it explodes).
- `src/data/prints.json`: printed parts.
- `src/parts/<id>.js`: one procedural model per part. See `docs/CAD-IMPORT.md` to replace them with Fusion or Onshape exports.
- `src/engine/`: viewer, materials, interaction (explode, drag, select) and overlays.
- `src/views/`: one module per tab.
- `src/practice/logic.js`: the practice-run rules and token signing.
- `src/data/wiring.js`: every electrical connection (proposed pins). It drives the 3D harness, the Wiring tab diagram and its table.

## Notes

- `tests/sim.test.js` runs the bench checks on the parts list: cartridge weight, 5 V and 12 V power budget, lift and arm torque, and filament. Its spec numbers and sources are in `src/data/specs.js` (checked 2026-11-30).
- Must-have parts come to $481 with the computed hardware lines (estimated pack prices), over the team's $400 cap; the old M3 kit lines were $24, so check whether a mixed kit covers several sizes. The dock runs on an ESP32 DevKitC; the team laptop runs the dispatcher app.

- The print totals show the part grams as listed (PLA 1,327 g, PETG 674 g, including the optional 236 g Matrice 4TD bracket) and a team waste estimate that brings them to 2,083 g and 1,200 g (780 g of PETG without the 4TD bracket). The waste factors are in `src/params.js` and are not measured.
- Vite is pinned to version 6, because Vite 8's native binary was blocked by Windows Application Control on the team laptop.
