# Officer app audit (step 1)

Date: 2026-12-08. Scope: `Module/Police app software/`, `api/`, and the rules it imports from `src/practice/`. Nothing here has flown or touched hardware.

## Test state
| Check | Result |
|---|---|
| `npm test` (node:test) | 176 of 176 pass |
| `npm run build` | clean |
| `npx playwright test tests/police.spec.js` | 14 of 14 pass, every web call mocked |
| `npx playwright test --workers=2` (whole site) | 54 pass, 1 fails: `e2e.spec.js:17 print: renders with no console errors` (Print tab, 30 s timeout). That is Chat B's area, and `src/print/csg.js` has uncommitted edits from another session, so I did not touch it. The run took 14.7 minutes. |
| `node scripts/sim-runs.mjs 100 <seed>` | 100 of 100 on seeds 1, 2, 3, 7, 42; three deliberate model breaks are caught (96, 61, 83 of 100) |

## What works (real code, tested)
- **Suggestion:** keyword layer with negation, a research point, and silence when unsure (fewer than two hits, or a tie). A scored model on top adds confidence, notes and a weather go/no-go. It never invents a suggestion the layer would not make.
- **Passport gate:** mass, expiry (valid through the end of the month), charge at least 50 %, seat switch. First passing cartridge of the type is chosen.
- **Approval token:** HMAC-SHA256, bound to incident, module and drone, expires in 600 s, one use (nonce set), forged and replayed tokens are refused.
- **NFC:** the tag text is `aegis:<module id>` and is checked against the chosen module. Real Web NFC runs only on Android Chrome over HTTPS.
- **Dock rules:** the 9-step sequence, wire names, 5 V and 12 V rail peaks, load-cell tolerance and charge model are computed from `specs.js`, `wiring.js` and the print masses.
- **Web data:** weather (Open-Meteo, live check passed), reference text (Wikipedia, live check passed for all four topics), map data (Overpass, see below). Location is rounded to about 110 m before it is sent. Each source can fail alone.
- **Plug-in modules:** `registerModule()` checks keywords, mass, passports and the five carousel slots.
- **Second opinion:** `api/second-opinion.js` keeps the key in an environment variable, treats the call text as data, shows the answer as text, and never changes an approval.

## What is mock
| Item | What it is now |
|---|---|
| The dock | Entirely simulated in the browser (`runDock`). No ESP32 code exists and `firmware/` is absent. |
| NFC on a desktop | Two buttons ("simulate right tag", "simulate wrong tag"). |
| Incidents | Three canned calls. There is no dispatch feed. |
| Passports | A fixed list in `src/practice/logic.js`. Nothing reads a cartridge chip. |
| Module mass | Computed from print files and spec figures. No one has weighed a cartridge. |
| Weather limits | Placeholders in `specs.js` (10 m/s wind, 12 m/s gust, 2 mm/h rain, -10 to 40 C), not manufacturer figures. |
| "Today" | `DEMO_DATE = 2026-11-23` is fixed so the demo repeats. A real run must use the clock. |
| Drone | One hard-coded `X10-1`, limit 385 g (Skydio figure unverified). |

## Missing against the Chat A brief
| Step | Gap |
|---|---|
| 2 Protocol | No `firmware/PROTOCOL.md`. |
| 3 to 6 Firmware, gate, release, host simulator | No firmware, no host-side simulator that speaks a protocol. |
| 7 Dashboard | No fleet scorecard, no per-agency warn/block rules (every check is block today, expiry included), no mixed-fleet matching, no alerts. The page is light and dark by system setting; it has not been checked at night. |
| 8 Flow | Log lives on the page and is lost on reload. No officer identity, so "who and when" cannot be recorded. |
| 9 Module kit | The registry takes JSON typed into the page. It does not load `modules/*.json`. `tests/modules.test.js` checks the example file but the app never reads it. No "Build a module" page. PROTOCOL examples are not parsed in tests. |
| 10 Proof | No AI-versus-rules benchmark, no bench refusal log, no stress run. |

## Problems found (ranked)
1. **The approval token proves nothing yet.** The key (`DEMO_KEY`) is in the page source and the same page signs and verifies. The replay set is in memory and resets on reload. The real guarantee needs the key held by the dock and a signer other than the page. Step 5 must fix this, and the README should not claim more until then.
2. **Cartridge mass against the 144 g target.** Shell 93 g plus electronics 41.4 g is already about 134 g, which leaves roughly 10 g of payload under the Parrot ANAFI USA estimate. Current cartridges weigh 140 g (NAL), 211 g (BLD), 234 g (COM) and 356 g (FLT). Only the X10 limit is modelled, so the page would pass a cartridge that the ANAFI cannot carry. The ANAFI figure is our own estimate, so this may be a design question rather than a bug.
3. **Expiry is always a block.** The brief says it is an agency rule (warn or block). Needs the rules table from step 7.
4. **`/api/second-opinion` has no rate limit** and has never run against a real key.
5. **Map data on the real web:** Overpass returned 406 to Node's default client. Not tested from a browser, so the "water supports flotation" note may rarely show. The page degrades to a warning.
6. **Location privacy:** rounded coordinates go to Open-Meteo, OpenStreetMap and Wikipedia. The checkbox and note are on the page; an agency may want it off by default.
7. **NFC tag is copyable.** The tag text is not secret. The token is what protects the release, which is why problem 1 matters.

## Questions for you
1. Cartridge mass: do we keep the 144 g target, which leaves about 10 g of payload, or treat 144 g as unverified and design to the X10 limit?
2. Token signer: should the officer app talk to the dock over Wi-Fi or Bluetooth LE? (Your last commit says Wi-Fi/BLE, so I will take Wi-Fi first and keep the protocol transport-free unless you say otherwise.)
3. Officer identity: a badge number typed in, or a sign-in from the agency? A typed badge number is enough for the bench and for the audit log, but anyone can type it.
4. Agency rules: which checks may an agency set to warn instead of block? My default is expiry and charge between 20 and 50 % only. Mass, seating and a bad token always block.
5. Should "today" come from the real clock now, with the demo date kept only for tests and the demo button?
