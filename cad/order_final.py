"""ORDER-FINAL.csv: the order for the dock plus 3 modules, built from docs.py's order list with the module-driven lines rescaled.
Plain Python, needs no CAD kernel: python order_final.py
Prices are estimates unless the check column says "price checked Dec 14". Nothing here has been built or tested."""
import csv, json, re, math
from urllib.parse import quote_plus as q

C = json.load(open('build/count.json')); P = json.load(open('out/print.json'))
TEST = sum(v['grams'] for v in json.load(open('build/tolerance_slice.json')).values())
A = lambda s: 'https://www.amazon.com/s?k=' + q(s)
d = open('docs.py', encoding='utf-8').read().replace('\r\n', '\n')
env = dict(q=q, A=A, C=C, g={'PLA': 0, 'PETG': 0}, need=0, TEST=TEST, re=re)
exec(d[d.index('\nL = ['):d.index('\ntot = sum(')], env)          # L, T, LATER, HOME and tier()
L, T, tier, HOME = env['L'], env['T'], env['tier'], env['HOME']
tidy = lambda n: re.sub(r'^New( on the list)?\.? ?|New on the list\.? ?', '', n).strip()

# ---- filament. print.json holds two modules; a third adds one module set. The saddle for the Matrice 4TD is for later.
Pid = {r['id']: r for r in P}; gr = lambda k: Pid[k]['slice']['grams']
mat = lambda m, drop=(): sum(r['slice']['grams'] * r['qty'] for r in P if r['mat'] == m and r['id'] not in drop and not r['id'].startswith('charge-post'))
mod_set = gr('mod-tub') + gr('mod-lid') + gr('mod-frame') - 2.6 + gr('mod-latch')
mount_extra = gr('latch-core') + gr('latch-slide') + 4 * gr('foot++') + gr('saddle-any')
pla = mat('PLA'); petg = mat('PETG', ('saddle-m4td',)) + mod_set + TEST
bigp = max(r['slice']['grams'] for r in P if r['mat'] == 'PLA'); bigg = max(r['slice']['grams'] for r in P if r['mat'] == 'PETG')
spools = lambda used, big: 1 if used + big < 1000 else 2

# ---- inserts and screws: the CAD count is from before the lightening and covers two modules; a third adds 8 inserts and 8 M3 x 8
ins = C['inserts'] + 8 + 1; m3x8 = C['screws']['cap M3 x 8'] + 8 + 1   # third module, and the hub's set-screw insert, which count.json does not have until the CAD runs again

