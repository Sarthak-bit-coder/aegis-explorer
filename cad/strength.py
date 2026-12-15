"""STRENGTH.md: load, rating and safety margin for every part that carries something. Hand calculations on the CAD's sizes.
Nothing here has been tested. python strength.py"""
import json
from math import pi, hypot

P = {r['id']: r['slice']['grams'] for r in json.load(open('out/print.json'))}
G = 9.81 / 1000                                     # newtons per gram
W = json.load(open('out/masses.json')); MOD, MOUNT, PAY = W['mod'], W['mount']['x10'], 222                     # DRONE-FIT.md: module, X10 mount, heaviest payload (full float)
HANG = (MOD + PAY) * G                              # what hangs under the drone, N
FLY = 3 * HANG                                      # 3 g for a hard manoeuvre or landing (assumed)

# allowable stresses and forces
PETG, CF = 45, 600                                  # MPa, typical in-plane printed PETG and pultruded carbon tube (not measured)
INSERT = 300                                        # N pull-out, M3 brass insert in PETG, deliberately low
SPRING, MU = 3.0, .3                                # latch spring N (order list), plastic on plastic friction

# snap-in: two 45 degree cones drive one slide against the spring
SNAP = SPRING * (1 + MU) / (1 - MU)
# lift
MOVING = P['carriage'] + P['platform'] + P['nut-bracket'] + 4 * 25 + 35 + 40 + MOD + PAY    # g: printed, 4 blocks, cell, screws, loaded module
LIFT_N = MOVING * G + SNAP
NEED = LIFT_N * .008 / (2 * pi * .35)               # Nm on an 8 mm lead screw, 35 % efficient
HAVE = .40 / 1.7 * 1.0                              # Nm at 1 A from 40 Ncm at 1.7 A
PUSH = HAVE * 2 * pi * .35 / .008 / G               # g the motor can push into a jam
CELL = P['platform'] + MOD + PAY + SNAP / G         # g on the load cell while latching
# carriage moment on the bearings: load 110 mm in front of the rods, block centres 30 mm apart, two rods
BEAR = ((MOD + PAY + P['platform']) * G + SNAP) * 110 / 30 / 2
# module lid: each corner screw at (58, 28), studs at (30, 0); the 1.4 mm strip left beside the windows is 14 mm wide, 28 long
F, L_, b, h = FLY / 4, 28, 14, 1.4
LID = F * L_ / (b * h * h / 6)                      # MPa, worst case cantilever
LID_D = F / 3 * L_ ** 3 / (3 * 1900 * b * h ** 3 / 12)    # mm at 1 g
# mount legs, docked: the drone's weight stands on them (not used in flight)
def legs(drone_g):
    v = 2 * (drone_g + MOUNT) * G / 4               # N per foot, 2 g set-down
    arm = v * (104 - 14.5) / 134                    # MPa, arm root, two 1.8 mm walls with windows
    tube = v * hypot(52, 56) / (pi * (6 ** 4 - 4 ** 4) / (32 * 6))
    return v, arm, tube
# release: finger arm about 29 mm, servo 1.8 kgf.cm
def servo(n): return .18 / (n * .029)
REL, REL_HANG = servo(SPRING + 1), servo(SPRING + 1 + MU * (MOD + PAY) * G)
pay_x10 = 385 - MOUNT - MOD

