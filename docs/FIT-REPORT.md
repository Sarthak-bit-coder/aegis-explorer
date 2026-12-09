# Fit report

Generated 2026-12-09 by `node scripts/fit-report.mjs`. **Untested**: nothing here has been printed or assembled. The checks run on code-made test solids, not editable CAD.
Bought parts are boxes at the positions in their part files, using typical or guessed sizes. A PASS means "no problem found with these numbers", not "it works".

**12 passed, 1 failed, 4 could not be checked.**

| Result | Area | Check | Detail |
|---|---|---|---|
| PASS | Cartridge | Printed cartridge parts do not overlap each other | 28 pairs checked, none overlap by more than 0.5 mm³. |
| PASS | Cartridge | Servo, LiPo and ESP32 (as boxes) clear every printed part | No overlap. Positions come from the part files; the servo ears sit on the pillars and the spline passes through its hole. |
| PASS | Cartridge | Catch lever can swing at least 5 degrees in its release direction (assumed minimum) | Free swing 0 degrees one way (then hits cart-rail-block), 90 degrees the other. One side is normally blocked: the spring holds the lever against the pocket. The 5 degree minimum is an assumption: the design gives no lever travel. |
| PASS | Cartridge | Servo latch hook swings freely at least 60 degrees each way (assumed minimum) | Free swing 90 degrees one way, 90 degrees the other. The 60 degree minimum is an assumption: the horn travel is not specified. |
| FAIL | Mass | Every module version, with the drone bracket, stays under the takeoff limit of at least one drone | Cartridge limits after the bracket: Skydio X10 280 g, DJI Matrice 4TD 174 g. BLD-L 186 g: Skydio X10; BLD-S 231 g: Skydio X10; NAL-L 158 g: Skydio X10 and DJI Matrice 4TD; COM-L 188 g: Skydio X10; COM-S 254 g: Skydio X10; FLT-L 262 g: Skydio X10; FLT-S 376 g: fits neither, bench only. |
| PASS | Mass | Slicer grams are possible for the model: no more than a solid part, no less than a quarter of it | All items agree. |
| PASS | Dock | At full lift the carriage bearings still ride on the rods | Full lift is 246 mm (parameter travel 240 mm). The bearings then start 332 mm above the base; the 350 mm rods end 350 mm above it. Keeping 15 mm of bearing on the rod needs a rod about 350 mm long. Smallest fix: lift.rodLength 350 to 350. |
| PASS | Dock | At full lift the lead nut is still on the screw | The nut flange sits about 26 mm below the carriage reference, 323.5 mm above the base at full lift; the 350 mm screw ends 350 mm above it. Needs a screw of about 350 mm (lift.screwLength). |
| PASS | Dock | Lift carriage fits through the cup opening | Carriage 120 x 60 mm; cup opening 132 x 72 mm (cup 140 x 80 minus 4 mm walls, from the note in params.js). Smallest fix: lift.carriage 120 x 60 to 120 x 60 (the size params.js suggests), or open the cup floor. |
| PASS | Dock | Neighbouring carousel cups do not touch | 5 cups of 140 x 80 mm on a 137 mm radius do not overlap. |
| PASS | Dock | Cups fit inside the disc | Farthest cup corner 190.3 mm from the centre; disc radius 191 mm. |
| PASS | Dock | Every slot is reached within 288 degrees of the home position | 5 slots, 72 degrees apart: the farthest slot is 288 degrees from home, so the charge loop never winds more than 288 degrees. |
| PASS | Dock | Disc clears the lift tower | Disc centre to lift tower 240 mm; disc radius 191 mm plus 20 mm for the carriage arm. |
| COULD NOT CHECK | Not checked | Centering arms close on the drone legs without hitting the funnel | No printable model of the arms or funnel yet; only the old viewer boxes exist (scripts/fit-check.mjs). |
| COULD NOT CHECK | Not checked | Cartridge clears the carousel disc and cups while the lift raises it | The disc and cups have no printable model yet, so there is no solid to test against. |
| COULD NOT CHECK | Not checked | Screw thread engagement and head clearance | Screws are not modelled as solids. Hole positions and axes are checked by tests/fasteners.test.js. |
| COULD NOT CHECK | Not checked | Real sizes of the servo, LiPo, ESP32 and bearing | The part files use typical or guessed numbers (Parts tab, "where the numbers come from"). Measure the real parts. |

## Loaded cartridge mass

Printed parts are estimated at 15 % infill (the slicer's Standard profile) with a 0.9 mm shell (solid-or-sparse model, estimate). Electronics and payload grams come from `src/data/specs.js`.

| Part | g (model) |
|---|---|
| cart-shell-upper | 39.5 |
| cart-shell-lower | 48.6 |
| cart-rail-block | 22.9 |
| cart-catch | 1 |
| cart-hook | 0.7 |
| cart-tray | 9.9 |
| cart-battery-sled | 5.1 |
| cart-cradle | 14.9 |
| **Printed total** | **142.6** |
| Electronics | 42.4 |
| BLD-L with payload | 186 (fits Skydio X10) |
| BLD-S with payload | 231 (fits Skydio X10) |
| NAL-L with payload | 158 (fits Skydio X10 and DJI Matrice 4TD) |
| COM-L with payload | 188 (fits Skydio X10) |
| COM-S with payload | 254 (fits Skydio X10) |
| FLT-L with payload | 262 (fits Skydio X10) |
| FLT-S with payload | 376 (fits neither drone) |

## Model mass against the Print tab ("g each")

| Print item | Print tab g | Model g | Model / tab | Note |
|---|---|---|---|---|
| Cartridge housing, two halves | 65 | 88.1 | 1.4 |  |
| Aegis rail block | 20 | 22.9 | 1.1 |  |
| Mount catch lever and spring seat | 1 | 1 | 1 |  |
| Servo latch hook | 1 | 0.7 | 0.7 |  |
| Electronics tray | 8 | 9.9 | 1.2 |  |
| Battery sled | 5 | 5.1 | 1 |  |
| Pouch cradle, standard (40 mm) | 12 | 14.9 | 1.2 |  |
| Pouch cradle, light (22 mm) | 10 | 13.5 | 1.4 |  |
| Adapter plate (X10 placeholder) | 55 | 63.7 | 1.2 |  |
| Skydio X10 strap-on bracket (optional, only if fitting an X10) | 30 | 34.8 | 1.2 |  |
| Matrice 4TD strap-on bracket (optional, only if fitting a 4TD) | 30 | 34.8 | 1.2 |  |
| Release pin holder | 20 | 23.5 | 1.2 |  |
| Lift carriage platform | 74 | 85.7 | 1.2 |  |
| Lift rod holders | 8 | 18.8 | 2.4 |  |
| Lift motor bracket | 29 | 30.8 | 1.1 |  |
| Carousel motor bracket | 37 | 43.1 | 1.2 |  |
| NFC reader mount | 22 | 24.9 | 1.1 |  |
| Load cell mount | 11 | 12.4 | 1.1 |  |
| Corner brackets | 8 | 8.8 | 1.1 |  |

The Print tab numbers feed the budget totals, which tests pin, so they were **not** changed. Decide which is right (the printable model with real walls, or the old estimate) and change one of them.

## Smallest changes the failures point to (not applied)

- none

`params.js` is part of every model's hash, so changing it makes all built models stale until `npm run models`. These are proposals; ask before applying.
