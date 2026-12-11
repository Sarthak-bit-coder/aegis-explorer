"""Fit checks: every pair of solids in six real positions of the dock, screw engagement, and 'nothing floating'."""
from build123d import *
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from .core import *
from .dock import REST, FULL, CX, SLOT_R
MODZ = lambda R: R + 40                      # underside of the module housing when the lift platform top is at R
def at_mod(z): return Pos(0, 0, z) * Rot(0, 0, 90)
def at_cup(k, turn=0): return Pos(CX, 0, 0) * Rot(0, 0, 72 * k + turn) * Pos(SLOT_R, 0, REST + 16 + 40) * Rot(0, 0, 90)
def turn_loc(a): return Pos(CX, 0, 0) * Rot(0, 0, a) * Pos(-CX, 0, 0)
DRONE = at_mod(MODZ(FULL))
FINGER = (79, 458)
def finger_loc(a): return Pos(0, *FINGER) * Rot(a, 0, 0) * Pos(0, -FINGER[0], -FINGER[1])

def index_loc(d): return Pos(*(Vector(d, 0, 0).rotate(Axis.Z, 324)))

def scenes():
    I = Pos(0, 0, 0)
    def S(lift=REST, turn=0, slide=0, fing=0, cups=(1, 2, 3, 4), on_lift=False, on_drone=False, cup0=False, pull=0):
        g = {'static': [('', I)], 'lift': [('', Pos(0, 0, lift - REST))], 'turn': [('', turn_loc(turn))], 'drone': [('', DRONE)],
             'slide': [('', DRONE * Pos(-slide, 0, 0))], 'finger': [('', finger_loc(fing))], 'index': [('', index_loc(pull))], 'cart': []}
        g['cart'] += [(f'@cup{k}', at_cup(k, turn)) for k in (cups + ((0,) if cup0 else ()))]
        if on_lift: g['cart'].append(('@lift', at_mod(MODZ(lift))))
        if on_drone: g['cart'].append(('@drone', DRONE))
        return g
    yield 'rest, module in cup, drone empty', S(cup0=True)
    yield 'platform touching the module', S(lift=REST + 16, on_lift=True)
    for z in (215, 260, 300, 340, 358): yield f'lift at {z}', S(lift=z, on_lift=True, slide=5, fing=17)
    yield 'lift at the top, slide held open', S(lift=FULL, on_lift=True, slide=5, fing=17)
    yield 'module latched, lift down', S(on_drone=True)
    for a in (12, 24, 36, 48, 60): yield f'carousel turned {a}', S(turn=a, cup0=True, on_drone=True, pull=5.2)

def bbox(s):
    b = s.bounding_box(); return (*b.min, *b.max)
def hit(a, b, g=0): return all(a[i] - g < b[i + 3] and b[i] - g < a[i + 3] for i in range(3))
def vol(a, b):
    r = a & b
    if r is None: return 0
    if isinstance(r, (list, tuple, ShapeList)): return sum(x.volume for x in r)
    return r.volume

def collisions(m, only=None):
    items = [(p.id, p.group, p.solid, None) for p in m.parts.values() if not p.group.startswith('alt')] + [(f'screw{i}', f.group, fix_solid(f), f) for i, f in enumerate(m.fix)]
    ok = {frozenset(c[:2]) for c in m.contact if c[2] in ('press', 'thread', 'glue', 'clamp', 'socket')}
    out, seen, cache = [], set(), {}
    for name, g in scenes():
        if only and only not in name: continue
        placed = [(i + suf, i, gr, loc * s, f, suf) for i, gr, s, f in items for suf, loc in g.get(gr, [])]
        bb = [bbox(x[3]) for x in placed]
        for a in range(len(placed)):
            for b in range(a + 1, len(placed)):
                if not hit(bb[a], bb[b]): continue
                A, B_ = placed[a], placed[b]
                same = A[5] == B_[5] and A[2] == B_[2]
                key = (A[0], B_[0], 'same' if same else name)
                if key in seen: continue
                seen.add(key)
                if frozenset((A[1], B_[1])) in ok: continue
                fa, fb = A[4], B_[4]
                if fa and not fb and (B_[1] in fa.bite): continue
                if fb and not fa and (A[1] in fb.bite): continue
                if same:
                    if (A[1], B_[1]) in cache: continue
                    cache[(A[1], B_[1])] = 1
                v = vol(A[3], B_[3])
                if v > (2 if any(f and f.nut is not None for f in (fa, fb)) else .4):
                    r = (name, A[0], B_[0], round(v, 1)); out.append(r); print('HIT', *r, fa and (fa.joins, fa.p), fb and (fb.joins, fb.p), flush=True)
    return out

