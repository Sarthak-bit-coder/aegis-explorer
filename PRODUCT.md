# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: the Aegis build team (confirmed). They use the site as the working reference for building the bench dock: which parts to buy and when, what to print and on which bed, how every wire connects, and how the mechanisms move. They come back to it repeatedly during the build, often looking up one part or one connection at a time.

Secondary (from the README, not ranked by the team): Conrad Challenge (Aerospace & Aviation) reviewers, since the site is part of the competition entry.

## Product Purpose

Aegis is a drone-as-first-responder dock. A police drone lands on the dock, and the dock swaps a self-powered smart cartridge under it (bleed control, overdose response, communications or flotation). The cartridge's latch opens only after a signed one-time human approval. The site makes that dock explorable in 3D and keeps the whole build in one place. Success means the team can build from it, and anyone reading it understands what the dock does.

## Positioning

Order used in the pitch since December 2026 (`docs/CONRAD-TODO.md`; it replaces the older "three equal claims"):

1. **Checked before it flies:** the dock checks each module's passport and weight against the exact drone.
2. **Nothing drops without a person:** one signed approval, for one module, once. The module is designed to check it too.
3. **One module set, different drones:** one printed bracket per drone model, and one module that takes a light or a standard kit.

The costed, buildable bench design is the proof behind all three.

## Operating Context

- Tabs: Overview, Dock, Drone, Cartridge, Modules, Swap (Explore); Parts, Print, Wiring, Engineering (Build); Officer app, Practice run, Safety (Use); Why Aegis, What exists, Open source, Lean canvas (The case).
- Parts can be ticked as ordered; ticks persist in the browser (localStorage). Parts export to CSV.
- The Practice run is a mock dispatch app with fictional calls.
- Deployed as a static site on Vercel (aegis-explorer.vercel.app) from `master`; also builds for GitHub Pages.

## Capabilities and Constraints

- Static Vite build with Three.js; procedural 3D models per part in `src/parts/`, replaceable by CAD exports (`docs/CAD-IMPORT.md`).
- All dimensions live in `src/params.js` (mm). Parts and prints data in `src/data/`.
- Vite is pinned to v6 (Vite 8's native binary is blocked by Windows Application Control on the team laptop).
- The built site needs no network access.

## Evidence on Hand

- Parts catalog with estimated prices, print list with slicer grams (waste factors are unmeasured team estimates), and a proposed wiring map.
- Absences future work must not paper over: nothing has flown; no part has been printed or weighed; drone limits are the makers' published figures; prices are estimates; the practice-run calls, places and modules are fictional. No field tests, partners, testimonials or certifications exist.

## Product Principles

1. The build comes first: any page should answer "what do I buy, print, wire or assemble?" quickly for a returning team member.
2. Say what is estimated or unverified wherever a number or claim appears; never imply field testing.
3. Show the mechanism rather than describe it: the 3D dock, the swap sequence and the practice run do the explaining.
4. Never say "any drone" or "first". Say which drones, which modules fit, and that a search is not proof.
