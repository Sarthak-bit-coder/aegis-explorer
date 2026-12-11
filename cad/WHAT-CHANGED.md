# What changed from the old design, and why

The old pictures looked right, but these things could not have worked once built.

| Old design | Problem | Now |
|---|---|---|
| The module slid into a dovetail rail | The lift only pushes straight up, so it could never slide in | Two steel M5 studs push up into a spring slide that snaps under the heads |
| 350 mm rods and screw in the model, 300 mm on the list | The lift would not reach the top | Redrawn around 300 mm. Travel is 209 mm |
| Top rod clamp in the path of the bearings | Crash near the top | Shorter clamp and lower bearing blocks |
| Lift platform sat inside the disc and hit the cup ledges | The carousel could not turn | Platform rests 2 mm below the disc and passes between the ledges |
| Pogo pins removed, no home for the charge contacts | Modules could not charge | A charge post on each cup and brass contacts under each module |
| Nothing stopped the disc at each slot | The lift could hit a cup | A spring index pin clicks into the rim at every slot |
| One plate per drone, legs fixed to the drone | Hard to swap, and the height changed with each drone | One latch core with its own legs, and a saddle that changes with four screws |
| 380 mm funnel ring and motor arms | Big print, and the arms were not in the first build | Four sloped corner guides set position and heading. The motor arms are not in this CAD |
| Pouch dropped through a frame with bars across the bottom | It would jam | Open bottom, and an arc latch through a webbing loop |
| Switches, boards and the release servo had no holders | Floating parts | Each has a printed seat and screws or ties |

## One module (Dec 10)

- The Full and Lite modules are gone. There is **one module**, with the servo latch, battery, tag and lights. It weighs about 130 g empty by estimate. The Full one was 153 g and the Lite one 68 g.
- Its walls are now four corner posts, and the floor, lid and pouch frame have openings. Its boards are exposed, so keep it out of rain.
- The outside size, studs, cup fit, lift fit and tag spot did not move. The two lights moved to the corner posts.
- The first build is two of these. The second gets its electronics later.
- Corner brackets, corner guides, charge posts and the index post are now PETG, so one spool of each plastic covers the build.
- Printer tolerances are written down in `TOLERANCES.md`, with a test piece to print first.

## Size changes the website should copy

Lift: rods and screw 300, platform top 180 at rest and 389 at the top, measured from the floor. Carousel centre x = -137 (was -130). Base board 18 thick (3/4 in plywood), top still at 20. One pouch frame, 40 deep (the 22 mm light frame is gone). Module: tub and lid instead of two halves, stud boss 66.5 above its underside. Posts are 19 mm square.

## Not proven yet

- Nothing is printed, weighed or tested.
- Bought-part sizes come from listings. The turntable holes, load cell holes and drone bellies are the least certain.
- The carousel motor is drawn for later. The hub has a bore and grub screw hole for it.
- The latch works in the model at a 1.5 mm pull. Its real strength is unknown.

## Second pass: lighter parts (10 December)

- Module walls are 0.9 mm (were 1.2), the floor is 1.2 mm (was 1.6), and the lid is a thin plate with ribs.
- The latch core is now a channel with four open arms instead of solid blocks. The slide and the saddles have windows.
- New Lite module: one printed basket under the same lid, with no servo, battery or board.
- Outside sizes, the latch, the tag height and every dock part are unchanged, so nothing in the dock or the firmware has to move.
- The first build is now one Full module and one Lite module.

Weights and drones are in `DRONE-FIT.md`.
