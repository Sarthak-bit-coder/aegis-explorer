"""DRONE-FIT.md and weigh-in.csv: which module and payload each drone can lift, from measured grams where weigh-in.csv has them, else slicer grams and estimates."""
import json, csv, os
PR = json.load(open('out/print.json')); P = {r['id']: r['slice']['grams'] for r in PR}; P0 = dict(P)   # P0 = slicer grams, P = measured where weigh-in.csv has it
WI = 'weigh-in.csv'      # hand-filled: one row per item, "measured g each" is the scale reading
OLD = {r['key']: r for r in csv.DictReader(open(WI, encoding='utf-8'))} if os.path.exists(WI) else {}
M = {k: float(r['measured g each']) for k, r in OLD.items() if r['measured g each'].strip()}
P.update({k: v for k, v in M.items() if k in P})
foot = next(v for k, v in P.items() if k.startswith('foot'))
SUPPORT = 2.6                       # grams of throw-away support in the pouch frame print, from the slicer
# name, grams, how we know, why it is needed
MODP = [('Printed tub', P['mod-tub'], 'slicer', 'Holds everything'), ('Printed lid', P['mod-lid'], 'slicer', 'Carries the load to the two studs'), ('Printed pouch frame', P['mod-frame'] - (0 if 'mod-frame' in M else SUPPORT), 'slicer, without supports', 'Guides the pouch and stands in the cup'), ('Printed latch arm', P['mod-latch'], 'slicer', 'Holds the pouch loop'),
 ('Two aluminium M5 studs with four aluminium nuts', 4.5, 'estimate', 'The drone grips these'), ('8 M3 screws and 8 brass inserts', 9, 'estimate', 'Close the module'), ('Small screws', 1.5, 'estimate', 'Hold the servo and switch'), ('Two brass charge screws, two ring terminals, wire', 3.5, 'estimate', 'Charge in the dock'), ('Parachute, lines, foam pad and lanyard (simulated drop)', 16, 'estimate', 'Slows the pouch in the emergency drop'),
 ('MG90S servo', 13.4, 'estimate', 'Releases the pouch'), ('LiPo cell, 400 mAh', 9, 'estimate', 'Powers the module'), ('ESP32-C3 board', 2.5, 'estimate', 'Checks the approval'), ('Charger board', 2, 'estimate', 'Charges the cell safely'), ('5 V booster', 2.5, 'estimate', 'The servo needs 5 V'),
 ('Pouch switch, 2 lights, NFC tag', 2.6, 'estimate', 'Pouch seated, ready and armed, signed ID'), ('Wires and foam tape', 5, 'estimate', 'Connect and hold the boards'), ('Empty pouch and its loop', 10, 'estimate', 'Holds the payload')]
