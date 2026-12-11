# CAD layout decisions

Working notes for the engineering CAD (STEP). Nothing here is printed or tested. Heights are mm above the top of the plywood base.

## Lift, reworked for the 300 mm parts on the buy list
| Item | Old design | New design |
|---|---|---|
| Guide rods | 350 mm (not on the buy list) | 300 mm, spanning 20 to 320 |
| Bearing block against the platform top | 6 above to 30 below | 42 below to 72 below |
| Bearing block at rest | 74 to 110 | 32 to 62 |
| Bearing block at full lift | 320 to 356 | 278 to 308 |
| Lead screw | 350 mm on a coupler | 300 mm built into the motor, 40 to 340, no coupler |
| Lead nut at full lift | 323.5 | 319.5, 20 mm of screw left |

Why: the old top rod clamp sits at 338 to 358 and the old bearing block reaches 356 at full lift, so they collide even with 350 mm rods.
Platform top: 104 at rest, 350 at full lift. Deck underside: 360.

## Bought parts whose holes are not confirmed
Use slots or an adapter, and measure the real part before printing that piece.
- Bearing blocks (the rod kit may ship LM8UU in aluminium blocks, not bare bearings)
- 6 in lazy-susan bearing hole positions
- 1 kg load cell length, hole size and spacing
- PN532 board holes (board is 42.7 x 40.4 mm)
- MG90S ear hole spacing (27.5 to 28 mm)
- HX711, buck converter and ESP32-C3 board sizes
