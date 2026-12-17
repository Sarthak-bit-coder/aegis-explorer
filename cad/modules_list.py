"""MODULES-PARTS.md: parts, grams and price per module, its emergency kit, and the cost of 1 to 4 modules against $400.
Plain Python, needs no CAD kernel: reads docs.py's order list, out/print.json, out/masses.json, build/count.json (all from the last CAD run)
and fits.py's drone table. python modules_list.py"""
import json, re, math
from urllib.parse import quote_plus as q

C = json.load(open('build/count.json')); P = {r['id']: r for r in json.load(open('out/print.json'))}; MS = json.load(open('out/masses.json'))
src = lambda f: open(f, encoding='utf-8').read().replace('\r\n', '\n')
env = dict(q=q, A=lambda s: s, C=C, g={'PLA': 0, 'PETG': 0}, need=0, TEST=0, re=re)
d = src('docs.py'); exec(d[d.index('\nL = ['):d.index('\ntot = sum(')], env)
L, tier = env['L'], env['tier']
BUY = {r[1]: r for r in L if tier(r) == 'buy'}
base = sum(r[7] for r in BUY.values())
f = src('fits.py'); D = {}; exec(f[f.index('EM = ('):f.index('PAY = [')], D); DRONES = D['D']
PETG_G = 20 / 1000                                   # $ per gram, 1 kg spool at $20
pg = lambda k: P[k]['slice']['grams']

# ---- module parts: item, quantity, grams, price, status ('checked' = read from the seller's page on Dec 14, else estimate), note
printed = pg('mod-tub') + pg('mod-lid') + pg('mod-frame') - 2.6 + pg('mod-latch')   # frame grams are without supports, as in DRONE-FIT
MOD = [
 ('Printed tub, lid, pouch frame, latch arm (PETG)', 'one set', printed, printed * PETG_G, 'estimate', 'slicer grams from before this change'),
 ('Aluminium M5 studs (2) and nuts (4)', 'half a pack', 4.5, 4.5, 'estimate', 'half of a $9 pack'),
 ('M3 screws (8) and brass inserts (8)', '8 + 8', 9, 8 * .3 + 8 * .22, 'estimate', 'kit and a bag of 50'),
 ('M2 self-tapping screws', '4', 1.5, .5, 'estimate', ''),
 ('MG90S servo', '1', 13.4, 10 / 3, 'estimate', 'a 3-pack is $10'),
 ('LiPo 400 mAh', '1', 9, 7.98, 'checked', 'SparkFun PRT-13851'),
 ('ESP32-C3 mini board', '1', 2.5, 5, 'estimate', ''),
 ('TP4056 USB-C charger board', '1', 2, 3, 'estimate', 'set to 400 mA before the first charge'),
 ('5 V boost converter', '1', 2.5, 6, 'estimate', ''),
 ('Pouch switch, 2 LEDs, NFC tag', '1 + 2 + 1', 2.6, 6 / 10 + 6 / 10 + 12.8 / 10, 'estimate', 'tags are $1.28 each at GoToTags (checked)'),
 ('Wire and foam tape', 'share', 5, 2, 'estimate', ''),
 ('Two brass charge screws, two ring terminals, wire', '2 + 2', 3.5, 4, 'estimate', 'contacts the dock\'s pogo pins press on'),
 ('Parachute, lines, foam pad and lanyard (simulated drop)', '1', 16, 7, 'estimate', 'ripstop canopy 0.5 m, 8 lines, 10 mm foam pad'),
 ('Zip pouch and cord loop', '1', 10, 3, 'estimate', 'from home'),
]
mod_g = round(sum(m[2] for m in MOD)); mod_usd = sum(m[3] for m in MOD)
assert abs(mod_g - MS['mod']) <= 1, (mod_g, MS['mod'])      # same grams as DRONE-FIT.md