MNTP = [('Printed latch core', P['latch-core'], 'slicer'), ('Printed latch slide', P['latch-slide'], 'slicer'), ('Four printed feet', 4 * foot, 'slicer'), ('Four carbon legs and glue', 14, 'estimate'), ('Two straps, trimmed to fit', 10, 'estimate'), ('Spring, pads and 4 screws', 8, 'estimate')]
NID = {'Printed tub': 'mod-tub', 'Printed lid': 'mod-lid', 'Printed pouch frame': 'mod-frame', 'Printed latch arm': 'mod-latch', 'Printed latch core': 'latch-core', 'Printed latch slide': 'latch-slide', 'Four printed feet': 'foot++'}
K = lambda n: NID.get(n, n)
EST = {x[0]: x[1] for x in MODP + MNTP}      # before measured values replace them
MODP = [(n, w if K(n) in NID.values() else M.get(n, w), 'measured' if K(n) in M else h, y) for n, w, h, y in MODP]
MNTP = [(n, w if K(n) in NID.values() else M.get(n, w), 'measured' if K(n) in M else h) for n, w, h in MNTP]
SAD = {k: 'measured' if f'saddle-{k}' in M else 'slicer' for k in ('x10', 'm4td', 'any')}
MOD = round(sum(x[1] for x in MODP))
NM = sum(x[2] == 'measured' for x in MODP + MNTP) + sum(v == 'measured' for v in SAD.values()); NT = len(MODP) + len(MNTP) + 3
core = sum(x[1] for x in MNTP); MOUNT = {k: round(core + P[f'saddle-{k}']) for k in ('x10', 'm4td', 'any')}
json.dump({'mod': MOD, 'mount': MOUNT}, open('out/masses.json', 'w'))      # strength.py reads this
WAS = {'mod': 128, 'x10': 109, 'm4td': 112, 'any': 121}      # before the lightening of Dec 14
EM = ('El Monte PD, CA', 'https://elmonteca.gov/DocumentCenter/View/6261/Military-Equipment-Inventory_2023-Update')
SAC = ('Sacramento PD, CA, planned purchase', 'https://www.cityofsacramento.gov/content/dam/portal/police/Transparency/Military-Use-Reports/2025-2026/2026_0611_0800_%20AMEUR%202026%20Draft%20Report.pdf')
SM = ('Santa Monica PD, CA', 'https://www.santamonica.gov/media/Police/Documents/AB%20481%20Annual%20Report%202024%20-%20Final.pdf')
# name, limit g, saddle, where the limit comes from, link, police record
D = [('**Skydio X10 (demo drone)**', 385, 'x10', 'stated by Skydio', 'https://www.skydio.com/products/attachments', ('Sedgwick County Sheriff, KS', 'https://dronexl.co/2025/11/13/dji-skydio-sedgwick-pd-upgrade-drone-fleet')),
 ('Autel EVO Max 4T', 379, 'any', 'takeoff limit 1,999 g minus 1,620 g', 'https://auteldrones.com/products/evo-max-4t', EM),
 ('DJI Matrice 30T', 299, 'any', 'takeoff limit 4,069 g minus 3,770 g', 'https://www.dji.com/support/product/matrice-30', EM),
 ('Autel EVO II Dual 640T', 863, 'any', 'NOT confirmed: 2,000 g is the older version\'s takeoff limit, minus 1,137 g', 'https://dronexl.co/2020/12/15/dji-mavic-2-enterprise-advanced-versus-autel-evo-ii-dual-640t', EM),
 ('DJI Matrice 210 V2 (no longer made)', 1340, 'any', 'stated by DJI', 'https://www.dji.com/support/product/matrice-200-series-v2', ('Sedgwick County Sheriff, KS, flew a Matrice 210, now replaced', 'https://dronexl.co/2025/11/13/dji-skydio-sedgwick-pd-upgrade-drone-fleet')),
 ('DJI Matrice 300 RTK', 2700, 'any', 'listed by a DJI dealer', 'https://www.heliguy.com/blogs/posts/dji-drone-payload-compatibility-and-maximum-payload-capacity-guide/', SM),
 ('DJI Matrice 350 RTK', 2700, 'any', 'stated by DJI', 'https://enterprise-insights.dji.com/blog/dji-matrice-400-vs.-m350-rtk-detailed-upgrade-overview', EM),
 ('DJI Matrice 400', 6000, 'any', 'stated by DJI', 'https://enterprise.dji.com/matrice-400/specs', None),
 ('Freefly Astro', 1500, 'any', 'stated by Freefly', 'https://freeflysystems.com/knowledge-base/what-is-the-maximum-payload-capacity-of-astro', None),
 ('Freefly Astro Max', 3000, 'any', 'stated by Freefly', 'https://freeflysystems.com/astro/specs', None),
 ('Inspired Flight IF800', 3000, 'any', 'listed by a dealer, 1,500 g in normal use', 'https://measur.ca/products/inspired-flight-if800', None),
 ('Draganfly Commander 3XL', 9979, 'any', '22 lb, stated by Draganfly', 'https://draganfly.com/commander-3-xl/', None),
 ('Holybro X500 V2 kit (backup demo drone)', 1000, 'any', 'stated by Holybro with a 5,000 mAh battery', 'https://docs.holybro.com/drone-development-kit/px4-development-kit-x500v2', None),
 ('DJI Matrice 4TD', 240, 'm4td', 'takeoff limit 2,090 g minus 1,850 g', 'https://enterprise.dji.com/dock-3/specs', SAC),
 ('DJI Matrice 4T', 200, 'm4td', 'stated by DJI', 'https://enterprise.dji.com/matrice-4-series/specs', ('El Cerrito PD, CA, two ordered', 'https://www.elcerrito.gov/DocumentCenter/View/23356/2026-Military-Equipment-Inventory')),
 ('DJI Mavic 3T', 130, 'any', 'takeoff limit 1,050 g minus 920 g', 'https://enterprise.dji.com/mavic-3-enterprise/specs', EM),
 ('Parrot ANAFI USA', 144, 'any', 'takeoff limit 644 g minus 500 g', 'https://www.parrot.com/en/drones/anafi-usa/technical-specifications', None)]
PAY = [('naloxone, one spray', 6), ('light bleed kit', 34), ('light radio', 36), ('naloxone, full kit', 42), ('bleed kit', 77), ('phone or radio', 100), ('light float', 110), ('full float', 222)]
empty = lambda k: MOUNT[k] + MOD
def best(v):
    ok = [n for n, g in PAY if g <= v]
    return 'nothing' if not ok else 'everything' if len(ok) == len(PAY) else 'up to ' + ok[-1]
