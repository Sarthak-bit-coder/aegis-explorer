# Part fit: drawn size against the bought part (UNVERIFIED)

The CAD has not been rebuilt since these edits (Windows blocks the CAD library). This table compares the sizes drawn in the CAD with the part's usual or listed size. "Check" means the listing does not give the number: measure the part when it arrives, before printing its holder. Nothing is measured.

| Part | Drawn in the CAD | Part (listing or usual) | Result |
|---|---|---|---|
| 5 kg bar load cell | 80 x 12.7 x 12.7; 2 x M4 tapped holes 15 mm apart, 2 x M5 holes 15 mm apart, 55 mm between the groups | 80 x 12.7 x 12.7 (listing). Holes not stated | Check the hole pitch and that the M5 end and M4 end match. A 55 mm long cell will not fit |
| NEMA 17 (lift, with screw) | Body 40 mm or less, 31 mm hole pattern | The listing says 17HS4401 type, 40 mm | Fits if the body is 40 mm |
| NEMA 17 (carousel) | Body 40 mm, 31 mm pattern (4 holes at 15.5 mm), 22 mm pilot, 5 mm shaft, flat 0.5 mm deep, 24 mm long | 17HS4401 type; shaft length and flat vary | Check the shaft is 24 mm or more and has a flat. M3 x 10 screws reach at most 4.5 mm into the motor |
| TMC2209 (2) | On the perfboard on headers | 15.5 x 20 mm, plus heat sink | Fits |
| TP4056 USB-C | Nest 17.6 x 28.8 mm, port slot in the tub wall, 2 IN pads wired to the brass screws | 17 x 28 mm | Fits. Check the USB-C port height against the slot (4.6 mm by 14 mm) |
| ESP32-C3 super mini | Nest 23 x 18.5 mm | 22.5 x 18 mm | Fits |
| 1S LiPo 400 mAh | Nest 38 x 27.5 x 5 mm | 37 x 27 x 5 mm (SparkFun 13851) | Fits, 0.5 mm spare |
| MT3608 boost | Taped in the tub, no seat | 36 x 17 x 14 mm on most boards | Check it fits beside the cell |
| MG90S servo | Ear holes 27.8 mm apart, 2.2 mm pilot | Ears 27.5 to 28 mm | Fits |
| Micro limit switch (6) | Holes 6.5 mm apart, 2.2 mm pilot, 12.8 x 5.8 mm body | KW12 type: 12.8 x 5.8, holes 6.5 mm | Fits. Check the lever length for the carousel home switch: it must be pressed 2 mm by the rim bump |
| NTAG 424 DNA tag | 25 mm pocket | 24 mm disc | Fits |
| PN532 reader | 4 mm thick board on a bracket | 43 x 41 mm board | Check the mounting holes |
| Pogo pins | 2.1 mm hole, 4 mm collar, 12 mm body, 4 mm of travel | "2 mm body or less, about 35 g": not chosen yet | Check body, length, travel and force when you pick one. Two of them must push less than the module weighs (120 g) |
| Brass M3 x 8 charge screws | 3.4 mm hole, nut under the floor | M3 x 8 brass | Fits |
| Heat-set inserts M3 x 5.7 | 4.0 mm hole | RX-M3x5.7 wants 4.0 mm | Fits. Print a test hole first |
| Lazy-susan bearing, 6 in square | Hole circle for 4 plates | Hole pattern not in the listing | Check the pattern before printing the stand |
| Rods and blocks, SC8UU | 8 mm rods, 300 mm | Zyltech kit | Fits |
| HX711 | Taped to the arm | Comes with the cell | Check it is the small board |

**Does not fit:** none found. **Not checked at all:** the lazy-susan holes, PN532 holes, boost converter size, pogo pin size, load cell holes, motor shaft. Every row above needs a real part in hand.
