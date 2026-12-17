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
OUT, BORROW, LATERR, CUTR, SWAPLOG = [], [], [], [], []
# Cuts of Dec 15 to bring the parts total near $450. Each is moved out of the total, with its reason and risk, and can be put back.
CUT = {
 'Resistor assortment': 'The LED and resistor kit below must now include 220 ohm, 3.3 k, 6.8 k, 10 k and 33 k. Risk: a kit without them: then buy this $5 assortment.',
 'Lever-nut': 'Join wires with solder and heat-shrink instead (both are on the tools list). Risk: more soldering, slower to rework.',
 'JST-PH': 'Use the JST plugs from the borrowed jumper and JST kit, or solder the battery lead straight to the charger board. Risk: if you cannot borrow the kit, a battery cannot be unplugged from its board: then buy this $6 pack.',
 'LiPo-safe': 'Charge in a metal baking tin or a ceramic dish from home, on a hard surface, with a person watching. Risk: less protection than a LiPo bag if a cell fails: the bag is $8 if you want it.',
 'M3 flat head': 'Now inside the large M3 screw box. Risk: the box lacks flat heads in 8 and 16 mm: then buy this $9 assortment.',
 'M3 x 12 button': 'Now inside the large M3 screw box. Risk: the box has no button heads, and cap heads are too tall for the turntable plates: then buy this $5 pack.',
 'Rocker switch': 'Pull the adapter plug to turn the dock off. Risk: none for safety (the fuse stays), only convenience. Add it later.',
 'Thin flexible wire': 'Use single strands from the old Ethernet cable (borrowed, already on the list) for the module wiring. Risk: no cable at home: then buy this $8 wire.',
 'M3 ring terminals': 'Solder each wire to a loop around the brass screw, under its nut. Risk: a weaker joint than a crimped ring: keep the wire strain-relieved with tape.',
}
NC = 'Price not checked'
for r in L:
    grp, item, bq, used, why, link, kind, usd, note = r; note = tidy(note); t = tier(r)
    ck = next((k for k in CUT if item.startswith(k)), None)
    if ck: CUTR.append(row(grp, item, bq, usd, link, why, 'CUT. ' + CUT[ck])); continue
    if item.startswith('ESP32-C3'):
        OUT.append(row('Electronics, modules', 'ESP32-C3 mini board, pack of 3', '1 pack (3 boards)', 9, A('ESP32-C3 super mini 3 pack'), 'One per module: controller, Bluetooth link to the dock', NC + ' (pack price assumed). No spare: if a board is lost, buy one more. Board is about 22.5 x 18 mm with USB-C')); continue
    if item.startswith('TP4056'):
        OUT.append(row('Battery and charging, modules', 'TP4056 USB-C charger board with protection, pack of 5', '1 pack (5 boards)', 6, A('TP4056 USB-C 5 pack protection'), 'One per module, in the tub; its USB-C port sits at the slot in the tub wall', NC + '. Must be USB-C with the protection chip. Change each board\'s current resistor to 3 k before the first charge: it ships at about 1 A, too fast for a 400 mAh cell')); continue
    if item.startswith('5 V boost'):
        OUT.append(row('Battery and charging, modules', '5 V boost converter, MT3608 type, pack of 3', '1 pack (3 boards)', 6, A('MT3608 boost converter 3 pack'), 'One per module: 5 V for the latch servo', NC + '. Set each to 5.0 V with a meter before you connect the servo. Taped in the tub, no printed seat')); continue
    if item.startswith('MG90S'):
        OUT.append(row('Electronics, modules and dock', 'MG90S micro servo, 6-pack', '1 pack (6 servos)', 13, A('MG90S metal gear micro servo 6 pack'), 'Three pouch latches (one per module) and the dock release finger, with 2 spares', NC + '. Replaces the 3-pack ($10) and the single ($4)')); SWAPLOG.append(('MG90S 3-pack and single servo', 14, 13, 'estimate', 'None: same part, two spares', 'Amazon search'))
        continue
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
        OUT.append(row(grp, item.replace('50 or more', '100 bag' if big else '50 or more'), 1, 11 if big else usd, link, why, NC + f'. Count was {ins} at most (the CAD count before the lightening, plus 8 for the third module): ' + ('too many for a bag of 50, so buy 100' if big else 'a bag of 50 covers it'))); continue
    if item.startswith('M3 socket cap'):
        OUT.append(row(grp, item, bq, usd, link, why, NC + f'. Three modules need {m3x8} of the 8 mm. If the kit has fewer, use the 8 mm pack on the next line')); continue
    if item.startswith('PLA'):
        n = spools(pla, bigp); OUT.append(row(grp, item, n, 13 * n, link, f'Needs about {pla:.0f} g for the dock and mount', NC + '. Full 1 kg spool. Gram figures come from the slicer run before the lightening')); continue
    if item.startswith('PETG'):
        n = spools(petg, bigg); OUT.append(row(grp, item, n, 12 * n, link, f'Needs about {petg:.0f} g: dock, three modules, one mount and the {TEST:.0f} g test piece', 'Price estimate, from Sunlu PETG seen at $10.59 sale, $8.99 on eBay and $18.99 regular, in a search; the Walmart page was not opened. Sale prices end, so it may be nearer $19. Full 1 kg spool' + ('. Two spools: one would not cover a reprint' if n > 1 else f'. The spare {1000 - petg:.0f} g covers one reprint of the biggest part'))); continue
    if item.startswith('Low-force'):
        OUT.append(row(grp, item, '1 pack (10 or more pins)', usd, link, why, NC + '. ' + note)); continue
    if item.startswith('3 mm LED'):
        OUT.append(row(grp, '3 mm LED and resistor kit. Must include 220 ohm, 3.3 k, 6.8 k, 10 k and 33 k', bq, 8, link, why, NC + '. Look for an assortment with many resistor values: the separate resistor kit was cut')); continue
    if item.startswith('Micro limit'): OUT.append(row(grp, item, bq, usd, link, '2 lift end stops, 1 carousel home, 3 pouch sensors (one per module), 4 spares', NC)); continue
    OUT.append(row(grp, item, bq, usd, link, why, ('Price checked Dec 14. ' if 'Dec 14' in note else NC + '. ') + note))