g1 = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
o = [f"""# Weights, and which drones can carry the module

**One drone carries one module.** Printed grams come from the slicer, and the rest are estimates. **{NM} of {NT} lines below are measured on a scale ({NT - NM} are slicer grams or estimates), and nothing has flown.** Weigh each part as it is built and enter it in `weigh-in.csv`; this table reads it. Every line says "measured", "slicer" or "estimate".

## What is inside the module

| Part | Grams | From | Why it stays |
|---|---|---|---|"""] + [f'| {n} | {g1(w)} | {h} | {y} |' for n, w, h, y in MODP] + [f"""| **Module, empty pouch included** | **{MOD}** | | |

## The drone mount

| Part | Grams | From |
|---|---|---|"""] + [f'| {n} | {g1(w)} | {h} |' for n, w, h in MNTP] + [f"""| X10 saddle, makes **{MOUNT['x10']} g** in all | {g1(P['saddle-x10'])} | {SAD['x10']} |
| Matrice 4 saddle, makes **{MOUNT['m4td']} g** in all | {g1(P['saddle-m4td'])} | {SAD['m4td']} |
| Universal saddle, makes **{MOUNT['any']} g** in all | {g1(P['saddle-any'])} | {SAD['any']} |

## Before and after the lightening of Dec 14 (estimates and slicer grams)

NOT re-sliced or clash-checked: printed grams are from the old parts, so the new saddle windows and the USB-C slot are not counted.

| | Before g | Now g |
|---|---|---|
| Module | {WAS['mod']} | {MOD} |
| X10 mount | {WAS['x10']} | {MOUNT['x10']} |
| Matrice 4 mount | {WAS['m4td']} | {MOUNT['m4td']} |
| Universal mount | {WAS['any']} | {MOUNT['any']} |

## Total on the drone, fully loaded

| Payload | Payload g | With the X10 saddle | With the universal saddle |
|---|---|---|---|
| Nothing | 0 | {empty('x10')} | {empty('any')} |"""] + [f"| {n[:1].upper() + n[1:]} | {g} | {empty('x10') + g} | {empty('any') + g} |" for n, g in PAY] + [f"""
## Drones that can carry it

"Heaviest payload" uses the whole limit. "With 20 % kept back" is the safer number to plan on. A police record means one department's public list or a news report shows it.

| Drone | Limit | Left for payload | Heaviest payload | With 20 % kept back | Police record |
|---|---|---|---|---|---|"""]
F = [d for d in D if d[1] >= empty(d[2]) + 6 and d[0] != 'DJI Matrice 4TD']; N = [d for d in D if d not in F]   # 4TD stays not supported (decision of Dec 11): about 12 g left, no reserve
pol = lambda r: f'[{r[0]}]({r[1]})' if r else 'none found yet'
for n, lim, k, how, u, r in F: o.append(f"| {n} | {lim:,} g ([{how}]({u})) | {lim - empty(k):,} g | {best(lim - empty(k))} | {best(lim * .8 - empty(k))} | {pol(r)} |")
o += ["""
## Drones that are too small

| Drone | Limit | Mount and empty module | Result | Police record |
|---|---|---|---|---|"""]
for n, lim, k, how, u, r in N: v = lim - empty(k); o.append(f"| {n} | {lim} g ([{how}]({u})) | {empty(k)} g | {f'{-v} g over' if v < 0 else f'{v} g left for contents, with no reserve: too tight to fly, so not supported'} | {pol(r)} |")
o.append(f"""
## Which to use for the demo

1. **Skydio X10**, borrowed from an agency. It is the drone the saddle was drawn for.
2. **Autel EVO Max 4T**, the closest match to the X10 among drones police already fly. Use the universal saddle.
3. **Holybro X500 V2**, a build-it-yourself kit that schools and drone clubs use. It lifts far more than we need. The kit costs about $769, so borrow one.

For a demo where the drone stays parked on the dock, any drone with a flat belly the straps can reach will do, whatever its limit.

## What to know

- This is weight only. Except for the X10 and Matrice 4 saddles, no belly shape has been modelled, and those two are guesses. Measure the drone before strapping anything on.
- Carrying the maximum cuts flight time and handling. Plan on the "20 % kept back" column for a first flight.
- A police record shows that a department has or had the drone. It does not mean the department would lend it or approve this module.
- The mount covers part of the belly. Check that it does not block the drone's downward cameras or sensors, and ask the maker or the owner before any flight.
- BRINC drones have their own payload dropper, and Flock does not publish a payload limit for its Alpha, so neither is in the table.
- There is one module design. The universal saddle straps it to any drone with a flat belly, so a new drone needs at most a new saddle and never a new module.
- The module's sides are open to save weight, so its boards are exposed. Do not fly it in rain.
- Too small: Mavic 3T and ANAFI USA. They would need a different, much smaller mount.""")
open('DRONE-FIT.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n'); print(MOD, MOUNT)

# weigh-in sheet: keeps what was typed, adds new items, drops removed ones
ITEMS = [(r['id'], r['name'], f"{r['qty']} pcs, build step {r['step']}", r['qty'], P0[r['id']] - (SUPPORT if r['id'] == 'mod-frame' else 0), 'slicer' + (', supports removed' if r['id'] == 'mod-frame' else '')) for r in PR]
ITEMS += [(n, n, 'module' if n in [x[0] for x in MODP] else 'mount', 1, EST[n], 'estimate') for n in EST if K(n) not in NID.values()]
with open(WI, 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['key', 'item', 'where used', 'pieces', 'estimate g each', 'estimate source', 'measured g each', 'date', 'note'])
    for k, n, u, q, e, src in ITEMS: o_ = OLD.get(k, {}); w.writerow([k, n, u, q, round(e, 1), src, o_.get('measured g each', ''), o_.get('date', ''), o_.get('note', '')])
