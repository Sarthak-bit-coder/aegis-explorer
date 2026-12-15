# Modules: parts, emergency kits and cost for 1 to 4 modules

**UNVERIFIED.** The CAD would not build when this was made (Windows Application Control blocks the CAD library), so no clash check ran. Weights come from the last slicer run plus estimates, and the part counts (`build/count.json`) are from before the lightening of Dec 14. Every price is an estimate unless it says "checked".

One module design. One module goes on one drone. One dock holds several identical modules; each has its own ESP32-C3, 400 mAh cell, charger, 5 V booster, servo, NFC tag, latch and pouch. Only the contents of the pouch differ.

## 1. Gap check: dock list against the CAD, screws and firmware

**CAD and screws**

- 27 bought part types in the CAD were matched to the order list. Findings:
  - `pogo` x10 is still in `count.json`, which is from before the change. The new CAD has no pogo pins, so it goes on the next CAD run.
  - `nema-carousel` x1 and the second `tmc2209` are counted in the CAD but not on the buy list: the carousel is turned by hand in this build, and the list says so.
  - The 5 V booster, the capacitors and the voltage-divider resistors are on the list but have no CAD model (the booster is taped in the tub with no printed seat). Nothing is missing from the list because of that; the CAD just cannot check them.
- The screw table in `docs.py` has a line for every screw size the CAD counts, apart from the 2 brass charge screws that were removed (the old count still shows them).
- **Per module:** 8 M3 x 8 screws, 8 inserts, 4 M2 screws, 2 M5 studs, 4 M5 nuts. The dock needs about 18 inserts and 4 M3 x 8 screws. Four modules need 32 + 18 = 50 inserts, so a bag of 50 has no spare: the cost table adds a second bag at four modules. The M3 kit's real count of 8 mm screws is not known: with 3 or 4 modules (28 or 36 needed) the table adds a second kit.
- **Charging:** the module has a USB-C slot. Charging and loading firmware both need a USB-C cable (from home, on the list). Set each TP4056 to 400 mA (3 k resistor) before the first charge.
- The carousel has five cups, so four modules fit.

**Firmware** (`origin/master`, the dock side)

- Hardware the firmware uses, all on the list: ESP32 DevKitC, PN532 on I2C (pins 21, 22), HX711 (34, 32), lift stepper with TMC2209 (25, 26, enable 13), two limit switches (33, 19), release servo (18), and two voltage dividers on pins 36 and 39 (10 k / 3.3 k and 33 k / 6.8 k). The carousel motor and driver (27, 14) are skipped while `AEGIS_CAROUSEL_BY_HAND` is 1.
- **Gap: the resistors.** The dividers need 3.3 k, 6.8 k, 10 k and 33 k. The LED and resistor kit on the list must contain them, or buy single resistors (about $3).
- **Gap: the module's own firmware is not in the repo.** The dock reads "seated" and "charge" from the module over Bluetooth LE. Until the ESP32-C3 sends them, the dock refuses every swap (the designed fail-safe). The bench flag `AEGIS_BENCH_NO_CARTRIDGE` skips this and must never be on in a demo that claims the approval check works. This is software, not parts, and it is the biggest gap in the whole list.
- Firmware mass limits ("the maker's limit less 20 % less our mount"): X10 199 g, M350 2,039 g. With the new mount the same rule gives X10 203 g, so 199 g stays on the safe side. Each module's passport grams must be under the limit of the drone it is loaded on.
- Every module needs an `ENROLLED` entry (tag UID, tag key, grams, expiry): four modules, four entries, four tags written with their own keys.

## 2. One module: parts, grams, price

