# Aegis Explorer

An interactive 3D site for the Aegis drone-as-first-responder dock, made for our Conrad Challenge (Aerospace & Aviation) entry. You can take the dock and the smart cartridge apart, see every part and where it goes, watch the eight-step cartridge swap, and try a mock dispatcher app.

It also holds the officer app, the dock firmware and Aegis Module Spec v1, an open draft standard for emergency modules.

This is a bench design. Nothing has been printed, weighed or flown. Drone limits come from the makers' spec pages and prices are estimates.

## Pages

- `index.html`: Apex Aerodynamics, the team's company page. Old links such as `/#dock` forward to the explorer.
- `aegis.html`: the Aegis homepage, with its own 3D scroll story and the Explore, Build, Use and The case menus. Both homepages use `src/company.js` and `src/styles/company.css`.
- `explore.html`: the Aegis 3D explorer, with all its pages.

## Scripts

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (`three`, plus `vite` and Playwright for development) |
| `npm run dev` | Start the local dev server |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm test` | Data, totals and practice-run logic tests (Node's built-in test runner) |
| `npm run e2e` | Playwright browser tests; saves screenshots to `shots/` |
| `npm run models` | Rebuild the viewer models in Blender after a geometry change |
| `npm run render` | Render the product pictures in `public/img` with Blender |
| `npm run fit` | Fit and clearance sweep: steps the dock through the swap and lists parts whose bounding boxes overlap |
| `npm run models` | Build every part from its code model, refine it in Blender (needs Blender 4.2+), write `public/models/*.glb` and one STL per part in `stl/` |
| `npm run models:check` | Check each Blender model loads from file and sits within 0.5 mm of its code model |
| `npm run renders` | One Blender (Cycles) studio image per part into `public/renders/` |
| `npm run audit` / `endurance` / `speed` | Part audit, 300-cycle swap endurance run, load-time and frame-rate measurements |

Run `npx playwright install chromium` once before `npm run e2e`.

## Share a module

Aegis is open. Anyone can design a module and share it, and the dock will check it like any other.

1. Open the Build a module page (`Module/Police app software/build.html`) and edit the example until it passes.
2. Press Share on GitHub, or copy `modules/template.json.txt` to `modules/<name>.json`.
3. GitHub checks the pull request, and a team member reviews it.

The list of shared modules is [modules/index.json](modules/index.json), the standard is [Module Spec v1](docs/MODULE-SPEC-v1.md), and the rules are in [CONTRIBUTING.md](CONTRIBUTING.md). Code is MIT and hardware is CERN-OHL-P. A listed module fits on paper. Nobody has built or tested one yet.

## Deploy

The build is static and uses relative paths, so `dist/` works on GitHub Pages (including project URLs) and on Vercel (build command `npm run build`, output folder `dist`). It needs no network access once built.

## Where things are

- `src/params.js`: every dimension, in mm. Change dimensions here only.
- `src/data/parts.json`: buy lines and the 3D part catalog (what each part does, where it goes, how it explodes).
- `src/data/prints.json`: printed parts.
- `src/parts/<id>.js`: one procedural model per part. See `docs/CAD-IMPORT.md` to replace them with Fusion or Onshape exports.
- `src/data/fleet.js`: drones, light and standard module versions, masses, and what fits what. Pages and tests read it.
- `Module/Police app software/`: the officer app. `firmware/`: the dock and cartridge code. `docs/MODULE-SPEC-v1.md`: the module standard.
- `src/engine/`: viewer, materials, interaction (explode, drag, select) and overlays.
- `src/views/`: one module per page.
- `src/practice/logic.js`: the practice-run rules and token signing.
- `src/data/wiring.js`: every electrical connection (proposed pins). It drives the 3D harness, the Wiring page diagram and its table.
- `src/print/`: printable parts as closed solids (manifold-3d): `housing.js`, `cartParts.js`, `dockParts.js`, the hole registry, STL writer and mesh checks, plate packer (`plates.js`), Wave 0 coupons (`calib.js`), zip bundle (`bundle.js`) and fit checks (`fit.js`). Print settings and clearances: `printParams.js`. Print poses: `src/data/printpose.json`.
- `src/data/fasteners.json`: every screw joint. The Parts page hardware lines, spares and CSV schedule are computed from it.
- `src/data/purchased.json`: sizes of bought parts, each marked standard, typical or guess.
- Printing: the Print page exports one STL per part, plates per wave (one filament per plate) and a zip with a manifest and README. Print Wave 0 first.
- Reports (regenerate with the scripts): `docs/FIT-REPORT.md` (`node scripts/fit-report.mjs`), `docs/SLICER-REPORT.md` (`node scripts/slicer-test.mjs`, needs Anycubic Slicer Next). `node scripts/export-stl.mjs <folder>` writes every STL to disk.
- All printable geometry is test geometry made from code, never printed. After changing `params.js`, run `npm run models` (Blender) to rebuild the viewer models, or the site shows the code models.

## Notes

- **STL files.** Every part has an STL (millimetres, in each part's own coordinates) in `stl/`. The site serves them: each part's detail panel has a Download STL link, and the Parts page has a zip of all of them. Printed parts hold only the printed plastic with their screw and insert holes cut; bought parts hold the whole model. Each file's header and `stl/OWNERSHIP.txt` carry the notice from `scripts/ownership.json` (placeholder wording; edit before sharing).
- **Renders.** `npm run renders` writes one studio render per part to `public/renders/` (JPEG); the part's detail panel shows it. Rerun it after `npm run models`.
- **Enclosure.** Optional finish: two 6 mm plywood side panels, a back panel and a clear acrylic front door on printed hinges, with magnet catches. The Dock page has an Open door control. Its parts are in the Optional tier, so the must-have total stays at $486.
- **Top bar.** Every page shares one bar (`src/ui/bar.js`, `src/styles/bar.css`). Its menus come from `src/data/pages.js`, which the explorer also uses to open pages. Point at a menu or press it to open it; Escape closes it.
- **Dock finish.** The dock shows the homepage look: dark metal and clear panels. The Dock page has a button for the plywood bench build, which is what the parts list buys.

- `tests/sim.test.js` runs the bench checks on the parts list: cartridge weight, 5 V and 12 V power budget, lift and arm torque, and filament. Its spec numbers and sources are in `src/data/specs.js` (checked 2026-11-30).
- The must-have list buys one flight demo: one dock with hand centering, two working modules and one drone bracket. It comes to $376 before tax and shipping, under the $400 cap. Deferred lines have the tier `Later` in `src/data/parts.json` and say why. The $499 Conrad Innovation Stage fee is separate.
- Weights are estimates until weighed. Put scale readings in `WEIGHED` in `src/data/fleet.js` and the Parts page shows them.

- Print grams are slicer weights, copied into `src/data/prints.json` by `node scripts/sync-grams.mjs` after `node scripts/slicer-test.mjs`. The Print page adds a team waste estimate from `src/params.js`, which is not measured. One PETG spool covers the dock and cartridges with waste (965 g); printing both drone brackets takes it to 1,072 g, which needs a second spool. The optional enclosure hinges and handle make it 1,225 g, still within two spools. Their grams are estimates: they have no print-ready model or slicer weight yet, so they are not on the print plates.
- Vite is pinned to version 6, because Vite 8's native binary was blocked by Windows Application Control on the team laptop.
