# Which drones can carry which module

Printed grams come from the slicer. Electronics, screws, straps and payloads are estimates. **Nothing has been weighed, and nothing has flown.** The limits are the makers' published numbers, or takeoff limit minus drone weight where the maker gives no payload figure.

| Part | Grams, empty | Before this pass |
|---|---|---|
| Full module: servo latch, battery, board, lights | about 153 | 167 |
| Lite module: open basket, NFC tag, strap opened by hand | about 68 | new |
| Drone mount, X10 saddle | about 114 | 152 |
| Drone mount, Matrice 4 saddle | about 118 | 155 |
| Drone mount, universal saddle | about 126 | 163 |

## Grams left for the payload

| Drone | Limit | With the Full module | With the Lite module |
|---|---|---|---|
| DJI Mavic 3T | 130 g ([takeoff limit 1,050 g minus 920 g](https://enterprise.dji.com/mavic-3-enterprise/specs)) | no, 149 g over | no, 64 g over |
| Parrot ANAFI USA | 144 g ([takeoff limit 644 g minus 500 g](https://www.parrot.com/en/drones/anafi-usa/technical-specifications)) | no, 135 g over | no, 50 g over |
| DJI Matrice 4T | 200 g ([stated by DJI](https://enterprise.dji.com/matrice-4-series/specs)) | no, 71 g over | **14 g**: up to naloxone, one spray |
| DJI Matrice 4TD | 240 g ([takeoff limit 2,090 g minus 1,850 g. The limit is NOT confirmed](https://enterprise.dji.com/dock-3/specs)) | no, 31 g over | **54 g**: up to naloxone, full kit |
| DJI Matrice 30T | 299 g ([takeoff limit 4,069 g minus 3,770 g](https://www.dji.com/support/product/matrice-30)) | **20 g**: up to naloxone, one spray | **105 g**: up to phone or radio |
| Autel EVO Max 4T | 379 g ([takeoff limit 1,999 g minus 1,620 g](https://auteldrones.com/products/evo-max-4t)) | **100 g**: up to phone or radio | **185 g**: up to light float |
| **Skydio X10 (demo drone)** | 385 g ([attachment limit stated by Skydio](https://www.skydio.com/x10/technical-specs)) | **118 g**: up to light float | **203 g**: up to light float |
| **Holybro X500 V2 kit (backup demo drone)** | 1,000 g ([stated by Holybro with a 5,000 mAh battery. Its shop page says 1,500 g without a battery](https://docs.holybro.com/drone-development-kit/px4-development-kit-x500v2)) | everything | everything |
| Freefly Astro | 1,500 g ([stated by Freefly](https://freeflysystems.com/knowledge-base/what-is-the-maximum-payload-capacity-of-astro)) | everything | everything |
| DJI Matrice 300 RTK | 2,700 g ([listed by a DJI dealer](https://www.heliguy.com/blogs/posts/dji-drone-payload-compatibility-and-maximum-payload-capacity-guide/)) | everything | everything |
| DJI Matrice 350 RTK | 2,700 g ([stated by DJI](https://enterprise-insights.dji.com/blog/dji-matrice-400-vs.-m350-rtk-detailed-upgrade-overview)) | everything | everything |
| Inspired Flight IF800 | 3,000 g ([listed by a dealer, 1,500 g in normal use](https://measur.ca/products/inspired-flight-if800)) | everything | everything |
| Freefly Astro Max | 3,000 g ([stated by Freefly](https://freeflysystems.com/astro/specs)) | everything | everything |
| DJI Matrice 400 | 6,000 g ([stated by DJI](https://enterprise.dji.com/matrice-400/specs)) | everything | everything |

"Up to" means that payload and everything lighter than it. Payload estimates: naloxone, one spray 6 g, light bleed kit 34 g, light radio 36 g, naloxone, full kit 42 g, bleed kit 77 g, phone or radio 100 g, light float 110 g, full float 222 g.

## Total weight on the drone, by class (X10 mount)

| Total carried | What fits |
|---|---|
| Under 100 g | Nothing. The mount alone is 114 g |
| Under 250 g | Lite with naloxone, one spray, light bleed kit, light radio, naloxone, full kit |
| Under 500 g | Full or Lite with every payload |

## Which to use for the demo

1. **Skydio X10**, borrowed from an agency. It is the drone the saddle was drawn for.
2. **Autel EVO Max 4T**, the closest match to the X10 among drones police already fly. Use the universal saddle.
3. **Holybro X500 V2**, a build-it-yourself kit that schools and drone clubs use. It lifts far more than we need. The kit costs about $769, so borrow one.

For a demo where the drone stays parked on the dock, any drone with a flat belly the straps can reach will do, whatever its limit.

## What to know

- This is weight only. Except for the X10 and Matrice 4 saddles, no belly shape has been modelled, and those two are guesses. Measure the drone before strapping anything on.
- Carrying the maximum cuts flight time and handling. Stay at least 20 % under the limit for a first flight. On the Matrice 4T and 4TD that leaves the Lite module with almost nothing.
- BRINC drones have their own payload dropper, so they are not in the table.
- The Lite module cannot lock its payload, cannot be armed and has no lights or battery. Someone on the ground opens the strap. It uses the same cup, lift, tag reader and drone latch as the Full module.
- Too small for either module: Mavic 3T and ANAFI USA. They would need a different, much smaller mount.
