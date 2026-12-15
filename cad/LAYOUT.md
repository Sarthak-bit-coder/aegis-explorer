# CAD layout decisions

Working notes for the engineering CAD (STEP). Nothing here is printed or tested. Heights are mm above the top of the plywood base.

## Lift, reworked for the 300 mm parts on the buy list
| Item | Old design | New design |
|---|---|---|
| Guide rods | 350 mm (not on the buy list) | 300 mm, spanning 10 to 310 |
| Bearing blocks against the platform top | 6 above to 30 below | 134 below to 74 below |
| Bearing blocks at rest | 74 to 110 | 26 to 86 |
| Bearing blocks at full lift | 320 to 356 | 235 to 295 |
| Lead screw | 350 mm on a coupler | 300 mm built into the motor, 40 to 340, no coupler |
| Lead nut at full lift | 323.5 | 262 to 277 |

Why: the old top rod clamp sat at 338 to 358 and the old bearing block reached 356 at full lift, so they collided even with 350 mm rods. The new top clamp starts at 298, 3 above the bearing blocks at full lift.
Platform top: 160 at rest, 369 at full lift (209 of travel). Deck: 360 underside, 366 top.

## Bought parts whose holes are not confirmed
Use slots or an adapter, and measure the real part before printing that piece.
- Bearing blocks (the rod kit may ship LM8UU in aluminium blocks, not bare bearings)
- 6 in lazy-susan bearing hole positions
- 1 kg load cell length, hole size and spacing
- PN532 board holes (board is 42.7 x 40.4 mm)
- MG90S ear hole spacing (27.5 to 28 mm)
- HX711, buck converter and ESP32-C3 board sizes
