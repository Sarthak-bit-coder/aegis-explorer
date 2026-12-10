# Order list

**This is the full design. To stay under $400, the Parts page on the website says which lines to borrow or buy later.**

Every bought part in the CAD, counted from the model itself. Estimated total: **$511** before tax and shipping.

- Prices are estimates. I have not put anything in a cart, and prices move. A "product" link goes to one listing. A "search" link opens a search, so check the size in the note before buying.
- Order the first group first and measure those four parts with calipers before printing the parts that hold them.
- The 300 mm rods and the 300 mm screw are the right length: the CAD was redrawn around them.
- The list builds two modules and one dock. The carousel is turned by hand, so its motor and second driver are not here.


## Order first (checks the fit)

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| NEMA 17 stepper with built-in 300 mm T8 screw, 8 mm lead, brass nut | 1 | Raises the lift | 30 | [product](https://www.amazon.com/Usongshine-Nema17-Stepper-17HS4401-Printer/dp/B089G4HZT8) | Pick the 300 mm option. The body must be 40 mm tall or less. Olimex SM-300L is the same thing (20 EUR). |
| 8 mm x 300 mm hardened rods (2) with 4 bearing blocks (SC8UU type) and end supports | 1 | Guides the lift | 22 | [product](https://www.zyltech.com/8mm-hardened-rod-rail-kit-w-bearing-block-support-300mm-400mm-500mm-or-600mm/) | Choose 300 mm. Blocks, not loose bearings. The end supports in the kit are not used. |
| 6 in square lazy-susan bearing, 5/16 in thick | 1 | Lets the carousel turn | 8 | [product](https://www.homedepot.com/p/Everbilt-6-in-Square-Lazy-Susan-Turntable-with-400-lb-Load-Rating-49548/203661089) |  |
| 1 kg bar load cell, 80 x 12.7 x 12.7 mm, with HX711 board | 1 | Weighs each module and feels it latch | 10 | [product](https://www.walmart.com/ip/8157615391) | It must be the 80 mm long one with 2 M4 and 2 M5 holes. A 55 mm cell will not fit. If the listing has no size, buy Adafruit 4540 plus an HX711. |

## Electronics

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| ESP32 DevKitC-32E | 1 | Dock controller | 8 | [search](https://www.digikey.com/en/products/result?keywords=ESP32-DEVKITC-32E) |  |
| ESP32-C3 mini board | 2 | Controller inside each module | 10 | [search](https://www.amazon.com/s?k=ESP32-C3+super+mini+development+board) | 22.5 x 18 mm size |
| TMC2209 stepper driver | 1 | Drives the lift motor | 7 | [search](https://www.amazon.com/s?k=BIGTREETECH+TMC2209+V1.3) | Second one only when the carousel gets a motor |
| MG90S micro servo | 3 | 1 release finger, 2 pouch latches | 10 | [search](https://www.amazon.com/s?k=MG90S+metal+gear+micro+servo+3+pack) |  |
| PN532 NFC reader | 1 | Reads the module tag | 10 | [search](https://www.amazon.com/s?k=PN532+NFC+module+V3) |  |
| NTAG 424 DNA tags, 25 mm or smaller stickers, 10 | 1 | Signed ID on each module | 13 | [search](https://gototags.com/search?q=ntag+424+dna) |  |
| 1S LiPo 400 mAh with JST plug | 2 | Powers each module | 16 | [product](https://www.sparkfun.com/products/13851) | 37 x 27 x 5 mm |
| TP4056 charger board | 2 | Charges the cell in the cup | 6 | [search](https://www.amazon.com/s?k=TP4056+USB-C+charger+module+with+protection) | Swap the current resistor for 3 k so it charges at 400 mA |
| Micro limit switch with lever, 10 pack | 1 | 2 lift end stops, 2 pouch sensors | 6 | [search](https://www.amazon.com/s?k=micro+limit+switch+KW12+lever+10+pack) | 12.8 x 5.8 mm body, holes 6.5 mm apart |
| 3 mm LED and resistor kit | 1 | Ready and armed lights | 6 | [search](https://www.amazon.com/s?k=3mm+LED+resistor+kit) | Must include 3 k and 220 ohm resistors |
| Low-force spring pogo pins, 2 mm body or less, about 35 g | 4 | Charge contacts, 2 per cup. 10 for all five cups | 8 | [search](https://www.digikey.com/en/products/filter/contacts-spring-loaded-pogo-pins-and-pressure/311) | Two ordinary 180 g test pins push harder than a module weighs and would lift it. Check the force before you buy. |
| Perfboard 70 x 90 mm and female header strips | 1 | Carries the ESP32 and the drivers | 9 | [search](https://www.amazon.com/s?k=perfboard+7x9cm+female+header+kit) | New on the list |
| M3 ring terminals, small | 1 | Wires to the charge contacts | 5 | [search](https://www.amazon.com/s?k=M3+ring+terminal+22-16+AWG) | New on the list |

## Power and wiring

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 12 V 5 A power adapter, 5.5 x 2.1 mm plug | 1 | Powers the dock | 18 | [search](https://www.amazon.com/s?k=12V+5A+power+supply+adapter+5.5x2.1mm+UL+listed) | Buy a UL listed one |
| Barrel jack to screw terminal, 5.5 x 2.1 mm | 1 | Connects the adapter | 5 | [search](https://www.amazon.com/s?k=5.5x2.1mm+female+barrel+jack+screw+terminal) | New on the list |
| 12 V to 5 V buck converter, 10 A | 1 | Makes 5 V | 10 | [search](https://www.amazon.com/s?k=12V+to+5V+10A+buck+converter+module) | Board up to 62 x 44 mm |
| Jumper wires and JST connector pairs | 1 | Signal wiring | 12 | [search](https://www.amazon.com/s?k=dupont+jumper+wires+JST+connector+kit) |  |
| 22 AWG silicone wire, red and black, 5 m each | 1 | 12 V, 5 V and charge wiring | 9 | [search](https://www.amazon.com/s?k=22+AWG+silicone+wire+red+black) | New on the list |
| Small zip ties, 2.5 mm | 1 | Hold boards and cables | 4 | [search](https://www.amazon.com/s?k=2.5mm+zip+ties+100+pack) | New on the list |

## Fasteners

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| M3 socket cap screws with nuts, kit with 8, 10, 12, 16, 20 and 30 mm | 1 | Needs 25 x 8, 24 x 10, 13 x 12, 12 x 16, 4 x 20, 1 x 30 and 59 nuts | 15 | [search](https://www.amazon.com/s?k=M3+socket+head+cap+screw+kit+8+10+12+16+20+30mm+nuts) | The kit on the old list has no 8 or 30 mm screws. Check the lengths and counts. |
| M3 flat head screws, 8 and 16 mm | 1 | 11 x 16 through the deck, 4 x 8 for the saddle | 9 | [search](https://www.amazon.com/s?k=M3+flat+head+countersunk+screw+assortment) | New on the list |
| M3 x 12 button head screws | 1 | Turntable plates to the stand and the hub | 5 | [search](https://www.amazon.com/s?k=M3x12+button+head+screws) | New. Cap heads are too tall here: the two plates would collide as they turn |
| M3 brass heat-set inserts, 5.7 mm long, 100 | 1 | Threads in the printed parts | 11 | [product](https://www.prusa3d.com/product/heat-set-inserts-m3-standard-100-pcs/) | Now required, was optional. Fits a 4.0 mm hole. ruthex M3 x 5.7 is the same size. |
| M3 x 8 brass button or pan head screws | 1 | Charge contacts under each module | 6 | [search](https://www.amazon.com/s?k=M3x8+brass+button+head+screws) | New. Brass, so the charge wire makes good contact |
| M4 x 35 (8), M4 x 16 (2), 8 M4 nuts | 1 | Bearing blocks and load cell | 10 | [search](https://www.amazon.com/s?k=M4+socket+head+cap+screw+kit+16mm+35mm+nuts) | New on the list |
| M5 x 20 (4), M5 x 16 (2), 8 M5 nuts, steel | 1 | The latch studs on each module, and the load cell | 10 | [search](https://www.amazon.com/s?k=M5+socket+head+cap+screw+kit+16mm+20mm+nuts) | New. The M5 x 20 must be a socket cap head: the latch grips under it |
| M2 self-tapping screws, 8, 10 and 12 mm | 1 | Switches and servos | 7 | [search](https://www.amazon.com/s?k=M2+self+tapping+screw+assortment+pan+head+8+10+12mm) | New on the list |
| No. 6 x 3/4 in pan head wood screws | 1 | Everything on the plywood base and posts | 7 | [search](https://www.amazon.com/s?k=%236+x+3%2F4+pan+head+wood+screws+100) | New on the list |
| No. 6 x 1-1/4 in pan head wood screws | 1 | Carousel stand, back panel buttons | 6 | [search](https://www.amazon.com/s?k=%236+x+1-1%2F4+pan+head+wood+screws) | New on the list |
| Compression spring assortment | 1 | 5 x 15 mm soft one for the latch, 7 x 12 to 15 mm for the carousel index | 8 | [search](https://www.amazon.com/s?k=compression+spring+assortment+kit) | The latch spring should push about 3 N (300 g) |

## Frame

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 3/4 in plywood, 2 x 4 ft | 1 | Base, 600 x 420 mm | 25 | [search](https://www.homedepot.com/s/3%2F4%20in%20plywood%202x4) | Ask the store to cut it |
| 1/4 in plywood, 2 x 4 ft | 1 | Deck 420 x 420 and back panel 380 x 350 | 21 | [search](https://www.homedepot.com/s/1%2F4%20in%20birch%20plywood%202x4) | One sheet makes both |
| 3/4 in square dowel, 48 in | 2 | Four deck posts, 360 mm each | 8 | [search](https://www.homedepot.com/s/3%2F4%20square%20dowel%2048) | New on the list. Three posts fit in one 48 in length, so buy 2 |
| Stick-on rubber feet, 10 mm tall, 6 or more | 1 | Lift the base so the carousel screws underneath do not touch the table | 5 | [search](https://www.amazon.com/s?k=adhesive+rubber+feet+10mm+tall) | New on the list |
| Clear acrylic 3 mm, 380 x 350 mm | 1 | Front window (optional for the demo) | 20 | [search](https://www.amazon.com/s?k=clear+acrylic+sheet+1%2F8+inch+16x16) | Buy 16 x 16 in and cut it down |

## Drone mount

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 6 mm OD x 4 mm ID carbon tube, 500 mm | 2 | Four mount legs, 137 mm each | 11 | [search](https://www.amazon.com/s?k=carbon+fiber+tube+6mm+OD+4mm+ID+500mm) | New. Three legs per tube |
| 25 mm hook-and-loop strap, 2 pieces of 600 mm | 1 | Hold the saddle under the drone | 9 | [search](https://www.amazon.com/s?k=1+inch+hook+and+loop+cinch+strap+24+inch) | New on the list |
| Foam tape, 2 mm double sided, and 6 mm foam pad | 1 | Boards in the module, pads under the drone | 8 | [search](https://www.amazon.com/s?k=double+sided+foam+tape+2mm) | New on the list |
| 1 in (25 mm) webbing or cord, 0.5 m | 1 | Loop on each pouch | 5 | [search](https://www.amazon.com/s?k=1+inch+nylon+webbing) | New. Any strong cord works |

## Printing

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| PLA, 1 kg | 2 | Slicer says 1019 g | 26 | [search](https://www.amazon.com/s?k=PLA+filament+1kg+1.75mm) |  |
| PETG, 1 kg | 1 | Slicer says 671 g (all three saddles, two modules) | 20 | [search](https://www.amazon.com/s?k=PETG+filament+1kg+1.75mm) |  |

## Glue and tools

| Item | Buy | What it is for | Est. $ | Link | Note |
|---|---|---|---|---|---|
| 5-minute epoxy, and medium threadlocker | 1 | Mount legs and feet. Threadlocker on the M5 stud nuts | 10 | [search](https://www.amazon.com/s?k=5+minute+epoxy) | New on the list |
| Digital scale, 600 g x 0.1 g | 1 | Weigh the modules | 7 | [product](https://www.walmart.com/ip/AWS-600G-x-0-1G-American-Weigh-Digital-Pocket-Scale-White/1905664550) |  |
| Soldering iron, solder, calipers, hex keys 2 to 4 mm, 2.5 mm and 4 mm drill bits | 1 | Tools | 0 | borrow | Borrow. The iron also sets the inserts |
