# Two Claude Code chats for Aegis

Open each as a new Claude Code chat in `C:\Users\brijb\Documents\aegis-explorer`, **each in its own git worktree** so they never overwrite each other. Paste the shared header and then that chat's block. Chat A owns the officer app, monitoring and the dock's robot program. Chat B owns the CAD and the website. Neither chat touches the other's folders.

---

## Shared header (paste at the top of both chats)

```
Project: Aegis, our Conrad Challenge (Aerospace & Aviation) entry: a drone-as-first-responder
dock that swaps self-powered smart payload cartridges (bleed control, overdose, comms,
flotation) under a police drone. Repo: C:\Users\brijb\Documents\aegis-explorer (Vite +
three.js site on Vercel). Read README.md, PRODUCT.md, CONTRIBUTING.md and docs/MODULE-SDK.md first.
The two claims that lead everything: (1) module passport gate: the dock checks each
cartridge's mass, expiry, charge and seating before launch; (2) approval-bound release: the
latch opens only after a person signs a one-time approval token, and AI only suggests.
Competitors to name before judges do: BRINC Guardian Station (stores ~20 payloads and auto-loads
by mission type), Motorola Assist (reads 911 keywords), and Hextronics and Tundra (they already
work across drones). Also cite the Sept 2026 patent-pending cryptographic payload-latch paper.
What is NOT original: auto-loading and AI payload picking. What we lead with: passport gate +
approval-locked latch together (no product found doing both). Multi-drone: Skydio X10 (385 g,
powered bays up to 50 W) + DJI Matrice 4TD (~240 g spare, unverified). The ANAFI USA is
dropped (only ~144 g spare). Aim for a cartridge near 200 g. Pitch the cartridge battery as
self-enforcement: the cartridge applies the rules on any drone, not as a fix for missing drone
power. Passport on a signed NTAG 424 DNA tag; release uses a pre-signed, time-limited window
that the cartridge itself enforces. Must-have parts total: $393.
Expiry is an agency rule (warn or block), since ACMT supports using expired naloxone when nothing
else is available. Judges reward proof over features: bench refusal logs, interviews, aviation
engineering. Skip new module types, vehicle versions and live 911 audio. Aegis is open source (MIT code, CERN-OHL-P
hardware) so others can build modules and adapter plates. This is a bench design: nothing has
flown, and the Skydio X10 numbers are unverified. Submission is due Jan 7 2027; the team
target is Dec 20.
Skills: superpowers:brainstorming, then superpowers:writing-plans, then
superpowers:test-driven-development; ECC skills where they fit; run /find-skills for any gap.
Run tests after every step. Before you say a step is done, paste the `npm test`, `npm run build`
and `npx playwright test --workers=2` summaries. Commit on your own branch after each step.
Ask me before you push, merge or deploy. Ask me as many questions as you need before you build.
```

---

## Chat A: Officer app, monitoring and the robot program

Folders it owns: `Module/Police app software/`, `api/`, `firmware/` (new), `modules/`, `tests/police.spec.js`, `tests/registry.test.js`, `tests/field.test.js`, `tests/modules.test.js`.

