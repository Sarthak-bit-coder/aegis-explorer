# Can each part take its load?

**Nothing has been printed, loaded or tested.** Margin means rating divided by load. Under 2 is weak.

Basis: **calc** is a hand calculation from the CAD sizes. **datasheet** is a published part rating that was looked up (from a reseller page or a copy of the sheet, not checked against the maker). **assumed** is a typical figure that was not looked up.

Design cases: module 116 g plus the heaviest payload 222 g hangs under the drone (3.3 N), taken at 3 g in flight (9.9 N). Latching pushes up with about 5.6 N.

## Weak or borderline

| # | What | Why | Cheapest fix |
|---|---|---|---|
| 1 | **5 kg load cell** | 923 g on it while latching the heaviest module (5.4 x), of which 568 g is the latch snapping in. A jam or a mis-set top switch lets the motor push 6.6 to 8.0 kg | $0: the CAD now has an overload stop, an M3 screw under the free end. **Set it to touch at 3 kg** (BUILD-GUIDE step 4, by feel: the firmware has no live weight readout to confirm it). Set wrong, or crept down, it does not protect. It must stay well above the latching load, or it carries weight while weighing and the scale reads light |
| 2 | **Empty mount on the bench** | Latching needs 5.6 N (568 g) pushing down on the mount. The empty mount weighs 105 g, so the lift carries it up instead of latching | $0: hold it down or put about 1 kg on it. A parked drone is heavy enough |
| 3 | **Release servo** | 1.6 x with the lift holding the module, 1.2 x if the module's weight is on the slide | $0: use the softest latch spring (about 2 N) and keep the lift under the module while releasing |
| 4 | **Module battery and booster** | A stalled pouch servo draws about 0.7 A at 5 V, about 1.2 A from the cell (3 C on 400 mAh). The ESP32 may reset | $0: solder the 470 uF capacitor across this servo, and never leave it pushing against a stop |
| 5 | **Module lid** | 15 MPa at 3 g (3.0 x on the worst-case reading), bows about 1.0 mm at rest | Watch it in the 1 kg pull test. If it bows or cracks, print a 2.2 mm lid (about 6 g more) |
| 6 | **Drone payload** | X10: 105 g mount plus 116 g module leaves 164 g of 385 g, or 87 g keeping 20 % back. Matrice 4TD: 16 g. Matrice 4T: -24 g | Carry only light payloads. A negative figure means that drone cannot carry even an empty module |

| 7 | **Heavy drone standing on the mount** | 45 N per foot under a 9 kg drone gives 30 MPa at the arm root (1.5 x). Not the X10, which is fine | $0: do not stand anything over about 5 kg on this mount |

## Printed parts, screws and legs

| Part | Load | Rating | Margin | Basis |
|---|---|---|---|---|
| Module lid, studs to corner screws | 2.5 N per corner at 3 g | 45 MPa (assumed) | 3.0 x | calc, rating assumed |
| M5 latch studs, 2, aluminium | 5.0 N each | about 3,000 N | over 20 x | assumed |
| Latch slide under each stud head | 0.83 MPa bearing | 45 MPa | over 20 x | calc |
| Latch core floor and saddle screws, 4 x M3 inserts | 3.3 N each at 3 g | 300 N pull-out | over 20 x | calc, rating assumed |
| Module screws, 8 x M3 inserts | 2.5 N each | 300 N pull-out | over 20 x | calc, rating assumed |
| Pouch frame lugs and latch arm (lugs carry the loop) | 6.5 N at 3 g | not worked out; two printed lugs 8 mm apart | over 10 x | assumed |
| Two hook-and-loop straps, mount to drone | 13 N at 3 g | not rated here; peels under vibration | unknown | assumed: only a shake and pull test can answer |
| Mount arm root, docked, 2.5 kg drone (X10) | 13 N per foot, 9 MPa | 45 MPa | 5.3 x | calc, rating assumed |
| Carbon legs, docked, 2.5 kg drone | 57 MPa bending | 600 MPa | 10.5 x | calc, rating assumed |
| Mount arm root, docked, 9 kg drone (M350 class) | 45 N per foot, 30 MPa | 45 MPa | 1.5 x | calc: **do not stand a heavy drone on this mount** |
| Lift carriage arm | 1.0 MPa | 45 MPa | over 20 x | calc, rating assumed |
| Carousel disc and cups (PLA) | 3.3 N per cup, 0.2 MPa | about 50 MPa | over 20 x | calc, rating assumed. PLA softens near 55 C: keep out of a hot car |
| Deck, posts, brackets, wood screws | under 40 N in all | hundreds of N per screw | over 10 x | assumed |

