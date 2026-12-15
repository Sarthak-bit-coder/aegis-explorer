# Build guide for one person at a home bench

Nothing here has been printed or tested yet. The CAD passes its own checks, but the first print is the first real test.

**Safety.** Unplug the 12 V adapter before you touch wiring. Keep fingers out of the lift and the latch slide. Never charge a swollen or dented LiPo, and never leave one charging alone. This mount is for bench demos: it is not cleared to fly on any drone.

## Before you print everything

1. Measure these four bought parts with calipers and compare them with the CAD. If one is different, stop and change the CAD first.

   | Part | CAD size | Holder that depends on it |
   |---|---|---|
   | Lift motor | 42 x 42 x 40 mm, 300 mm screw, nut flange 22 mm wide with 4 holes on a 16 mm circle | lift-motor-bracket, lead-nut-bracket |
   | Bearing block | 34 x 30 x 22 mm, hole centre 11 mm from the flat face, 4 holes 24 x 18 mm apart | lift-carriage |
   | Load cell | 80 x 12.7 x 12.7 mm, holes 15 mm apart at each end | lift-carriage, lift-platform |
   | Turntable | 152 mm square, 8 mm thick, holes near 121 mm apart (slots allow about 9 mm either way) | carousel-stand, carousel-hub |

2. Print the tolerance test piece and follow `TOLERANCES.md`. Then print one corner bracket and one module lid. Check that a wood screw fits, an M3 insert melts in straight, and an M5 nut drops into the lid.
3. Set the inserts with a soldering iron at about 220 C for PLA and 245 C for PETG. Push slowly and stop when they are level.

## Cut the wood and acrylic

- Base: 600 x 420 mm from 3/4 in plywood. Deck: 420 x 420 mm from 1/4 in plywood, with a 90 x 150 mm opening in the middle.
- Back panel: 380 x 350 mm from 1/4 in plywood. Front window: 380 x 350 mm from 3 mm acrylic.
- Four posts: 360 mm from 3/4 in square dowel. Cut all four at the same stop so the deck sits flat.
- Every hole is in `out/cut/hole-table.csv`, measured from the left and front edges. The DXF files are full size for a laser or a print shop. You can also use each printed part as its own drill template.

## Assembly order

Each number matches the "build step" column in `PRINT-LIST.md`. "Cap", "flat" and "pan" are screw head types.