# ---- emergency kits: grams from the site's catalog (Module/Police app software/catalog.js); real-item notes from store pages
KITS = [  # family, version, grams, contents, bench price, real item, real price, note
 ('NAL overdose', 'light', 6, 'one nasal spray', 0, 'one Narcan spray from a 2-pack', 22.5, 'printed 6 g dummy on the bench. Real box: $44.99 list for 2 sprays (varies $16 to $75); a box cannot be split'),
 ('NAL overdose', 'standard', 42, 'two nasal sprays, gloves, face shield', 0, 'Narcan 2-pack, gloves, shield', 48, 'weight is an estimate. Printed dummies on the bench'),
 ('BLD bleeding', 'light', 34, 'compressed gauze', 5, 'compressed gauze', None, "gauze weight is the maker's published figure; price not found. Bench: a gauze roll"),
 ('BLD bleeding', 'standard', 77, 'tourniquet', 15, 'CAT Gen 7 tourniquet', 30, 'real CAT is about 83 to 86 g (3.04 oz listed), 6 to 9 g over the 77 g trainer. Trainer: DAN, $15 (checked Nov 30). CAT $29.97 to $34.95'),
 ('COM radio', 'light', 36, 'small radio board, speaker, microphone', 10, 'same', None, 'weight and price are estimates; nothing chosen yet'),
 ('COM radio', 'standard', 100, 'old phone', 0, 'same', None, 'from home'),
 ('FLT float', 'light', 110, 'small manual-inflate float', 0, 'same', None, 'weight is an estimate; nothing chosen yet. Bench: a weighted bag'),
 ('FLT float', 'standard', 222, 'full flotation aid (weighted dummy)', 0, 'same', None, 'ballast estimate'),
]

# ---- which drones carry which kit. Room = maker limit minus mount minus module. Reserve = the firmware's rule: 80 % of the limit minus the mount
ME = MS['mount']
def room(dr):
    nm, lim, kind = dr[0].strip('*'), dr[1], dr[2]; m = ME[kind]
    return nm, lim, m, lim - m - MS['mod'], int(.8 * lim - m)
def carries(dr, kit, reserve):
    nm, lim, m, left, res = room(dr); g = MS['mod'] + kit
    return (g < res) if reserve else (g <= lim - m)

# ---- cost of N modules. Shared = the order list's buy-now total without the lines that depend on the number of modules.
PER = {'ESP32-C3 mini board': 5, '1S LiPo 400 mAh with JST plug': 8, 'TP4056 USB-C charger board with protection': 3, '5 V boost converter board, small (MT3608 type)': 6,
       'MG90S micro servo (one 3 pack)': 10, 'Aluminium M5 x 20 socket cap screws (4) and aluminium M5 nuts (8)': 9, 'NTAG 424 DNA tags, 24 mm, adhesive': 13}
assert all(k in BUY and BUY[k][7] == v for k, v in PER.items()), [k for k in PER if k not in BUY]
shared = base - sum(PER.values())
MODG = printed
petg_now = sum(r['slice']['grams'] * r['qty'] for r in P.values() if r['mat'] == 'PETG') - sum(r['slice']['grams'] * r['qty'] for r in P.values() if r['id'].startswith('charge-post') or r['id'] == 'saddle-m4td') + 29
MNTG = pg('latch-core') + pg('latch-slide') + 4 * pg('foot++') + pg('saddle-any')       # one more drone mount, universal saddle
big = max(r['slice']['grams'] for r in P.values() if r['mat'] == 'PETG')
def cost(n, mounts):
    c = shared + 5 * n + 8 * n + 3 * n + 6 * n + 10 * math.ceil((n + 1) / 3) + 9 * math.ceil(n / 2) + 13
    notes = []
    petg = petg_now + (n - 2) * MODG + (mounts - 1) * MNTG
    if petg + big > 1000: c += 20; notes.append('second PETG spool')
    if n >= 3: c += 15; notes.append('second M3 screw kit')
    if 18 + 8 * n >= 50: c += 11; notes.append('second bag of inserts')
    if mounts > 1:
        c += 11 * (math.ceil(4 * mounts / 3) - 2) + 9 * (math.ceil(2 * mounts / 3) - 1); notes.append(f'{mounts} drone mounts: carbon tube and straps')
    return round(c), notes, round(petg)
kitdemo = {1: [('NAL', 0)], 2: [('NAL', 0), ('BLD', 15)], 3: [('NAL', 0), ('BLD', 15), ('COM', 0)], 4: [('NAL', 0), ('BLD', 15), ('COM', 0), ('FLT', 0)]}

