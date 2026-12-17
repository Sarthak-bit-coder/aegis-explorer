# Modules: parts, emergency kits and cost for 1 to 4 modules

**UNVERIFIED.** The CAD would not build when this was made (Windows Application Control blocks the CAD library), so no clash check ran. Weights come from the last slicer run plus estimates, and the part counts (`build/count.json`) are from before the lightening of Dec 14. Every price is an estimate unless it says "checked".

One module design. One module goes on one drone. One dock holds several identical modules; each has its own ESP32-C3, 400 mAh cell, charger, 5 V booster, servo, NFC tag, latch and pouch. Only the contents of the pouch differ.

## 1. Gap check: dock list against the CAD, screws and firmware

**CAD and screws**

- 27 bought part types in the CAD were matched to the order list. Findings:
  - `pogo` x10 is in the order list again (restored with the charge posts).
  - `nema-carousel` x1 and the second `tmc2209` are counted in the CAD but not on the buy list: the carousel is turned by hand in this build, and the list says so.
  - The 5 V booster, the capacitors and the voltage-divider resistors are on the list but have no CAD model (the booster is taped in the tub with no printed seat). Nothing is missing from the list because of that; the CAD just cannot check them.
- The screw table in `docs.py` has a line for every screw size the CAD counts, including the 2 brass charge screws per module.
- **Per module:** 8 M3 x 8 screws, 8 inserts, 4 M2 screws, 2 M5 studs, 4 M5 nuts, 2 brass M3 x 8 charge screws. The dock needs about 18 inserts and 4 M3 x 8 screws. Four modules need 32 + 18 = 50 inserts, so a bag of 50 has no spare: the cost table adds a second bag at four modules. The M3 kit's real count of 8 mm screws is not known: with 3 or 4 modules (28 or 36 needed) the table adds a second kit.
- **Charging:** the dock charges each module through two pogo pins in its cup onto two brass screws in the tub floor, into the TP4056. The module also has a USB-C slot for firmware and for charging by hand. Set each TP4056 to 400 mA (3 k resistor) before the first charge.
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
| Two brass charge screws, two ring terminals, wire | 2 + 2 | 3.5 | 4.00 | estimate | contacts the dock's pogo pins press on |
| Parachute, lines, foam pad and lanyard (simulated drop) | 1 | 16.0 | 7.00 | estimate | ripstop canopy 0.5 m, 8 lines, 10 mm foam pad |
| Zip pouch and cord loop | 1 | 10.0 | 3.00 | estimate | from home |
| **One module, empty pouch** | | **136** | **54** | | Grams match DRONE-FIT.md |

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
| Skydio X10 (demo drone) (105) | 385 | 67 | 144 | Yes | Yes | Yes | Full | Yes | Full | Full | No |
| Autel EVO Max 4T (117) | 379 | 50 | 126 | Yes | Yes | Yes | Full | Yes | Full | Full | No |
| DJI Matrice 30T (117) | 299 | -14 | 46 | Full | Full | Full | No | Full | No | No | No |
| Autel EVO II Dual 640T (117) | 863 | 437 | 610 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 210 V2 (no longer made) (117) | 1340 | 819 | 1087 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 300 RTK (117) | 2700 | 1907 | 2447 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 350 RTK (117) | 2700 | 1907 | 2447 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 400 (117) | 6000 | 4547 | 5747 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Freefly Astro (117) | 1500 | 947 | 1247 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Freefly Astro Max (117) | 3000 | 2147 | 2747 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Inspired Flight IF800 (117) | 3000 | 2147 | 2747 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Draganfly Commander 3XL (117) | 9979 | 7730 | 9726 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Holybro X500 V2 kit (backup demo drone) (117) | 1000 | 547 | 747 | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| DJI Matrice 4TD (108) | 240 | -52 | -4 | No | No | No | No | No | No | No | No |
| DJI Matrice 4T (108) | 200 | -84 | -44 | No | No | No | No | No | No | No | No |
| DJI Mavic 3T (117) | 130 | -149 | -123 | No | No | No | No | No | No | No | No |
| Parrot ANAFI USA (117) | 144 | -137 | -109 | No | No | No | No | No | No | No | No |

