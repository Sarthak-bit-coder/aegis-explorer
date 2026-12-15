"""CAROUSEL.md: torque, move time and 12 V current for the motorised carousel. Plain Python. python carousel.py
Every figure is an estimate or a slicer gram from before the lightening; nothing has been built or measured."""
import json, math
P = {r['id']: r for r in json.load(open('out/print.json'))}; MS = json.load(open('out/masses.json'))
g = lambda k, n=1: P[k]['slice']['grams'] * n / 1000
disc, hub, cups = g('disc'), g('hub'), g('cup0', 5); bearing = .120            # top half of the lazy-susan: estimate
mods = 3 * (MS['mod'] + 100) / 1000                                              # three modules, each with the heaviest standard kit (100 g)
r_cup, r_disc, r_hub, r_brg = .137, .12, .07, .06                                # radius of each lump from the axis, m
I = (mods + cups) * r_cup ** 2 + disc * r_disc ** 2 + hub * r_hub ** 2 + bearing * r_brg ** 2
M = disc + hub + cups + bearing + mods
STEPS = 3200                                                                      # 200 steps x 16 microsteps, one to one with the disc
step_rad = 2 * math.pi / STEPS
V0, VMAX, ACC = .7, 2.1, 6.0                                                      # rad/s, rad/s, rad/s2: as in firmware-carousel.patch
us = lambda e: int(step_rad / min(VMAX, math.sqrt(V0 * V0 + 2 * ACC * e * step_rad)) * 500000)   # half a step period, us
def move_time(n): return sum(2 * us(min(i, n - i)) for i in range(n)) / 1e6
a_peak = ACC                                                                      # constant-acceleration ramp
T_acc = I * a_peak
T_fric = .01 * M * 9.81 * .07                                                     # ball bearing, 1 % friction at 70 mm
T_have = .40 * 1.2 / 1.7                                                          # 17HS4401 holds 0.40 N m at 1.7 A; scaled to the 1.2 A we set (no saturation)
need = T_acc + T_fric
t72, t288, tseek = move_time(640), move_time(2560), 3378 * 2 * us(0) / 1e6
# 12 V supply: motor input power is about 2 x I^2 x R per motor in the coils (R = 1.5 ohm); the 5 V rail comes from the 10 A buck
def p_motor(i): return 2 * i * i * 1.5
lift, car = p_motor(1.2), p_motor(1.0)
five = (.30 + .70 + .15 + .05) * 5 / .85                                          # ESP32 on Wi-Fi, servo stall, PN532, HX711: W at the 12 V side
amps = (lift + car + five) / 12
md = f"""# Motorised carousel (UNVERIFIED)

**Nothing here is built or measured, and the CAD checks are blocked by Windows, so the new parts have never been clash-checked.** Figures are labelled estimate. The disc masses are slicer grams from before the lightening.

## What changed

- **Drive: direct.** A NEMA 17 stepper (40 mm body, 5 mm D shaft) bolts under the carousel stand and its shaft goes into the hub. No belt or gears: they would add parts and play, and the torque is enough (below). The CAD already had the motor and its four M3 x 10 screws; it now has a flat on the shaft and a set screw in the hub that bears on it. The old set-screw hole sat above the end of the shaft and would have missed it.
- **Mount:** the stand's top plate (6 mm) carries the motor on four M3 x 10 screws. A NEMA 17 takes at most 4.5 mm of thread, so 10 mm is the longest that fits: check it on the real motor before tightening.
- **Home switch:** one bump on the disc rim presses a lever switch on a printed post (`home-post`) once a turn, with cup 0 over the lift. It uses one of the spare switches from the 10 pack. The bump sits at 234 degrees on the disc, between two index notches, and the post is well inside the base edge.
- **Position:** the ESP32 homes, then counts steps: 640 steps for one cup (72 degrees), 2,560 for the fifth. It homes again whenever the driver has let go, so lost steps cannot build up.
- **Detent:** the spring index plunger is not needed. Leave the spring out: with a spring the motor may have to push the pin out of its notch (the force at the rim is unknown). The pin and knob still work as a transport lock when the motor is off. No solenoid or servo pin.
- **Firmware:** `firmware-carousel.patch` is made against `origin/master`'s `firmware/src/main.cpp`. It adds GPIO16 (carousel driver enable) and GPIO17 (home switch), `carMove` (ramped), `carHome` and the idle release. `Dock::run` already calls `carouselTo(cup * 72)`, which is the move-to-cup. Apply with `git apply cad/firmware-carousel.patch` on a branch of master, and set `AEGIS_CAROUSEL_BY_HAND 0`. **It has not been compiled or run.** Also set the motor direction (swap one coil pair if the cups count the wrong way) and `AEGIS_HOME_OFFSET_STEPS` on the bench.

## Torque for a full load (estimate)

| Lump | Mass kg | Radius m |
|---|---|---|
| 3 modules, each 116 g plus a 100 g kit | {mods:.3f} | {r_cup} |
| 5 cups (slicer) | {cups:.3f} | {r_cup} |
| Disc (slicer) | {disc:.3f} | {r_disc} (radius of gyration) |
| Hub (slicer) | {hub:.3f} | {r_hub} |
| Turning half of the bearing (estimate) | {bearing:.3f} | {r_brg} |
| **Total** | **{M:.2f}** | inertia {I:.4f} kg m2 |

- Move: 72 degrees takes **{t72:.2f} s** and the whole 288 degrees {t288:.2f} s, with a constant 6 rad/s2 ramp each end from 6.7 to 20 rpm. A homing turn takes about {tseek:.0f} s at 6.7 rpm.
- Acceleration: {a_peak:.0f} rad/s2. A first draft used a linear ramp of step times, which peaks near 23 rad/s2 and would have needed 0.45 N m: more than the motor has, so it was replaced. Torque to accelerate: {T_acc:.2f} N m. Bearing friction: {T_fric:.3f} N m.
- Available at 1.2 A on the driver: about {T_have:.2f} N m (17HS4401 holds 0.40 N m at its rated 1.7 A). **Margin {T_have / need:.1f} times.** At 20 rpm the pull-out torque is lower than the holding figure, so treat the margin as thinner than this. Weigh the real modules: heavier kits raise the inertia.
- The disc turns about a vertical axis on a level table, so the modules put no gravity torque on the motor. A tilted table does.

## 12 V supply current (estimate)

| Load | Watts at 12 V | Basis |
|---|---|---|
| Lift motor, 1.2 A in both coils | {lift:.1f} | 2 x I2R, R = 1.5 ohm |
| Carousel motor, 1.0 A in both coils | {car:.1f} | same |
| 5 V rail through the buck | {five:.1f} | ESP32 on Wi-Fi 0.3 A, servo stall 0.7 A, PN532 0.15 A, HX711 0.05 A at 5 V, buck 85 % |
| **Total** | **{lift + car + five:.1f}** | **about {amps:.1f} A at 12 V** |

The 12 V 5 A adapter (60 W) is still enough: the worst case is about {amps:.1f} A, so {5 / amps:.1f} times margin. The chopper draws less than I2R at idle, so this is an upper estimate. The firmware does not move both motors at once (moves are blocking), so the real peak is lower. Check the adapter's real rating (UL, 12 V, 5 A) and feel the TMC2209 heat sinks after a swap.

## Parts added

- NEMA 17 stepper, 40 mm, 1.7 A, 5 mm D shaft, with cable: about $12 (seen $10 to $12 on Dec 14, no page checked).
- A second TMC2209 driver: about $7.
- Nothing else is bought: the hub screw is an M3 x 8 from the kit, the insert comes from the bag, the home switch is a spare from the 10 pack, the second 100 uF 35 V capacitor is in the assortment, the signal wires come from the Ethernet cable, the motor cable comes with the motor.
- 3D prints: one more PETG part (`home-post`, about 10 g) and one more brass insert and M3 x 8 screw. Not yet in `out/print.json`.
- Wiring: driver 2 STEP GPIO27, DIR GPIO14, EN GPIO16; home switch GPIO17 to ground; a 100 uF 35 V capacitor across driver 2's 12 V pins, close to the board. Never unplug a motor with the power on.

## What is not checked

CAD clashes (hub screw, home post, bump, lever), the set screw's grip on the flat, the motor's thread depth, heat of the motor against the PLA stand (the driver lets go after 60 s idle for that reason), the firmware (not compiled), the spring-less detent, and every figure above.
"""
open('CAROUSEL.md', 'w', encoding='utf-8').write(md)
print(f'M {M:.2f} kg  I {I:.4f}  a {a_peak:.1f}  Tacc {T_acc:.3f}  Tneed {need:.3f}  Thave {T_have:.3f}  margin {T_have / need:.1f}  t72 {t72:.2f}s t288 {t288:.2f}s seek {tseek:.0f}s  W {lift:.1f}+{car:.1f}+{five:.1f}  {amps:.2f} A')