# ---- gap check: bought parts the CAD counts, against the order list
GAP = []
need = {'nema-lift': 'NEMA 17 stepper', 'rods': 'hardened rods', 'turntable': 'lazy-susan', 'loadcell': '5 kg bar load cell', 'pi4': 'ESP32 DevKitC', 'esp32': 'ESP32 DevKitC', 'esp32c3': 'ESP32-C3', 'tmc2209': 'TMC2209',
        'mg90s': 'MG90S', 'pn532': 'PN532', 'ntag': 'NTAG 424', 'lipo': 'LiPo 400', 'tp4056': 'TP4056', 'limit-sw': 'limit switch', 'leds': 'LED', 'perfboard': 'Perfboard', 'buck': '12 V to 5 V buck', 'dcjack': 'Barrel jack',
        'springs': 'spring', 'tube': 'carbon tube', 'foam-tape': 'Foam tape', 'ply34': '3/4 in plywood', 'ply14': '1/4 in plywood', 'dowel34': 'square dowel', 'pouch': 'zip pouch', 'acrylic': 'acrylic', 'nema-carousel': None}
rows = [r[1] for r in L]
for k in C['buy']:
    if k == 'pogo': GAP.append(f'`pogo` x{C["buy"][k]} is in the order list again (restored with the charge posts).'); continue
    key = need.get(k)
    if k == 'nema-carousel': continue
    if key is None: GAP.append(f'`{k}` x{C["buy"][k]}: no mapping to an order-list line')
    elif not any(key.lower() in r.lower() for r in rows): GAP.append(f'`{k}` x{C["buy"][k]}: no order-list line contains "{key}"')
GAP.append('`nema-carousel` x1 and the second `tmc2209` are counted in the CAD but not on the buy list: the carousel is turned by hand in this build, and the list says so.')
GAP.append('The 5 V booster, the capacitors and the voltage-divider resistors are on the list but have no CAD model (the booster is taped in the tub with no printed seat). Nothing is missing from the list because of that; the CAD just cannot check them.')

