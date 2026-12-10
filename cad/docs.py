"""ORDER-LIST.md, order-list.csv and PRINT-LIST.md from the model's own counts."""
import json, csv, math
from urllib.parse import quote_plus as q
C = json.load(open('build/count.json')); P = json.load(open('out/print.json'))
A = lambda s: 'https://www.amazon.com/s?k=' + q(s)
g = {m: sum(r['slice']['grams'] * r['qty'] for r in P if r['mat'] == m) for m in ('PLA', 'PETG')}
# group, item, quantity to buy, used, purpose, link, kind of link, est price USD, note
L = [
('Order first (checks the fit)', 'NEMA 17 stepper with built-in 300 mm T8 screw, 8 mm lead, brass nut', 1, 1, 'Raises the lift', 'https://www.amazon.com/Usongshine-Nema17-Stepper-17HS4401-Printer/dp/B089G4HZT8', 'product', 30, 'Pick the 300 mm option. The body must be 40 mm tall or less. Olimex SM-300L is the same thing (20 EUR).'),
('Order first (checks the fit)', '8 mm x 300 mm hardened rods (2) with 4 bearing blocks (SC8UU type) and end supports', 1, 1, 'Guides the lift', 'https://www.zyltech.com/8mm-hardened-rod-rail-kit-w-bearing-block-support-300mm-400mm-500mm-or-600mm/', 'product', 22, 'Choose 300 mm. Blocks, not loose bearings. The end supports in the kit are not used.'),
('Order first (checks the fit)', '6 in square lazy-susan bearing, 5/16 in thick', 1, 1, 'Lets the carousel turn', 'https://www.homedepot.com/p/Everbilt-6-in-Square-Lazy-Susan-Turntable-with-400-lb-Load-Rating-49548/203661089', 'product', 8, ''),
('Order first (checks the fit)', '1 kg bar load cell, 80 x 12.7 x 12.7 mm, with HX711 board', 1, 1, 'Weighs each module and feels it latch', 'https://www.walmart.com/ip/8157615391', 'product', 10, 'It must be the 80 mm long one with 2 M4 and 2 M5 holes. A 55 mm cell will not fit. If the listing has no size, buy Adafruit 4540 plus an HX711.'),
('Electronics', 'ESP32 DevKitC-32E', 1, 1, 'Dock controller', 'https://www.digikey.com/en/products/result?keywords=ESP32-DEVKITC-32E', 'search', 8, ''),
('Electronics', 'ESP32-C3 mini board', 2, 2, 'Controller inside each module', A('ESP32-C3 super mini development board'), 'search', 10, '22.5 x 18 mm size'),
('Electronics', 'TMC2209 stepper driver', 1, 1, 'Drives the lift motor', A('BIGTREETECH TMC2209 V1.3'), 'search', 7, 'Second one only when the carousel gets a motor'),
('Electronics', 'MG90S micro servo', 3, 3, '1 release finger, 2 pouch latches', A('MG90S metal gear micro servo 3 pack'), 'search', 10, ''),
('Electronics', 'PN532 NFC reader', 1, 1, 'Reads the module tag', A('PN532 NFC module V3'), 'search', 10, ''),
('Electronics', 'NTAG 424 DNA tags, 25 mm or smaller stickers, 10', 1, 2, 'Signed ID on each module', 'https://gototags.com/search?q=ntag+424+dna', 'search', 13, ''),
('Electronics', '1S LiPo 400 mAh with JST plug', 2, 2, 'Powers each module', 'https://www.sparkfun.com/products/13851', 'product', 16, '37 x 27 x 5 mm'),
('Electronics', 'TP4056 charger board', 2, 2, 'Charges the cell in the cup', A('TP4056 USB-C charger module with protection'), 'search', 6, 'Swap the current resistor for 3 k so it charges at 400 mA'),
('Electronics', 'Micro limit switch with lever, 10 pack', 1, 4, '2 lift end stops, 2 pouch sensors', A('micro limit switch KW12 lever 10 pack'), 'search', 6, '12.8 x 5.8 mm body, holes 6.5 mm apart'),
('Electronics', '3 mm LED and resistor kit', 1, 4, 'Ready and armed lights', A('3mm LED resistor kit'), 'search', 6, 'Must include 3 k and 220 ohm resistors'),
('Electronics', 'Low-force spring pogo pins, 2 mm body or less, about 35 g', 4, 4, 'Charge contacts, 2 per cup. 10 for all five cups', 'https://www.digikey.com/en/products/filter/contacts-spring-loaded-pogo-pins-and-pressure/311', 'search', 8, 'Two ordinary 180 g test pins push harder than a module weighs and would lift it. Check the force before you buy.'),
('Electronics', 'Perfboard 70 x 90 mm and female header strips', 1, 1, 'Carries the ESP32 and the drivers', A('perfboard 7x9cm female header kit'), 'search', 9, 'New on the list'),
('Electronics', 'M3 ring terminals, small', 1, 4, 'Wires to the charge contacts', A('M3 ring terminal 22-16 AWG'), 'search', 5, 'New on the list'),
('Power and wiring', '12 V 5 A power adapter, 5.5 x 2.1 mm plug', 1, 1, 'Powers the dock', A('12V 5A power supply adapter 5.5x2.1mm UL listed'), 'search', 18, 'Buy a UL listed one'),
('Power and wiring', 'Barrel jack to screw terminal, 5.5 x 2.1 mm', 1, 1, 'Connects the adapter', A('5.5x2.1mm female barrel jack screw terminal'), 'search', 5, 'New on the list'),
('Power and wiring', '12 V to 5 V buck converter, 10 A', 1, 1, 'Makes 5 V', A('12V to 5V 10A buck converter module'), 'search', 10, 'Board up to 62 x 44 mm'),
('Power and wiring', 'Jumper wires and JST connector pairs', 1, 1, 'Signal wiring', A('dupont jumper wires JST connector kit'), 'search', 12, ''),
('Power and wiring', '22 AWG silicone wire, red and black, 5 m each', 1, 1, '12 V, 5 V and charge wiring', A('22 AWG silicone wire red black'), 'search', 9, 'New on the list'),
('Power and wiring', 'Small zip ties, 2.5 mm', 1, 12, 'Hold boards and cables', A('2.5mm zip ties 100 pack'), 'search', 4, 'New on the list'),
('Fasteners', 'M3 socket cap screws with nuts, kit with 8, 10, 12, 16, 20 and 30 mm', 1, 1, f"Needs {C['screws']['cap M3 x 8']} x 8, {C['screws']['cap M3 x 10']} x 10, {C['screws']['cap M3 x 12']} x 12, {C['screws']['cap M3 x 16']} x 16, {C['screws']['cap M3 x 20']} x 20, {C['screws']['cap M3 x 30']} x 30 and {C['nuts']['M3']} nuts", A('M3 socket head cap screw kit 8 10 12 16 20 30mm nuts'), 'search', 15, 'The kit on the old list has no 8 or 30 mm screws. Check the lengths and counts.'),
('Fasteners', 'M3 flat head screws, 8 and 16 mm', 1, 1, f"{C['screws']['flat M3 x 16']} x 16 through the deck, {C['screws']['flat M3 x 8']} x 8 for the saddle", A('M3 flat head countersunk screw assortment'), 'search', 9, 'New on the list'),
('Fasteners', 'M3 x 12 button head screws', 1, C['screws']['button M3 x 12'], 'Turntable plates to the stand and the hub', A('M3x12 button head screws'), 'search', 5, 'New. Cap heads are too tall here: the two plates would collide as they turn'),
('Fasteners', 'M3 brass heat-set inserts, 5.7 mm long, 100', 1, C['inserts'], 'Threads in the printed parts', 'https://www.prusa3d.com/product/heat-set-inserts-m3-standard-100-pcs/', 'product', 11, 'Now required, was optional. Fits a 4.0 mm hole. ruthex M3 x 5.7 is the same size.'),
('Fasteners', 'M3 x 8 brass button or pan head screws', 1, 4, 'Charge contacts under each module', A('M3x8 brass button head screws'), 'search', 6, 'New. Brass, so the charge wire makes good contact'),
('Fasteners', 'M4 x 35 (8), M4 x 16 (2), 8 M4 nuts', 1, 1, 'Bearing blocks and load cell', A('M4 socket head cap screw kit 16mm 35mm nuts'), 'search', 10, 'New on the list'),
('Fasteners', 'M5 x 20 (4), M5 x 16 (2), 8 M5 nuts, steel', 1, 1, 'The latch studs on each module, and the load cell', A('M5 socket head cap screw kit 16mm 20mm nuts'), 'search', 10, 'New. The M5 x 20 must be a socket cap head: the latch grips under it'),
('Fasteners', 'M2 self-tapping screws, 8, 10 and 12 mm', 1, 14, 'Switches and servos', A('M2 self tapping screw assortment pan head 8 10 12mm'), 'search', 7, 'New on the list'),
('Fasteners', 'No. 6 x 3/4 in pan head wood screws', 1, C['screws']['wood #6 x 19'], 'Everything on the plywood base and posts', A('#6 x 3/4 pan head wood screws 100'), 'search', 7, 'New on the list'),
('Fasteners', 'No. 6 x 1-1/4 in pan head wood screws', 1, C['screws']['wood #6 x 32'], 'Carousel stand, back panel buttons', A('#6 x 1-1/4 pan head wood screws'), 'search', 6, 'New on the list'),
('Fasteners', 'Compression spring assortment', 1, 2, '5 x 15 mm soft one for the latch, 7 x 12 to 15 mm for the carousel index', A('compression spring assortment kit'), 'search', 8, 'The latch spring should push about 3 N (300 g)'),
('Frame', '3/4 in plywood, 2 x 4 ft', 1, 1, 'Base, 600 x 420 mm', 'https://www.homedepot.com/s/3%2F4%20in%20plywood%202x4', 'search', 25, 'Ask the store to cut it'),
('Frame', '1/4 in plywood, 2 x 4 ft', 1, 1, 'Deck 420 x 420 and back panel 380 x 350', 'https://www.homedepot.com/s/1%2F4%20in%20birch%20plywood%202x4', 'search', 21, 'One sheet makes both'),
('Frame', '3/4 in square dowel, 48 in', 2, 4, 'Four deck posts, 360 mm each', 'https://www.homedepot.com/s/3%2F4%20square%20dowel%2048', 'search', 8, 'New on the list. Three posts fit in one 48 in length, so buy 2'),
('Frame', 'Stick-on rubber feet, 10 mm tall, 6 or more', 1, 6, 'Lift the base so the carousel screws underneath do not touch the table', A('adhesive rubber feet 10mm tall'), 'search', 5, 'New on the list'),
('Frame', 'Clear acrylic 3 mm, 380 x 350 mm', 1, 1, 'Front window (optional for the demo)', A('clear acrylic sheet 1/8 inch 16x16'), 'search', 20, 'Buy 16 x 16 in and cut it down'),
('Drone mount', '6 mm OD x 4 mm ID carbon tube, 500 mm', 2, 4, 'Four mount legs, 137 mm each', A('carbon fiber tube 6mm OD 4mm ID 500mm'), 'search', 11, 'New. Three legs per tube'),
('Drone mount', '25 mm hook-and-loop strap, 2 pieces of 600 mm', 1, 2, 'Hold the saddle under the drone', A('1 inch hook and loop cinch strap 24 inch'), 'search', 9, 'New on the list'),
('Drone mount', 'Foam tape, 2 mm double sided, and 6 mm foam pad', 1, 1, 'Boards in the module, pads under the drone', A('double sided foam tape 2mm'), 'search', 8, 'New on the list'),
('Drone mount', '1 in (25 mm) webbing or cord, 0.5 m', 1, 2, 'Loop on each pouch', A('1 inch nylon webbing'), 'search', 5, 'New. Any strong cord works'),
('Printing', 'PLA, 1 kg', math.ceil(g['PLA'] * 1.1 / 1000), 1, f"Slicer says {g['PLA']:.0f} g", A('PLA filament 1kg 1.75mm'), 'search', 13 * math.ceil(g['PLA'] * 1.1 / 1000), ''),
('Printing', 'PETG, 1 kg', math.ceil(g['PETG'] * 1.1 / 1000), 1, f"Slicer says {g['PETG']:.0f} g (all three saddles, two modules)", A('PETG filament 1kg 1.75mm'), 'search', 20 * math.ceil(g['PETG'] * 1.1 / 1000), ''),
('Glue and tools', '5-minute epoxy, and medium threadlocker', 1, 1, 'Mount legs and feet. Threadlocker on the M5 stud nuts', A('5 minute epoxy'), 'search', 10, 'New on the list'),
('Glue and tools', 'Digital scale, 600 g x 0.1 g', 1, 1, 'Weigh the modules', 'https://www.walmart.com/ip/AWS-600G-x-0-1G-American-Weigh-Digital-Pocket-Scale-White/1905664550', 'product', 7, ''),
('Glue and tools', 'Soldering iron, solder, calipers, hex keys 2 to 4 mm, 2.5 mm and 4 mm drill bits', 1, 1, 'Tools', '', 'borrow', 0, 'Borrow. The iron also sets the inserts'),
]
tot = sum(r[7] for r in L); new = [r for r in L if r[8].startswith('New')]
with open('ORDER-LIST.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['group', 'item', 'buy', 'used in build', 'purpose', 'link', 'link type', 'line price est USD', 'note']); w.writerows(L)
o = [f"""# Order list

Every bought part in the CAD, counted from the model itself. Estimated total: **${tot}** before tax and shipping.

- Prices are estimates. I have not put anything in a cart, and prices move. A "product" link goes to one listing. A "search" link opens a search, so check the size in the note before buying.
- Order the first group first and measure those four parts with calipers before printing the parts that hold them.
- The 300 mm rods and the 300 mm screw are the right length: the CAD was redrawn around them.
- The list builds two modules and one dock. The carousel is turned by hand, so its motor and second driver are not here.
"""]
for grp in dict.fromkeys(r[0] for r in L):
    o.append(f'\n## {grp}\n\n| Item | Buy | What it is for | Est. $ | Link | Note |\n|---|---|---|---|---|---|')
    for r in L:
        if r[0] == grp: o.append(f"| {r[1]} | {r[2]} | {r[4]} | {r[7]} | {f'[{r[6]}]({r[5]})' if r[5] else r[6]} | {r[8]} |")
open('ORDER-LIST.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n')
def hm(t):
    import re
    d = dict((b, int(a)) for a, b in re.findall(r'(\d+)([dhms])', t)); return d.get('d', 0) * 24 + d.get('h', 0) + d.get('m', 0) / 60
H = sum(hm(r['slice']['time']) * r['qty'] for r in P)
o = [f"""# Print list

{len(P)} different parts, {sum(r['qty'] for r in P)} pieces, about **{H:.0f} hours** and **{g['PLA']:.0f} g PLA + {g['PETG']:.0f} g PETG** by the Anycubic Slicer's own estimate (Kobra 3 Max, 0.4 nozzle, 0.20 mm Standard).

- The STL files in `out/stl` are already turned the right way up. Do not rotate them.
- Supports: only the two parts marked "yes" (tree supports, 40 degrees).
- The carousel disc is 382 mm wide, so it needs the Kobra 3 Max bed (420 mm). It is the only part that does.
- Settings: slicer default, except the four parts marked "strong": 4 walls and 40 % infill, because they carry the load. Grams and times below already use those settings.
- Printer tolerance: holes are drawn 0.3 to 0.4 mm over size, inserts 4.0 mm. **Print one corner bracket and one module lid first** and test a screw, an insert and an M5 nut in them.

| File | Pieces | Material | Size mm | Supports | g each | Time each | Build step | Settings |
|---|---|---|---|---|---|---|---|---|"""]
for r in sorted(P, key=lambda r: (r['step'], r['name'])): s = r['slice']; o.append(f"| {r['file']} | {r['qty']} | {r['mat']} | {' x '.join(f'{v:g}' for v in r['size'])} | {'yes' if r['support'] else 'no'} | {s['grams']:.0f} | {s['time']} | {r['step']} | {'strong' if r.get('strong') else 'default'} |")
open('PRINT-LIST.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n')
mod = sum(r['slice']['grams'] for r in P if r['id'].startswith('mod-')); mnt = sum(r['slice']['grams'] * (4 if r['id'].startswith('foot') else 1) for r in P if r['id'] in ('latch-core', 'latch-slide', 'saddle-x10') or r['id'].startswith('foot'))
print(tot, g, round(H), 'module printed', mod, 'mount printed', mnt, 'new', len(new))
