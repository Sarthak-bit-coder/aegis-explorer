"""ORDER-LIST.md, order-list.csv and PRINT-LIST.md from the model's own counts."""
import json, csv, math, re, os
from urllib.parse import quote_plus as q
C = json.load(open('build/count.json')); P = json.load(open('out/print.json'))
A = lambda s: 'https://www.amazon.com/s?k=' + q(s)
g = {m: sum(r['slice']['grams'] * r['qty'] for r in P if r['mat'] == m) for m in ('PLA', 'PETG')}
TEST = sum(v['grams'] for v in json.load(open('build/tolerance_slice.json')).values())
need = g['PETG'] + TEST - sum(r['slice']['grams'] for r in P if r['id'] == 'saddle-m4td')      # the 4TD saddle is for later
big = {m: max(r['slice']['grams'] for r in P if r['mat'] == m) for m in g}
assert g['PLA'] + big['PLA'] < 1000 and need + big['PETG'] < 1000, 'one spool no longer covers a reprint'
# group, item, quantity to buy, used, purpose, link, kind of link, est price USD, note
L = [
('Order first (checks the fit)', 'NEMA 17 stepper with built-in 300 mm T8 screw, 8 mm lead, brass nut, with its cable', 1, 1, 'Raises the lift', 'https://www.amazon.com/Usongshine-Nema17-Stepper-17HS4401-Printer/dp/B089G4HZT8', 'product', 30, 'Pick the 300 mm option. The body must be 40 mm tall or less. Backup: Olimex SM-300L, 20 EUR and in stock on Dec 10, but it ships from Bulgaria.'),
('Order first (checks the fit)', '8 mm x 300 mm hardened rods (2) with 4 bearing blocks (SC8UU type) and end supports', 1, 1, 'Guides the lift', 'https://www.zyltech.com/8mm-hardened-rod-rail-kit-w-bearing-block-support-300mm-400mm-500mm-or-600mm/', 'product', 22, '$21.45 on Dec 14. Choose 300 mm. Blocks, not loose bearings. The end supports in the kit are not used.'),
('Order first (checks the fit)', '6 in square lazy-susan bearing, 5/16 in thick', 1, 1, 'Lets the carousel turn', 'https://www.homedepot.com/p/Everbilt-6-in-Square-Lazy-Susan-Turntable-with-400-lb-Load-Rating-49548/203661089', 'product', 8, ''),
('Order first (checks the fit)', '5 kg bar load cell, 80 x 12.7 x 12.7 mm, with HX711 board', 1, 1, 'Weighs each module and feels it latch', 'https://www.walmart.com/ip/21363969442', 'product', 9, '$8.74 on Dec 14. The listing gives 80 x 12.7 x 12.7 mm but not the holes: check for 2 M4 and 2 M5. A 55 mm cell will not fit'),
('Electronics', 'ESP32 DevKitC-32E', 1, 1, 'Dock controller', 'https://www.digikey.com/en/products/result?keywords=ESP32-DEVKITC-32E', 'search', 8, ''),
('Electronics', 'ESP32-C3 mini board', 1, 1, 'Controller inside the module', A('ESP32-C3 super mini development board'), 'search', 5, '22.5 x 18 mm size'),
('Electronics', 'TMC2209 stepper driver', 2, 2, 'One drives the lift motor, one drives the carousel motor', A('BIGTREETECH TMC2209 V1.3'), 'search', 14, 'About $7 each. Set the current on each with its small pot and a meter: 1.2 A for the lift, 1.0 A for the carousel'),
('Electronics', 'NEMA 17 stepper motor, 40 mm body, 1.7 A, 5 mm D shaft, with cable (17HS4401 type)', 1, 1, 'Turns the carousel disc directly (no belt)', A('NEMA 17 stepper motor 17HS4401 40mm 1.7A with cable'), 'search', 12, 'Seen at $10 to $12 on Dec 14; not checked on a page. Body 40 mm or less, 5 mm shaft with a flat, 24 mm shaft or longer, 31 mm hole pattern. The cable should be 40 cm or more'),
('Electronics', 'MG90S micro servo (one 3 pack)', 3, 2, '1 release finger, 1 pouch latch, 1 spare', A('MG90S metal gear micro servo 3 pack'), 'search', 10, ''),
('Electronics', 'PN532 NFC reader', 1, 1, 'Reads the module tag', A('PN532 NFC module V3'), 'search', 10, ''),
('Electronics', 'NTAG 424 DNA tags, 24 mm, adhesive', 10, 2, 'Signed ID on each module', 'https://store.gototags.com/fpc-nfc-tag-ntag-424-dna-24-mm-circle/', 'product', 13, '$1.28 each on Dec 14, and 10 is the smallest order. Must say NTAG 424 DNA. NTAG213 and NTAG215 will not work for the signed ID'),
('Battery and charging', '1S LiPo 400 mAh with JST plug', 1, 1, 'Powers the module', 'https://www.sparkfun.com/products/13851', 'product', 8, '$7.98 on Dec 14. 37 x 27 x 5 mm. Check that the plug matches and that + and - are the right way round'),
('Electronics', 'Low-force spring pogo pins, 2 mm body or less, about 35 g, 10 or more', 4, 4, 'Charge contacts in the cups, 2 per cup (10 for all five cups)', 'https://www.digikey.com/en/products/filter/contacts-spring-loaded-pogo-pins-and-pressure/311', 'search', 8, 'Two ordinary 180 g test pins push harder than a module weighs and would lift it. Check the force before you buy. Body 2 mm wide and 12 mm long, plunger 4 mm of travel, as drawn.'),
('Electronics', 'M3 ring terminals, small', 1, C['screws']['button-brass M3 x 8'], 'Wires from the charge contacts to the charger board, one per screw', A('M3 ring terminal 22-16 AWG'), 'search', 5, ''),
('Fasteners', 'M3 x 8 brass button or pan head screws', 1, C['screws']['button-brass M3 x 8'], 'Charge contacts under each module: 2 per module, 6 for three', A('M3x8 brass button head screws'), 'search', 6, 'Brass, so the contact is good. They go through the tub floor with an M3 nut from the kit'),
('Battery and charging', 'TP4056 USB-C charger board with protection', 1, 1, 'Charges the cell', A('TP4056 USB-C charger module with protection'), 'search', 3, 'It ships set to about 1 A, which is too fast for a 400 mAh cell. Change its small current resistor to 3 k before the first charge'),
('Electronics', 'Micro limit switch with lever, 10 pack', 1, 6, '2 lift end stops, 1 carousel home, 3 pouch sensors, 4 spares', A('micro limit switch KW12 lever 10 pack'), 'search', 6, '12.8 x 5.8 mm body, holes 6.5 mm apart'),
('Electronics', '3 mm LED and resistor kit', 1, 2, 'Ready and armed lights', A('3mm LED resistor kit'), 'search', 6, 'Needs these resistors: 220 ohm, 3 k, 3.3 k, 6.8 k, 10 k and 33 k'),
('Electronics', 'Perfboard 70 x 90 mm and female header strips', 1, 1, 'Carries the ESP32 and the drivers', A('perfboard 7x9cm female header kit'), 'search', 9, 'New on the list'),
('Battery and charging', '5 V boost converter board, small (MT3608 type)', 1, 1, 'Turns the cell into 5 V for the latch servo', A('MT3608 boost converter module'), 'search', 6, 'The servo needs about 4.8 V and the cell gives 3.3 to 4.2 V. Set it to 5.0 V with a meter before you connect the servo. Tape it in the tub: it has no printed seat'),
('Battery and charging', 'LiPo-safe charging bag, small', 1, 1, 'Charge and store the cell in it', A('small lipo safe bag'), 'search', 8, 'Charge on a hard surface with a person watching'),
('Battery and charging', 'USB-C cable and a 5 V USB wall charger, 1 A or more', 1, 1, 'Charges the module through the TP4056 board', A('USB-C cable and 5V wall charger'), 'search', 12, 'A phone charger is fine'),
('Battery and charging', 'Micro-USB data cable', 1, 1, 'Loads firmware on the dock ESP32', A('micro USB data cable'), 'search', 5, 'It must carry data. The small ESP32-C3 board uses the USB-C cable'),
('Electronics', 'Electrolytic capacitor assortment, with 100 uF 35 V and 470 uF 16 V', 1, 3, 'One across each motor driver 12 V pins (two), one across the servo 5 V', A('electrolytic capacitor assortment kit 35V'), 'search', 6, 'Without the 35 V one, the motor driver can be damaged'),
('Payload', 'Small zip pouch, about 92 x 58 x 23 mm', 2, 2, 'Holds the payload, one per module', A('small zipper pouch 4x3 inch'), 'search', 6, 'Sew or tie the cord loop to it'),
('Power and wiring', '12 V 5 A power adapter, 5.5 x 2.1 mm plug', 1, 1, 'Powers the dock', A('12V 5A power supply adapter 5.5x2.1mm UL listed'), 'search', 18, 'Buy a UL listed one'),
('Power and wiring', 'Barrel jack to screw terminal, 5.5 x 2.1 mm', 1, 1, 'Connects the adapter', A('5.5x2.1mm female barrel jack screw terminal'), 'search', 5, 'New on the list'),
('Power and wiring', '12 V to 5 V buck converter, 10 A', 1, 1, 'Makes 5 V', 'https://www.walmart.com/ip/3542631473', 'product', 11, '$10.89 on Dec 14. Any 10 A one is fine if the case is 62 x 44 mm or smaller'),
('Power and wiring', 'Jumper wires and JST plugs with the wires already attached', 1, 1, 'Signal wiring', A('dupont jumper wires JST connector kit'), 'search', 12, ''),
('Power and wiring', 'Inline blade fuse holder with 5 A blade fuses (a few)', 1, 1, 'In the red 12 V wire right after the adapter jack: cuts power if a wire shorts', A('inline blade fuse holder 5A 16AWG ATC'), 'search', 6, 'A 5 A fuse: the adapter can give 5 A and the wires are thin'),
('Power and wiring', 'Rocker switch, 12 V 10 A, panel mount', 1, 1, 'Main on and off for the dock, in the 12 V wire after the fuse', A('rocker switch SPST 12V 10A snap in'), 'search', 5, 'Cut a 20 x 13 mm hole in the back panel or the tray rim: it needs a place to sit'),
('Power and wiring', 'Lever-nut wire connectors, 2, 3 and 5 way (Wago type)', 1, 1, 'Join the 12 V, 5 V and ground wires to the drivers, buck converter and servo without a tangle of solder', A('lever nut wire connectors assortment 2 3 5 way'), 'search', 7, 'For 22 AWG wire'),
('Power and wiring', 'Thin flexible wire, 28 AWG silicone, 6 colours', 1, 1, 'Wiring inside the modules, where 22 AWG is too stiff', A('28 AWG silicone wire 6 colors'), 'search', 8, 'Wire from the charge screws to the charger board, the cell, the servo and the LEDs'),
('Power and wiring', 'JST-PH 2 mm 2 pin plug and socket pigtails, 10 pairs', 1, 3, 'Lets each module battery and board unplug instead of being soldered in', A('JST PH 2.0 2 pin connector pigtail 10 pairs'), 'search', 6, 'Must be 2 mm PH: the LiPo plug and the jumper-kit plugs may be a different size, so check'),
('Power and wiring', '22 AWG silicone wire, red and black, 5 m each', 1, 1, '12 V and 5 V wiring', A('22 AWG silicone wire red black'), 'search', 9, ''),
('Power and wiring', 'Old Ethernet patch cable, 3 m or longer', 1, 1, 'Cut it up for the long signal runs: scale board on the moving lift, tag reader, top switch and release servo signal', A('ethernet patch cable stranded 10 ft'), 'search', 6, 'Must be a flexible patch cable, which has stranded wires. Stiff wall cable breaks when it bends. Signals only: use the 22 AWG wire for all power'),
('Power and wiring', 'Small zip ties, 2.5 mm', 1, 12, 'Hold boards and cables', A('2.5mm zip ties 100 pack'), 'search', 4, 'New on the list'),
('Fasteners', 'M3 socket cap screws with nuts, kit with 8, 10, 12, 16, 20 and 30 mm', 1, 1, f"Needs {C['screws']['cap M3 x 8']} x 8, {C['screws']['cap M3 x 10']} x 10, {C['screws']['cap M3 x 12']} x 12, {C['screws']['cap M3 x 16']} x 16, {C['screws']['cap M3 x 20']} x 20, {C['screws']['cap M3 x 30']} x 30 and {C['nuts']['M3']} nuts", A('M3 socket head cap screw kit 8 10 12 16 20 30mm nuts'), 'search', 15, 'The kit on the old list has no 8 or 30 mm screws. Check the lengths and counts.'),
('Fasteners', 'M3 flat head screws, 8 and 16 mm', 1, 1, f"{C['screws']['flat M3 x 16']} x 16 through the deck, {C['screws']['flat M3 x 8']} x 8 for the saddle", A('M3 flat head countersunk screw assortment'), 'search', 9, 'New on the list'),
('Fasteners', 'M3 x 12 button head screws', 1, C['screws']['button M3 x 12'], 'Turntable plates to the stand and the hub', A('M3x12 button head screws'), 'search', 5, 'New. Cap heads are too tall here: the two plates would collide as they turn'),
('Fasteners', 'M3 brass heat-set inserts, 5.7 mm long, for a 4.0 mm hole, 50 or more', 1, C['inserts'], 'Threads in the printed parts', A('M3 x 5.7 heat set insert 4.0mm hole ruthex'), 'search', 11, 'Size RX-M3x5.7. Prusa sells the same size, but lists 4 to 7 business days before it ships'),
('Fasteners', 'M4 x 35 mm socket cap screws, 8 or more', 1, 8, 'Bearing blocks', 'https://www.zoro.com/zoro-select-m4-070-socket-head-cap-screw-socket-plain-18-8-stainless-steel-35-mm-length-50-pk-m510500400035/i/G5346451/', 'product', 7, 'Most M4 kits stop at 30 mm, so buy this length on its own. Pack of 50'),
('Fasteners', 'M4 screw kit with nuts. Must include 16 mm (2) and nuts (8)', 1, 1, 'Load cell, and nuts for the bearing block screws', A('M4 socket head cap screw assortment kit with nuts'), 'search', 9, ''),
('Fasteners', 'Aluminium M5 x 20 socket cap screws (4) and aluminium M5 nuts (8)', 1, 1, 'The latch studs on each module. Aluminium saves about 8 g', A('aluminum M5x20 socket head cap screw and M5 aluminum nut 10 pack'), 'search', 9, 'Must be a socket cap head: the latch grips under it'),
('Fasteners', 'M5 x 16 socket cap screws (2), steel', 1, 2, 'Load cell', A('M5x16 socket head cap screws'), 'search', 2, 'Steel, not aluminium. A hardware store sells them singly'),
('Fasteners', 'M2 self-tapping screws, 8, 10 and 12 mm', 1, 10, 'Switches and servos', A('M2 self tapping screw assortment pan head 8 10 12mm'), 'search', 7, 'New on the list'),
('Fasteners', 'No. 6 x 3/4 in pan head wood screws', 1, C['screws']['wood #6 x 19'], 'Everything on the plywood base and posts', A('#6 x 3/4 pan head wood screws 100'), 'search', 7, 'New on the list'),
('Fasteners', 'No. 6 x 1-1/4 in pan head wood screws', 1, C['screws']['wood #6 x 32'], 'Carousel stand, back panel buttons', A('#6 x 1-1/4 pan head wood screws'), 'search', 6, 'New on the list'),
('Fasteners', 'Compression spring assortment', 1, 2, '5 x 15 mm soft one for the latch, 7 x 12 to 15 mm for the carousel index', A('compression spring assortment kit'), 'search', 8, 'The latch spring should push about 3 N (300 g)'),
('Frame', '3/4 in plywood, 2 x 4 ft', 1, 1, 'Base, 600 x 420 mm', 'https://www.homedepot.com/s/3%2F4%20in%20plywood%202x4', 'search', 25, 'Ask the store to cut it'),
('Frame', '1/4 in plywood, 2 x 2 ft', 1, 1, 'Deck, 420 x 420 mm', 'https://www.homedepot.com/p/Columbia-Forest-Products-1-4-in-x-2-ft-x-2-ft-PureBond-Poplar-Plywood-Project-Panel-Free-Custom-Cut-Available-2908/204853843', 'product', 10, 'Any flat 1/4 in plywood works'),
('Frame', 'Second 1/4 in plywood, 2 x 2 ft', 1, 1, 'Back panel, 380 x 350 mm. Only a cover, it holds nothing up', 'https://www.homedepot.com/s/1%2F4%20in%20plywood%202x2', 'search', 10, 'Cardboard or foam board also works'),
('Frame', '3/4 in square dowel, 48 in', 2, 4, 'Four deck posts, 360 mm each', 'https://www.homedepot.com/s/3%2F4%20square%20dowel%2048', 'search', 8, 'New on the list. Three posts fit in one 48 in length, so buy 2'),
('Frame', 'Stick-on rubber feet, 10 mm tall, 6 or more', 1, 6, 'Lift the base so the carousel screws underneath do not touch the table', A('adhesive rubber feet 10mm tall'), 'search', 5, 'New on the list'),
('Frame', 'Clear acrylic 3 mm, 380 x 350 mm', 1, 1, 'Front window (optional for the demo)', A('clear acrylic sheet 1/8 inch 16x16'), 'search', 20, 'Buy 16 x 16 in and cut it down'),
('Drone mount', '6 mm OD x 4 mm ID carbon tube, 500 mm', 2, 4, 'Four mount legs, 138 mm each', A('carbon fiber tube 6mm OD 4mm ID 500mm'), 'search', 11, 'New. Three legs per tube'),
('Drone mount', '25 mm hook-and-loop strap, 600 mm long, pack of 3 or more', 1, 3, 'Two hold the mount on the drone. One is spare', A('1 inch hook and loop cinch strap 24 inch'), 'search', 9, 'New on the list'),
('Drone mount', 'Foam tape, 2 mm double sided, and 6 mm foam pad', 1, 1, 'Boards in the module, pads under the drone', A('double sided foam tape 2mm'), 'search', 8, 'New on the list'),
('Drone mount', '1 in (25 mm) webbing or cord, 0.5 m', 1, 2, 'Loop on the pouch, and a tie that holds the pouch in the second module until it gets a servo', A('1 inch nylon webbing'), 'search', 5, ''),
('Printing', 'PLA, 1 kg', 1, 1, f"Needs {g['PLA']:.0f} g. The spare {1000 - g['PLA']:.0f} g covers one failed carousel disc, the biggest PLA part", A('PLA filament 1kg 1.75mm'), 'search', 13, 'Must be a full 1 kg spool'),
('Printing', 'PETG, 1 kg', 1, 1, f"Needs {need:.0f} g: the parts plus the {TEST:.0f} g test piece, without the optional Matrice 4TD saddle. The spare {1000 - need:.0f} g covers one failed lift carriage, the biggest PETG part", A('PETG filament 1kg 1.75mm'), 'search', 20, 'Must be a full 1 kg spool'),
('Glue and tools', '5-minute epoxy, and medium threadlocker', 1, 1, 'Mount legs and feet. Threadlocker on the M5 stud nuts', A('5 minute epoxy'), 'search', 10, 'New on the list'),
('Payload', 'Practice payload: gauze roll, or sealed bags of rice', 1, 1, 'Test weights for the modules. Dummy contents only', A('gauze roll'), 'search', 5, 'Make one of 70 to 80 g and one that is too heavy'),
('Glue and tools', 'Digital scale, 600 g x 0.1 g', 1, 1, 'Weigh the modules', A('digital pocket scale 600g 0.1g'), 'search', 7, ''),
]
T = [  # tool, why, price if you have to buy it, needed or handy
('Soldering iron with a fine tip, stand and solder', 'Joins wires and melts in the brass inserts', 25, 'needed'),
('Wire stripper, 20 to 30 AWG', 'Strips the 22 AWG wire', 10, 'needed'),
('Side cutters', 'Trim wires, zip ties and print supports', 7, 'needed'),
('Multimeter', 'Set the 5 V converter before connecting anything, and find shorts', 15, 'needed'),
('Digital calipers, 150 mm', 'Measure bought parts before printing their holders', 12, 'needed'),
('Hex keys: 2, 2.5, 3 and 4 mm', 'M3, M4 and M5 screws', 8, 'needed'),
('Small Phillips screwdrivers', 'M2 and wood screws', 8, 'needed'),
('Drill with 2.5, 3.4, 4 and 5 mm bits, and a countersink', 'Holes in the plywood and the deck', 45, 'needed'),
('Fine saw or jigsaw', 'Dowels, the deck opening and the carbon tube', 20, 'needed'),
('Tape measure and square', 'Mark the boards', 10, 'needed'),
('Hobby knife', 'Clean up prints', 5, 'needed'),
('Solder, rosin core, 0.8 mm', 'All soldered joints', 8, 'needed'),
('Solder wick (braid)', 'Remove extra solder', 5, 'needed'),
('Desoldering pump (solder sucker)', 'Undo a joint', 8, 'needed'),
('Flux pen', 'Cleaner joints', 7, 'needed'),
('Tip cleaner (brass wool)', 'Keeps the iron tip working', 6, 'needed'),
('Helping hands or a board holder', 'Hold work while soldering', 10, 'needed'),
('Fine tweezers', 'Small parts and thin wires', 10, 'needed'),
('Sandpaper, 120 and 220 grit, or a deburring tool', 'Clean hole edges, sand the tube ends wet', 6, 'needed'),
('Wrenches: 5.5, 7 and 8 mm, or one small adjustable wrench', 'M3, M4 and M5 nuts', 8, 'needed'),
('Small pliers and tweezers', 'Hold nuts and small wires', 10, 'needed'),
('Safety glasses, dust mask and gloves', 'Drilling, and carbon tube dust', 12, 'needed'),
('Heat-shrink tube and electrical tape', 'Cover every soldered joint', 8, 'needed'),
('Crimping tool for JST and Dupont plugs', 'Only if you make your own plugs. The wires on this list come with plugs attached', 22, 'handy'),
('3D printer, 0.4 mm nozzle. The carousel disc needs a bed of 382 mm or more (Kobra 3 Max)', 'Prints all the parts', 0, 'needed'),
('Clamps, two', 'Hold boards while drilling', 10, 'handy'),
]
LATER = {'Second 1/4 in': '', 'Clear acrylic': 'optional front window'}
HOME = {'Old Ethernet': '', 'Foam tape': 'no foam pad? Use craft foam', 'No. 6 x 1-1/4': 'about 10 screws, No. 6 only', 'Practice payload': '', 'USB-C cable': '', 'Micro-USB': '', 'Small zip pouch': '', '12 V 5 A': 'must be 12 V, 5 A and UL marked', 'Small zip ties': '', 'Stick-on': 'scrap blocks at least 10 mm tall also work', '1 in (25 mm) webbing': 'strong cord also works', '5-minute': '', 'Digital scale': 'a school science lab has one'}
def tier(r):
    for k in LATER:
        if r[1].startswith(k): return 'later'
    for k in HOME:
        if r[1].startswith(k): return 'home'
    return 'buy'
