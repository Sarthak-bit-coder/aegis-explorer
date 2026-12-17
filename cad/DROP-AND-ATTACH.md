# Emergency drop (simulated) and attach / detach

**Status: design on paper. Nothing is built, tested or flown. Every number is an estimate or a hand calculation.** The CAD has not been rebuilt since these ideas were added (Windows blocks the CAD library), so no geometry in this note is checked. The drop is a **simulation** only: dummy kits, never real medicine, never over people.

## 1. The emergency drop

**What falls.** Only the payload pouch (with its kit) falls. The module stays on the drone. The pouch carries a small parachute and a foam pad.

**What releases it.** The existing latch arm on the module's servo. The pouch hangs from a webbing loop that the arm threads. When the servo turns the arm clear, the loop slides off and the pouch falls. The servo only moves inside the one-time, person-approved window that the firmware already checks. Nothing in this note changes that rule.

**New parts on the pouch (all soft, no new printed part)**

| Part | Estimated mass | Why |
|---|---|---|
| Canopy, ripstop nylon, 0.5 m across (area 0.196 m²) | 7 g | Slows the pouch |
| Eight lines, braided nylon, about 0.6 m each, and a 0.5 m lanyard | 3 g | Join canopy to pouch; the lanyard holds the canopy to the module until the pouch has dropped 0.5 m |
| EVA foam pad, 10 mm, about 92 x 58 mm, under the pouch | 5 g | Takes the landing |
| Thread, hook-and-loop scrap for the pack flap | 1 g | Closes the pack |
| **Total** | **16 g (estimate)** | Counted in the module mass: 120 g becomes 136 g |

**How the parachute is packed and opens.**
1. The canopy is folded flat in thirds, then rolled, and the lines are laid in S folds on top of it. It sits in a small sewn pocket on the top face of the pouch, closed by a strip of hook-and-loop.
2. The lanyard goes from the canopy's apex to a weak link: two turns of sewing thread around an M3 screw head on the pouch frame. The thread breaks at about 10 to 15 N (estimate).
3. When the latch lets go, the pouch falls 0.5 m (speed about 3.1 m/s) and the lanyard goes taut. The pull opens the flap and draws the canopy out. The pouch's momentum then snaps the thread, and the canopy is free to fill.
4. Opening takes about 1.5 to 2.5 m of fall (estimate). From a 10 m test height that leaves about 6 m under the canopy.

**Space is not checked.** The gap above the pouch is about 14 mm tall, but the latch arm sweeps through part of it. I think a flat pack of about 6 mm fits at the far end from the servo. The 10 mm foam pad hangs below the pouch and must fit the cup depth and the lift platform notches. Both need a CAD check when the library runs. If the pack or pad does not fit, the fix is a thinner pad or a wider pouch frame.

**Descent speed and landing (hand calculation, estimates).** Drag law: speed = square root of (2 x mass x 9.81 / (1.2 x 0.75 x 0.196)), with an assumed drag coefficient of 0.75. Falling mass is pouch 10 g plus foam, canopy and lanyard 15 g plus the kit.

| Kit | Kit g | Falling mass | Speed | Energy at landing | Average slowing on 6 mm of foam crush |
|---|---|---|---|---|---|
| Naloxone, light | 6 | 31 g | 1.9 m/s | 0.05 J | about 30 g |
| Naloxone, standard | 42 | 67 g | 2.7 m/s | 0.25 J | about 63 g |
| Bleed, standard | 77 | 102 g | 3.4 m/s | 0.58 J | about 97 g |
| Radio or phone, standard | 100 | 125 g | 3.7 m/s | 0.87 J | about 115 g |
| Float, standard (large drones only) | 222 | 247 g | 5.2 m/s | 3.3 J | about 230 g |

The peak force is about twice the average. For the bleed kit the foam sees about 18 kPa on average, which is under what closed-cell EVA foam usually tolerates (about 50 kPa, an assumed figure).

**Damage that is possible.** A nasal spray could discharge or crack. A radio board or phone could break. A bleed kit is the most tolerant. The float kit at 5.2 m/s is the hardest landing and is not meant for this module. Wind pushes the pouch sideways: in a 3 m/s wind it drifts about 10 m from a 10 m drop. A canopy that fails to open means a free fall: a 100 g pouch at 10 m lands at about 14 m/s, hard enough to break electronics and to hurt a person. That is why the drop is never over people.