| Part | Quantity | Grams | Price $ | Price is | Note |
|---|---|---|---|---|---|
| Printed tub, lid, pouch frame, latch arm (PETG) | one set | 54.5 | 1.09 | estimate | slicer grams from before this change |
| Aluminium M5 studs (2) and nuts (4) | half a pack | 4.5 | 4.50 | estimate | half of a $9 pack |
| M3 screws (8) and brass inserts (8) | 8 + 8 | 9.0 | 4.16 | estimate | kit and a bag of 50 |
| M2 self-tapping screws | 4 | 1.5 | 0.50 | estimate |  |
| MG90S servo | 1 | 13.4 | 3.33 | estimate | a 3-pack is $10 |
| LiPo 400 mAh | 1 | 9.0 | 7.98 | checked | SparkFun PRT-13851 |
| ESP32-C3 mini board | 1 | 2.5 | 5.00 | estimate |  |
| TP4056 USB-C charger board | 1 | 2.0 | 3.00 | estimate | set to 400 mA before the first charge |
| 5 V boost converter | 1 | 2.5 | 6.00 | estimate |  |
| Pouch switch, 2 LEDs, NFC tag | 1 + 2 + 1 | 2.6 | 2.48 | estimate | tags are $1.28 each at GoToTags (checked) |
| Wire and foam tape | share | 5.0 | 2.00 | estimate |  |
| Zip pouch and cord loop | 1 | 10.0 | 3.00 | estimate | from home |
| **One module, empty pouch** | | **116** | **43** | | Grams match DRONE-FIT.md |

Per-module prices are shares of packs. What you actually pay is pack by pack, in section 4.

## 3. Emergency kit per module type

Same module, different contents. "Light" and "standard" are the site's two versions (`Module/Police app software/catalog.js`). Grams are the site's figures (published by the maker, or estimates); nothing has been weighed.

| Module type | Version | Kit grams | Contents | Bench cost $ | Real item | Real cost $ | Note |
|---|---|---|---|---|---|---|---|
| NAL overdose | light | 6 | one nasal spray | 0 | one Narcan spray from a 2-pack | 22.5 | printed 6 g dummy on the bench. Real box: $44.99 list for 2 sprays (varies $16 to $75); a box cannot be split |
| NAL overdose | standard | 42 | two nasal sprays, gloves, face shield | 0 | Narcan 2-pack, gloves, shield | 48 | weight is an estimate. Printed dummies on the bench |
| BLD bleeding | light | 34 | compressed gauze | 5 | compressed gauze | not found | gauze weight is the maker's published figure; price not found. Bench: a gauze roll |
| BLD bleeding | standard | 77 | tourniquet | 15 | CAT Gen 7 tourniquet | 30 | real CAT is about 83 to 86 g (3.04 oz listed), 6 to 9 g over the 77 g trainer. Trainer: DAN, $15 (checked Nov 30). CAT $29.97 to $34.95 |
| COM radio | light | 36 | small radio board, speaker, microphone | 10 | same | not found | weight and price are estimates; nothing chosen yet |
| COM radio | standard | 100 | old phone | 0 | same | not found | from home |
| FLT float | light | 110 | small manual-inflate float | 0 | same | not found | weight is an estimate; nothing chosen yet. Bench: a weighted bag |
| FLT float | standard | 222 | full flotation aid (weighted dummy) | 0 | same | not found | ballast estimate |

Bench cost is the practice version the team builds with: printed dummies, an old phone, a trainer tourniquet. Real items are only for a real deployment and are not in the $400.

**Which drone carries which kit.** "Yes" means the module plus its kit stays under 80 % of the drone's limit minus the mount (the firmware's rule). "Full" means it fits only if the whole maker's limit is used. Columns are NAL lig | NAL sta | BLD lig | BLD sta | COM lig | COM sta | FLT lig | FLT sta.

| Drone (mount g) | Limit g | Room for a kit, 80 % rule g | Room, whole limit g | NAL lig | NAL sta | BLD lig | BLD sta | COM lig | COM sta | FLT lig | FLT sta |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Skydio X10 (demo drone) (105) | 385 | 87 | 164 | Yes | Yes | Yes | Yes | Yes | Full | Full | No |
| Autel EVO Max 4T (117) | 379 | 70 | 146 | Yes | Yes | Yes | Full | Yes | Full | Full | No |
| DJI Matrice 30T (117) | 299 | 6 | 66 | Full | Full | Full | No | Full | No | No | No |
| Autel EVO II Dual 640T (117) | 863 | 457 | 630 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 210 V2 (no longer made) (117) | 1340 | 839 | 1107 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 300 RTK (117) | 2700 | 1927 | 2467 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 350 RTK (117) | 2700 | 1927 | 2467 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 400 (117) | 6000 | 4567 | 5767 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Freefly Astro (117) | 1500 | 967 | 1267 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Freefly Astro Max (117) | 3000 | 2167 | 2767 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Inspired Flight IF800 (117) | 3000 | 2167 | 2767 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Draganfly Commander 3XL (117) | 9979 | 7750 | 9746 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Holybro X500 V2 kit (backup demo drone) (117) | 1000 | 567 | 767 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 4TD (108) | 240 | -32 | 16 | Full | No | No | No | No | No | No | No |
| DJI Matrice 4T (108) | 200 | -64 | -24 | No | No | No | No | No | No | No | No |
| DJI Mavic 3T (117) | 130 | -129 | -103 | No | No | No | No | No | No | No | No |
| Parrot ANAFI USA (117) | 144 | -117 | -89 | No | No | No | No | No | No | No | No |