SW = [  # prefix, new item, new price, status and risk
 ('M4 x 35', 'M4 x 35 mm socket cap screws, pack of 10 to 25', 4, 'Risk: none, we need 8. Look for 35 mm: most M4 kits stop at 30.'),
 ('No. 6 x 3/4', 'No. 6 x 3/4 in pan head wood screws, box of 100', 5, 'The CAD counts 51, so a box of 50 was one short. Risk: none.'),
 ('25 mm hook-and-loop', '25 mm hook-and-loop strap, 600 mm long, pack of 2', 6, 'Risk: no spare strap.'),
 ('M3 socket cap', 'Large M3 screw box with nuts: socket cap 8, 10, 12, 16, 20 and 30 mm, flat head 8 and 16 mm, button head 12 mm', 21, 'Replaces three lines ($15, $9 and $5). Risk: the box lacks a length or a head style: the flat and button lines are in the CUT section to put back.'),
]
for pre, ni, np_, why in SW:
    r = next(r for r in OUT if r[1].startswith(pre)); SWAPLOG.append((r[1][:60], r[3], np_, 'estimate', why, 'Amazon search'))
    r[1], r[3] = ni, np_; r[6] = 'Price estimate, not checked. ' + why + ' ' + r[6]
for r in OUT:
    if r[1].startswith('PETG'): SWAPLOG.append(('PETG, 1 kg', 20, r[3], 'seen in a search result; page not opened', 'Sunlu PETG at $10.59 sale and $18.99 regular on its own store, $8.99 on eBay. Risk: sale ends so it may be $19; cheaper brand may print less cleanly: print the test piece first', 'https://www.walmart.com/ip/428832921'))
    if r[1].startswith('M3 brass heat-set'): SWAPLOG.append(('M3 heat-set inserts, 100 bag', 18, r[3], 'estimate', 'ruthex M3 x 5.7, 100 pieces, was $8.34 on a European seller before VAT and shipping (seen in a search), so about $11 from a US seller is assumed. Risk: the insert must be 5.7 mm long for a 4.0 mm hole', 'https://3djake.com/ruthex/threaded-insert-m3-100-pieces'))
