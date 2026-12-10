"""Write STEP, GLB, DXF, the order list data and the hole tables into out/."""
import sys, json, csv, math; sys.path.insert(0, '.')
from pathlib import Path
from collections import Counter, defaultdict
import numpy as np, trimesh
from build123d import *
from t import build
from aegis import check
from aegis.core import *
from views import COL, render, assembly
from printset import slug, groups
O = Path('out'); (O/'step').mkdir(exist_ok=True); (O/'glb').mkdir(exist_ok=True); (O/'cut').mkdir(exist_ok=True); (O/'img').mkdir(exist_ok=True)
m = build(); sc = dict(check.scenes())['module latched, lift down']
def lab(s, p, loc, suf=''):
    q = loc * s; q = q.solids()[0] if len(q.solids()) == 1 else Compound(q.solids()); q.label = p.name + suf; q.color = Color(*[c/255 for c in COL[p.mat]]); return q
def comp(name, sel, screws=True, scene=sc, only=None):
    out = [lab(p.solid, p, l, s) for p in m.parts.values() if sel(p.group) for s, l in scene.get(p.group, []) if only is None or only(p, s)]
    if screws:
        for i, f in enumerate(m.fix):
            if sel(f.group):
                for s, l in scene.get(f.group, []):
                    if only is None or only(None, s):
                        q = l * fix_solid(f); q = Compound(q.solids()); q.label = f'{f.size} x {f.L:g} {f.kind} screw'; q.color = Color(.5, .52, .55); out.append(q)
    c = Compound(label=name, children=out); return c
I = {'cart': [('', Pos(0, 0, 0))], 'drone': [('', Pos(0, 0, 0))], 'slide': [('', Pos(0, 0, 0))]}
export_step(comp('Aegis dock, full assembly', lambda g: not g.startswith('alt')), str(O/'step/aegis-full-assembly.step'))
export_step(comp('Aegis dock', lambda g: g not in ('cart', 'drone', 'slide') and not g.startswith('alt')), str(O/'step/aegis-dock.step'))
export_step(comp('Aegis module', lambda g: g == 'cart', scene=I), str(O/'step/aegis-module.step'))
export_step(comp('Aegis drone mount', lambda g: g in ('drone', 'slide'), scene=I), str(O/'step/aegis-drone-mount-x10.step'))
for k in ('x10', 'm4td', 'any'): export_step(m.parts[f'saddle-{k}'].solid, str(O/f'step/saddle-{k}.step'))
# glTF: millimetres, Y up, dock coordinates of the website (floor at y = 0, base top at y = 20)
def mesh(s, mat):
    v, f = s.tessellate(.15, .3); v = np.array([tuple(q) for q in v]); t = trimesh.Trimesh(np.stack([v[:,0], v[:,2] + 20, -v[:,1]], 1), np.array(f), process=True)
    c = COL[mat]; t.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(baseColorFactor=[*c, 120 if mat == 'ACRYLIC' else 255], metallicFactor=.8 if mat in ('METAL', 'BRASS') else 0, roughnessFactor=.55, alphaMode='BLEND' if mat == 'ACRYLIC' else 'OPAQUE')); return t
full, man = trimesh.Scene(), []
for p in m.parts.values():
    if p.group.startswith('alt'): continue
    for suf, loc in sc.get(p.group, []):
        t = mesh(loc * p.solid, p.mat); h = t.bounds.mean(0); t.apply_translation(-h); nm = p.id + suf.replace('@', '-')
        T = np.eye(4); T[:3, 3] = h; full.add_geometry(t, node_name=nm, geom_name=nm, transform=T)
        if suf in ('', '@drone'):
            t.export(O/f'glb/{p.id}.glb'); man.append(dict(id=p.id, name=p.name, kind=p.kind, group=p.group, material=p.mat, step=p.step, home=[round(float(x), 2) for x in h]))
fs = trimesh.util.concatenate([trimesh.Trimesh(x.vertices, x.faces) for f in m.fix for s, l in sc.get(f.group, []) for x in [mesh(l * fix_solid(f), 'METAL')]])
full.add_geometry(fs, node_name='screws', geom_name='screws'); full.export(O/'glb/aegis-full-assembly.glb'); (O/'glb/manifest.json').write_text(json.dumps(man, indent=1))
# cut parts: DXF outlines at full size, plus where every screw lands
def outline(pid, plane, name):
    s = m.parts[pid].solid; sec = section(s, section_by=plane) ; e = ExportDXF(unit=Unit.MM); loc = plane.location.inverse(); e.add_layer('CUT'); e.add_shape(loc * sec, layer='CUT'); e.write(str(O/f'cut/{name}.dxf'))
outline('base', Plane.XY.offset(-9), 'base-600x420'); outline('deck', Plane.XY.offset(363), 'deck-420x420'); 
rows = []
for i, f in enumerate(m.fix):
    if f.group == 'static':
        x, y = f.p[0], f.p[1]
        if 'base' in f.joins and abs(f.d[2]) > .9: rows.append(('base', 'from below, 4 mm through' if f.d[2] > 0 else 'pilot 2.5 mm, 15 deep', f, x + 340, y + 210))
        elif 'deck' in f.joins: rows.append(('deck', 'from below, 3.4 mm through' if f.d[2] > 0 else ('3.4 mm through, countersunk' if f.kind == 'flat' else '3.4 mm through'), f, x + 210, y + 210))
with open(O/'cut/hole-table.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['board', 'x from left edge mm', 'y from front edge mm', 'hole', 'screw', 'holds'])
    for b, h, f, x, y in sorted(rows, key=lambda r: (r[0], r[3], r[4])): w.writerow([b, round(x, 1), round(y, 1), h, f'{f.size} x {f.L:g} {f.kind}', ', '.join(j for j in f.joins if j != b)])
# counts
c, n, ins = Counter(), Counter(), 0
for f in m.fix:
    q = 2 if f.group == 'cart' else 1; c[f'{f.kind} {f.size} x {f.L:g}'] += q
    if f.nut is not None: n[f.size] += q
    if f.note == 'insert': ins += q
buy = defaultdict(int)
for p in m.parts.values():
    if p.kind != 'print' and not p.group.startswith('alt'): buy[p.buy or p.name] += 2 if p.group == 'cart' else 1
json.dump(dict(screws=c, nuts=n, inserts=ins, buy=buy), open('build/count.json', 'w'), indent=1); print(dict(c), dict(n), ins, len(rows))
render(assembly(m, 'module latched, lift down', skip=('panel-front',)), O/'img/dock.png', -55, 25)
render(assembly(m, 'lift at 300', skip=('panel', 'deck', 'guide', 'post1', 'post2', 'post3', 'nfc'), screws=False), O/'img/lift.png', -35, 18)
