# Weights, and which drones can carry the module

**One drone carries one module.** Printed grams come from the slicer, and the rest are estimates. **0 of 26 lines below are measured on a scale (26 are slicer grams or estimates), and nothing has flown.** Weigh each part as it is built and enter it in `weigh-in.csv`; this table reads it. Every line says "measured", "slicer" or "estimate".

## What is inside the module

| Part | Grams | From | Why it stays |
|---|---|---|---|
| Printed tub | 24.5 | slicer | Holds everything |
| Printed lid | 14.9 | slicer | Carries the load to the two studs |
| Printed pouch frame | 14 | slicer, without supports | Guides the pouch and stands in the cup |
| Printed latch arm | 1.1 | slicer | Holds the pouch loop |
| Two aluminium M5 studs with four aluminium nuts | 4.5 | estimate | The drone grips these |
| 8 M3 screws and 8 brass inserts | 9 | estimate | Close the module |
| Small screws | 1.5 | estimate | Hold the servo and switch |
| Two brass charge screws, two ring terminals, wire | 3.5 | estimate | Charge in the dock |
| Parachute, lines, foam pad and lanyard (simulated drop) | 16 | estimate | Slows the pouch in the emergency drop |
| MG90S servo | 13.4 | estimate | Releases the pouch |
| LiPo cell, 400 mAh | 9 | estimate | Powers the module |
| ESP32-C3 board | 2.5 | estimate | Checks the approval |
| Charger board | 2 | estimate | Charges the cell safely |
| 5 V booster | 2.5 | estimate | The servo needs 5 V |
| Pouch switch, 2 lights, NFC tag | 2.6 | estimate | Pouch seated, ready and armed, signed ID |
| Wires and foam tape | 5 | estimate | Connect and hold the boards |
| Empty pouch and its loop | 10 | estimate | Holds the payload |
| **Module, empty pouch included** | **136** | | |

## The drone mount

| Part | Grams | From |
|---|---|---|
| Printed latch core | 35.8 | slicer |
| Printed latch slide | 10.2 | slicer |
| Four printed feet | 5.4 | slicer |
| Four carbon legs and glue | 14 | estimate |
| Two straps, trimmed to fit | 10 | estimate |
| Spring, pads and 4 screws | 8 | estimate |
| X10 saddle, makes **105 g** in all | 21.5 | slicer |
| Matrice 4 saddle, makes **108 g** in all | 24.8 | slicer |
| Universal saddle, makes **117 g** in all | 33.8 | slicer |

## Before and after the lightening of Dec 14 (estimates and slicer grams)

NOT re-sliced or clash-checked: printed grams are from the old parts, so the new saddle windows and the USB-C slot are not counted.

| | Before g | Now g |
|---|---|---|
| Module | 128 | 136 |
| X10 mount | 109 | 105 |
| Matrice 4 mount | 112 | 108 |
| Universal mount | 121 | 117 |

## Total on the drone, fully loaded

| Payload | Payload g | With the X10 saddle | With the universal saddle |
|---|---|---|---|
| Nothing | 0 | 241 | 253 |
| Naloxone, one spray | 6 | 247 | 259 |
| Light bleed kit | 34 | 275 | 287 |
| Light radio | 36 | 277 | 289 |
| Naloxone, full kit | 42 | 283 | 295 |
| Bleed kit | 77 | 318 | 330 |
| Phone or radio | 100 | 341 | 353 |
| Light float | 110 | 351 | 363 |
| Full float | 222 | 463 | 475 |

## Drones that can carry it

"Heaviest payload" uses the whole limit. "With 20 % kept back" is the safer number to plan on. A police record means one department's public list or a news report shows it.