**Cannot carry the module at all** (limit under mount plus empty module, about 221 to 225 g): DJI Matrice 4T (200 g), DJI Mavic 3T (130 g), Parrot ANAFI USA (144 g). The Matrice 4TD has 16 g of room, enough for the light naloxone spray only. Autel EVO II's limit is marked "NOT confirmed" in `DRONE-FIT.md`; all limits are published figures, not tested ones.

**Result:** two modules (NAL and BLD) fit the Skydio X10, the Autel EVO Max 4T, the Matrice 30T (only by using its whole limit) and every larger drone. A third (COM, light) fits the X10 and the EVO Max 4T. The fourth (FLT) does not fit the X10 or EVO Max 4T under the 80 % rule; it needs a drone with room such as the Matrice 210, 300, 350 or 400, Freefly Astro, IF800 or the Holybro X500.

## 4. Cost of 1, 2, 3 and 4 modules against $400

Buy-now only, before tax and shipping. "Modules only" has one drone mount (the Skydio X10, as in the existing list). "One mount per module" adds a mount for each extra drone. Not in these totals: home items ($97 on the order list, a UL 12 V 5 A adapter among them), tools, later items, and the real emergency items. Only $63 of the base list was checked on a seller's page (load cell, rods, tags, LiPo, buck converter); everything else is an estimate.

| Modules | Modules only $ | Kit stand-ins $ | Total $ | Total with one mount per module $ | Under $400 (modules only / with mounts) | Extra buys, modules only | Extra buys, mounts |
|---|---|---|---|---|---|---|---|
| 1 | 396 | 0 | 396 | 396 | yes / yes | none | none |
| 2 | 418 | 15 | 433 | 473 | NO / NO | none | second PETG spool, 2 drone mounts: carbon tube and straps |
| 3 | 474 | 15 | 489 | 540 | NO / NO | second M3 screw kit | second PETG spool, 3 drone mounts: carbon tube and straps |
| 4 | 527 | 15 | 542 | 604 | NO / NO | second PETG spool, second M3 screw kit, second bag of inserts | 4 drone mounts: carbon tube and straps |

How it is worked out: the order list's buy-now total is $396 for the dock, two printed modules and electronics for one. Taking out the parts that scale with modules ($54: C3, cell, charger, booster, servo pack, M5 pack, tag pack) leaves $342 shared. Each module then adds a C3 $5, cell $8, charger $3 and booster $6; servos come in packs of 3 (one is the dock's release servo), M5 studs in packs for 2 modules, and the 10 tags cover all four. PETG is checked against one spool (748 g with one module set and one mount); a spool is added when a reprint of the biggest part would no longer fit.

**Two modules with full electronics do not fit under $400 on these estimates** (about $33 over, before home items). Cheaper multi-packs of the C3, charger and booster would close part of it, but those prices were not checked. The existing list ($396) only has electronics for one module. With the margin this small, treat anything within about $30 of $400 as "not shown to be under".

## 5. What is unverified

- The CAD was not built or clash-checked after the changes (module, saddle, dock): this includes the USB-C slot, the turned charger board, the saddle windows and the removed charging parts.
- All grams except the slicer's are estimates, and the slicer's are from before the change. Nothing has been weighed.
- Prices: only the five lines above were read from a seller's page on Dec 14. Amazon, Home Depot and Zoro would not load.
- Drone limits are published figures. Real emergency item weights (Narcan spray, CAT, gauze) were not weighed; the CAT listing alone is 6 to 9 g above the 77 g figure.
