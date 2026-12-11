# Which drones can carry the module

Printed grams come from the slicer. Electronics, screws, straps and payloads are estimates. **Nothing has been weighed, and nothing has flown.** The limits are the makers' published numbers, or takeoff limit minus drone weight where the maker gives no payload figure.

| Part | Grams, empty |
|---|---|
| Module: servo latch, battery, board, lights | about 130 |
| Drone mount, X10 saddle | about 114 |
| Drone mount, Matrice 4 saddle | about 118 |
| Drone mount, universal saddle | about 126 |

## Grams left for the payload

| Drone | Limit | Left for the payload |
|---|---|---|
| DJI Mavic 3T | 130 g ([takeoff limit 1,050 g minus 920 g](https://enterprise.dji.com/mavic-3-enterprise/specs)) | no, 126 g over |
| Parrot ANAFI USA | 144 g ([takeoff limit 644 g minus 500 g](https://www.parrot.com/en/drones/anafi-usa/technical-specifications)) | no, 112 g over |
| DJI Matrice 4T | 200 g ([stated by DJI](https://enterprise.dji.com/matrice-4-series/specs)) | no, 48 g over |
| DJI Matrice 4TD | 240 g ([takeoff limit 2,090 g minus 1,850 g. The limit is NOT confirmed](https://enterprise.dji.com/dock-3/specs)) | no, 8 g over |
| DJI Matrice 30T | 299 g ([takeoff limit 4,069 g minus 3,770 g](https://www.dji.com/support/product/matrice-30)) | **43 g**: up to naloxone, full kit |
| Autel EVO Max 4T | 379 g ([takeoff limit 1,999 g minus 1,620 g](https://auteldrones.com/products/evo-max-4t)) | **123 g**: up to light float |
| **Skydio X10 (demo drone)** | 385 g ([attachment limit stated by Skydio](https://www.skydio.com/x10/technical-specs)) | **141 g**: up to light float |
| **Holybro X500 V2 kit (backup demo drone)** | 1,000 g ([stated by Holybro with a 5,000 mAh battery. Its shop page says 1,500 g without a battery](https://docs.holybro.com/drone-development-kit/px4-development-kit-x500v2)) | everything |
| Freefly Astro | 1,500 g ([stated by Freefly](https://freeflysystems.com/knowledge-base/what-is-the-maximum-payload-capacity-of-astro)) | everything |
| DJI Matrice 300 RTK | 2,700 g ([listed by a DJI dealer](https://www.heliguy.com/blogs/posts/dji-drone-payload-compatibility-and-maximum-payload-capacity-guide/)) | everything |
| DJI Matrice 350 RTK | 2,700 g ([stated by DJI](https://enterprise-insights.dji.com/blog/dji-matrice-400-vs.-m350-rtk-detailed-upgrade-overview)) | everything |
| Inspired Flight IF800 | 3,000 g ([listed by a dealer, 1,500 g in normal use](https://measur.ca/products/inspired-flight-if800)) | everything |
| Freefly Astro Max | 3,000 g ([stated by Freefly](https://freeflysystems.com/astro/specs)) | everything |
| DJI Matrice 400 | 6,000 g ([stated by DJI](https://enterprise.dji.com/matrice-400/specs)) | everything |

"Up to" means that payload and everything lighter than it. Payload estimates: naloxone, one spray 6 g, light bleed kit 34 g, light radio 36 g, naloxone, full kit 42 g, bleed kit 77 g, phone or radio 100 g, light float 110 g, full float 222 g.

## Total weight on the drone, by class (X10 mount)

| Total carried | What fits |
|---|---|
| Under 100 g | Nothing. The mount alone is 114 g |
| Under 250 g | The empty module only (244 g) |
| Under 300 g | naloxone, one spray, light bleed kit, light radio, naloxone, full kit |
| Under 500 g | Every payload, the full float included (466 g) |

## Which to use for the demo

1. **Skydio X10**, borrowed from an agency. It is the drone the saddle was drawn for.
2. **Autel EVO Max 4T**, the closest match to the X10 among drones police already fly. Use the universal saddle.
3. **Holybro X500 V2**, a build-it-yourself kit that schools and drone clubs use. It lifts far more than we need. The kit costs about $769, so borrow one.

For a demo where the drone stays parked on the dock, any drone with a flat belly the straps can reach will do, whatever its limit.

## What to know

- This is weight only. Except for the X10 and Matrice 4 saddles, no belly shape has been modelled, and those two are guesses. Measure the drone before strapping anything on.
- Carrying the maximum cuts flight time and handling. Stay at least 20 % under the limit for a first flight. That rules out the Matrice 4T and 4TD.
- BRINC drones have their own payload dropper, so they are not in the table.
- There is one module design. The universal saddle straps it to any drone with a flat belly, so a new drone needs at most a new saddle and never a new module.
- The module's sides are open to save weight, so its boards are exposed. Do not fly it in rain.
- Too small: Mavic 3T and ANAFI USA. They would need a different, much smaller mount.