| Drone | Limit | Left for payload | Heaviest payload | With 20 % kept back | Police record |
|---|---|---|---|---|---|
| **Skydio X10 (demo drone)** | 385 g ([stated by Skydio](https://www.skydio.com/products/attachments)) | 144 g | up to light float | up to naloxone, full kit | [Sedgwick County Sheriff, KS](https://dronexl.co/2025/11/13/dji-skydio-sedgwick-pd-upgrade-drone-fleet) |
| Autel EVO Max 4T | 379 g ([takeoff limit 1,999 g minus 1,620 g](https://auteldrones.com/products/evo-max-4t)) | 126 g | up to light float | up to naloxone, full kit | [El Monte PD, CA](https://elmonteca.gov/DocumentCenter/View/6261/Military-Equipment-Inventory_2023-Update) |
| DJI Matrice 30T | 299 g ([takeoff limit 4,069 g minus 3,770 g](https://www.dji.com/support/product/matrice-30)) | 46 g | up to naloxone, full kit | nothing | [El Monte PD, CA](https://elmonteca.gov/DocumentCenter/View/6261/Military-Equipment-Inventory_2023-Update) |
| Autel EVO II Dual 640T | 863 g ([NOT confirmed: 2,000 g is the older version's takeoff limit, minus 1,137 g](https://dronexl.co/2020/12/15/dji-mavic-2-enterprise-advanced-versus-autel-evo-ii-dual-640t)) | 610 g | everything | everything | [El Monte PD, CA](https://elmonteca.gov/DocumentCenter/View/6261/Military-Equipment-Inventory_2023-Update) |
| DJI Matrice 210 V2 (no longer made) | 1,340 g ([stated by DJI](https://www.dji.com/support/product/matrice-200-series-v2)) | 1,087 g | everything | everything | [Sedgwick County Sheriff, KS, flew a Matrice 210, now replaced](https://dronexl.co/2025/11/13/dji-skydio-sedgwick-pd-upgrade-drone-fleet) |
| DJI Matrice 300 RTK | 2,700 g ([listed by a DJI dealer](https://www.heliguy.com/blogs/posts/dji-drone-payload-compatibility-and-maximum-payload-capacity-guide/)) | 2,447 g | everything | everything | [Santa Monica PD, CA](https://www.santamonica.gov/media/Police/Documents/AB%20481%20Annual%20Report%202024%20-%20Final.pdf) |
| DJI Matrice 350 RTK | 2,700 g ([stated by DJI](https://enterprise-insights.dji.com/blog/dji-matrice-400-vs.-m350-rtk-detailed-upgrade-overview)) | 2,447 g | everything | everything | [El Monte PD, CA](https://elmonteca.gov/DocumentCenter/View/6261/Military-Equipment-Inventory_2023-Update) |
| DJI Matrice 400 | 6,000 g ([stated by DJI](https://enterprise.dji.com/matrice-400/specs)) | 5,747 g | everything | everything | none found yet |
| Freefly Astro | 1,500 g ([stated by Freefly](https://freeflysystems.com/knowledge-base/what-is-the-maximum-payload-capacity-of-astro)) | 1,247 g | everything | everything | none found yet |
| Freefly Astro Max | 3,000 g ([stated by Freefly](https://freeflysystems.com/astro/specs)) | 2,747 g | everything | everything | none found yet |
| Inspired Flight IF800 | 3,000 g ([listed by a dealer, 1,500 g in normal use](https://measur.ca/products/inspired-flight-if800)) | 2,747 g | everything | everything | none found yet |
| Draganfly Commander 3XL | 9,979 g ([22 lb, stated by Draganfly](https://draganfly.com/commander-3-xl/)) | 9,726 g | everything | everything | none found yet |
| Holybro X500 V2 kit (backup demo drone) | 1,000 g ([stated by Holybro with a 5,000 mAh battery](https://docs.holybro.com/drone-development-kit/px4-development-kit-x500v2)) | 747 g | everything | everything | none found yet |

## Drones that are too small

| Drone | Limit | Mount and empty module | Result | Police record |
|---|---|---|---|---|
| DJI Matrice 4TD | 240 g ([takeoff limit 2,090 g minus 1,850 g](https://enterprise.dji.com/dock-3/specs)) | 244 g | 4 g over | [Sacramento PD, CA, planned purchase](https://www.cityofsacramento.gov/content/dam/portal/police/Transparency/Military-Use-Reports/2025-2026/2026_0611_0800_%20AMEUR%202026%20Draft%20Report.pdf) |
| DJI Matrice 4T | 200 g ([stated by DJI](https://enterprise.dji.com/matrice-4-series/specs)) | 244 g | 44 g over | [El Cerrito PD, CA, two ordered](https://www.elcerrito.gov/DocumentCenter/View/23356/2026-Military-Equipment-Inventory) |
| DJI Mavic 3T | 130 g ([takeoff limit 1,050 g minus 920 g](https://enterprise.dji.com/mavic-3-enterprise/specs)) | 253 g | 123 g over | [El Monte PD, CA](https://elmonteca.gov/DocumentCenter/View/6261/Military-Equipment-Inventory_2023-Update) |
| Parrot ANAFI USA | 144 g ([takeoff limit 644 g minus 500 g](https://www.parrot.com/en/drones/anafi-usa/technical-specifications)) | 253 g | 109 g over | none found yet |

## Which to use for the demo

1. **Skydio X10**, borrowed from an agency. It is the drone the saddle was drawn for.
2. **Autel EVO Max 4T**, the closest match to the X10 among drones police already fly. Use the universal saddle.
3. **Holybro X500 V2**, a build-it-yourself kit that schools and drone clubs use. It lifts far more than we need. The kit costs about $769, so borrow one.

For a demo where the drone stays parked on the dock, any drone with a flat belly the straps can reach will do, whatever its limit.

## What to know

- This is weight only. Except for the X10 and Matrice 4 saddles, no belly shape has been modelled, and those two are guesses. Measure the drone before strapping anything on.
- Carrying the maximum cuts flight time and handling. Plan on the "20 % kept back" column for a first flight.
- A police record shows that a department has or had the drone. It does not mean the department would lend it or approve this module.
- The mount covers part of the belly. Check that it does not block the drone's downward cameras or sensors, and ask the maker or the owner before any flight.
- BRINC drones have their own payload dropper, and Flock does not publish a payload limit for its Alpha, so neither is in the table.
- There is one module design. The universal saddle straps it to any drone with a flat belly, so a new drone needs at most a new saddle and never a new module.
- The module's sides are open to save weight, so its boards are exposed. Do not fly it in rain.
- Too small: Mavic 3T and ANAFI USA. They would need a different, much smaller mount.
