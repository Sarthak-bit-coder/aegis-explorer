# Prompts for parallel Claude Code chats (Aegis)

Open each one as a new Claude Code chat in `C:\Users\brijb\Documents\aegis-explorer`, **each in its own git worktree** so they don't overwrite each other. Paste the shared header, then one block. Run chats 1 and 2 first. Chats 3 to 5 can start any time. Chat 6 runs last.

---

## Shared header (paste at the top of every chat)

```
Project: Aegis, our Conrad Challenge (Aerospace & Aviation) entry: a drone-as-first-responder
dock that swaps self-powered smart payload cartridges (bleed control, overdose, comms,
flotation) under a police drone. Repo: C:\Users\brijb\Documents\aegis-explorer (Vite + three.js
site, live on Vercel). Read README.md and PRODUCT.md first.
Our two claims, which lead everything: (1) module passport gate: the dock checks each cartridge's
mass, expiry, charge and seating before launch; (2) approval-bound release: the latch opens
only after a person signs a one-time approval token; AI only suggests. Main competitor to cite:
BRINC Guardian Station. Bench design: nothing has flown; Skydio X10 numbers are unverified.
Due Jan 7 2027, team target Dec 20.
Skills: start with superpowers:brainstorming and superpowers:writing-plans, use ECC skills
where they fit, and run /find-skills for anything missing. Use TDD
(superpowers:test-driven-development). Before saying you're done, run `npm test`, `npm run build`
and `npx playwright test --workers=2` and paste the summary. Work only in the folders named
below. Commit on your own branch. Do not push, merge or deploy without asking me.
Ask me as many questions as you need before building.
```

---

## Chat 1: Robot program (dock firmware for the police dock)

```
Build the program that runs on the dock's ESP32 DevKitC, in a new folder firmware/
(PlatformIO, Arduino framework). Source of truth for pins: src/data/wiring.js. Rules already
written in JS: src/practice/logic.js and src/practice/dock.js. Port them, don't reinvent them.
Must do: state machine for the 8-step cartridge swap (see the Swap tab); passport gate (read the
cartridge chip, check mass from the load cell, expiry, charge, seating via pogo pins) that blocks
launch with a reason; approval-bound release (verify the signed one-time token from the officer
app, refuse forged or reused tokens, then pulse the latch); servo and lift control; serial/Wi-Fi
link to the officer app (define the message format in firmware/PROTOCOL.md and share it with the
app chat).
Tests: native unit tests (pio test -e native) for the gate, token checks and state machine,
plus a host-side simulator that runs 1,000 random swaps and jammed/fault cases. Stress test on
my machine: run the simulator under load and report timing.
Ask me: which RFID/NFC chip, whether the app talks over Wi-Fi or USB serial, and what the
token key setup is.
```

## Chat 2: Officer app

```
Improve the officer app in "Module/Police app software/" (app.js, registry.js, model.js,
second-opinion.js, web.js, flow.js) and api/second-opinion.js. Tests: tests/police.spec.js,
tests/registry.test.js, tests/field.test.js.
Goal: a dispatcher-ready app: incident intake → AI module suggestion (advisory, silent when
unsure) → officer reviews passport status from the dock → officer signs the one-time approval
→ release status live. Speak the protocol in firmware/PROTOCOL.md (from the firmware chat; if
it's not there yet, draft it and tell me). Make it look professional and calm, with accessible,
big touch targets and a dark mode for night shifts. Use the impeccable or frontend-design skill.
Never put API keys in code (the server reads them from env).
Stress tests: 50 concurrent incidents, 500 approve/refuse cycles, a replayed-token attack, and
offline dock. Test every major component.
```

## Chat 3: CAD and Blender update

```
Update the CAD. Dimensions live only in src/params.js; procedural parts in src/parts/;
printable solids in src/print/; Blender pipeline: npm run models (scripts/models.mjs,
scripts/blender/refine.py), models:check, fit (scripts/fit-check.mjs, docs/FIT-REPORT.md).
Fix anything flagged in docs/FIT-REPORT.md and docs/SLICER-REPORT.md, make the Blender renders
look better (materials, lighting, a hero render of dock + cartridge for the poster), then
rebuild models and STLs and rerun fit and slicer reports. Don't touch the officer app or
firmware folders.
```

## Chat 4: Keywords and messaging

```
Make a second version of our copy with a keyword pass. Research (web search) the words judges
and public-safety buyers use: drone as first responder (DFR), payload, chain of custody,
human-in-the-loop, BVLOS, etc. Compare with BRINC Guardian Station, Skydio Dock, Flock/Aerodome.
Write docs/KEYWORDS.md (keyword, where we use it, source link), then update the copy in
src/views/overview.js and src/views/why.js only. Keep every claim honest (bench design,
unverified figures).
```

## Chat 5: Website look and polish

```
Make the site look better and tell our story end to end: Blender/CAD → printed parts → dock →
cartridge → officer app → robot program. Folders: src/views/ (not overview.js/why.js copy,
which chat 4 owns), src/engine/, index.html, CSS. Use impeccable (critique, then polish) and
design-taste-frontend. Add a "How we built it" section showing the pipeline. Keep the
existing e2e tests passing, check reduced motion and phones.
```

## Chat 6: Integration and stress test (run last)

```
Merge the branches from chats 1–5 into one integration branch (ask me first), fix conflicts,
then test every major component on this machine: npm test, build, full Playwright, firmware
native tests and simulator, app stress tests, npm run sim (100 runs) and npm run endurance.
Write docs/TEST-REPORT.md with the results and anything that failed. Ask before pushing.
```