OUT.append(row('Fasteners', 'M3 x 8 mm socket cap screws, pack of 50', 1, 5, A('M3x8 socket head cap screw 50 pack'), 'Module lids, pouch frames, motor mounts and charge posts: the build uses up to 34 of the 8 mm', 'Price estimate, not checked. Added back after the parts audit: the large M3 box may hold fewer than 34 of the 8 mm. Skip it if your own M3 screws cover 34 at 8 mm'))
CUTR.append(row('Electronics, dock', 'Resistor assortment 1/4 W, with 3.3 k, 6.8 k, 10 k and 33 k', 1, 5, A('1/4 W resistor assortment kit'), 'Dock: the two rail-monitor voltage dividers (ESP32 pins 36 and 39)', 'CUT. ' + CUT['Resistor assortment']))
OUT.append(row('Payload, modules', 'Ripstop nylon fabric, 1.1 oz (about 35 g per square metre), 1 yard', 1, 8, A('ripstop nylon fabric 1.1 oz 1 yard'), 'Canopies, 0.5 m across: one per drop, so one yard covers about 6', 'Price estimate, not checked. For the simulated emergency drop only'))
OUT.append(row('Payload, modules', 'Braided nylon line, 0.5 to 1 mm, 100 ft (kite or craft line)', 1, 6, A('braided nylon kite line 100 ft'), 'Eight canopy lines and the lanyard, for each drop', 'Price estimate, not checked. Needs about 5 m per canopy'))
OUT.append(row('Payload, modules', 'EVA foam sheet, 10 mm, about 12 x 18 in', 1, 6, A('EVA foam sheet 10mm'), 'Landing pad under the pouch, one per drop', 'Price estimate, not checked. Craft foam also works if it is closed cell'))
BORROW.append(row('Payload, modules', 'Needle, strong thread and scissors', 1, 0, A('needle and polyester thread'), 'Sew the canopy hem and the lines', 'From home'))
OUT.append(row('Payload, modules', 'Small zip pouch, about 92 x 58 x 23 mm, pack of 4', 1, 6, A('small zipper pouch 4x3 inch 4 pack'), 'One per module: holds the kit', NC + '. Sew or tie the cord loop to it'))
BORROW.append(row('Battery and charging', 'Metal baking tin or ceramic dish for charging the cells', 1, 0, A('ceramic dish'), 'Stands in for the LiPo bag', 'From home. Hard surface, nothing flammable near, a person watches every charge'))
BORROW.append(row('Payload', 'Practice kits, one per module: gauze roll (bleed), old phone or toy radio (radio), printed or toy nasal-spray dummy (overdose)', 3, 0, A('gauze roll'), 'One per module. The float kit is for large drones only and is not made yet', 'From home. Dummies only. Weigh each: a module and its kit must stay under the drone\'s limit. Not real medicine'))
LATERR.append(row('Drone mount', 'Two more drone mounts: 6 x 4 mm carbon tube (2 more), hook-and-loop straps (pack of 3), and PETG', 1, 20, A('carbon fiber tube 6mm OD 4mm ID 500mm'), 'Needed to carry the other two modules on two other drones', NC + f'. Adds about {2 * mount_extra:.0f} g of PETG: ' + ('still inside the PETG spool' if spools(petg + 2 * mount_extra, bigg) == spools(petg, bigg) else 'needs a second PETG spool (+$20)')))

