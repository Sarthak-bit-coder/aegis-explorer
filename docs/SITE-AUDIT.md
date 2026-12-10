# Site and CAD audit (Chat B, step 1)

> This is the starting point, kept as a record. Several items are fixed since: competitors are named, weights and balance have their own page, the explorer's tabs are now pages with a top menu, and the parts list fits a $400 cap.

Written 2026-12-08 on branch `part-audit-holes-stl` at 674d64f (worktree branch chat-b-cad-site). Nothing was changed to produce this; it only reads, runs the checks and lists what I found. **Bench design: nothing printed, nothing flown.**

## What I ran

| Check | Result |
|---|---|
| `npm test` | 176 pass, 0 fail |
| `npm run build` | Builds in 17 s. One warning: `real-*.js` is 809 kB (209 kB gzip) |
| `npx playwright test --workers=2` | 54 pass, **1 fail**, 13.8 min. The failure is `e2e.spec.js:39` (cartridge: list, select, explode): the click on the "Labels" button timed out at 30 s. Button was found but never became clickable. Rerun alone in the worktree: passes (16.6 s). It was load from two workers plus a dev server, not a bug |
| `npm run fit` (viewer boxes) | Lists 17 box overlaps (below). Needs triage, see C5 |
| `docs/FIT-REPORT.md` (dated today) | 12 pass, 2 fail, 4 could not be checked |
| `docs/SLICER-REPORT.md` (dated today) | 24 of 24 files slice cleanly in Anycubic Slicer Next 2.0.0.7 |

I did not regenerate the fit and slicer reports, because both are dated today and regenerating rewrites tracked files. Say if you want a fresh run.

## CAD problems

| # | Problem | Evidence | Why it matters |
|---|---|---|---|
| C1 | **Cartridge is far over the new ~144 g target.** Empty it is 244 g (203 g printed at the 30 % infill estimate + 41 g electronics); loaded it is 321 g (bleed control), 250 g (overdose), 344 g (comms), 466 g (flotation). | FIT-REPORT, "Mass" rows (2 FAIL) | The ANAFI USA plan needs the cartridge under about 144 g (our own estimate, unverified). Even the empty cartridge is 100 g over it. This is the biggest CAD job. |
| C2 | Payload masses in `specs.js` (77, 6, 100, 222 g) can't fit a 144 g cartridge. | `src/data/specs.js` | See question Q1: is 144 g the whole loaded cartridge, or something else? |
| C3 | Model masses disagree with the Print tab on 13 of 16 items (housing 122 g vs 40 g, lift carriage 145 g vs 55 g, NFC mount 41.5 g vs 6 g, etc.). | FIT-REPORT | The slicer says the housing halves use about 94 g, so the 30 % infill estimate is probably too high and the Print tab's 40 g too low. Totals in tests are pinned to the Print tab numbers. Need one agreed source. |
| C4 | Four things the fit check **could not check**: centering arms vs funnel, cartridge vs disc and cups while the lift raises it, screw engagement, real sizes of servo, LiPo, ESP32 and bearing. | FIT-REPORT | Arms, funnel, disc and cups have no printable solids yet. |
| C5 | `npm run fit` lists 17 box overlaps (largest: rod-holders x slot-cups 41 mm, lift-carriage x slot-cups 35 mm, carousel-disc x lift-carriage 26 mm). | `npm run fit` output | These are the old viewer boxes, so some are probably real parts sharing a bounding box (the lift passes through the cup). I need to triage each as real or a box artefact before fixing anything. |
| C6 | Nine print-list items still have no printable model; only 18 printable parts exist. | `src/views/why.js` limits list | Print tab can't offer an STL for them. |
| C7 | Matrice 4TD: with the current bracket no module fits (limit shown on the Drone tab). The brief keeps it CAD-only. | `tests/sim.test.js` | Stays CAD-only, but the Drone tab presents it as a pick; label it clearly. |
| C8 | No ANAFI USA adapter, no parametric adapter-plate template, no blank payload insert. | `grep -ri anafi src` finds nothing | Steps 3 and 8 depend on these. |
| C9 | All dimensions are placeholders and bought-part sizes are typical or guessed. | `params.js` header, FIT-REPORT | Honest, but the site must keep saying so. |
| C10 | Blender step: `npm run models` needs Blender; the launcher is in WindowsApps (`BlenderFoundation.Blender_ppwjx1n5r4v9t`), which `models.mjs` already looks for. Not yet run. | `scripts/models.mjs` | Needs a go-ahead since it rewrites 9 MB of `public/models`. |

