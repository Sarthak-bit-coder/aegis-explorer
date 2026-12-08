# Fit report

Generated 2026-12-08 by `node scripts/fit-report.mjs`. **Untested**: nothing here has been printed or assembled. The checks run on code-made test solids, not editable CAD.
Bought parts are boxes at the positions in their part files, using typical or guessed sizes. A PASS means "no problem found with these numbers", not "it works".

**5 passed, 8 failed, 4 could not be checked.**

| Result | Area | Check | Detail |
|---|---|---|---|
| FAIL | Cartridge | Printed cartridge parts do not overlap each other | cart-shell-lower / cart-tray: 951.7 mm³ at x -30 to 53, y -28 to -22.6, z -31 to 32.5; cart-shell-lower / cart-battery-sled: 184.5 mm³ at x 51 to 62.5, y -25.6 to -18.5, z -27.5 to -22 |
| FAIL | Cartridge | Servo, LiPo and ESP32 (as boxes) clear every printed part | MG90S spline inside cart-hook: 55.3 mm³ at x -39.3 to -34.6, y -35 to -31.8, z -2.4 to 2.4; LiPo cell inside cart-shell-lower: 122 mm³ at x 51.2 to 60.8, y -24 to -19, z -25.5 to -22; ESP32-C3 board inside cart-shell-lower: 22.9 mm³ at x -27.2 to -23.5, y -21.8 to -20.6, z -6.1 to -1; ESP32-C3 USB-C inside cart-shell-lower: 12.3 mm³ at x -29.9 to -23.5, y -23.4 to -20.2, z -6.1 to -5.5 |
| PASS | Cartridge | Catch lever can swing at least 5 degrees in its release direction (assumed minimum) | Free swing 0 degrees one way (then hits cart-rail-block), 90 degrees the other. One side is normally blocked: the spring holds the lever against the pocket. The 5 degree minimum is an assumption: the design gives no lever travel. |
| PASS | Cartridge | Servo latch hook swings freely at least 60 degrees each way (assumed minimum) | Free swing 90 degrees one way, 90 degrees the other. The 60 degree minimum is an assumption: the horn travel is not specified. |
| FAIL | Mass | Loaded cartridge is 250 g or less (printed parts at 30 % infill) | Printed parts 213 g + electronics 41.4 g = 254.4 g empty. With payload: BLD 331.4 g, NAL 260.4 g, COM 354.4 g, FLT 476.4 g. |
| FAIL | Mass | Printable-model mass agrees with the Print tab within 25 % | 13 of 16 items differ by more than 25 %: p-housing 130 g vs 40 g; p-rail 38.2 g vs 14 g; p-catch 1.1 g vs 4 g; p-hook 0.6 g vs 3 g; p-tray 14.9 g vs 8 g; p-cradle 23.2 g vs 18 g; p-adapter 107 g vs 70 g; p-pin-holder 40 g vs 8 g; p-carriage 165.2 g vs 55 g; p-rod-holders 41 g vs 18 g; p-lift-bracket 50.1 g vs 25 g; p-carousel-bracket 70 g vs 25 g; p-nfc-mount 41.5 g vs 6 g. |
| FAIL | Dock | At full lift the carriage bearings still ride on the rods | Full lift is 246 mm (parameter travel 240 mm). The bearings then start 332 mm above the base; the 300 mm rods end 300 mm above it. Keeping 15 mm of bearing on the rod needs a rod about 350 mm long. Smallest fix: lift.rodLength 300 to 350. |
| FAIL | Dock | At full lift the lead nut is still on the screw | The nut flange sits about 26 mm below the carriage reference, 323.5 mm above the base at full lift; the 300 mm screw ends 300 mm above it. Needs a screw of about 350 mm (lift.screwLength). |
| FAIL | Dock | Lift carriage fits through the cup opening | Carriage 140 x 80 mm; cup opening 132 x 72 mm (cup 140 x 80 minus 4 mm walls, from the note in params.js). Smallest fix: lift.carriage 140 x 80 to 120 x 60 (the size params.js suggests), or open the cup floor. |
| FAIL | Dock | Neighbouring carousel cups do not touch | Cups overlap at the corners: 0/1, 0/4, 1/2, 2/3, 3/4. Smallest fix: carousel.slotRadius 130 to 137, which also needs a disc radius of about 191 mm (carousel.dia 380 to 382); or shorten the cups. |
| PASS | Dock | Cups fit inside the disc | Farthest cup corner 183.8 mm from the centre; disc radius 190 mm. |
| PASS | Dock | Every slot is reached within 288 degrees of the home position | 5 slots, 72 degrees apart: the farthest slot is 288 degrees from home, so the charge loop never winds more than 288 degrees. |
| PASS | Dock | Disc clears the lift tower | Disc centre to lift tower 240 mm; disc radius 190 mm plus 20 mm for the carriage arm. |
| COULD NOT CHECK | Not checked | Centering arms close on the drone legs without hitting the funnel | No printable model of the arms or funnel yet; only the old viewer boxes exist (scripts/fit-check.mjs). |
| COULD NOT CHECK | Not checked | Cartridge clears the carousel disc and cups while the lift raises it | The disc and cups have no printable model yet, so there is no solid to test against. |
| COULD NOT CHECK | Not checked | Screw thread engagement and head clearance | Screws are not modelled as solids. Hole positions and axes are checked by tests/fasteners.test.js. |
| COULD NOT CHECK | Not checked | Real sizes of the servo, LiPo, ESP32 and bearing | The part files use typical or guessed numbers (Parts tab, "where the numbers come from"). Measure the real parts. |