DOES = [  # what each part does, one sentence, matched on the start of the item name
('NEMA 17 stepper with built-in', 'Turns the lead screw to raise and lower the platform that carries a module.'),
('8 mm x 300 mm', 'Keep the lift moving straight up and down.'),
('6 in square lazy-susan', 'A ring bearing that lets the carousel disc spin smoothly.'),
('5 kg bar load cell', 'Weighs each module and feels the latch seat, so a too-heavy module is refused.'),
('ESP32 DevKitC', 'The dock brain: runs the motors, reads the sensors and checks the signed approval.'),
('ESP32-C3', 'Each module\'s own small computer: checks the approval and its timer, runs the latch and reports charge.'),
('TMC2209', 'Quiet motor drivers that turn the ESP32 step signals into motor current, one per motor.'),
('MG90S micro servo, 6-pack', 'Small motors: one moves each module\'s pouch latch and one is the dock release finger, with two spares.'),
('MG90S micro servo, 3-pack', 'Small motors that move each module\'s pouch latch.'),
('MG90S micro servo, single', 'The dock release finger that pushes a latch open.'),
('PN532', 'Reads each module\'s NFC tag.'),
('NTAG 424 DNA', 'A signed ID sticker on each module, so a copied tag alone is not enough.'),
('1S LiPo', 'The module battery.'),
('TP4056', 'Charges the battery with over-charge and short-circuit protection.'),
('Micro limit switch', 'Tells the ESP32 when the lift reaches an end, the carousel is home, or a pouch is present.'),
('3 mm LED', 'Ready and armed lights, with the resistors they need.'),
('5 V boost', 'Raises the battery voltage to 5 V for the latch servo.'),
('LiPo-safe', 'Contains the damage if a battery fails while charging.'),
('Electrolytic', 'Smooth voltage spikes so the motor drivers and servos are not damaged.'),
('Barrel jack', 'Connects the 12 V adapter to the dock wiring.'),
('12 V to 5 V buck', 'Steps 12 V down to 5 V for the servos, reader and logic.'),
('Inline blade fuse', 'Cuts the power if the 12 V wiring shorts.'),
('Rocker switch', 'Main on and off for the dock.'),
('Lever-nut', 'Join power wires without a tangle of solder.'),
('Thin flexible wire', 'Wiring inside the modules, where thicker wire is too stiff.'),
('JST-PH', 'Lets the battery and boards unplug from a module instead of being soldered in.'),
('22 AWG', 'Carries the 12 V and 5 V power.'),
('Large M3 screw box', 'The main screws that hold printed parts and motors together: socket cap, flat head and button head, with nuts.'),
('M3 socket cap', 'The main screws that hold printed parts and motors together.'),
('M3 flat head', 'Countersunk screws that sit flush under the deck and in the saddle.'),
('M3 x 12 button', 'Low-head screws for the turntable plates, which must pass each other.'),
('M3 brass heat-set', 'Metal threads melted into printed parts so screws can go in again and again.'),
('M3 x 8 brass', 'The two charge contacts through each module floor.'),
('M3 x 8 mm', 'Close the module lids and pouch frames.'),
('M3 ring terminals', 'Connect the wires to the brass charge screws.'),
('M4 x 35', 'Fasten the bearing blocks to the lift carriage.'),
('M4 screw kit', 'Mount the load cell platform, and nuts for the bearing-block screws.'),
('M5 socket cap', 'Form the studs on each module that the drone mount grips, and mount the load cell.'),
('M2 self-tapping', 'Tiny screws for the switches and servos.'),
('No. 6 x 3/4', 'Fasten printed posts and brackets to the plywood base.'),
('No. 6 x 1-1/4', 'Longer wood screws for the carousel stand.'),
('Compression spring', 'Pushes the latch closed and the carousel index pin.'),
('3/4 in plywood', 'The dock base.'), ('1/4 in plywood', 'The deck that carries the lift and the carousel opening.'),
('Second 1/4 in', 'A cover for the back, optional.'), ('Clear acrylic', 'A front window, optional.'),
('3/4 in square dowel', 'Posts that hold the deck above the base.'),
('6 mm OD', 'Light stiff legs of the drone mount.'), ('25 mm hook-and-loop', 'Straps that hold the mount on the drone.'),
('PLA', 'Filament for the large printed parts of the dock.'), ('PETG', 'Tougher filament for the modules, the mount and the parts that carry load.'),
('Resistor assortment', 'Set the voltage dividers that let the ESP32 watch the power rails.'),
('Metal baking tin', 'Holds the cells while they charge, so a failing cell cannot set fire to the table.'),
('Ripstop nylon', 'The cloth for the small parachute that slows the pouch in the simulated emergency drop.'),
('Braided nylon line', 'The lines that join the parachute to the pouch.'),
('EVA foam', 'A soft pad under the pouch so the landing does not break the kit.'),
('Needle, strong', 'Sews the parachute.'),
('Small zip pouch', 'Holds the emergency kit in each module.'),
('Low-force spring pogo', 'Spring contacts in each cup that touch the module\'s brass screws and charge it.'),
('NEMA 17 stepper motor, 40', 'Turns the carousel disc to bring each module to the lift.'),
('Two more drone mounts', 'Lets the other two modules ride on two other drones.'),
('Perfboard', 'Carries the ESP32 and the motor drivers.'),
('USB-C cable', 'Charges a module by hand, and loads firmware on the ESP32-C3.'),
('Micro-USB', 'Loads firmware on the dock ESP32.'),
('12 V 5 A', 'Powers the whole dock.'),
('Jumper wires', 'Signal wiring between the boards.'),
('Old Ethernet', 'Flexible signal wires to the parts that move.'),
('Small zip ties', 'Hold boards and cables.'),
('Stick-on rubber', 'Lift the base so the screws underneath clear the table.'),
('Foam tape', 'Hold boards in the module and pad the drone mount.'),
('1 in (25 mm) webbing', 'A loop on each pouch so it can be pulled out.'),
('5-minute epoxy', 'Glue the mount legs and feet, and lock the M5 latch nuts.'),
('Digital scale', 'Weigh the modules and kits.'),
('Practice kits', 'Dummy payloads for the modules: never real medicine.'),
]
def does(item, why):
    for k, s in DOES:
        if item.startswith(k): return s
    return why