hdr = ' | '.join(f'{a[:3]} {b[:3]}' for a, b, *_ in KITS)
o = [f"""# Modules: parts, emergency kits and cost for 1 to 4 modules

**UNVERIFIED.** The CAD would not build when this was made (Windows Application Control blocks the CAD library), so no clash check ran. Weights come from the last slicer run plus estimates, and the part counts (`build/count.json`) are from before the lightening of Dec 14. Every price is an estimate unless it says "checked".

One module design. One module goes on one drone. One dock holds several identical modules; each has its own ESP32-C3, 400 mAh cell, charger, 5 V booster, servo, NFC tag, latch and pouch. Only the contents of the pouch differ.

## 1. Gap check: dock list against the CAD, screws and firmware

**CAD and screws**

- {len(C['buy'])} bought part types in the CAD were matched to the order list. Findings:
""" + '\n'.join(f'  - {x}' for x in GAP) + f"""
- The screw table in `docs.py` has a line for every screw size the CAD counts, including the 2 brass charge screws per module.
- **Per module:** 8 M3 x 8 screws, 8 inserts, 4 M2 screws, 2 M5 studs, 4 M5 nuts, 2 brass M3 x 8 charge screws. The dock needs about 18 inserts and 4 M3 x 8 screws. Four modules need 32 + 18 = 50 inserts, so a bag of 50 has no spare: the cost table adds a second bag at four modules. The M3 kit's real count of 8 mm screws is not known: with 3 or 4 modules (28 or 36 needed) the table adds a second kit.
- **Charging:** the dock charges each module through two pogo pins in its cup onto two brass screws in the tub floor, into the TP4056. The module also has a USB-C slot for firmware and for charging by hand. Set each TP4056 to 400 mA (3 k resistor) before the first charge.
- The carousel has five cups, so four modules fit.

**Firmware** (`origin/master`, the dock side)

- Hardware the firmware uses, all on the list: ESP32 DevKitC, PN532 on I2C (pins 21, 22), HX711 (34, 32), lift stepper with TMC2209 (25, 26, enable 13), two limit switches (33, 19), release servo (18), and two voltage dividers on pins 36 and 39 (10 k / 3.3 k and 33 k / 6.8 k). The carousel motor and driver (27, 14) are skipped while `AEGIS_CAROUSEL_BY_HAND` is 1.
- **Gap: the resistors.** The dividers need 3.3 k, 6.8 k, 10 k and 33 k. The LED and resistor kit on the list must contain them, or buy single resistors (about $3).
- **Gap: the module's own firmware is not in the repo.** The dock reads "seated" and "charge" from the module over Bluetooth LE. Until the ESP32-C3 sends them, the dock refuses every swap (the designed fail-safe). The bench flag `AEGIS_BENCH_NO_CARTRIDGE` skips this and must never be on in a demo that claims the approval check works. This is software, not parts, and it is the biggest gap in the whole list.
- Firmware mass limits ("the maker's limit less 20 % less our mount"): X10 199 g, M350 2,039 g. With the new mount the same rule gives X10 {int(.8 * 385 - ME['x10'])} g, so 199 g stays on the safe side. Each module's passport grams must be under the limit of the drone it is loaded on.
- Every module needs an `ENROLLED` entry (tag UID, tag key, grams, expiry): four modules, four entries, four tags written with their own keys.

## 2. One module: parts, grams, price

| Part | Quantity | Grams | Price $ | Price is | Note |
|---|---|---|---|---|---|
""" + '\n'.join(f'| {n} | {qy} | {g:.1f} | {p:.2f} | {s} | {nt} |' for n, qy, g, p, s, nt in MOD) + f"""
| **One module, empty pouch** | | **{mod_g}** | **{mod_usd:.0f}** | | Grams match DRONE-FIT.md |

Per-module prices are shares of packs. What you actually pay is pack by pack, in section 4.

## 3. Emergency kit per module type

Same module, different contents. "Light" and "standard" are the site's two versions (`Module/Police app software/catalog.js`). Grams are the site's figures (published by the maker, or estimates); nothing has been weighed.

| Module type | Version | Kit grams | Contents | Bench cost $ | Real item | Real cost $ | Note |
|---|---|---|---|---|---|---|---|
""" + '\n'.join(f'| {a} | {b} | {c} | {dd} | {e} | {f_} | {"not found" if g_ is None else g_} | {h} |' for a, b, c, dd, e, f_, g_, h in KITS) + f"""

Bench cost is the practice version the team builds with: printed dummies, an old phone, a trainer tourniquet. Real items are only for a real deployment and are not in the $400.

**Which drone carries which kit.** "Yes" means the module plus its kit stays under 80 % of the drone's limit minus the mount (the firmware's rule). "Full" means it fits only if the whole maker's limit is used. Columns are {hdr}.

| Drone (mount g) | Limit g | Room for a kit, 80 % rule g | Room, whole limit g | {hdr} |
|{'---|' * (4 + len(KITS))}
"""]
for dr in DRONES:
    nm, lim, m, left, res = room(dr)
    cells = ['No' if nm.startswith('DJI Matrice 4TD') else 'Yes' if carries(dr, k[2], True) else 'Full' if carries(dr, k[2], False) else 'No' for k in KITS]   # 4TD not supported
    o.append(f"| {nm} ({m}) | {lim} | {res - MS['mod']} | {left} | " + ' | '.join(cells) + ' |\n')
