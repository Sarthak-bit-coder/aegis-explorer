# Contributing to Aegis

Aegis is a bench design for a drone-as-first-responder dock. Nothing has flown. We welcome new modules, adapter plates for other drones, and fixes.

## Two rules nobody can change
1. **Passport gate.** The dock checks every cartridge's mass, expiry, charge and seating before launch. A contribution may add checks, never remove them.
2. **Approval-bound release.** The latch opens only after a person signs a one-time approval. AI may suggest a module; it may never release one.

Pull requests that weaken either rule will be closed.

## What you can add
- **A new module type** (for example cold exposure, AED pads, a light). Read `docs/MODULE-SDK.md`, add a JSON file in `modules/` and run `npm test`.
- **An adapter plate for another drone.** Add its numbers to `src/params.js` and a part in `src/parts/`, then run `npm run fit`.
- **Bug fixes and tests.**

## Before you open a pull request
```
npm install
npm test
npm run build
npx playwright test --workers=2
```
Say what you checked and what you did not. Mark any number you could not verify as unverified, like the rest of the repo.