HAVE = lambda item: 'You said you have some M3 screws: tell us which sizes and how many, then mark it' if item.startswith(('M3 socket cap', 'Large M3')) else ''
assert all(any(r[1].startswith(k) for k, _ in DOES) for r in OUT + BORROW + LATERR + CUTR), [r[1] for r in OUT + BORROW + LATERR + CUTR if not any(r[1].startswith(k) for k, _ in DOES)]
total = sum(r[3] for r in OUT)
with open('ORDER-FINAL.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['No.', 'group', 'item', 'qty', 'est. USD', 'link', 'connects to', 'check before ordering', 'what it does', 'have it? (mark)'])
    n = 0
    for r in OUT: n += 1; w.writerow([n, *r, does(r[1], r[4]), HAVE(r[1])])
    w.writerow(['', 'TOTAL TO ORDER', f'{len(OUT)} lines', '', round(total, 2), '', '', 'Estimate before tax and shipping. Only the load cell, rods, NFC tags, LiPo cells and buck converter were read from a seller\'s page on Dec 14; every other price is an estimate. No part has been built, printed or tested. The CAD checks have not been rerun since the lightening.'])
    w.writerow([]); w.writerow(['', 'BORROW OR FROM HOME (not in the total)', '', '', round(sum(r[3] for r in BORROW), 2), '', '', 'The price shown is what it costs if you have to buy it'])
    for r in BORROW: n += 1; w.writerow([n, *r, does(r[1], r[4])])
    w.writerow([]); w.writerow(['', 'TOOLS (not in the total)', '', '', sum(t[2] for t in T if t[3] == 'needed'), '', '', 'Borrow first. Price is what the needed tools cost if bought. Have / borrow / buy: mark each'])
    for tool, why, usd, kind in T: n += 1; w.writerow([n, 'Tools', tool, 1, usd, A(tool.split(',')[0]), why, ('Needed' if kind == 'needed' else 'Handy, not needed') + '. ' + NC, why])
    w.writerow([]); w.writerow(['', 'SWAPS FOR A CHEAPER EQUIVALENT (already in the total)', '', 'old USD', 'new USD', 'source', 'price status and risk'])
    for s in SWAPLOG: w.writerow(['', s[0], '', s[1], s[2], s[5], s[3] + '. ' + s[4]])
    w.writerow([]); w.writerow(['', 'CUT TO SAVE MONEY (not in the total; each can be put back)', '', '', round(sum(r[3] for r in CUTR), 2), '', '', 'Price shown is what each would add back'])
    for r in CUTR: n += 1; w.writerow([n, *r, does(r[1], r[4])])
    w.writerow([]); w.writerow(['', 'LATER OR OPTIONAL (not in the total)', '', '', round(sum(r[3] for r in LATERR), 2), '', '', ''])
    for r in LATERR: n += 1; w.writerow([n, *r, does(r[1], r[4])])
print(f'lines {len(OUT)}  total {total:.2f}  borrow {sum(r[3] for r in BORROW):.0f}  later {sum(r[3] for r in LATERR):.0f}  PLA {pla:.0f} g  PETG {petg:.0f} g  inserts<={ins}  M3x8<={m3x8}')
