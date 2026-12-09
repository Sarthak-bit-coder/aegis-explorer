# How much can the drones carry? (research and arithmetic)

Written 2026-12-08 for step 3 (second drone and the 144 g target). This is desk research and arithmetic on published numbers. **Nothing here was measured, and nothing has flown.** Manufacturers do not publish motor thrust for these aircraft, so the method is: published takeoff-mass headroom, cross-checked against the maker's stated payload, then a hover-power estimate for the flight-time cost.

## Published numbers

| Drone | Mass with battery | Max takeoff mass | Headroom (MTOM minus mass) | Maker's stated payload | Source |
|---|---|---|---|---|---|
| Skydio X10 (Connect SL) | 2.11 kg | 2.75 kg | 640 g | "payloads up to 385 g", four bays; Dropper 59 g | [Skydio technical specs](https://www.skydio.com/x10/technical-specs), [Skydio X10 attachments datasheet](https://www.skydio.com/resources/datasheets/skydio-x10-attachments) |
| Skydio X10 (5G Gen 1 / Gen 2) | 2.14 / 2.16 kg | 2.75 kg | 610 / 590 g | same | same |
| Parrot ANAFI USA | 500 g | 644 g | **144 g** | none published; accessory mass of 20 g is listed | [Parrot technical specifications](https://www.parrot.com/en/drones/anafi-usa/technical-specifications) |
| DJI Matrice 4T | 1,219 g | 1,420 g (per DJI's Korean spec page and a tender document) | 201 g | 200 g | [DJI Matrice 4 series specs](https://enterprise.dji.com/matrice-4-series/specs) |
| BRINC Guardian (for comparison) | 38.6 lb (GeekWire) | 48.6 lb (GeekWire; BRINC's table may say 44 lb) | 10 lb | 10 lb payload capacity | [BRINC Guardian](https://brincdrones.com/guardian/), [GeekWire](https://www.geekwire.com/2026/brinc-unveils-guardian-a-starlink-connected-drone-that-could-replace-the-police-helicopter/) |
| DJI Matrice 4TD | not found | not found | not found | not found | DJI Dock 3 page gives no mass; repo `params.js` has 1,850 g / 2,090 g from an earlier read |

Skydio Dropper (support article, retrieved by search snippet only; the page itself returned HTTP 403 to my fetch): maximum Dropper payload 257 g, 160 mm long, 67 mm diameter, combined attachment + payload limit 590 g.

## What the arithmetic shows

1. **The 144 g ANAFI target is a published figure, not only our estimate.** Parrot lists 644 g maximum takeoff mass and 500 g mass: 644 minus 500 is 144 g. That 144 g is the budget for the adapter plate, the cartridge, its payload and any clamps together. So the cartridge alone must be well under 144 g. What stays unverified is whether the ANAFI can fly and stay stable at its limit with a belly load: Parrot does not publish a payload rating or a mounting point.
2. **The X10 cross-check works.** Skydio's headroom for the 5G Gen 2 unit (2.75 kg minus 2.16 kg) is 590 g, the same as the Dropper's combined limit. The 385 g "payload up to" figure is about 63 % of the 610 g headroom for the Gen 1 unit, which leaves room for flight performance. Skydio's footnote warns that operating at maximum takeoff mass may degrade performance.
3. **The Matrice 4T cross-check also works.** 1,420 minus 1,219 is 201 g, and DJI states 200 g. The Guardian's 10 lb payload equals its stated headroom as well. So "stated payload equals MTOM headroom" holds for three of the four drones, and I use it for the ANAFI too, with 144 g.

## Flight-time cost (hover-power estimate)

Method: ideal hover power scales with mass to the power 1.5 (momentum theory), and the battery energy is fixed, so hover time scales as (m0 / m1)^1.5. This ignores motor efficiency changes, battery sag and drag, so treat it as a rough guide.

- ANAFI USA: battery 3,400 mAh at 11.55 V is 39.3 Wh; 32 minutes of flight is an average of about 74 W. Adding load: 60 g gives about 27 min, 100 g about 24 min, the full 144 g about 22 min.
- Skydio X10 (starting from the published 35 min hover at 2.14 kg, a lab figure): +150 g about 31.6 min, +250 g about 29.7 min, +385 g about 27.3 min, +610 g about 24 min.

## What this means for the design (proposal, not applied)

- **ANAFI budget:** adapter + cartridge + payload at or under 144 g, and I would aim lower (about 100 g total, giving a margin and about 24 min flight time). The X10 has room for about 385 g.
- **Passport gate:** the dock should compare the loaded mass to the landed drone's limit, which is the product's own claim. The drone limits in `params.js` should carry a "published" or "estimated" flag.
- **Existing payloads:** bleed control 77 g, comms 100 g and flotation 222 g cannot fit a 144 g total with any shell. Unless they get lighter payloads, they stay X10-only and the gate refuses them on the ANAFI. Overdose response (6 g payload) is the only current payload that can fit.
- **Settled 2026-12-09:** `src/params.js` now uses Skydio's published 2.75 kg and 2.16 kg (it had 2.49 kg and 2.14 kg). The notes that follow are older. The 385 g attachment limit in the repo is confirmed by Skydio's datasheet. Changing the 2.49 kg value would invalidate the built models until `npm run models` is rerun, so I have not changed it.
- **Not verified:** the Dropper numbers (support page blocked), the Matrice 4TD numbers, any ANAFI payload rating, and the hover-time estimates. A real hover test with an inert weight would settle the last one.