**Simulated test plan (none done).**
1. Bench: run the latch and servo with the pouch on a stand, 20 releases, no fall. Check the loop always slides off and the switch reports "pouch gone".
2. Pack test: pack and open the canopy 10 times by hand pull. Check the flap opens at about 2 N or less and the thread breaks.
3. Drop from 2 m, then 5 m, by hand or from a ladder, with a dummy kit of the right mass (sand in a bag, never medicine). Film each. Record speed, whether the canopy opened, and the damage.
4. 10 m: only from a drone by a pilot who has agreed, over a cleared field, wind below 3 m/s, nobody within 30 m, and a person watching with a stop command. Label every record "simulated".
5. Stop and rethink if the canopy fails to open in more than 1 drop in 10 at 5 m.

## 2. Attach and detach (design intent)

The latch core and the universal saddle stay as they are. This describes the intended order; the lift, the release finger and the NFC check are drawn in the CAD but not tested.

**Detach (drone to dock)**
1. A person approves the swap on the dock. The window is one-time and short.
2. The dock reads the module's signed NFC tag (NTAG 424 DNA) and checks it against the approval. A failed read stops everything.
3. The lift platform rises into the two locating notches on the module frame. The load cell reads the module's weight. If it is outside the expected weight for the kit, stop.
4. The dock's release finger (a servo) pushes the latch slide against its spring. The module's two studs come free.
5. The lift lowers the module into its cup on the carousel. The "pouch seated" switch reports whether a pouch is present.
6. The spring pogo pins in the cup touch the two brass charge screws in the module floor. The charger board starts charging, and a person watches.

**Reattach (dock to drone)**
1. The carousel brings the module to the lift. A person approves. The NFC tag is read again.
2. The lift raises the module to the saddle and the studs enter the latch core. The release finger lets go and the spring closes the slide on the studs.
3. The lift lowers a little. The load cell reads the module hanging free on the latch. If the weight does not transfer, the dock treats the module as unseated.

**After a drop.** The module returns on the drone with no pouch. The dock detects "pouch gone" and cannot fill the pouch by itself: the CAD has no pouch magazine. **A person must put a freshly packed pouch (new canopy, new foam pad, new thread) into the frame, and the arm closes through its loop.** If you want the dock to do this automatically, that is a new mechanism and is not in this design.

## 3. Failure cases

| Case | What the module and dock do |
|---|---|
| Latch arm jams | The "pouch gone" switch shows no release. The module reports a fault and does not retry. Time out after 3 s. |
| Canopy does not open | The kit falls at full speed. The pack test and the 5 m stop rule are there for this. No drop is allowed over people. |
| Lines tangle | Same as above. Packing by flaking the lines in S folds and checking before every drop is the only defence. |
| Thread weak link does not break | The canopy cannot fill. Use a thinner thread and re-test. |
| Module not fully seated on the latch | The load cell reads the wrong weight, the dock refuses to lower the lift and shows the fault LED. |
| NFC read fails or does not match | No release. The person is told. |
| Charge contacts miss | The module does not charge. The USB-C port is the second route. |
| Lift fails mid-way | The limit switches stop it. A person clears it by hand with the dock's power off. |

## 4. Weight

The added parts raise the module from 120 g to about **136 g** (estimate). Drone limits are published figures. With the firmware's 20 % reserve rule (0.8 x limit minus mount), the module alone needs:

| Drone | Left after mount and empty module, 20 % reserve | Carries a module with the reserve? |
|---|---|---|
| Skydio X10 | 67 g | Yes. The 20 % reserve now allows only up to the full naloxone kit, no longer the bleed kit |
| Autel EVO Max 4T | 50 g | Yes, up to the full naloxone kit |
| DJI Matrice 30T | -14 g | **No**, it was +2 g before. Without the reserve it takes up to the full naloxone kit, using its whole limit |
| DJI Matrice 4TD | over by 4 g even empty | No (already not supported) |
| Matrice 4T, Mavic 3T, ANAFI USA | over | No |
| M210 V2, M300, M350, M400, Freefly Astro and Astro Max, IF800, Commander 3XL, Holybro X500 V2 | thousands of grams | Yes, every kit |

I have **not** changed the drone list. The firmware's module mass (the `mod` figure in the website data) is 120 g and now needs updating to 136 g by whoever owns it.

## 5. What could not be done

- The CAD, STEP, STL and glb files were not rebuilt. There is no new printed part, so no CAD change was made. The pouch pocket and foam pad are soft parts that the CAD does not draw.
- The fit of the pack, the pad and the latch arm sweep is unchecked.
- All mass figures are estimates; none were weighed.
