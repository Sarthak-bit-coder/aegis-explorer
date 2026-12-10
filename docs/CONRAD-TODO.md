# Conrad to-do list (open-source angle)

Target: everything done by **Dec 20**, submit by **Jan 7 2027**.

## This week
- [ ] Confirm the licenses: MIT for code, CERN-OHL-P for hardware (see `LICENSE`)
- [ ] Make the GitHub repo public (only after a secret scan; ask Claude to run one)
- [ ] Start chat A and chat B (`docs/AGENT-PROMPTS.md`), each in its own worktree
- [ ] Answer their first questions: cartridge chip (NFC/RFID part), Wi-Fi or USB link to the dock

## Highest impact: proof (do these first)
- [ ] Police station visit plus two interviews (a drone pilot and a dispatcher). Ask how they pick payloads, whether expired or missing kit has caused a problem, and whether they want a warning or a hard block on expiry. Get one quotable line
- [ ] Confirm at the visit which drones the department flies (plan: X10 + DJI Matrice 4TD; cartridge up to 315 g on the X10 and 174 g on the 4TD)
- [ ] Bench rig refusal log: 30+ cycles blocking expired, overweight, low-charge, forged-token and replayed-token modules
- [ ] Time a hand swap with a paper passport check against the Aegis flow (Key Metrics)
- [ ] Order an NTAG 424 DNA tag (signed passport) to replace the NTAG215
- [ ] Pitch the cartridge battery as self-enforcement of the rules on any drone
- [ ] Use real parts costs ($376 of must-have parts for the flight demo, before tax and shipping, under the $400 cap; the $499 Innovation Stage fee is separate) plus a price per agency backed by the interviews (Finances, 10%)
- [ ] Demo plan: fly the light flotation module (262 g) on the X10. The standard one (376 g) stays on the bench to show Aegis refusing a launch
- [ ] Rotate the four weekly jobs (build/test, software/AI, research/interviews, story/Brief) and keep one shared log per job

## Open source = more points
- [ ] Get one outside person (a classmate or teacher) to build a module from `docs/MODULE-SDK.md` and open a pull request. Screenshot it for the submission, because it proves others can build on Aegis
- [ ] Publish the adapter-plate template so other drones can join
- [ ] Add a GitHub release (v1.0) with the STL zip and the firmware build
- [ ] Add issue templates: "new module", "new drone adapter", "bug"
- [ ] Put the repo link and a QR code on the poster and in the pitch video

## Proof judges look for
- [ ] Print Wave 0 coupons and one cartridge; photograph them
- [ ] Bench-test the passport gate on real hardware: one pass, three refusals (over-mass, expired, unseated)
- [ ] Record the approval-bound release: forged and replayed tokens refused, a signed token releases
- [ ] Attach the numbers from OFFICER-TEST-REPORT.md and SITE-TEST-REPORT.md to the submission

## Pitch
- [ ] Lead with the passport gate and the approval-bound release, then open modules
- [ ] Open with "BRINC already auto-loads payloads. Here's what we do that they don't." Name Motorola Assist, Hextronics and Tundra, and cite the Sept 2026 latch paper
- [ ] Film a 20-second fault clip: forged token, expired module and overweight module refused back to back
- [ ] Use docs/KEYWORDS.md terms in the abstract
- [ ] Enter the site's lean canvas (Lean canvas tab) into the official form after the interviews
- [ ] State limits honestly: bench design, unflown, unverified X10 numbers
