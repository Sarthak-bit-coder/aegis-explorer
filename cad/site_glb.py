"""One GLB per website part id, following docs/CAD-IMPORT.md: mm, Y up, origin at the part's home position on the site today."""
import sys, json, csv; sys.path.insert(0, '.')
from pathlib import Path
import numpy as np, trimesh
from t import build
from aegis.core import *
MAP = {'base': ['base'], 'deck': ['deck'], 'deck-posts': ['post0', 'post1', 'post2', 'post3'], 'corner-brackets': 'corner', 'lift-motor': ['lift-motor'], 'lift-motor-bracket': ['lift-motor-bracket'],
 'rod-holders': 'rod-foot rod-top', 'smooth-rods': ['rod-a', 'rod-b'], 'limit-switches': 'switch- stop-', 'lift-carriage': 'carriage nut-bracket lead-nut bearing-a bearing-b', 'load-cell': 'load-cell hx711 tape-hx711',
 'load-cell-mount': ['platform'], 'carousel-motor-bracket': ['cage'], 'carousel-motor': ['carousel-motor'], 'turntable-bearing': ['bearing-low', 'bearing-high'], 'carousel-disc': ['disc', 'hub'], 'slot-cups': 'cup charge-post pogo',
 'controller-tray': ['elec-tray'], 'controller': ['controller', 'perfboard'], 'driver-boards': 'driver', 'buck': ['buck'], 'cable-clips': 'clip', 'nfc-mount': ['nfc-bracket'], 'nfc-reader': ['nfc-reader'],
 'release-pin-holder': ['release-post'], 'release-pin': ['release-servo', 'release-finger'], 'funnel': 'guide', 'enclosure-panels': 'panel-back panel-foot panel-button', 'front-door': ['panel-front'], 'carousel-index': 'index-', 'power-jack': ['dc-jack'],
 'adapter-plate': 'latch- leg foot pad saddle-x10',
 'cart-shell-lower': ['mod-tub'], 'cart-shell-upper': ['mod-lid'], 'cart-cradle': ['mod-frame'], 'cart-hook': ['mod-latch'], 'cart-servo': ['mod-servo'], 'cart-lipo': ['mod-lipo'], 'cart-charger': ['mod-charger'], 'cart-esp32': ['mod-esp32'],
 'cart-switch': ['mod-switch'], 'cart-nfc-tag': ['mod-tag'], 'cart-leds': 'mod-led', 'pouch': ['mod-pouch']}
GONE = {'cart-rail-block': 'replaced by two steel studs on the lid', 'cart-catch': 'replaced by the slide in the drone mount', 'cart-tray': 'boards sit in the tub', 'cart-battery-sled': 'cell sits in the tub', 'cart-cradle-light': 'one frame for both versions', 'cart-pogo-pads': 'two brass M3 screws, drawn with the tub screws', 'lead-screw': 'part of lift-motor', 'centering-arms': 'not in this CAD, corner guides do the job', 'arm-servos': 'not in this CAD', 'door-fittings': 'panel lifts out', 'door-hinges': 'panel lifts out', 'x10-bracket': 'see adapter-plate and the saddles', 'm4td-plate': 'see out/step/saddle-m4td.step'}
from aegis.check import DRONE
m = build(); homes = json.load(open('build/homes.json')); O = Path('out/glb-site'); O.mkdir(parents=True, exist_ok=True); used, rows = set(), []
for sid, sel in MAP.items():
    ps = [p for p in m.parts.values() if not p.group.startswith('alt') and (p.id in sel if isinstance(sel, list) else any(p.id.startswith(s) for s in sel.split()))]
    assert ps, sid; h = np.array(homes.get(sid, [0, 0, 0]), float); ms = []
    cart = all(p.group == 'cart' for p in ps)
    S = [(p.solid, p.group) for p in ps]
    if sid == 'cart-shell-upper': S += [(fix_solid(f), 'cart') for f in m.fix if f.kind == 'stud']
    if sid == 'cart-shell-lower': S += [(fix_solid(f), 'cart') for f in m.fix if f.kind == 'button-brass']
    for s, g in S:
        if g in ('drone', 'slide'): s = DRONE * s
        v, f = s.tessellate(.15, .3); v = np.array([tuple(q) for q in v]); up = -30 if cart else 20
        ms.append(trimesh.Trimesh(np.stack([v[:, 0], v[:, 2] + up, -v[:, 1]], 1) - h, np.array(f)))
    trimesh.util.concatenate(ms).export(O / f'{sid}.glb'); used |= {p.id for p in ps}
    b = trimesh.util.concatenate(ms).bounds + h; rows.append([sid, 'new id, home 0 0 0' if sid not in homes else 'replaces the site part', 'cartridge' if cart else 'dock', ' '.join(f'{x:g}' for x in h), ' '.join(f'{x:.1f}' for x in b.flatten()), ' '.join(p.id for p in ps)])
S = [m.parts['lite-basket'].solid, m.parts['mod-lid'].solid] + [fix_solid(f) for f in m.fix if f.kind == 'stud']; ms = []
for q in S: v, f = q.tessellate(.15, .3); v = np.array([tuple(k) for k in v]); ms.append(trimesh.Trimesh(np.stack([v[:, 0], v[:, 2] - 30, -v[:, 1]], 1), np.array(f)))
t = trimesh.util.concatenate(ms); t.export(O / 'module-lite.glb'); rows.append(['module-lite', 'new: the Lite module, whole', 'cartridge', '0 0 0', ' '.join(f'{x:.1f}' for x in t.bounds.flatten()), 'lite-basket mod-lid studs'])
rows += [[k, 'remove or hide: ' + v, '', '', '', ''] for k, v in GONE.items()]
with open(O / 'id-map.csv', 'w', newline='') as f: w = csv.writer(f); w.writerow(['site id', 'what to do', 'frame', 'home subtracted (mm)', 'bounds in that frame (mm)', 'CAD parts inside']); w.writerows(rows)
print(len(MAP), 'files; CAD parts in no file:', [p.id for p in m.parts.values() if p.id not in used and not p.group.startswith('alt')])