**Cannot carry the module at all** (limit under mount plus empty module, about 221 to 225 g): DJI Matrice 4T (200 g), DJI Mavic 3T (130 g), Parrot ANAFI USA (144 g). The Matrice 4TD is not supported: only about 12 g is left for contents, with no reserve. Autel EVO II's limit is marked "NOT confirmed" in `DRONE-FIT.md`; all limits are published figures, not tested ones.

**Result:** two modules (NAL and BLD) fit the Skydio X10, the Autel EVO Max 4T, the Matrice 30T (only by using its whole limit) and every larger drone. A third (COM, light) fits the X10 and the EVO Max 4T. The fourth (FLT) does not fit the X10 or EVO Max 4T under the 80 % rule; it needs a drone with room such as the Matrice 210, 300, 350 or 400, Freefly Astro, IF800 or the Holybro X500.

## 4. Cost of 1, 2, 3 and 4 modules against $400

Buy-now only, before tax and shipping. "Modules only" has one drone mount (the Skydio X10, as in the existing list). "One mount per module" adds a mount for each extra drone. Not in these totals: home items ($97 on the order list, a UL 12 V 5 A adapter among them), tools, later items, and the real emergency items. Only $63 of the base list was checked on a seller's page (load cell, rods, tags, LiPo, buck converter); everything else is an estimate.

| Modules | Modules only $ | Kit stand-ins $ | Total $ | Total with one mount per module $ | Under $400 (modules only / with mounts) | Extra buys, modules only | Extra buys, mounts |
|---|---|---|---|---|---|---|---|
| 1 | 466 | 0 | 466 | 466 | NO / NO | none | none |
| 2 | 488 | 15 | 503 | 543 | NO / NO | none | second PETG spool, 2 drone mounts: carbon tube and straps |
| 3 | 544 | 15 | 559 | 610 | NO / NO | second M3 screw kit | second PETG spool, 3 drone mounts: carbon tube and straps |
| 4 | 597 | 15 | 612 | 674 | NO / NO | second PETG spool, second M3 screw kit, second bag of inserts | 4 drone mounts: carbon tube and straps |

How it is worked out: the order list's buy-now total is $466 for the dock, two printed modules and electronics for one. Taking out the parts that scale with modules ($54: C3, cell, charger, booster, servo pack, M5 pack, tag pack) leaves $412 shared. Each module then adds a C3 $5, cell $8, charger $3 and booster $6; servos come in packs of 3 (one is the dock's release servo), M5 studs in packs for 2 modules, and the 10 tags cover all four. PETG is checked against one spool (748 g with one module set and one mount); a spool is added when a reprint of the biggest part would no longer fit.

**Two modules with full electronics do not fit under $400 on these estimates** (about $33 over, before home items). Cheaper multi-packs of the C3, charger and booster would close part of it, but those prices were not checked. The existing list ($396) only has electronics for one module. With the margin this small, treat anything within about $30 of $400 as "not shown to be under".

## 5. What is unverified

- The CAD was not built or clash-checked after the changes (module, saddle, dock): this includes the USB-C slot, the turned charger board, the saddle windows and the restored charge posts and contacts.
- All grams except the slicer's are estimates, and the slicer's are from before the change. Nothing has been weighed.
- Prices: only the five lines above were read from a seller's page on Dec 14. Amazon, Home Depot and Zoro would not load.
- Drone limits are published figures. Real emergency item weights (Narcan spray, CAT, gauze) were not weighed; the CAT listing alone is 6 to 9 g above the 77 g figure.

## 6. Three modules on the finalized dock (answers to the questions of Dec 14)
**Police drones that can carry one module with the 20 % reserve.** A drone counts only if a police record is listed for it in `DRONE-FIT.md`. Margin is grams left under 80 % of the maker limit after the mount, the module and the kit. "No" means under the reserve rule it is refused.