tot = sum(r[7] for r in L if tier(r) == 'buy'); home = sum(r[7] for r in L if tier(r) == 'home'); later = sum(r[7] for r in L if tier(r) == 'later'); tools = sum(t[2] for t in T if t[3] == 'needed'); new = []
def tidy(n): return re.sub(r'^New( on the list)?\.? ?|New on the list\.? ?', '', n).strip()
L = [(*r[:8], tidy(r[8])) for r in L]
with open('ORDER-LIST.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['when', 'group', 'item', 'buy', 'used in build', 'purpose', 'link', 'link type', 'line price est USD', 'note'])
    W = {'buy': 'buy now', 'home': 'use from home or borrow', 'later': 'later'}
    w.writerows([W[tier(r)], *r] for r in L)
    w.writerows(['borrow first' if t[3] == 'needed' else 'optional', 'Tools', t[0], 1, 1, t[1], A(t[0]), 'search', t[2], ''] for t in T)
    w.writerows(['print', 'Printed parts', r['name'], r['qty'], r['qty'], f"{r['mat']}, {r['slice']['grams']:.0f} g each, {r['slice']['time']}", 'out/stl/' + r['file'], 'file', 0, 'only if you use that drone' if r['id'] in ('saddle-m4td', 'saddle-any') else ''] for r in P)
def table(k):
    out = []
    for grp in dict.fromkeys(r[0] for r in L if tier(r) == k):
        out.append(f'\n### {grp}\n\n| Item | Buy | What it is for | Est. $ | Link | Note |\n|---|---|---|---|---|---|')
        for r in L:
            if r[0] == grp and tier(r) == k:
                why = next((v for d in (LATER, HOME) for q_, v in d.items() if r[1].startswith(q_)), '')
                out.append(f"| {r[1]} | {r[2]} | {r[4]} | {r[7]} | [{r[6]}]({r[5]}) | {'. '.join(x.rstrip('.') for x in (why[:1].upper() + why[1:], r[8]) if x)} |")
    return out
o = [f"""# Full parts list

Everything for one dock, two identical modules (electronics for one) and the Skydio X10 mount. Screws and printed parts are counted from the CAD.

| | Estimated cost |
|---|---|
| Buy now | **${tot}** |
| Use from home or borrow (if you had to buy it all: ${home}) | $0 |
| Later, not needed for the demo | ${later} |
| Tools, borrow first (if you had to buy every needed one: about ${tools}) | $0 |

- Prices are estimates before tax and shipping. A "product" link goes to one listing. A "search" link opens a search, so check the size in the note before buying.
- Order the first group first. Measure those four parts with calipers before printing the parts that hold them.
- The carousel is turned by hand, so its motor and second driver are not here.

## 1. Buy now"""] + table('buy') + ['\n## 2. Use from home or borrow'] + table('home')
o += ['\n## 3. Tools\n\nBorrow these first. The price is what each costs if you have to buy it.\n\n| Tool | What it is for | Est. $ | Needed? |\n|---|---|---|---|'] + [f'| {t[0]} | {t[1]} | {t[2]} | {t[3]} |' for t in T]
o += [f"""\n## 4. Printed parts

{sum(r['qty'] for r in P)} pieces. Sizes, supports and print settings are in `PRINT-LIST.md`.

| Part | Pieces | Material | Slicer g each (estimate) | Time each |
|---|---|---|---|---|"""] + [f"| {r['name']}{' (only if you use that drone)' if r['id'] in ('saddle-m4td', 'saddle-any') else ''} | {r['qty']} | {r['mat']} | {r['slice']['grams']:.0f} | {r['slice']['time']} |" for r in sorted(P, key=lambda r: (r['step'], r['name']))]
o += ['\n## 5. Spares worth having\n\n- The packs above already leave spares of screws, nuts, inserts, switches, LEDs, springs and servos (1).\n- One spare ESP32 DevKitC (about $8) and one spare TMC2209 driver (about $7) are worth buying if the demo date is close, because either one failing stops the dock.\n\n## 6. Later, not needed for the demo'] + table('later')
open('ORDER-LIST.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n')
exec(open('final_list.py', encoding='utf8').read())
def hm(t):
    import re
    d = dict((b, int(a)) for a, b in re.findall(r'(\d+)([dhms])', t)); return d.get('d', 0) * 24 + d.get('h', 0) + d.get('m', 0) / 60
H = sum(hm(r['slice']['time']) * r['qty'] for r in P)
o = [f"""# Print list

{len(P)} different parts, {sum(r['qty'] for r in P)} pieces, about **{H:.0f} hours** and **{g['PLA']:.0f} g PLA + {g['PETG']:.0f} g PETG** by the Anycubic Slicer's own estimate (nothing printed or weighed yet; weigh each part into `weigh-in.csv` and the "Measured" column fills in) (Kobra 3 Max, 0.4 nozzle, 0.20 mm Standard). The test piece is extra.

- The STL files in `out/stl` are already turned the right way up. Do not rotate them.
- Supports: only the two parts marked "yes" (tree supports, 40 degrees).
- The carousel disc is 382 mm wide, so it needs the Kobra 3 Max bed (420 mm). It is the only part that does.
- Settings: slicer default, except the four parts marked "strong": 4 walls and 40 % infill, because they carry the load. Grams and times below already use those settings.
- Printer tolerance: holes are drawn 0.3 to 0.4 mm over size, inserts 4.0 mm. **Print `tolerance-test-plate.stl` and `tolerance-test-tongue.stl` in PETG first** (29 g, about 1 h 20 min) and follow `TOLERANCES.md`.

| File | Pieces | Material | Size mm | Supports | Slicer g each (estimate) | Measured g each | Time each | Build step | Settings |
|---|---|---|---|---|---|---|---|---|---|"""]
WM = {x['key']: x['measured g each'] for x in csv.DictReader(open('weigh-in.csv', encoding='utf-8')) if x['measured g each'].strip()} if os.path.exists('weigh-in.csv') else {}   # filled by hand, see weigh-in.csv
for r in sorted(P, key=lambda r: (r['step'], r['name'])): s = r['slice']; o.append(f"| {r['file']} | {r['qty']} | {r['mat']} | {' x '.join(f'{v:g}' for v in r['size'])} | {'yes' if r['support'] else 'no'} | {s['grams']:.0f} | {WM.get(r['id'], 'not weighed')} | {s['time']} | {r['step']} | {'strong' if r.get('strong') else 'default'} |")
open('PRINT-LIST.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n')
mod = sum(r['slice']['grams'] for r in P if r['id'].startswith('mod-')); mnt = sum(r['slice']['grams'] * (4 if r['id'].startswith('foot') else 1) for r in P if r['id'] in ('latch-core', 'latch-slide', 'saddle-x10') or r['id'].startswith('foot'))
print(tot, home, later, tools, g, round(H), 'module printed', mod, 'mount printed', mnt, 'new', len(new))

# every screw, with its tool
S = {'cap M3': ('Socket cap', '2.5 mm hex key'), 'flat M3': ('Flat head (countersunk)', '2 mm hex key'), 'button M3': ('Button head', '2 mm hex key'), 'button-brass M3': ('Brass button head', '2 mm hex key'), 'cap M4': ('Socket cap', '3 mm hex key'),
 'cap M5': ('Socket cap', '4 mm hex key'), 'stud M5': ('Socket cap, used as the latch stud', '4 mm hex key and 8 mm wrench'), 'pan M2': ('Pan head, self-tapping', 'Phillips PH0 or PH1'), 'wood #6': ('Pan head wood screw', 'Phillips PH2')}
W = {'cap M3 x 8': 'Motors, module lid and pouch frame, charge posts', 'cap M3 x 10': 'Carousel cups, carousel motor (4, later)', 'cap M3 x 12': 'Disc, corner guides', 'cap M3 x 16': 'Lead nut, release post, load cell overload stop', 'cap M3 x 20': 'Rod clamps', 'cap M3 x 30': 'Index knob', 'flat M3 x 16': 'Under the deck', 'flat M3 x 8': 'Drone saddle', 'button M3 x 12': 'Turntable plates',
 'button-brass M3 x 8': 'Charge contacts', 'cap M4 x 35': 'Bearing blocks', 'cap M4 x 16': 'Lift platform', 'cap M5 x 16': 'Load cell', 'stud M5 x 20': 'Module lids', 'pan M2 x 8': 'Servos', 'pan M2 x 10': 'Pouch switch', 'pan M2 x 12': 'End-stop switches', 'pan M2 x 6': 'Servo arms, come with the servos', 'wood #6 x 19': 'Base and posts (3/4 in)', 'wood #6 x 32': 'Carousel stand, back panel (1-1/4 in)'}
assert set(W) == set(C['screws']), set(W) ^ set(C['screws'])
o = ['# Every screw, and the tool for it\n\nCounted from the CAD for one dock, two modules and the X10 mount.\n\n| Screw | Head | How many | Tool | Where |\n|---|---|---|---|---|']
for k in sorted(W, key=lambda k: (k.split()[1], k.split()[0], int(k.split()[3]))): t, s, _, l = k.split(); h, tool = S[f'{t} {s}']; o.append(f"| {'No. 6' if s == '#6' else s} x {l} mm | {h} | {C['screws'][k]} | {tool} | {W[k]} |")
o.append(f"""
| Nut or insert | How many | Tool |
|---|---|---|
| M3 nut | {C['nuts']['M3']} | 5.5 mm wrench or pliers |
| M4 nut | {C['nuts']['M4']} | 7 mm wrench |
| M5 nut | {2 * C['screws']['stud M5 x 20']} | 8 mm wrench |
| M3 brass insert, 5.7 mm long | {C['inserts']} | Soldering iron, fine cone tip or an M3 insert tip |

## Drill bits

| Bit | For |
|---|---|
| 2.5 mm | Pilot holes for No. 6 screws, 15 mm deep |
| 3.4 mm | M3 holes through the deck |
| 4 mm | No. 6 holes through the base, under the carousel stand |
| Countersink | Flat M3 heads, level with the top of the deck |

**To buy or borrow:** hex keys 2, 2.5, 3 and 4 mm; Phillips PH0, PH1 and PH2; wrenches 5.5, 7 and 8 mm; the drill bits above; a soldering iron. Printed holes need no drilling.""")
open('SCREWS.md', 'w', encoding='utf-8').write('\n'.join(o) + '\n')