def row(group, item, qty, usd, link, conn, check): return [group, item, qty, round(usd, 2), link, conn, check]
OUT, BORROW, LATERR = [], [], []
NC = 'Price not checked'
for r in L:
    grp, item, bq, used, why, link, kind, usd, note = r; note = tidy(note); t = tier(r)
    if item.startswith('ESP32-C3'):
        OUT.append(row('Electronics, modules', 'ESP32-C3 mini board, pack of 5', '1 pack (5 boards)', 12, A('ESP32-C3 super mini 5 pack'), 'One per module: controller, Bluetooth link to the dock', NC + ' (pack price assumed). Two spares. Board is about 22.5 x 18 mm with USB-C')); continue
    if item.startswith('TP4056'):
        OUT.append(row('Battery and charging, modules', 'TP4056 USB-C charger board with protection, pack of 5', '1 pack (5 boards)', 6, A('TP4056 USB-C 5 pack protection'), 'One per module, in the tub; its USB-C port sits at the slot in the tub wall', NC + '. Must be USB-C with the protection chip. Change each board\'s current resistor to 3 k before the first charge: it ships at about 1 A, too fast for a 400 mAh cell')); continue
    if item.startswith('5 V boost'):
        OUT.append(row('Battery and charging, modules', '5 V boost converter, MT3608 type, pack of 5', '1 pack (5 boards)', 8, A('MT3608 boost converter 5 pack'), 'One per module: 5 V for the latch servo', NC + '. Set each to 5.0 V with a meter before you connect the servo. Taped in the tub, no printed seat')); continue
    if item.startswith('MG90S'):
        OUT.append(row('Electronics, modules and dock', 'MG90S micro servo, 3-pack', '1 pack (3 servos)', 10, A('MG90S metal gear micro servo 3 pack'), 'One pouch latch per module (3)', NC))
        OUT.append(row('Electronics, modules and dock', 'MG90S micro servo, single', 1, 4, A('MG90S micro servo single'), 'Dock: release finger (a fourth servo)', NC + '. No spare servo: add a second pack if you want one')); continue
    if item.startswith('1S LiPo'):
        OUT.append(row('Battery and charging, modules', '1S LiPo 400 mAh with JST plug', 3, 3 * 7.98, 'https://www.sparkfun.com/products/13851', 'One per module', 'Price checked Dec 14 ($7.98 each at SparkFun). 37 x 27 x 5 mm. Check the plug and that + and - are the right way round. SparkFun does not ship these to AK or HI')); continue
    if item.startswith('Aluminium M5'):
        OUT.append(row('Fasteners', 'M5 socket cap screw kit, steel, with nuts. Needs 6 x 20 mm, 2 x 16 mm and 14 nuts', 1, 10, A('M5 socket head cap screw kit 16mm 20mm nuts'), 'Two latch studs per module (x 20), load cell (x 16), and the nuts', NC + '. Socket cap head: the latch grips under it. Steel studs weigh about 8.5 g per module more than aluminium. Medium threadlocker on the nuts')); continue
    if item.startswith(('M5 x 16', 'Small zip pouch', 'Practice payload', 'Perfboard', 'Jumper wires')):
        if item.startswith(('Perfboard', 'Jumper')): BORROW.append(row(grp, item, bq, usd, link, why, 'Borrow from the school or home. If you cannot, buy it: its price is shown'))
        continue
    if t == 'home':
        BORROW.append(row(grp, item, bq, usd, link, why, 'From home. ' + (HOME[next(k for k in HOME if item.startswith(k))] or 'If you do not have one, buy it: its price is shown') + ('. Medium threadlocker is rarely at home: buy it if you have none, the M5 latch nuts need it' if item.startswith('5-minute') else ''))); continue
    if t == 'later':
        LATERR.append(row(grp, item, bq, usd, link, why, 'Not needed to start building. ' + NC)); continue
    if item.startswith('M3 brass heat-set'):
        big = ins > 45
        OUT.append(row(grp, item.replace('50 or more', '100 bag' if big else '50 or more'), 1, 18 if big else usd, link, why, NC + f'. Count was {ins} at most (the CAD count before the lightening, plus 8 for the third module): ' + ('too many for a bag of 50, so buy 100' if big else 'a bag of 50 covers it'))); continue
    if item.startswith('M3 socket cap'):
        OUT.append(row(grp, item, bq, usd, link, why, NC + f'. Three modules need {m3x8} of the 8 mm. If the kit has fewer, use the 8 mm pack on the next line')); continue
    if item.startswith('PLA'):
        n = spools(pla, bigp); OUT.append(row(grp, item, n, 13 * n, link, f'Needs about {pla:.0f} g for the dock and mount', NC + '. Full 1 kg spool. Gram figures come from the slicer run before the lightening')); continue
    if item.startswith('PETG'):
        n = spools(petg, bigg); OUT.append(row(grp, item, n, 20 * n, link, f'Needs about {petg:.0f} g: dock, three modules, one mount and the {TEST:.0f} g test piece', NC + '. Full 1 kg spool' + ('. Two spools: one would not cover a reprint' if n > 1 else f'. The spare {1000 - petg:.0f} g covers one reprint of the biggest part'))); continue
    if item.startswith('Low-force'):
        OUT.append(row(grp, item, '1 pack (10 or more pins)', usd, link, why, NC + '. ' + note)); continue
    if item.startswith('Micro limit'): OUT.append(row(grp, item, bq, usd, link, '2 lift end stops, 1 carousel home, 3 pouch sensors (one per module), 4 spares', NC)); continue
    OUT.append(row(grp, item, bq, usd, link, why, ('Price checked Dec 14. ' if 'Dec 14' in note else NC + '. ') + note))