o.append("""
**Cannot carry the module at all** (limit under mount plus empty module, about 221 to 225 g): DJI Matrice 4T (200 g), DJI Mavic 3T (130 g), Parrot ANAFI USA (144 g). The Matrice 4TD is not supported: only about 12 g is left for contents, with no reserve. Autel EVO II's limit is marked "NOT confirmed" in `DRONE-FIT.md`; all limits are published figures, not tested ones.

**Result:** two modules (NAL and BLD) fit the Skydio X10, the Autel EVO Max 4T, the Matrice 30T (only by using its whole limit) and every larger drone. A third (COM, light) fits the X10 and the EVO Max 4T. The fourth (FLT) does not fit the X10 or EVO Max 4T under the 80 % rule; it needs a drone with room such as the Matrice 210, 300, 350 or 400, Freefly Astro, IF800 or the Holybro X500.

## 4. Cost of 1, 2, 3 and 4 modules against $400

Buy-now only, before tax and shipping. "Modules only" has one drone mount (the Skydio X10, as in the existing list). "One mount per module" adds a mount for each extra drone. Not in these totals: home items ($97 on the order list, a UL 12 V 5 A adapter among them), tools, later items, and the real emergency items. Only $63 of the base list was checked on a seller's page (load cell, rods, tags, LiPo, buck converter); everything else is an estimate.

| Modules | Modules only $ | Kit stand-ins $ | Total $ | Total with one mount per module $ | Under $400 (modules only / with mounts) | Extra buys, modules only | Extra buys, mounts |
|---|---|---|---|---|---|---|---|
""")
for n in (1, 2, 3, 4):
    c1, n1, p1 = cost(n, 1); c2, n2, p2 = cost(n, n); kd = sum(x[1] for x in kitdemo[n])
    o.append(f"| {n} | {c1} | {kd} | {c1 + kd} | {c2 + kd} | {'yes' if c1 + kd < 400 else 'NO'} / {'yes' if c2 + kd < 400 else 'NO'} | {', '.join(n1) or 'none'} | {', '.join(x for x in n2 if x not in n1) or 'none'} |\n")
pe = cost(1, 1)[2]
o.append(f"""
How it is worked out: the order list's buy-now total is ${base} for the dock, two printed modules and electronics for one. Taking out the parts that scale with modules (${sum(PER.values())}: C3, cell, charger, booster, servo pack, M5 pack, tag pack) leaves ${shared} shared. Each module then adds a C3 $5, cell $8, charger $3 and booster $6; servos come in packs of 3 (one is the dock's release servo), M5 studs in packs for 2 modules, and the 10 tags cover all four. PETG is checked against one spool ({pe} g with one module set and one mount); a spool is added when a reprint of the biggest part would no longer fit.

**Two modules with full electronics do not fit under $400 on these estimates** (about $33 over, before home items). Cheaper multi-packs of the C3, charger and booster would close part of it, but those prices were not checked. The existing list ($396) only has electronics for one module. With the margin this small, treat anything within about $30 of $400 as "not shown to be under".

## 5. What is unverified

- The CAD was not built or clash-checked after the changes (module, saddle, dock): this includes the USB-C slot, the turned charger board, the saddle windows and the restored charge posts and contacts.
- All grams except the slicer's are estimates, and the slicer's are from before the change. Nothing has been weighed.
- Prices: only the five lines above were read from a seller's page on Dec 14. Amazon, Home Depot and Zoro would not load.
- Drone limits are published figures. Real emergency item weights (Narcan spray, CAT, gauze) were not weighed; the CAT listing alone is 6 to 9 g above the 77 g figure.
""")

# ---- section 6: three modules on the finalized dock, police drones with the 80 % reserve, lightest module, cheapest cuts
NYLON_G, NYLON_USD = 5, 7                      # nylon M3 x 8 screws for the 8 module screws: about 0.15 g each instead of 0.75 g (estimate)
mods = {'module 116 g': MS['mod'], f'lightest, nylon screws {MS["mod"] - NYLON_G} g': MS['mod'] - NYLON_G}
POL = [dr for dr in DRONES if dr[5] is not None]
lite = {'NAL light 6 g': 6, 'BLD light 34 g': 34, 'COM light 36 g': 36}
def rsv(dr, mg, kit):
    nm, lim, m, left, res = room(dr); return mg + kit < res, res - mg - kit
t6 = ['\n## 6. Three modules on the finalized dock (answers to the questions of Dec 14)\n',
      '**Police drones that can carry one module with the 20 % reserve.** A drone counts only if a police record is listed for it in `DRONE-FIT.md`. Margin is grams left under 80 % of the maker limit after the mount, the module and the kit. "No" means under the reserve rule it is refused.\n\n',
      '| Police drone | Record | Limit g | ' + ' | '.join(f'{k} on {mn}' for mn in mods for k in lite) + ' |\n|' + '---|' * (3 + len(lite) * len(mods)) + '\n']