| Police drone | Record | Limit g | NAL light 6 g on module 116 g | BLD light 34 g on module 116 g | COM light 36 g on module 116 g | NAL light 6 g on lightest, nylon screws 131 g | BLD light 34 g on lightest, nylon screws 131 g | COM light 36 g on lightest, nylon screws 131 g |
|---|---|---|---|---|---|---|---|---|
| Skydio X10 (demo drone) | Sedgwick County Sheriff, KS | 385 | 61 g | 33 g | 31 g | 66 g | 38 g | 36 g |
| Autel EVO Max 4T | El Monte PD, CA | 379 | 44 g | 16 g | 14 g | 49 g | 21 g | 19 g |
| DJI Matrice 30T | El Monte PD, CA | 299 | No | No | No | No | No | No |
| Autel EVO II Dual 640T | El Monte PD, CA | 863 | 431 g | 403 g | 401 g | 436 g | 408 g | 406 g |
| DJI Matrice 210 V2 (no longer made) | Sedgwick County Sheriff, KS, flew a Matrice 210, now replaced | 1340 | 813 g | 785 g | 783 g | 818 g | 790 g | 788 g |
| DJI Matrice 300 RTK | Santa Monica PD, CA | 2700 | 1901 g | 1873 g | 1871 g | 1906 g | 1878 g | 1876 g |
| DJI Matrice 350 RTK | El Monte PD, CA | 2700 | 1901 g | 1873 g | 1871 g | 1906 g | 1878 g | 1876 g |
| DJI Matrice 4TD | Sacramento PD, CA, planned purchase | 240 | No | No | No | No | No | No |
| DJI Matrice 4T | El Cerrito PD, CA, two ordered | 200 | No | No | No | No | No | No |
| DJI Mavic 3T | El Monte PD, CA | 130 | No | No | No | No | No | No |

- **module 116 g:** 6 police drones carry at least one light kit with the reserve: Autel EVO II Dual 640T, Autel EVO Max 4T, DJI Matrice 210 V2 (no longer made), DJI Matrice 300 RTK, DJI Matrice 350 RTK, Skydio X10 (demo drone).
- **lightest, nylon screws 131 g:** 6 police drones carry at least one light kit with the reserve: Autel EVO II Dual 640T, Autel EVO Max 4T, DJI Matrice 210 V2 (no longer made), DJI Matrice 300 RTK, DJI Matrice 350 RTK, Skydio X10 (demo drone).

Drones that cannot carry it under any kit: Matrice 4T, Mavic 3T and ANAFI USA (the mount and the module alone weigh about 221 to 225 g against limits of 200, 130 and 144 g). The Autel EVO II limit is unconfirmed (marked so in `DRONE-FIT.md`), so it should not be counted yet; the Matrice 210 is no longer made. Counting only confirmed, current drones, the margin list is the Skydio X10, the Autel EVO Max 4T and the Matrice 300 and 350. The Matrice 4TD stays not supported: it would need a module plus kit under about 84 g, which this design cannot reach. Each module's kit is chosen from the payload set (naloxone, bleed, radio or phone, float); three modules would be NAL, BLD and COM, and the float (FLT) is the fourth, for the large drones only.

**Lightest module reachable now: 131 g** with nylon M3 screws in place of steel (5 g saved, about $7). Everything else that could come out was either judged unsafe (servo, booster, cell) or cuts less than a gram. A module under 84 g would need a different design. All grams are estimates and slicer grams from before the change; nothing was weighed.
**Cost of three modules on the finalized dock, and the cheapest cuts, in order of least harm.** Running total is cumulative.

| Step | Change $ | Running total $ | Basis |
|---|---|---|---|
| 3 modules, as in section 4, with practice kits | | 559 | estimate |
| Skip the second M3 kit; buy a $5 pack of M3 x 8 instead | -10.0 | 549 | estimate, only if the first kit lacks 28 screws of 8 mm |
| Servos: one 3-pack plus one single instead of two packs | -6.7 | 542 | estimate |
| Practice kits from home (gauze roll, old phone, printed spray) instead of $15 bought | -15.0 | 527 | estimate |
| Multi-packs for the ESP32-C3, TP4056 and booster instead of singles | -20.0 | 507 | price not checked |
| Steel M5 studs instead of aluminium (+8.5 g per module, so heavier) | -12.0 | 495 | estimate; works against the lightest-module goal |
| Borrow the perfboard and jumper wires from the school (dock list, your call) | -21.0 | 474 | estimate |

The dock alone is $412; each module's own electronics are about $22 before packs, so three modules put the list near $544. **$400 is not reached** by the first four cuts ($507); even all six cuts leave about $474, still over $400. The cheapest way under $400 with margin is to borrow dock items (the scale, perfboard, jumpers, a UL 12 V adapter are already on the home list) or raise the budget by about $50. The nylon-screw option for the lightest module adds $7 on top of these totals.
