# Full parts list

Everything for one dock, one full module, one Lite module and the Skydio X10 mount. Screws and printed parts are counted from the CAD.

| | Estimated cost |
|---|---|
| Buy now | **$395** |
| Use from home or borrow (if you had to buy it all: $110) | $0 |
| Later, not needed for the demo | $49 |
| Tools, borrow first (if you had to buy every needed one: about $201) | $0 |

- Prices are estimates before tax and shipping. A "product" link goes to one listing. A "search" link opens a search, so check the size in the note before buying.
- Order the first group first. Measure those four parts with calipers before printing the parts that hold them.
- The carousel is turned by hand, so its motor and second driver are not here.

## 1. Buy now

### Order first (checks the fit)

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| NEMA 17 stepper with built-in 300 mm T8 screw, 8 mm lead, brass nut, with its cable | 1 | Raises the lift | 30 | [product](https://www.amazon.com/Usongshine-Nema17-Stepper-17HS4401-Printer/dp/B089G4HZT8) | Pick the 300 mm option. The body must be 40 mm tall or less. Backup: Olimex SM-300L, 20 EUR and in stock on Dec 10, but it ships from Bulgaria |
| 8 mm x 300 mm hardened rods (2) with 4 bearing blocks (SC8UU type) and end supports | 1 | Guides the lift | 22 | [product](https://www.zyltech.com/8mm-hardened-rod-rail-kit-w-bearing-block-support-300mm-400mm-500mm-or-600mm/) | Choose 300 mm. Blocks, not loose bearings. The end supports in the kit are not used |
| 6 in square lazy-susan bearing, 5/16 in thick | 1 | Lets the carousel turn | 8 | [product](https://www.homedepot.com/p/Everbilt-6-in-Square-Lazy-Susan-Turntable-with-400-lb-Load-Rating-49548/203661089) |  |
| 1 kg bar load cell, 80 x 12.7 x 12.7 mm, with HX711 board | 1 | Weighs each module and feels it latch | 10 | [product](https://www.walmart.com/ip/8157615391) | It must be the 80 mm long one with 2 M4 and 2 M5 holes. A 55 mm cell will not fit. If the listing does not say 80 mm, pick another one that does. Adafruit 4540 is the right size but was out of stock on Dec 10 |

### Electronics

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| ESP32 DevKitC-32E | 1 | Dock controller | 8 | [search](https://www.digikey.com/en/products/result?keywords=ESP32-DEVKITC-32E) |  |
| ESP32-C3 mini board | 1 | Controller inside the full module | 5 | [search](https://www.amazon.com/s?k=ESP32-C3+super+mini+development+board) | 22.5 x 18 mm size |
| TMC2209 stepper driver | 1 | Drives the lift motor | 7 | [search](https://www.amazon.com/s?k=BIGTREETECH+TMC2209+V1.3) | Second one only when the carousel gets a motor |
| MG90S micro servo (one 3 pack) | 3 | 1 release finger, 1 pouch latch, 1 spare | 10 | [search](https://www.amazon.com/s?k=MG90S+metal+gear+micro+servo+3+pack) |  |
| PN532 NFC reader | 1 | Reads the module tag | 10 | [search](https://www.amazon.com/s?k=PN532+NFC+module+V3) |  |
| NTAG 424 DNA tags, 24 mm, adhesive | 10 | Signed ID on each module | 13 | [product](https://store.gototags.com/fpc-nfc-tag-ntag-424-dna-24-mm-circle/) | $1.28 each, and 10 is the smallest order. Must say NTAG 424 DNA. NTAG213 and NTAG215 will not work for the signed ID |
| Micro limit switch with lever, 10 pack | 1 | 2 lift end stops, 1 pouch sensor, 7 spares | 6 | [search](https://www.amazon.com/s?k=micro+limit+switch+KW12+lever+10+pack) | 12.8 x 5.8 mm body, holes 6.5 mm apart |
| 3 mm LED and resistor kit | 1 | Ready and armed lights | 6 | [search](https://www.amazon.com/s?k=3mm+LED+resistor+kit) | Needs these resistors: 220 ohm, 3 k, 3.3 k, 6.8 k, 10 k and 33 k |
| Perfboard 70 x 90 mm and female header strips | 1 | Carries the ESP32 and the drivers | 9 | [search](https://www.amazon.com/s?k=perfboard+7x9cm+female+header+kit) |  |
| Electrolytic capacitor assortment, with 100 uF 35 V and 470 uF 16 V | 1 | One across the motor driver 12 V pins, one across the servo 5 V | 6 | [search](https://www.amazon.com/s?k=electrolytic+capacitor+assortment+kit+35V) | Without the 35 V one, the motor driver can be damaged |

### Battery and charging

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 1S LiPo 400 mAh with JST plug | 1 | Powers the full module | 8 | [product](https://www.sparkfun.com/products/13851) | 37 x 27 x 5 mm. Check that the plug matches and that + and - are the right way round |
| TP4056 USB-C charger board with protection | 1 | Charges the cell | 3 | [search](https://www.amazon.com/s?k=TP4056+USB-C+charger+module+with+protection) | It ships set to about 1 A, which is too fast for a 400 mAh cell. Change its small current resistor to 3 k before the first charge |
| 5 V boost converter board, small (MT3608 type) | 1 | Turns the cell into 5 V for the latch servo | 6 | [search](https://www.amazon.com/s?k=MT3608+boost+converter+module) | The servo needs about 4.8 V and the cell gives 3.3 to 4.2 V. Set it to 5.0 V with a meter before you connect the servo. Tape it in the tub: it has no printed seat |
| LiPo-safe charging bag, small | 1 | Charge and store the cell in it | 8 | [search](https://www.amazon.com/s?k=small+lipo+safe+bag) | Charge on a hard surface with a person watching |

### Power and wiring

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Barrel jack to screw terminal, 5.5 x 2.1 mm | 1 | Connects the adapter | 5 | [search](https://www.amazon.com/s?k=5.5x2.1mm+female+barrel+jack+screw+terminal) |  |
| 12 V to 5 V buck converter, 10 A | 1 | Makes 5 V | 10 | [product](https://www.walmart.com/ip/3542631473) | Any 10 A one is fine if the case is 62 x 44 mm or smaller |
| Jumper wires and JST plugs with the wires already attached | 1 | Signal wiring | 12 | [search](https://www.amazon.com/s?k=dupont+jumper+wires+JST+connector+kit) |  |
| 22 AWG silicone wire, red and black, 5 m each | 1 | 12 V, 5 V and charge wiring | 9 | [search](https://www.amazon.com/s?k=22+AWG+silicone+wire+red+black) |  |

### Fasteners

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| M3 socket cap screws with nuts, kit with 8, 10, 12, 16, 20 and 30 mm | 1 | Needs 21 x 8, 24 x 10, 13 x 12, 12 x 16, 4 x 20, 1 x 30 and 57 nuts | 15 | [search](https://www.amazon.com/s?k=M3+socket+head+cap+screw+kit+8+10+12+16+20+30mm+nuts) | The kit on the old list has no 8 or 30 mm screws. Check the lengths and counts |
| M3 flat head screws, 8 and 16 mm | 1 | 11 x 16 through the deck, 4 x 8 for the saddle | 9 | [search](https://www.amazon.com/s?k=M3+flat+head+countersunk+screw+assortment) |  |
| M3 x 12 button head screws | 1 | Turntable plates to the stand and the hub | 5 | [search](https://www.amazon.com/s?k=M3x12+button+head+screws) | Cap heads are too tall here: the two plates would collide as they turn |
| M3 brass heat-set inserts, 5.7 mm long, for a 4.0 mm hole, 50 or more | 1 | Threads in the printed parts | 11 | [search](https://www.amazon.com/s?k=M3+x+5.7+heat+set+insert+4.0mm+hole+ruthex) | Size RX-M3x5.7. Prusa sells the same size, but lists 4 to 7 business days before it ships |
| M4 x 35 mm socket cap screws, 8 or more | 1 | Bearing blocks | 7 | [product](https://www.zoro.com/zoro-select-m4-070-socket-head-cap-screw-socket-plain-18-8-stainless-steel-35-mm-length-50-pk-m510500400035/i/G5346451/) | Most M4 kits stop at 30 mm, so buy this length on its own. Pack of 50 |
| M4 screw kit with nuts. Must include 16 mm (2) and nuts (8) | 1 | Load cell, and nuts for the bearing block screws | 9 | [search](https://www.amazon.com/s?k=M4+socket+head+cap+screw+assortment+kit+with+nuts) |  |
| M5 x 20 (4), M5 x 16 (2), 8 M5 nuts, steel | 1 | The latch studs on each module, and the load cell | 10 | [search](https://www.amazon.com/s?k=M5+socket+head+cap+screw+kit+16mm+20mm+nuts) | The M5 x 20 must be a socket cap head: the latch grips under it |
| M2 self-tapping screws, 8, 10 and 12 mm | 1 | Switches and servos | 7 | [search](https://www.amazon.com/s?k=M2+self+tapping+screw+assortment+pan+head+8+10+12mm) |  |
| No. 6 x 3/4 in pan head wood screws | 1 | Everything on the plywood base and posts | 7 | [search](https://www.amazon.com/s?k=%236+x+3%2F4+pan+head+wood+screws+100) |  |
| Compression spring assortment | 1 | 5 x 15 mm soft one for the latch, 7 x 12 to 15 mm for the carousel index | 8 | [search](https://www.amazon.com/s?k=compression+spring+assortment+kit) | The latch spring should push about 3 N (300 g) |

### Frame

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 3/4 in plywood, 2 x 4 ft | 1 | Base, 600 x 420 mm | 25 | [search](https://www.homedepot.com/s/3%2F4%20in%20plywood%202x4) | Ask the store to cut it |
| 1/4 in plywood, 2 x 2 ft | 1 | Deck, 420 x 420 mm | 10 | [product](https://www.homedepot.com/p/Columbia-Forest-Products-1-4-in-x-2-ft-x-2-ft-PureBond-Poplar-Plywood-Project-Panel-Free-Custom-Cut-Available-2908/204853843) | Any flat 1/4 in plywood works |
| 3/4 in square dowel, 48 in | 2 | Four deck posts, 360 mm each | 8 | [search](https://www.homedepot.com/s/3%2F4%20square%20dowel%2048) | Three posts fit in one 48 in length, so buy 2 |

### Drone mount

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 6 mm OD x 4 mm ID carbon tube, 500 mm | 2 | Four mount legs, 137 mm each | 11 | [search](https://www.amazon.com/s?k=carbon+fiber+tube+6mm+OD+4mm+ID+500mm) | Three legs per tube |
| 25 mm hook-and-loop strap, 600 mm long, pack of 3 or more | 1 | Two hold the mount on the drone. One closes the Lite module | 9 | [search](https://www.amazon.com/s?k=1+inch+hook+and+loop+cinch+strap+24+inch) |  |

### Printing

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| PLA, 1 kg | 1 | Slicer says 1019 g in total. Leftover PLA covers the rest | 13 | [search](https://www.amazon.com/s?k=PLA+filament+1kg+1.75mm) | Buy a second spool only if nobody has leftover PLA |
| PETG, 1 kg | 1 | Slicer says 549 g (one full module, one Lite, all three saddles) | 20 | [search](https://www.amazon.com/s?k=PETG+filament+1kg+1.75mm) |  |

## 2. Use from home or borrow

### Battery and charging

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| USB-C cable and a 5 V USB wall charger, 1 A or more | 1 | Charges the module through the TP4056 board | 12 | [search](https://www.amazon.com/s?k=USB-C+cable+and+5V+wall+charger) | A phone charger is fine |
| Micro-USB data cable | 1 | Loads firmware on the dock ESP32 | 5 | [search](https://www.amazon.com/s?k=micro+USB+data+cable) | It must carry data. The small ESP32-C3 board uses the USB-C cable |

### Payload

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Small zip pouch, about 92 x 58 x 23 mm | 1 | Holds the payload in the full module | 6 | [search](https://www.amazon.com/s?k=small+zipper+pouch+4x3+inch) | Sew or tie the cord loop to it |
| Practice payload: gauze roll, or sealed bags of rice | 1 | Test weights for the modules. Dummy contents only | 5 | [search](https://www.amazon.com/s?k=gauze+roll) | Make one of 70 to 80 g and one that is too heavy |

### Power and wiring

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 12 V 5 A power adapter, 5.5 x 2.1 mm plug | 1 | Powers the dock | 18 | [search](https://www.amazon.com/s?k=12V+5A+power+supply+adapter+5.5x2.1mm+UL+listed) | Must be 12 V, 5 A and UL marked. Buy a UL listed one |
| Old Ethernet patch cable, 3 m or longer | 1 | Cut it up for the long signal runs: scale board on the moving lift, tag reader, top switch and release servo signal | 6 | [search](https://www.amazon.com/s?k=ethernet+patch+cable+stranded+10+ft) | Must be a flexible patch cable, which has stranded wires. Stiff wall cable breaks when it bends. Signals only: use the 22 AWG wire for all power |
| Small zip ties, 2.5 mm | 1 | Hold boards and cables | 4 | [search](https://www.amazon.com/s?k=2.5mm+zip+ties+100+pack) |  |

### Fasteners

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| No. 6 x 1-1/4 in pan head wood screws | 1 | Carousel stand, back panel buttons | 6 | [search](https://www.amazon.com/s?k=%236+x+1-1%2F4+pan+head+wood+screws) | About 10 screws, No. 6 only |

### Frame

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Stick-on rubber feet, 10 mm tall, 6 or more | 1 | Lift the base so the carousel screws underneath do not touch the table | 5 | [search](https://www.amazon.com/s?k=adhesive+rubber+feet+10mm+tall) | Scrap blocks at least 10 mm tall also work |

### Drone mount

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Foam tape, 2 mm double sided, and 6 mm foam pad | 1 | Boards in the module, pads under the drone | 8 | [search](https://www.amazon.com/s?k=double+sided+foam+tape+2mm) | No foam pad? Use craft foam |
| 1 in (25 mm) webbing or cord, 0.5 m | 1 | Loop on the pouch, and a short tie for the Lite module | 5 | [search](https://www.amazon.com/s?k=1+inch+nylon+webbing) | Strong cord also works |

### Printing

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Leftover PLA, any color, about 150 g | 1 | Tops up the one new spool, and covers a failed print | 13 | [search](https://www.amazon.com/s?k=PLA+filament+1kg+1.75mm) | Use it for the corner brackets and charge posts |

### Glue and tools

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 5-minute epoxy, and medium threadlocker | 1 | Mount legs and feet. Threadlocker on the M5 stud nuts | 10 | [search](https://www.amazon.com/s?k=5+minute+epoxy) |  |
| Digital scale, 600 g x 0.1 g | 1 | Weigh the modules | 7 | [product](https://www.walmart.com/ip/AWS-600G-x-0-1G-American-Weigh-Digital-Pocket-Scale-White/1905664550) | A school science lab has one |

## 3. Tools

Borrow these first. The price is what each costs if you have to buy it.

| Tool | What it is for | Est. $ | Needed? |
|---|---|---|---|
| Soldering iron with a fine tip, stand and solder | Joins wires and melts in the brass inserts | 25 | needed |
| Wire stripper, 20 to 30 AWG | Strips the 22 AWG wire | 10 | needed |
| Side cutters | Trim wires, zip ties and print supports | 7 | needed |
| Multimeter | Set the 5 V converter before connecting anything, and find shorts | 15 | needed |
| Digital calipers, 150 mm | Measure bought parts before printing their holders | 12 | needed |
| Hex keys: 2, 2.5, 3 and 4 mm | M3, M4 and M5 screws | 8 | needed |
| Small Phillips screwdrivers | M2 and wood screws | 8 | needed |
| Drill with 2.5, 3.4, 4 and 5 mm bits, and a countersink | Holes in the plywood and the deck | 45 | needed |
| Fine saw or jigsaw | Dowels, the deck opening and the carbon tube | 20 | needed |
| Tape measure and square | Mark the boards | 10 | needed |
| Hobby knife | Clean up prints | 5 | needed |
| Sandpaper, 120 and 220 grit, or a deburring tool | Clean hole edges, sand the tube ends wet | 6 | needed |
| Small pliers and tweezers | Hold nuts and small wires | 10 | needed |
| Safety glasses, dust mask and gloves | Drilling, and carbon tube dust | 12 | needed |
| Heat-shrink tube and electrical tape | Cover every soldered joint | 8 | needed |
| Crimping tool for JST and Dupont plugs | Only if you make your own plugs. The wires on this list come with plugs attached | 22 | handy |
| 3D printer, 0.4 mm nozzle. The carousel disc needs a bed of 382 mm or more (Kobra 3 Max) | Prints all the parts | 0 | needed |
| Clamps, two | Hold boards while drilling | 10 | handy |

## 4. Printed parts

71 pieces. Sizes, supports and print settings are in `PRINT-LIST.md`.

| Part | Pieces | Material | g each | Time each |
|---|---|---|---|---|
| Corner bracket | 8 | PLA | 12 | 40m 29s |
| End-stop post, bottom | 1 | PETG | 6 | 43m 0s |
| Lift motor bracket | 1 | PETG | 30 | 1h 13m 3s |
| Rod clamp, bottom | 2 | PETG | 12 | 34m 4s |
| Lead nut bracket | 1 | PETG | 8 | 33m 28s |
| Lift carriage | 1 | PETG | 106 | 5h 30m 40s |
| Lift platform | 1 | PETG | 17 | 53m 47s |
| End-stop post, top | 1 | PETG | 7 | 51m 51s |
| NFC reader bracket | 1 | PLA | 15 | 54m 48s |
| Rod clamp, top | 2 | PETG | 22 | 1h 13m 4s |
| Carousel hub | 1 | PLA | 122 | 5h 10m 38s |
| Carousel index post | 1 | PLA | 42 | 2h 59m 20s |
| Carousel stand | 1 | PLA | 156 | 6h 42m 54s |
| Index plunger | 1 | PETG | 1 | 5m 53s |
| Index pull knob | 1 | PETG | 1 | 8m 47s |
| Carousel cup | 5 | PLA | 30 | 1h 8m 14s |
| Carousel disc | 1 | PLA | 223 | 9h 31m 13s |
| Charge post | 5 | PLA | 6 | 39m 32s |
| Cable clip | 6 | PETG | 1 | 8m 44s |
| Electronics tray | 1 | PLA | 41 | 1h 44m 21s |
| Landing corner guide | 4 | PLA | 32 | 1h 19m 46s |
| Release finger | 1 | PETG | 2 | 6m 25s |
| Release servo post | 1 | PLA | 18 | 1h 39m 57s |
| Panel foot, 3 mm | 2 | PETG | 4 | 24m 43s |
| Panel foot, 6 mm | 2 | PETG | 5 | 25m 35s |
| Panel turn button, 3 mm | 2 | PETG | 2 | 7m 20s |
| Panel turn button, 6 mm | 2 | PETG | 2 | 9m 30s |
| Lite module basket | 1 | PETG | 25 | 1h 44m 51s |
| Module lid | 2 | PETG | 21 | 47m 39s |
| Module tub | 1 | PETG | 43 | 1h 51m 17s |
| Pouch frame | 1 | PETG | 25 | 1h 9m 11s |
| Pouch latch arm | 1 | PETG | 1 | 4m 55s |
| Drone mount latch core | 1 | PETG | 40 | 1h 48m 5s |
| Latch slide | 1 | PETG | 10 | 28m 4s |
| Mount foot | 4 | PETG | 1 | 11m 49s |
| Saddle, DJI Matrice 4TD (only if you use that drone) | 1 | PETG | 26 | 1h 8m 1s |
| Saddle, Skydio X10 | 1 | PETG | 23 | 1h 0m 2s |
| Saddle, universal (only if you use that drone) | 1 | PETG | 34 | 1h 30m 4s |

## 5. Spares worth having

- The packs above already leave spares of screws, nuts, inserts, switches, LEDs, springs and servos (1).
- One spare ESP32 DevKitC (about $8) and one spare TMC2209 driver (about $7) are worth buying if the demo date is close, because either one failing stops the dock.

## 6. Later, not needed for the demo

### Electronics

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Low-force spring pogo pins, 2 mm body or less, about 35 g | 4 | Charge contacts, 2 per cup. 10 for all five cups | 8 | [search](https://www.digikey.com/en/products/filter/contacts-spring-loaded-pogo-pins-and-pressure/311) | Only for charging in the dock. For the demo, charge the module by USB-C with a person watching. Two ordinary 180 g test pins push harder than a module weighs and would lift it. Check the force before you buy |
| M3 ring terminals, small | 1 | Wires to the charge contacts | 5 | [search](https://www.amazon.com/s?k=M3+ring+terminal+22-16+AWG) | Only for charging in the dock |

### Fasteners

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| M3 x 8 brass button or pan head screws | 1 | Charge contacts under each module | 6 | [search](https://www.amazon.com/s?k=M3x8+brass+button+head+screws) | Only for charging in the dock. Brass, so the charge wire makes good contact |

### Frame

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| Second 1/4 in plywood, 2 x 2 ft | 1 | Back panel, 380 x 350 mm. Only a cover, it holds nothing up | 10 | [search](https://www.homedepot.com/s/1%2F4%20in%20plywood%202x2) | Cardboard or foam board also works |
| Clear acrylic 3 mm, 380 x 350 mm | 1 | Front window (optional for the demo) | 20 | [search](https://www.amazon.com/s?k=clear+acrylic+sheet+1%2F8+inch+16x16) | Optional front window. Buy 16 x 16 in and cut it down |