## Lift, rods and carousel

| Part | Load | Rating | Margin | Basis |
|---|---|---|---|---|
| Lift motor, 17HS4401 at 1 A | 0.044 Nm (12 N lift) | 0.24 Nm (40 Ncm at 1.7 A) | 5.4 x | calc; motor rating datasheet, scaled to 1 A |
| Lead screw holds with power off | no brake; firmware keeps the driver on | may creep if unpowered | - | assumed |
| Motor bracket (PETG) under a powered motor | motor held on all the time | PETG softens near 75 C | unknown | assumed: feel the bracket after 10 minutes powered |
| Load cell while latching | 923 g | 5,000 g rated | 5.4 x | calc; rating from a store listing |
| Load cell in a jam, stop set at 3 kg | 3,000 g at contact, then cell and tongue share: about 6,000 g worst | about 7,500 g breaking (Electrokit's figure for a similar 5 kg cell) | 1.2 x | estimated stiffness and rating; holds only if the stop is set |
| Stop tongue in a jam | 79 N, 11 MPa across the print layers | 25 MPa between layers | 2.3 x | calc, rating assumed |
| Bearing blocks, LM8UU | 17 N each | about 400 N static | over 20 x | calc, rating assumed. Ball bearings only: plain bushings would bind |
| 8 mm rods, clamped both ends | 17 N side load | bends 0.06 mm | over 10 x | calc |
| Turntable, 6 in | about 1.5 kg | 400 lb (180 kg) | over 20 x | datasheet (store listing) |

## Servos, power and drone

| Part | Load | Rating | Margin | Basis |
|---|---|---|---|---|
| Release servo, MG90S, lift holding the module | 0.12 Nm | 0.18 Nm at 4.8 V | 1.6 x | calc; servo datasheet |
| Release servo, module hanging on the slide | 0.14 Nm | 0.18 Nm | 1.2 x | calc; servo datasheet |
| Pouch latch servo | friction only, about 0.03 Nm at 3 g | 0.18 Nm | 6.1 x | calc; servo datasheet |
| 12 V 5 A adapter | about 1.5 A (motor 0.5, buck 0.8, spare) | 5 A | 3 x | assumed currents |
| 12 V to 5 V buck | about 1.5 A (ESP32, servo stall 0.7, reader, lights) | 10 A | 6 x | servo datasheet, rest assumed |
| TMC2209 driver | 1 A | 2 A rms | 2 x | assumed |
| Module LiPo 400 mAh, servo stalled | about 1.2 A | discharge rating not found; 1 to 2 A typical | about 1 x | assumed |
| Skydio X10, mount + module + heaviest payload | 443 g | 385 g | 0.9 x, **over** | datasheet (maker page) |
| Skydio X10, mount + module + naloxone kit (42 g) | 263 g | 385 g | 1.5 x | datasheet; weights are estimates |

## Notes for the firmware owner

These were read from `origin/master`, not from this branch, whose firmware is older. The firmware limits are module plus payload on the scale: X10 271 g and 4TD 122 g. The CAD now allows 280 g and 132 g, so the firmware figures are on the safe side and were not changed. At 122 g a 4TD swap allows 6 g of payload. Two things are not in the firmware: a stop when the load cell passes a limit during a lift, and a lower motor current (set on the driver).

## Where the looked-up ratings came from

- MG90S, 1.8 kgf·cm at 4.8 V, 700 mA stall: <https://cdn.shopify.com/s/files/1/1509/1638/files/MG90S_Micro_Servo_Datenblatt_AZ-Delivery_Vertriebs_GmbH.pdf>
- 17HS4401, 40 to 43 Ncm at 1.5 to 1.7 A: <https://datasheetspdf.com/datasheet/17HS4401S.html>
- Skydio X10, 385 g: <https://www.skydio.com/products/attachments>
