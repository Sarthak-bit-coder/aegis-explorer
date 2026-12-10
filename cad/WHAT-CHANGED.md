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

## Size changes the website should copy

Lift: rods and screw 300, platform top 180 at rest and 389 at the top, measured from the floor. Carousel centre x = -137 (was -130). Base board 18 thick (3/4 in plywood), top still at 20. One pouch frame, 40 deep (the 22 mm light frame is gone). Module: tub and lid instead of two halves, stud boss 66.5 above its underside. Posts are 19 mm square.

## Not proven yet

- Nothing is printed, weighed or tested.
- Bought-part sizes come from listings. The turntable holes, load cell holes and drone bellies are the least certain.
- The carousel motor is drawn for later. The hub has a bore and grub screw hole for it.
- The latch works in the model at a 1.5 mm pull. Its real strength is unknown.

## Weight, worked out and not weighed

Printed grams are from the slicer; the rest are estimates.

| | Grams |
|---|---|
| Module without a payload (print 106, electronics about 34, screws and nuts about 27) | about 167 |
| Drone mount with the X10 saddle (print 116, legs 14, straps 14, pads and screws 8) | about 152 |
| Left for the payload on a Skydio X10 (385 g attachment limit) | about 66 |
| On a DJI Matrice 4TD (240 g margin, saddle 3 g heavier) | **about 82 over, even with an empty module** |

So the 4TD saddle fits the dock for a parked demo, but the 4TD could not carry this module. The steel studs, the tall tub and the mount with its legs are where weight can come off.
