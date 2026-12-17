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
| `npm run render` | Render the product pictures in `public/img` with Blender |
| `npm run models` | Polish the few parts that are drawn in code (wires, drones) in Blender and write `public/models/*.glb` |
| `npm run renders` | One Blender (Cycles) studio image per part into `public/renders/` |
| `npm run audit` / `endurance` / `speed` | Part audit, 300-cycle swap endurance run, load-time and frame-rate measurements |

Run `npx playwright install chromium` once before `npm run e2e`.

## Share a module

Aegis is open. Anyone can design a module and share it, and the dock will check it like any other.

1. Copy `modules/template.json.txt` to `modules/<name>.json` and fill it in.
2. Run `node modules/check.mjs` until it passes, then open a pull request.
3. GitHub checks the pull request, and a team member reviews it.

The list of shared modules is [modules/index.json](modules/index.json), the standard is [Module Spec v1](docs/MODULE-SPEC-v1.md), and the rules are in [CONTRIBUTING.md](CONTRIBUTING.md). Code is MIT and hardware is CERN-OHL-P. A listed module fits on paper. Nobody has built or tested one yet.

## Deploy

The build is static and uses relative paths, so `dist/` works on GitHub Pages (including project URLs) and on Vercel (build command `npm run build`, output folder `dist`). It needs no network access once built.

## Where things are

- `src/params.js`: the dimensions the animations and checks use, in mm. They follow the CAD.
- `src/data/parts.json`: buy lines and the 3D part catalog (what each part does, where it goes, how it explodes).
- `src/data/prints.json`: printed parts.
- `src/data/cad.json`: where each CAD part sits. `src/parts/<id>.js`: the parts that have no CAD, drawn in code. See `docs/CAD-IMPORT.md`.
- `src/data/fleet.js`: drones, the module, its light and standard kits, masses, and what fits what. Pages and tests read it.
- `Module/Police app software/`: the officer app. `firmware/`: the dock and cartridge code. `docs/MODULE-SPEC-v1.md`: the module standard.
- `src/engine/`: viewer, materials, interaction (explode, drag, select) and overlays.
- `src/views/`: one module per page.
- `src/practice/logic.js`: the practice-run rules and token signing.
- `src/data/wiring.js`: every electrical connection (proposed pins). It drives the 3D harness, the Wiring page diagram and its table.
- `cad/`: the real CAD, its exports, order list, print list and build guide. The website reads its files from here.
- Nothing has been printed, weighed or assembled yet.

## Notes

- **Print files.** The Print page has one STL for each of the 38 printed parts, already turned for printing, and the Parts page has a zip with those and the cutting files for the wood and acrylic.
- **Renders.** `npm run renders` writes one studio render per part to `public/renders/` (JPEG); the part's detail panel shows it. Rerun it after `npm run models`.
- **Enclosure.** Acrylic panels, with a front window that lifts out. The Dock page shows it.
- **Top bar.** Every page shares one bar (`src/ui/bar.js`, `src/styles/bar.css`). Its menus come from `src/data/pages.js`, which the explorer also uses to open pages. Point at a menu or press it to open it; Escape closes it.

- `tests/sim.test.js` runs the bench checks on the parts list: cartridge weight, 5 V and 12 V power budget, lift and arm torque, and filament. Its spec numbers and sources are in `src/data/specs.js` (checked 2026-11-30).
- The must-have list buys one flight demo: one dock with a motorised carousel and charging contacts, three identical modules and one drone mount. It comes to $419.94 before tax and shipping (about $420, estimated), slightly over the $400 plan, and counts on borrowing a few items. The team order page is linked from the Parts page. Deferred lines have the tier `Later` in `src/data/parts.json` and say why. The $499 Conrad Innovation Stage fee is separate.
- Weights are estimates until weighed. Put scale readings in `WEIGHED` in `src/data/fleet.js` and the Parts page shows them.

- Print grams are slicer weights from the CAD thread (`cad/out/print.json`): 726 g of PLA and 846 g of PETG, about 77 hours.
- Vite is pinned to version 6, because Vite 8's native binary was blocked by Windows Application Control on the team laptop.