## Loaded cartridge mass

Printed parts are estimated at 30 % infill with a 1.6 mm shell (solid-or-sparse model, estimate). Electronics and payload grams come from `src/data/specs.js`.

| Part | g (model) |
|---|---|
| cart-shell-upper | 63 |
| cart-shell-lower | 67 |
| cart-rail-block | 38.2 |
| cart-catch | 1.1 |
| cart-hook | 0.6 |
| cart-tray | 14.9 |
| cart-battery-sled | 5.1 |
| cart-cradle | 23.2 |
| **Printed total** | **213** |
| Electronics | 41.4 |
| With BLD payload | 331.4 (over the 250 g cap) |
| With NAL payload | 260.4 (over the 250 g cap) |
| With COM payload | 354.4 (over the 250 g cap) |
| With FLT payload | 476.4 (over the 250 g cap) |

## Model mass against the Print tab ("g each")

| Print item | Print tab g | Model g | Model / tab | Note |
|---|---|---|---|---|
| Cartridge housing, two halves | 40 | 130 | 3.3 |  |
| Aegis rail block | 14 | 38.2 | 2.7 |  |
| Mount catch lever and spring seat | 4 | 1.1 | 0.3 |  |
| Servo latch hook | 3 | 0.6 | 0.2 |  |
| Electronics tray | 8 | 14.9 | 1.9 |  |
| Battery sled | 6 | 5.1 | 0.8 |  |
| Payload pouch cradle | 18 | 23.2 | 1.3 |  |
| Adapter plate (X10 placeholder) | 70 | 107 | 1.5 |  |
| Release pin holder | 8 | 40 | 5 |  |
| Lift carriage platform | 55 | 165.2 | 3 |  |
| Lift rod holders | 18 | 41 | 2.3 |  |
| Lift motor bracket | 25 | 50.1 | 2 |  |
| Carousel motor bracket | 25 | 70 | 2.8 |  |
| NFC reader mount | 6 | 41.5 | 6.9 |  |
| Load cell mount | 22 | 24.2 | 1.1 |  |
| Corner brackets | 15 | 14.2 | 0.9 |  |

The Print tab numbers feed the budget totals, which tests pin, so they were **not** changed. Decide which is right (the printable model with real walls, or the old estimate) and change one of them.

## Smallest changes the failures point to (not applied)

- At full lift the carriage bearings still ride on the rods: Smallest fix: lift.rodLength 300 to 350.
- At full lift the lead nut is still on the screw: Needs a screw of about 350 mm (lift.screwLength).
- Lift carriage fits through the cup opening: Smallest fix: lift.carriage 140 x 80 to 120 x 60 (the size params.js suggests), or open the cup floor.
- Neighbouring carousel cups do not touch: Smallest fix: carousel.slotRadius 130 to 137, which also needs a disc radius of about 191 mm (carousel.dia 380 to 382); or shorten the cups.

`params.js` is part of every model's hash, so changing it makes all built models stale until `npm run models`. These are proposals; ask before applying.