## Website gaps

| # | Gap | Where |
|---|---|---|
| W1 | **The lead claim is wrong for this brief.** `PRODUCT.md` says three claims carry equal weight and "none leads". The brief says lead with passport gate + approval-bound release together, then open modules. The Overview headline is "A drone dock that swaps in the right emergency payload", which is the part BRINC already does. | `PRODUCT.md`, `src/views/overview.js` |
| W2 | Competitors are barely named: only BRINC appears (Why tab). Motorola Assist, Hextronics, Tundra, Skydio Dock, Flock/Aerodome and the Sept 2026 patent-pending latch paper are absent. The limits list still says "Patents have not been searched". | `src/views/why.js` |
| W3 | No second drone anywhere: ANAFI USA is missing from Drone tab, Parts, Print and the site. Drone tab only has X10 and Matrice 4TD. | `src/views/drone.js`, `src/params.js` |
| W4 | No "one cartridge, two modes" (X10 bay power vs own battery) view. | Cartridge and Drone tabs |
| W5 | No aviation-engineering section: no centre-of-gravity shift, no drop-test plan, no chart for real data. The Drone tab has a total-vs-max-takeoff mass budget for X10 and 4TD only, with one cartridge mass. | `src/views/drone.js` |
| W6 | No "How we built it" section. | none |
| W7 | No Open source page: licence (MIT code, CERN-OHL-P hardware), MODULE-SDK link, adapter-plate template, GitHub link. LICENSE and CONTRIBUTING exist in the repo but the site never mentions them. | none |
| W8 | No hero render of the dock and cartridge for the home page or poster. | `public/`, `shots/` |
| W9 | **Weight.** `real-*.js` is 809 kB (209 kB gzip); `public/models` is 9.2 MB; the dev server transferred a 1.7 MB JS chunk and a 344 kB font on first load. First paint showed "Loading…" in my check. The Overview hero loads 3D at once. | build output, `public/models` |
| W10 | No Open Graph or social-share tags, so a shared link has no preview. Description is generic. | `index.html` |
| W11 | Copy drift: README says PLA 1,327 g, PRODUCT.md says 1,303 g; README says $481 against a $400 cap. Limits list says "18 printable parts"; confirm it. | `README.md`, `PRODUCT.md`, `src/views/why.js` |
| W12 | Phone, reduced-motion and dark-mode behaviour **not yet checked by me**. The code handles reduced motion on the Overview, and a theme toggle exists. I will test these properly in step 9. | |
| W13 | The Practice run uses fictional calls and modules; fine, but it is where the approval-bound release can be shown, so the lead claim should link to it. | `src/views/practice.js` |

## Dependencies and conflicts to settle

- `src/practice/` belongs to Chat A, but the passport gate and token logic live there (`logic.js`, `dock.js`, `mass.js`). I read from them and never edit them. The Practice view `src/views/practice.js` is in my folder.
- `src/data/specs.js` and `src/data/wiring.js` are in `src/`, so mine, but Chat A's tests (`dock.test.js`, `sim.test.js`) pin to them. Changing payload or mass numbers can break those tests.
- Two worktrees exist: this one and `aegis-merge` (`merge-prep`). Chat B has no worktree of its own yet.
- Vite stays at v6 (Windows policy blocks v8).

## Correction, 2026-12-08 (after plan commit ea31b9f)

The plan changed after this audit was written. The ANAFI USA is dropped. The second drone is the DJI Matrice 4TD, with about 240 g of headroom (2,090 g max takeoff minus 1,850 g; both numbers unverified). The cartridge target is now about 200 g loaded, not 144 g. Read C1, C2, C7, C8 and W3 with that in mind:

- C1/C2: the target is about 200 g. The flotation payload alone is 222 g, so flotation stays X10-only; it is not trimmed to fit.
- C7: the 4TD is the second drone. The bracket (236 g today) has to get much lighter, since it eats almost all of the 240 g.
- C8/W3: no ANAFI adapter is needed. The parametric adapter-plate template and the blank payload insert still are.
- The passport tag changes from NTAG215 to NTAG 424 DNA.
- Must-have total: the plan quotes $393 (read off the live site). The repo today gives $481. Step 3 makes the list add up honestly and reports the real figure.