PUSH2 = .43 / 1.5 * 2 * pi * .35 / .008 / G          # same, with the other published motor rating (43 Ncm at 1.5 A)
ARM = ((MOD + PAY) * G + SNAP) * (99 - 0) / (36 * 12 ** 2 / 6)        # carriage arm 36 x 12 mm, load at x = 0, root at x = 99
CUP = (MOD + PAY) * G * (137 - 98) / (100 * 6 ** 2 / 6)               # disc past the hub edge, 100 mm strip, 6 thick
ROD = BEAR * 300 ** 3 / (192 * 200000 * pi * 8 ** 4 / 64)             # mm, fixed ends, load at mid span (upper bound)
TONGUE = 1.3 * PUSH2 * G * (34 + 7.5) / (16 * 12 ** 2 / 6)           # tongue 16 x 12 mm, stop 41.5 mm out, 1.3 for the filleted root (assumed)
SCREWS4 = 3 * (MOD + PAY + MOUNT) * G / 4                             # saddle screws carry the whole mount too
def r(part, load, rating, margin, basis): return f'| {part} | {load} | {rating} | {margin} | {basis} |'
x = lambda v: f'{v:.1f} x' if v < 20 else 'over 20 x'
HEAD = '| Part | Load | Rating | Margin | Basis |\n|---|---|---|---|---|'
v1, a1, t1 = legs(2500); v2, a2, t2 = legs(9000)
o = [f"""# Can each part take its load?

**Nothing has been printed, loaded or tested.** Margin means rating divided by load. Under 2 is weak.

Basis: **calc** is a hand calculation from the CAD sizes. **datasheet** is a published part rating that was looked up (from a reseller page or a copy of the sheet, not checked against the maker). **assumed** is a typical figure that was not looked up.

Design cases: module {MOD} g plus the heaviest payload {PAY} g hangs under the drone ({HANG:.1f} N), taken at 3 g in flight ({FLY:.1f} N). Latching pushes up with about {SNAP:.1f} N.

## Weak or borderline

| # | What | Why | Cheapest fix |
|---|---|---|---|
| 1 | **5 kg load cell** | {CELL:.0f} g on it while latching the heaviest module ({x(5000 / CELL)}), of which {SNAP / G:.0f} g is the latch snapping in. A jam or a mis-set top switch lets the motor push {PUSH / 1000:.1f} to {PUSH2 / 1000:.1f} kg | $0: the CAD now has an overload stop, an M3 screw under the free end. **Set it to touch at 3 kg** (BUILD-GUIDE step 4, by feel: the firmware has no live weight readout to confirm it). Set wrong, or crept down, it does not protect. It must stay well above the latching load, or it carries weight while weighing and the scale reads light |
| 2 | **Empty mount on the bench** | Latching needs {SNAP:.1f} N ({SNAP / G:.0f} g) pushing down on the mount. The empty mount weighs {MOUNT} g, so the lift carries it up instead of latching | $0: hold it down or put about 1 kg on it. A parked drone is heavy enough |
| 3 | **Release servo** | {x(REL)} with the lift holding the module, {x(REL_HANG)} if the module's weight is on the slide | $0: use the softest latch spring (about 2 N) and keep the lift under the module while releasing |
| 4 | **Module battery and booster** | A stalled pouch servo draws about 0.7 A at 5 V, about 1.2 A from the cell (3 C on 400 mAh). The ESP32 may reset | $0: solder the 470 uF capacitor across this servo, and never leave it pushing against a stop |
| 5 | **Module lid** | {LID:.0f} MPa at 3 g ({x(PETG / LID)} on the worst-case reading), bows about {LID_D:.1f} mm at rest | Watch it in the 1 kg pull test. If it bows or cracks, print a 2.2 mm lid (about 6 g more) |
| 6 | **Drone payload** | X10: {MOUNT} g mount plus {MOD} g module leaves {pay_x10} g of 385 g, or {int(385 * .8) - MOUNT - MOD} g keeping 20 % back. Matrice 4TD: {240 - W['mount']['m4td'] - MOD} g. Matrice 4T: {200 - W['mount']['m4td'] - MOD} g | Carry only light payloads. A negative figure means that drone cannot carry even an empty module |

| 7 | **Heavy drone standing on the mount** | {v2:.0f} N per foot under a 9 kg drone gives {a2:.0f} MPa at the arm root ({x(PETG / a2)}). Not the X10, which is fine | $0: do not stand anything over about 5 kg on this mount |

## Printed parts, screws and legs
""", HEAD,
 r('Module lid, studs to corner screws', f'{F:.1f} N per corner at 3 g', f'{PETG} MPa (assumed)', x(PETG / LID), 'calc, rating assumed'),
 r('M5 latch studs, 2, aluminium', f'{FLY / 2:.1f} N each', 'about 3,000 N', 'over 20 x', 'assumed'),
 r('Latch slide under each stud head', f'{FLY / 2 / 6:.2f} MPa bearing', f'{PETG} MPa', 'over 20 x', 'calc'),
 r('Latch core floor and saddle screws, 4 x M3 inserts', f'{SCREWS4:.1f} N each at 3 g', f'{INSERT} N pull-out', 'over 20 x', 'calc, rating assumed'),
 r('Module screws, 8 x M3 inserts', f'{FLY / 4:.1f} N each', f'{INSERT} N pull-out', 'over 20 x', 'calc, rating assumed'),
 r('Pouch frame lugs and latch arm (lugs carry the loop)', f'{PAY * G * 3:.1f} N at 3 g', 'not worked out; two printed lugs 8 mm apart', 'over 10 x', 'assumed'),
 r('Two hook-and-loop straps, mount to drone', f'{(MOD + PAY + MOUNT) * G * 3:.0f} N at 3 g', 'not rated here; peels under vibration', 'unknown', 'assumed: only a shake and pull test can answer'),
 r('Mount arm root, docked, 2.5 kg drone (X10)', f'{v1:.0f} N per foot, {a1:.0f} MPa', f'{PETG} MPa', x(PETG / a1), 'calc, rating assumed'),
 r('Carbon legs, docked, 2.5 kg drone', f'{t1:.0f} MPa bending', f'{CF} MPa', x(CF / t1), 'calc, rating assumed'),
 r('Mount arm root, docked, 9 kg drone (M350 class)', f'{v2:.0f} N per foot, {a2:.0f} MPa', f'{PETG} MPa', x(PETG / a2), 'calc: **do not stand a heavy drone on this mount**'),
 r('Lift carriage arm', f'{ARM:.1f} MPa', f'{PETG} MPa', x(PETG / ARM), 'calc, rating assumed'),
 r('Carousel disc and cups (PLA)', f'{(MOD + PAY) * G:.1f} N per cup, {CUP:.1f} MPa', 'about 50 MPa', x(50 / CUP), 'calc, rating assumed. PLA softens near 55 C: keep out of a hot car'),
 r('Deck, posts, brackets, wood screws', 'under 40 N in all', 'hundreds of N per screw', 'over 10 x', 'assumed'),
 '\n## Lift, rods and carousel\n', HEAD,
 r('Lift motor, 17HS4401 at 1 A', f'{NEED:.3f} Nm ({LIFT_N:.0f} N lift)', f'{HAVE:.2f} Nm (40 Ncm at 1.7 A)', x(HAVE / NEED), 'calc; motor rating datasheet, scaled to 1 A'),
 r('Lead screw holds with power off', 'no brake; firmware keeps the driver on', 'may creep if unpowered', '-', 'assumed'),
 r('Motor bracket (PETG) under a powered motor', 'motor held on all the time', 'PETG softens near 75 C', 'unknown', 'assumed: feel the bracket after 10 minutes powered'),
 r('Load cell while latching', f'{CELL:.0f} g', '5,000 g rated', x(5000 / CELL), 'calc; rating from a store listing'),
 r('Load cell in a jam, stop set at 3 kg', '3,000 g at contact, then cell and tongue share: about 6,000 g worst', 'about 7,500 g breaking (Electrokit\'s figure for a similar 5 kg cell)', f'{7500 / 6000:.1f} x', 'estimated stiffness and rating; holds only if the stop is set'),
 r('Stop tongue in a jam', f'{PUSH2 * G:.0f} N, {TONGUE:.0f} MPa across the print layers', '25 MPa between layers', x(25 / TONGUE), 'calc, rating assumed'),
 r('Bearing blocks, LM8UU', f'{BEAR:.0f} N each', 'about 400 N static', x(400 / BEAR), 'calc, rating assumed. Ball bearings only: plain bushings would bind'),
 r('8 mm rods, clamped both ends', f'{BEAR:.0f} N side load', f'bends {ROD:.2f} mm', 'over 10 x', 'calc'),
 r('Turntable, 6 in', 'about 1.5 kg', '400 lb (180 kg)', 'over 20 x', 'datasheet (store listing)'),
 '\n## Servos, power and drone\n', HEAD,
 r('Release servo, MG90S, lift holding the module', f'{(SPRING + 1) * .029:.2f} Nm', '0.18 Nm at 4.8 V', x(REL), 'calc; servo datasheet'),
 r('Release servo, module hanging on the slide', f'{(SPRING + 1 + MU * HANG) * .029:.2f} Nm', '0.18 Nm', x(REL_HANG), 'calc; servo datasheet'),
 r('Pouch latch servo', f'friction only, about {MU * PAY * G * 3 * .015:.2f} Nm at 3 g', '0.18 Nm', x(.18 / (MU * PAY * G * 3 * .015)), 'calc; servo datasheet'),
 r('12 V 5 A adapter', 'about 1.5 A (motor 0.5, buck 0.8, spare)', '5 A', '3 x', 'assumed currents'),
 r('12 V to 5 V buck', 'about 1.5 A (ESP32, servo stall 0.7, reader, lights)', '10 A', '6 x', 'servo datasheet, rest assumed'),
 r('TMC2209 driver', '1 A', '2 A rms', '2 x', 'assumed'),
 r('Module LiPo 400 mAh, servo stalled', 'about 1.2 A', 'discharge rating not found; 1 to 2 A typical', 'about 1 x', 'assumed'),
 r('Skydio X10, mount + module + heaviest payload', f'{MOUNT + MOD + PAY} g', '385 g', f'{385 / (MOUNT + MOD + PAY):.1f} x, **over**', 'datasheet (maker page)'),
 r('Skydio X10, mount + module + naloxone kit (42 g)', f'{MOUNT + MOD + 42} g', '385 g', f'{385 / (MOUNT + MOD + 42):.1f} x', 'datasheet; weights are estimates'),
 f"""
## Notes for the firmware owner

These were read from `origin/master`, not from this branch, whose firmware is older. The firmware limits are module plus payload on the scale: X10 271 g and 4TD 122 g. The CAD now allows {385 - MOUNT} g and {240 - W['mount']['m4td']} g, so the firmware figures are on the safe side and were not changed. At 122 g a 4TD swap allows {122 - MOD} g of payload. Two things are not in the firmware: a stop when the load cell passes a limit during a lift, and a lower motor current (set on the driver).

## Where the looked-up ratings came from

- MG90S, 1.8 kgf·cm at 4.8 V, 700 mA stall: <https://cdn.shopify.com/s/files/1/1509/1638/files/MG90S_Micro_Servo_Datenblatt_AZ-Delivery_Vertriebs_GmbH.pdf>
- 17HS4401, 40 to 43 Ncm at 1.5 to 1.7 A: <https://datasheetspdf.com/datasheet/17HS4401S.html>
- Skydio X10, 385 g: <https://www.skydio.com/products/attachments>"""]
open('STRENGTH.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n')
assert 271 <= 385 - MOUNT and 122 <= 240 - W['mount']['m4td'], 'a firmware mass limit is now over what the drone can lift'
assert SNAP > MOUNT * G, 'the empty mount would now latch without being held: update weak item 2'
print(f'snap {SNAP:.1f} N, cell {CELL:.0f} g, push {PUSH:.0f} g, lid {LID:.0f} MPa {LID_D:.2f} mm, legs {a1:.0f}/{t1:.0f}, bear {BEAR:.0f} N, motor {HAVE/NEED:.1f}x, release {REL:.1f}/{REL_HANG:.1f}')
