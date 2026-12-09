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
Competitor to cite: BRINC Guardian Station. Aegis is open source (MIT code, CERN-OHL-P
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
   is missing. Write it to docs/OFFICER-AUDIT.md. Ask me your questions.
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
   never in git). Refuse forged, expired and replayed tokens. Add tests for each case.
6. Simulator: a host-side dock simulator that speaks PROTOCOL.md, so the app runs without
   hardware. Run 1,000 random swaps plus jam, brown-out, a missing cartridge and a lost link.
7. Monitoring dashboard in the officer app: live dock state, each cartridge's passport
   (green/amber/red with the reason), an audit log of every approval with who and when, and
   alerts. Make it calm, readable at night (dark mode), with big touch targets. Use
   impeccable or frontend-design.
8. Officer flow end to end: incident → AI suggestion (advisory, silent when unsure) →
   passport check → officer signs → release → log. Keep api/second-opinion.js key-free (env
   only).
9. Open module kit: make the registry load modules/*.json at runtime, add a "Build a module"
   page that links docs/MODULE-SDK.md, and validate that PROTOCOL.md examples parse in the
   tests.
10. Stress tests on this machine: 50 concurrent incidents, 500 approve/refuse cycles, a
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
3. Open hardware: add a parametric adapter-plate template (a new drone = new numbers in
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
7. "How we built it" section: Blender/CAD → code parts → fit checks → printed parts → dock →
   cartridge → officer app → robot program. Use real screenshots and renders.
8. "Open source" page: the license, how to build a module (link MODULE-SDK.md), the adapter
   plate template, and the GitHub link. This is where judges see the community angle.
9. Look and polish: run impeccable critique and then polish, plus design-taste-frontend.
   Check phones, reduced motion and dark mode. Keep page load fast (split the 500 kB+ chunk).
10. Full test and report: npm test, build, full Playwright, fit, slicer, npm run sim and
    npm run endurance. Write docs/SITE-TEST-REPORT.md. Ask me before deploying to Vercel.
```
