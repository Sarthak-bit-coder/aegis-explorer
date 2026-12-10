# Contributing to Aegis

Aegis is a bench design for a drone-as-first-responder dock. Nothing has flown. We welcome new modules, adapter plates for other drones, and fixes.

## Two rules nobody can change
1. **Passport gate.** The dock checks every cartridge's mass, expiry, charge and seating before launch. A contribution may add checks, never remove them.
2. **Approval-bound release.** The latch opens only after a person signs a one-time approval. AI may suggest a module; it may never release one.

Pull requests that weaken either rule will be closed.

## What you can add
- **A new module type** (for example cold exposure, AED pads, a light). Use the Build a module page, or copy `modules/template.json.txt` to `modules/<name>.json` and run `node modules/check.mjs`. The rules are in `docs/MODULE-SPEC-v1.md`. Not sure yet? Open a Module idea issue first.
- **An adapter plate for another drone.** Add its numbers to `src/params.js` and a part in `src/parts/`, then run `npm run fit`.
- **Bug fixes and tests.**

## How a module gets in
1. You open a pull request with one JSON file. GitHub checks it and says what to fix.
2. A team member reads the contents and the research note. Nothing on the spec's "Not allowed" list gets in.
3. We merge it and run `npm run modules`, which rebuilds `modules/index.json`.

Listed means the numbers fit. It is not a safety or medical approval.

Please do not put real patient, agency or officer details in a file or an issue. Everything here is public.

## Licences
By contributing you agree that code is shared under MIT and hardware designs, including module definitions, under CERN-OHL-P-2.0. Only send work you made or have the right to share.

## Before you open a pull request
For one module file, `node modules/check.mjs` is enough. For anything else:
```
npm install
npm test
npm run build
npx playwright test --workers=2
```
Say what you checked and what you did not. Mark any number you could not verify as unverified, like the rest of the repo.