OUT.append(row('Fasteners', 'M3 x 8 mm socket cap screws, pack of 50', 1, 5, A('M3x8 socket head cap screw 50 pack'), 'Module lids and pouch frames: 8 per module', NC + '. Skip if the M3 kit above has enough 8 mm'))
OUT.append(row('Electronics, dock', 'Resistor assortment 1/4 W, with 3.3 k, 6.8 k, 10 k and 33 k', 1, 5, A('1/4 W resistor assortment kit'), 'Dock: the two rail-monitor voltage dividers (ESP32 pins 36 and 39)', NC + '. Skip if the LED and resistor kit has those values'))
OUT.append(row('Payload, modules', 'Small zip pouch, about 92 x 58 x 23 mm, pack of 4', 1, 6, A('small zipper pouch 4x3 inch 4 pack'), 'One per module: holds the kit', NC + '. Sew or tie the cord loop to it'))
BORROW.append(row('Payload', 'Practice kits, one per module: gauze roll (bleed), old phone or toy radio (radio), printed or toy nasal-spray dummy (overdose)', 3, 0, A('gauze roll'), 'One per module. The float kit is for large drones only and is not made yet', 'From home. Dummies only. Weigh each: a module and its kit must stay under the drone\'s limit. Not real medicine'))
LATERR.append(row('Drone mount', 'Two more drone mounts: 6 x 4 mm carbon tube (2 more), hook-and-loop straps (pack of 3), and PETG', 1, 20, A('carbon fiber tube 6mm OD 4mm ID 500mm'), 'Needed to carry the other two modules on two other drones', NC + f'. Adds about {2 * mount_extra:.0f} g of PETG: ' + ('still inside the PETG spool' if spools(petg + 2 * mount_extra, bigg) == spools(petg, bigg) else 'needs a second PETG spool (+$20)')))

total = sum(r[3] for r in OUT)
with open('ORDER-FINAL.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['No.', 'group', 'item', 'qty', 'est. USD', 'link', 'connects to', 'check before ordering'])
    n = 0
    for r in OUT: n += 1; w.writerow([n, *r])
    w.writerow(['', 'TOTAL TO ORDER', f'{len(OUT)} lines', '', round(total, 2), '', '', 'Estimate before tax and shipping. Only the load cell, rods, NFC tags, LiPo cells and buck converter were read from a seller\'s page on Dec 14; every other price is an estimate. No part has been built, printed or tested. The CAD checks have not been rerun since the lightening.'])
    w.writerow([]); w.writerow(['', 'BORROW OR FROM HOME (not in the total)', '', '', round(sum(r[3] for r in BORROW), 2), '', '', 'The price shown is what it costs if you have to buy it'])
    for r in BORROW: n += 1; w.writerow([n, *r])
    w.writerow([]); w.writerow(['', 'TOOLS (not in the total)', '', '', sum(t[2] for t in T if t[3] == 'needed'), '', '', 'Borrow first. Price is what the needed tools cost if bought. Have / borrow / buy: mark each'])
    for tool, why, usd, kind in T: n += 1; w.writerow([n, 'Tools', tool, 1, usd, A(tool.split(',')[0]), why, ('Needed' if kind == 'needed' else 'Handy, not needed') + '. ' + NC])
    w.writerow([]); w.writerow(['', 'LATER OR OPTIONAL (not in the total)', '', '', round(sum(r[3] for r in LATERR), 2), '', '', ''])
    for r in LATERR: n += 1; w.writerow([n, *r])
print(f'lines {len(OUT)}  total {total:.2f}  borrow {sum(r[3] for r in BORROW):.0f}  later {sum(r[3] for r in LATERR):.0f}  PLA {pla:.0f} g  PETG {petg:.0f} g  inserts<={ins}  M3x8<={m3x8}')