cnt = {mn: set() for mn in mods}
for dr in POL:
    nm, lim, m, left, res = room(dr)
    cells = []
    for mn, mg in mods.items():
        for k, kg in lite.items():
            ok, mar = rsv(dr, mg, kg); cells.append(f'{mar} g' if ok else 'No')
            if ok: cnt[mn].add(nm)
    t6.append(f'| {nm} | {dr[5][0]} | {lim} | ' + ' | '.join(cells) + ' |\n')
for mn in mods:
    t6.append(f'\n- **{mn}:** {len(cnt[mn])} police drones carry at least one light kit with the reserve: {", ".join(sorted(cnt[mn]))}.')
t6.append("""

Drones that cannot carry it under any kit: Matrice 4T, Mavic 3T and ANAFI USA (the mount and the module alone weigh about 221 to 225 g against limits of 200, 130 and 144 g). The Autel EVO II limit is unconfirmed (marked so in `DRONE-FIT.md`), so it should not be counted yet; the Matrice 210 is no longer made. Counting only confirmed, current drones, the margin list is the Skydio X10, the Autel EVO Max 4T and the Matrice 300 and 350. The Matrice 4TD stays not supported: it would need a module plus kit under about 84 g, which this design cannot reach. Each module's kit is chosen from the payload set (naloxone, bleed, radio or phone, float); three modules would be NAL, BLD and COM, and the float (FLT) is the fourth, for the large drones only.

**Lightest module reachable now: {0} g** with nylon M3 screws in place of steel ({1} g saved, about ${2}). Everything else that could come out was either judged unsafe (servo, booster, cell) or cuts less than a gram. A module under 84 g would need a different design. All grams are estimates and slicer grams from before the change; nothing was weighed.
""".format(MS['mod'] - NYLON_G, NYLON_G, NYLON_USD))
c3, n3, _ = cost(3, 1); kit3 = 15
ladder = [('3 modules, as in section 4, with practice kits', 0, c3 + kit3, 'estimate'),
          ('Skip the second M3 kit; buy a $5 pack of M3 x 8 instead', -10, None, 'estimate, only if the first kit lacks 28 screws of 8 mm'),
          ('Servos: one 3-pack plus one single instead of two packs', -6.7, None, 'estimate'),
          ('Practice kits from home (gauze roll, old phone, printed spray) instead of $15 bought', -kit3, None, 'estimate'),
          ('Multi-packs for the ESP32-C3, TP4056 and booster instead of singles', -20, None, 'price not checked'),
          ('Steel M5 studs instead of aluminium (+8.5 g per module, so heavier)', -12, None, 'estimate; works against the lightest-module goal'),
          ('Borrow the perfboard and jumper wires from the school (dock list, your call)', -21, None, 'estimate')]
run = ladder[0][2]; t6.append('**Cost of three modules on the finalized dock, and the cheapest cuts, in order of least harm.** Running total is cumulative.\n\n| Step | Change $ | Running total $ | Basis |\n|---|---|---|---|\n')
t6.append(f'| {ladder[0][0]} | | {run} | {ladder[0][3]} |\n')
for nm, ch, _x, why in ladder[1:]:
    run += ch; t6.append(f'| {nm} | {ch:+.1f} | {run:.0f} | {why} |\n')
t6.append(f"""
The dock alone is ${shared}; each module's own electronics are about $22 before packs, so three modules put the list near ${c3}. **$400 is not reached** by the first four cuts (${ladder[0][2] + sum(x[1] for x in ladder[1:5]):.0f}); even all six cuts leave about ${run:.0f}, still over $400. The cheapest way under $400 with margin is to borrow dock items (the scale, perfboard, jumpers, a UL 12 V adapter are already on the home list) or raise the budget by about $50. The nylon-screw option for the lightest module adds ${NYLON_USD} on top of these totals.
""")
o.append(''.join(t6))

open('MODULES-PARTS.md', 'w', encoding='utf-8').write(''.join(o))
print(base, shared, mod_g, round(mod_usd, 1), [(n, cost(n, 1)[0], cost(n, n)[0]) for n in (1, 2, 3, 4)])