```
You own the officer app, live monitoring and the ESP32 program that runs the dock. Do these
10 steps in order, committing after each:

1. Audit: run every test, open the officer app, and list what works, what is mock, and what
   is missing. Write it to docs/OFFICER-AUDIT.md. Ask me your questions. Already decided: the cartridge chip is an NTAG 424 DNA
   signed tag (SUN/CMAC authentication) read by the PN532 (replacing the NTAG215 in
   src/data/parts.json); the app-dock link is Wi-Fi with Bluetooth
   LE fallback; code is MIT; the station visit hasn't happened yet, so keep the drone list
   (X10 + Matrice 4TD) provisional.
2. Protocol: write firmware/PROTOCOL.md, the messages between the app and the dock (status,
   passport report, approval token, release result, faults). Use a versioned JSON format, so
   that outside module makers can build against it.
3. Robot program: create firmware/ (PlatformIO, ESP32 DevKitC, Arduino). Take pins from
   src/data/wiring.js. Port the rules in src/practice/logic.js and dock.js; don't reinvent them.
   Build the 8-step swap state machine, servo, lift and latch control.
4. Passport gate in firmware: read the cartridge chip, mass from the load cell, expiry,
   charge and pogo seating. Block launch with a reason code. Native unit tests
   (pio test -e native).
5. Approval-bound release: signed one-time tokens (HMAC, key from a config the user sets,
   never in git), carrying a pre-signed, time-limited release window that the cartridge
   enforces even if the dock or link fails. Refuse forged, expired and replayed tokens. Add tests for each case.
6. Simulator: a host-side dock simulator that speaks PROTOCOL.md, so the app runs without
   hardware. Run 1,000 random swaps plus jam, brown-out, a missing cartridge and a lost link.
7. Monitoring dashboard in the officer app: a fleet readiness scorecard showing every module on
   every drone as green/amber/red with the days until expiry or recharge. Add per-agency
   rules (each check set to warn or block, for example warn on expired naloxone and block on
   overweight), a drone recommender (rank the drone + module pairs by weight margin under
   each drone's limit, then charge and distance), an audit log of every approval with who and when, and
   alerts. Make it calm, readable at night (dark mode), with big touch targets. Use
   impeccable or frontend-design.
8. Officer flow end to end: incident → AI suggestion (advisory, silent when unsure) →
   passport check → officer signs → release → log. Keep api/second-opinion.js key-free (env
   only).
9. Open module kit: make the registry load modules/*.json at runtime, add a "Build a module"
   page that links docs/MODULE-SDK.md, and validate that PROTOCOL.md examples parse in the
   tests.
10. Proof, then stress. AI benchmark: run 100 practice calls through the AI and through a
    plain rules list, and report accuracy and how often the AI says it isn't sure. Bench refusal
    log: a printable sheet plus a script that records 30+ cycles (expired, overweight, low
    charge, forged token, replayed token) into a table. Then stress tests on this machine:
    50 concurrent incidents, 500 approve/refuse cycles, a
    replay attack, 10 minutes of simulator soak, and the dock offline. Write
    docs/OFFICER-TEST-REPORT.md with the numbers and anything that failed.
```

## Chat B: CAD and website

Folders it owns: `src/` (except `src/practice/`), `scripts/`, `stl/`, `index.html`, `public/`, `docs/FIT-REPORT.md`, `docs/SLICER-REPORT.md`, `tests/e2e.spec.js`, and the other `tests/*.test.js` files that chat A doesn't own.

```
You own the CAD (Blender and code parts, printable STLs) and the website judges will see.
Do these 10 steps in order, committing after each:

1. Audit: run the tests, npm run fit and the slicer report, then open the site. List CAD
   problems (fit or slicer flags) and website gaps in docs/SITE-AUDIT.md. Ask me your questions.
2. CAD fixes: fix everything flagged in docs/FIT-REPORT.md and SLICER-REPORT.md. Dimensions
   live only in src/params.js. Rerun npm run fit until it is clean.
3. Second drone + open hardware: make the DJI Matrice 4TD the second drone (~240 g spare,
   unverified) and bring the cartridge to about 200 g. Note that the current test says no
   module fits the 4TD with today's bracket, so lighten the bracket and cartridge until that
   test passes. Swap the NTAG215 for an NTAG 424 DNA in the parts list and make the must-have
   total $393. Add a
   parametric adapter-plate template (a new drone = new numbers in
   params.js) and a blank cartridge payload insert that module makers can edit. Export both
   as STL and list them on the Print tab.
4. Blender: npm run models (scripts/models.mjs, scripts/blender/refine.py). Improve the
   materials and lighting, and make a hero render of the dock and cartridge for the poster and
   the home page. Then run npm run models:check.
5. Keywords: research the terms judges and public-safety buyers use (drone as first responder
   (DFR), payload, human-in-the-loop, chain of custody, BVLOS, open hardware) with a web
   search. Compare with BRINC Guardian Station, Skydio Dock and Flock/Aerodome. Write
   docs/KEYWORDS.md with a source link for each term.
6. Story: rework the Overview and Why copy with those keywords. Lead with the passport gate,
   the approval-bound release and open modules. Keep every claim honest.
7. Aviation engineering section (big for this category): the mass budget of each module
   against each drone's limit, the centre-of-gravity shift per module and drone, and a
   drop-test plan with an inert pouch at several heights, with a chart for real data.
   Then a "How we built it" section: Blender/CAD → code parts → fit checks → printed parts → dock →
   cartridge → officer app → robot program. Use real screenshots and renders.
8. "Open source" page: the license, how to build a module (link MODULE-SDK.md), the adapter
   plate template, and the GitHub link. This is where judges see the community angle.
9. Look and polish: run impeccable critique and then polish, plus design-taste-frontend.
   Check phones, reduced motion and dark mode. Keep page load fast (split the 500 kB+ chunk).
10. Full test and report: npm test, build, full Playwright, fit, slicer, npm run sim and
    npm run endurance. Write docs/SITE-TEST-REPORT.md. Ask me before deploying to Vercel.
```
