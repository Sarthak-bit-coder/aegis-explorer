# Parts audit of ORDER-FINAL.csv (UNVERIFIED)

Made from the CAD source, the part counts in `build/count.json` and the docs. `count.json` is from before the lightening and covers one module, so module items were scaled by hand to three. The CAD has not been rebuilt (Windows blocks the library). Nothing is built or tested.

## Result
Two gaps found, both fixed in the CSV: the 8 mm M3 screws (up to 34 needed, the large box may hold fewer) and the No. 6 x 3/4 in wood screws (51 needed, a box of 50 is one short). New parts total: **$419.94**, up $6 from $413.94. Both new prices are estimates.

## Update: simulated emergency drop (Dec 17)
Three lines added for the parachute and landing pad (design in `DROP-AND-ATTACH.md`): ripstop nylon fabric, 1 yard ($8), braided nylon line, 100 ft ($6), EVA foam sheet, 10 mm ($6). All three prices are estimates, not checked. Needle and thread are borrowed. New parts total **$439.94**, up $20 from $419.94. A swivel was left out as not needed. The module goes from 120 g to about 136 g (estimate). No new printed part.

## Coverage (line numbers are the CSV's own, Dec 15 version)
| Part | Covered by | Status |
|---|---|---|
| Lift motor and 300 mm screw, lead nut | 1 | OK |
| Rods and 4 bearing blocks | 2 | OK |
| Lazy-susan bearing | 3 | OK, bolt holes not in listing: check |
| Load cell and HX711 | 4 | OK, hole pitch not in listing: check |
| ESP32 dock board | 5 | OK |
| Three module boards | 6 | OK, no spare |
| Two motor drivers | 7 | OK, no spare |
| Carousel motor | 8 | OK, check shaft is 24 mm with a flat |
| Four servos | 9 | OK, two spares |
| NFC reader and 10 tags | 10, 11 | OK |
| Three batteries | 12 | OK, JST-PH 2 mm plug |
| Pogo pins (10) and brass screws (6) | 13, 14 | OK, pogo model not chosen |
| Chargers (3) and boost converters (3) | 15, 18 | OK |
| Limit switches (6 used) | 16 | OK |
| LEDs, resistors (incl. 3 k for charge current) | 17 | OK |
| Capacitors (3) | 19 | OK |
| Barrel jack, buck converter, fuse | 20, 21, 22 | OK |
| 12 V and 5 V wire, charge wiring | 23, and borrowed Ethernet cable | OK |
| M3 screws: 8 (34), 10 (24), 12 (13), 16 (13 + 11 flat), 20 (4), 30 (1), flat 8 (4), button 12 (8); nuts 57+ | 24, new 8 mm pack | OK if the box has 25 or more of each size: check |
| Inserts 48 | 25 (bag of 100) | OK |
| M4 x 35 (8), M4 x 16 (2), M4 nuts (8) | 26, 27 | OK |
| M5 studs x 20 (6), M5 x 16 (2), 14 nuts | 28 | OK |
| M2 self-tapping x 6, 8, 10, 12 (14 in all) | 29 | Pick a kit that has 6 mm: the line lists 8, 10 and 12 only |
| Wood screws No. 6 x 3/4 (51), x 1-1/4 (10) | 30 (now box of 100), borrowed 1-1/4 line | Fixed |
| Springs | 31 | OK |
| Plywood, dowels, tubes, straps | 32 to 36 | OK (dowel need 1440 mm of 2438) |
| PLA 726 g, PETG 856 g plus about 40 g for 5 charge posts | 37, 38 | OK, PETG margin about 100 g |
| Zip pouches | 39 | OK |
| Perfboard, headers, jumper kit, cables, adapter, feet, foam, webbing, epoxy, scale | borrowed lines | OK if borrowed. The 12 V 5 A adapter is $18 if not |
| Back panel, acrylic window | later lines | In the CAD, optional for the demo |

## Power and signal path (from the CAD and docs)
12 V adapter (borrow, 5.5 x 2.1) → barrel jack → 5 A fuse → both TMC2209 (with 100 uF) and the buck converter → 5 V to the dock ESP32, PN532, release servo and the charge posts. No main switch (cut). Each signal uses a jumper wire to the perfboard headers. Module: pogo pins → brass screws → TP4056 → battery → boost converter (servo) and ESP32-C3.

## Things to check, not fixed
- **Battery plug:** the batteries have a JST-PH 2 mm plug. The JST pigtails were cut, so the mating socket must come from the borrowed jumper and JST kit. If that kit has JST-XH or SH plugs, buy the $6 pigtails.
- **Charge posts carry 5 V on bare pogo pins** when no module sits in a cup. Keep metal off the dock while it is on.
- **Motor plugs:** the motor cables must end in plugs that fit the 2.54 mm headers, or need the borrowed crimper.
- **Solder and heat-shrink** are in the tools section, not the total. The build needs them.
- **Lift motor:** the lift-motor and the stepper drivers need Vref set with a meter.
- **Not counted:** the CAD count for three modules and the carousel is stale until the CAD runs again.