def engagement(m):
    """Every screw must reach what it bites: at least 4 mm in plastic or wood, 3 mm in metal; nuts must sit on the thread."""
    bad = []
    for i, f in enumerate(m.fix):
        v = Vector(*f.d); p = Vector(*f.p)
        if f.nut is not None:
            nh = NUT.get(f.size, (8, 4))[1]
            if f.L < f.nut + nh - .6: bad.append((i, f.joins, 'nut not fully on', f.L, f.nut))
            if f.L > f.nut + nh + 8: bad.append((i, f.joins, 'screw far too long', f.L, f.nut))
        for b in f.bite:
            ids = [b] if b in m.parts else [k for k in m.parts if k in f.joins and k.startswith(b)]
            n = 0
            for k in ids:
                for s in range(int(f.L * 4)):
                    q = p + v * (s / 4 + .05); r = DIA[f.size] / 2 + .65
                    perp = Vector(0, 0, 1).cross(v) if abs(v.Z) < .9 else Vector(1, 0, 0)
                    perp = perp.normalized(); pr2 = v.cross(perp)
                    if sum(m.parts[k].solid.is_inside(q + t * r) for t in (perp, perp * -1, pr2, pr2 * -1)) >= 3: n += 1
            if n / 4 < (2.9 if m.parts[ids[0]].mat in ('METAL', 'SERVO') else 4) and 'supplied' not in f.note: bad.append((i, f.joins, f'only {n / 4} mm of thread', f.size, f.L, f.p))
    return bad

def floating(m):
    """Every part must reach the base through screws or real contacts. The module and drone mount join it by the latch and the cup."""
    adj = {k: set() for k in m.parts}
    for f in m.fix:
        for a in f.joins:
            for b in f.joins:
                if a != b: adj[a].add(b)
    for a, b, _ in m.contact: adj[a].add(b); adj[b].add(a)
    def reach(root):
        s, q = {root}, [root]
        while q:
            for n in adj[q.pop()]:
                if n not in s: s.add(n); q.append(n)
        return s
    r = reach('base') | reach('mod-tub') | reach('latch-core')
    return [k for k in m.parts if k not in r and not m.parts[k].group.startswith('alt')]

def latch(m):
    """Does the mount really hold, and really let go? Pull the module 1.5 mm down with the slide home and with it pushed."""
    stud = [fix_solid(f) for f in m.fix if f.size == 'M5' and f.kind == 'stud']
    s = m.parts['latch-slide'].solid
    f = lambda dx, dz: sum(vol(Pos(0, 0, dz) * x, Pos(-dx, 0, 0) * s) for x in stud)
    mv = [x.moved(Location((0, 0, 0))) for x in stud]
    return {'seated, slide home (want 0)': f(0, 0), 'pulled 1.5 down, slide home (want > 0)': f(0, -1.5), 'pulled 1.5 down, slide pushed 5 (want 0)': f(5, -1.5), 'pulled 6 down, slide pushed 5 (want 0)': f(5, -6)}

def wobble(m, d=1.0):
    """Lift and module pushed d mm sideways at several heights: does anything rub?"""
    out = []
    skip = {'lift-motor', 'rod-a', 'rod-b', 'switch-top', 'switch-bottom'}
    lift = [(p.id, p.solid) for p in m.parts.values() if p.group == 'lift' and not p.id.startswith(('bearing', 'lead'))]
    cart = [(p.id, at_mod(MODZ(REST)) * p.solid) for p in m.parts.values() if p.group == 'cart']
    rest = [(p.id, p.solid) for p in m.parts.values() if p.group in ('static', 'turn') and p.id not in skip]
    rb = [bbox(s) for _, s in rest]
    for z in (REST, 200, 240, 290, 330, 350, FULL - 1.5):
        for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)):
            mov = lift + (cart if z > REST + 16 else [])
            for i, s in mov:
                q = Pos(dx, dy, z - REST) * s; qb = bbox(q)
                for (j, r), b in zip(rest, rb):
                    if hit(qb, b) and vol(q, r) > .4: out.append((z, dx, dy, i, j))
    return out