1. **Base.** Drill the 2.5 mm pilot holes and the eight 4 mm holes under the carousel stand. Stick rubber feet, 10 mm tall, under the corners so the screw heads clear the table.
2. **Posts.** Screw four corner brackets to the base (one 3/4 in wood screw each), then each post to its bracket (two wood screws each).
3. **Lift, lower half.** Fix the motor bracket over the motor (4 cap M3 x 8) and screw it down (4 wood screws). Screw down both bottom rod clamps and the bottom end stop with its switch (2 pan M2 x 12). Do not tighten the rod clamps yet.
4. **Lift carriage.** On the bench, bolt four bearing blocks to the carriage (8 cap M4 x 35 with nuts), the nut bracket (4 cap M3 x 16), and the brass nut to the bracket (4 cap M3 x 16 from below). Bolt the load cell to the arm (2 cap M5 x 16 from below) and the platform to the cell (2 cap M4 x 16 from above). Tape the HX711 to the arm. **Overload stop** (a cap M3 x 16 in the thin tongue under the free end of the cell): melt its insert into the top of the tongue **before** bolting the cell, then run the screw in from below, clear of the cell. Set it once the platform is on: hold the carriage with the tongue past the table edge, rest **3 kg** (three full 1 L bottles) in the middle of the platform, and turn the screw up, finger-light, until you first feel it touch the cell. Stop there and take the weight off. Put a paint mark across the screw head and tongue, so you can see if it turns. If the dock later reads modules light and refuses them with `weigh`, the stop touches too early: lower it a quarter turn and set it again. Nothing else may touch the free end. Thread the carriage onto the screw, then slide both rods down through the blocks into the clamps.
5. **Deck.** First fit the top rod clamps, top end stop, NFC bracket and four corner brackets under the deck with flat M3 x 16 screws and nuts. Lower the deck onto the posts and rods. Drive the post screws. Run the carriage up and down by hand, then tighten the rod clamps. It must slide freely by its own weight before you power the motor.
6. **Carousel stand.** Screw the stand to the base from underneath (8 wood screws, 1-1/4 in). Bolt the turntable's lower plate to it (4 button M3 x 12), turning the upper plate aside to reach each hole. Bolt the hub to the upper plate from below (4 button M3 x 12). Use button heads here: cap heads would hit each other. Build the index post: plunger, spring, then knob (1 cap M3 x 30).
7. **Disc and cups.** Drop the disc on the hub (5 cap M3 x 12 into inserts). Bolt on five cups (4 cap M3 x 10 and nuts each). Push two pogo pins into each charge post and screw the post to its cup (1 cap M3 x 8 into an insert). Bring the charge wires up through the hub's centre holes with a loose loop of about 300 mm. **Carousel motor:** bolt the NEMA 17 under the stand (4 cap M3 x 10: check they do not bottom in the motor), set one M3 x 8 in the hub insert so its tip bears on the flat of the shaft (a drop of threadlocker), and fit the home-switch post at the disc's 234 degree mark with the switch on 2 M2 screws. Leave the index spring out. Turn no more than 288 degrees either way from home.
8. **Electronics tray.** Screw it down (4 wood screws). Zip-tie the perfboard, buck converter and power jack. Set the buck to 5.0 V with a meter **before** you connect the ESP32. Route cables through the six clips.
9. **Top of the deck.** Four corner guides (2 cap M3 x 12 each, from under the deck into inserts). Release post (4 cap M3 x 16 and nuts), servo (2 pan M2 x 8), finger. Centre the servo first, then fit the finger so it stops about 4 mm short of the slide.
10. **Panels.** Screw four panel feet to the base edges and the four turn buttons to the posts. Slide the panels in from above the feet and turn the buttons.
11. **Module.** Build two, both the same. Set 8 inserts in the tub. Fit the servo (2 pan M2 x 8), switch (2 pan M2 x 10), LEDs, tag and taped boards. The charger board's USB-C port goes into the slot in the side wall. Put the two brass M3 x 8 screws through the floor with ring terminals and nuts, and wire them to the charger board's IN+ and IN- pads (the pogo pins in the dock press on them). The TP4056 stays the charger, with its protection; a person watches every charge. In the lid, press an aluminium M5 nut into each pocket, run an aluminium M5 x 20 cap screw down through a second nut into it, and lock both nuts with threadlocker. **The gap between the top nut and the underside of the screw head must be 6.4 mm.** Close the lid (4 cap M3 x 8) and fit the pouch frame (4 cap M3 x 8).
    **Second module.** Print and screw it together the same way, with its own tag, but leave out the servo, boards, battery and lights for now. Tie the pouch loop to the two lugs under the floor with cord. Add the electronics later and it matches the first one.
12. **Drone mount.** Cut four carbon tubes to 138 mm (wear a mask, wet the cut). Epoxy them into the latch core with the feet on, standing on a flat table, and let it cure. Drop in the spring and the slide. Screw on one saddle (4 flat M3 x 8). It also holds the slide in.

## Changing drones

Undo four flat M3 screws, swap the saddle, do them up. Nothing else changes: the legs belong to the mount, so every drone sits at the same height over the dock.

| Saddle | For | Strap slots |
|---|---|---|
| saddle-skydio-x10 | Skydio X10 | two 25 mm straps, 90 mm apart |
| saddle-dji-matrice-4td | DJI Matrice 4TD | two 25 mm straps, 80 mm apart, wider stance |
| saddle-universal | any other drone | four strap positions and four long slots for M4 bolts |

The belly shapes of the X10 and the 4TD are guesses, because no maker drawing is public. Measure the borrowed drone, check that the straps miss its sensors, vents and battery latch, and use the universal saddle if in doubt.

## First power-up

1. Motor driver current at about 1 A. No module on the lift. The overload stop is set (assembly step 4).
2. Home down to the bottom switch, then go up 209 mm. The top switch should click at the very top.
3. With an empty mount standing in the guides, **put about 1 kg on it** (the empty mount is too light to latch against: the lift would carry it up). Send up one module by hand control. Hold the release finger pushed while it rises, let go at the top, then lower the lift. The load cell should drop by the module's weight. That proves the latch holds.
4. Pull the module down by hand with about 1 kg before you trust it.
