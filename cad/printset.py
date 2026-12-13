"""Export each different printed part in its print pose, then slice it. python printset.py [filter] [--noslice]"""
import sys, json, subprocess, os, re, shutil, time
sys.path.insert(0, '.')
from pathlib import Path
from t import build
from aegis.core import *
OUT = Path('out'); STL = OUT / 'stl'; STL.mkdir(parents=True, exist_ok=True)
EXE = Path(os.environ.get('ANYCUBIC_SLICER', Path.home() / 'Documents/AnycubicSlicerNext/AnycubicSlicerNext.exe'))
PR = EXE.parent / 'resources/profiles/Anycubic'
def slug(n): return re.sub(r'[^a-z0-9]+', '-', n.lower()).strip('-')
def groups(m):
    g = {}
    for p in m.parts.values():
        if p.kind == 'print': g.setdefault(p.name, []).append(p)
    return g
QTY = {'cart': 2}          # first build: two identical modules, one with electronics
def pose(p):
    s = p.solid
    s = (p.rot if isinstance(p.rot, Location) else Rot(*p.rot)) * s
    b = s.bounding_box(); return Pos(-(b.min.X + b.max.X) / 2, -(b.min.Y + b.max.Y) / 2, -b.min.Z) * s
def close(f):
    """Drop zero-volume slivers the tessellator can leave (index plunger tip), so the STL is watertight."""
    # shortcut: keeps only the largest shell; a part with a sealed void that also has slivers would lose the void
    import trimesh
    t = trimesh.load(f)
    if not t.is_watertight: max(t.split(only_watertight=False), key=lambda p: len(p.faces)).export(f)
def overhang(s):
    v, f = s.tessellate(.1, .3); bad = 0; foot = 0
    for a, b, c in f:
        n = (v[b] - v[a]).cross(v[c] - v[a]); ar = n.length / 2
        if ar < 1e-6: continue
        nz = n.Z / n.length; z = min(v[a].Z, v[b].Z, v[c].Z)
        if nz < -.78:
            if z < .05: foot += ar
            else: bad += ar
    return round(bad), round(foot)
STRONG = ('mod-lid', 'latch-core', 'latch-slide', 'carriage')      # 4 walls, 40 % infill
def prof(sup, strong=False):
    src = PR / 'process/0.20mm Standard @Anycubic Kobra 3 Max 0.4 nozzle.json'
    if not (sup or strong): return src
    d = json.loads(src.read_text(encoding='utf8'))
    if sup: d.update(enable_support='1', support_type='tree(auto)', support_threshold_angle='40')
    if strong: d.update(wall_loops='4', sparse_infill_density='40%')
    q = Path(f'build/proc_{int(sup)}{int(strong)}.json'); q.parent.mkdir(exist_ok=True); q.write_text(json.dumps(d)); return q.resolve()
def slice_(stl, mat, sup, strong=False):
    d = Path('build/slice') / stl.stem; shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    subprocess.run([str(EXE), '--load-settings', f"{PR / 'machine/Anycubic Kobra 3 Max 0.4 nozzle.json'};{prof(sup, strong)}", '--load-filaments', str(PR / f'filament/Generic {mat} @Anycubic Kobra 3 Max 0.4 nozzle.json'), '--slice', '0', '--outputdir', str(d.resolve()), str(stl.resolve())], capture_output=True, timeout=500)
    g = d / 'plate_1.gcode'
    if not g.exists(): return None
    t = g.read_text(encoding='utf8', errors='ignore')
    n = lambda r: (re.search(r, t) or [0, '0'])[1]
    return dict(layers=int(n(r'total layer number: (\d+)')), z=float(n(r'max_z_height: ([\d.]+)')), grams=float(n(r'total filament used \[g\] = ([\d.]+)')), time=n(r'estimated printing time \(normal mode\) = ([^\n]+)'), support='; FEATURE: Support' in t or ';TYPE:Support' in t, warn=sorted(set(re.findall(r'^; ?warning[^\n]*', t, re.M | re.I))))
if __name__ == '__main__':
    flt = [a for a in sys.argv[1:] if not a.startswith('--')]; m = build(); rows = []
    for name, ps in groups(m).items():
        if flt and not any(f in slug(name) for f in flt): continue
        p = ps[0]; s = pose(p); b = s.bounding_box().size; f = STL / f'{slug(name)}.stl'; export_stl(s, str(f), .05, .2); close(f)
        o = overhang(s); r = dict(id=p.id, name=name, file=f.name, qty=len(ps) * (1 if p.id == 'mod-latch' else QTY.get(p.group, 1)), mat=p.mat, size=[round(b.X, 1), round(b.Y, 1), round(b.Z, 1)], overhang=o[0], foot=o[1], support=p.support, vol=round(p.solid.volume), step=p.step)
        if '--noslice' not in sys.argv: r['slice'] = slice_(f, p.mat, p.support, p.id in STRONG); r['strong'] = p.id in STRONG
        rows.append(r); k = r.get('slice') or {}
        print(f"{slug(name):32} x{r['qty']} {p.mat} {r['size']} over {o[0]} foot {o[1]} sup {p.support}/{k.get('support')} | {k.get('layers')} z{k.get('z')} {k.get('grams')}g {k.get('time')} {k.get('warn')}", flush=True)
    q = OUT / 'print.json'
    if flt: new = {r['name']: r for r in rows}; old = json.loads(q.read_text()); rows = [new.get(r['name'], r) for r in old] + [r for n, r in new.items() if n not in {x['name'] for x in old}]
    q.write_text(json.dumps(rows, indent=1))
