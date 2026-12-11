"""Shared helpers. Millimetres, Z up, z = 0 is the top of the plywood base. World X = site x, world Y = -site z."""
from dataclasses import dataclass, field
from build123d import *

def B(x0, x1, y0, y1, z0, z1):
    return Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * Box(abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
def Cz(x, y, z0, z1, d): return Pos(x, y, (z0 + z1) / 2) * Cylinder(d / 2, abs(z1 - z0))
def Cx(x0, x1, y, z, d): return Pos((x0 + x1) / 2, y, z) * Rot(0, 90, 0) * Cylinder(d / 2, abs(x1 - x0))
def Cy(x, y0, y1, z, d): return Pos(x, (y0 + y1) / 2, z) * Rot(90, 0, 0) * Cylinder(d / 2, abs(y1 - y0))
def hexz(x, y, z0, z1, af, rot=0):
    return Pos(x, y, min(z0, z1)) * extrude(Rot(0, 0, rot) * RegularPolygon(af / 2, 6, major_radius=False), abs(z1 - z0))
def slotz(x, y, z0, z1, w, l, ang=0):
    """Vertical slot: width w, overall length l along ang degrees."""
    return Pos(x, y, min(z0, z1)) * extrude(Rot(0, 0, ang) * SlotOverall(l, w), abs(z1 - z0))
def poly_y(pts, y0, y1):
    """Polygon [(x, z)] extruded along Y from y0 to y1."""
    return Pos(0, y1, 0) * extrude(Plane.XZ * make_face(Polyline(*pts, close=True)), abs(y1 - y0))
def poly_x(pts, x0, x1):
    """Polygon [(y, z)] extruded along X."""
    return Pos(x0, 0, 0) * extrude(Plane.YZ * make_face(Polyline(*pts, close=True)), abs(x1 - x0))
def tear_x(x0, x1, y, z, d):
    """Horizontal hole along X with a 45 degree roof (+Z) so it prints without support."""
    r = d / 2
    return Cx(x0, x1, y, z, d) + poly_x([(y - r * .7071, z + r * .7071), (y + r * .7071, z + r * .7071), (y, z + r * 1.4142)], min(x0, x1), max(x0, x1))
def fuse(*p):
    out = p[0]
    for q in p[1:]: out = out + q
    return out
def cut(a, *t):
    for q in t: a = a - q
    return a

# M3 / M4 / M5 print clearances, heat-set insert holes and plain pilots
CLR = {'M2': 2.4, 'M3': 3.4, 'M4': 4.5, 'M5': 5.5, '#6': 4.0}
CB = {'M3': (6.2, 3.3), 'M4': (7.8, 4.3), 'M5': (9.6, 5.4)}
INSERT_D, INSERT_L = 4.0, 5.7
NUT = {'M5': (8.0, 4.0), 'M3': (5.5, 2.4), 'M4': (7.0, 3.2)}

@dataclass
class Part:
    id: str; name: str; kind: str; solid: object
    group: str = 'static'; mat: str = 'PLA'; qty: int = 1; rot: tuple = (0, 0, 0); support: bool = False
    note: str = ''; buy: str = ''; step: int = 0

@dataclass
class Fix:
    kind: str; size: str; L: float; p: tuple; d: tuple; joins: list; bite: list
    nut: float = None; group: str = 'static'; note: str = ''

class Model:
    def __init__(s): s.parts, s.fix, s.contact = {}, [], []
    def add(s, *a, **k):
        p = Part(*a, **k); assert p.id not in s.parts, p.id; s.parts[p.id] = p; return p
    def screw(s, kind, size, L, p, d, joins, bite=(), nut=None, group='static', note=''):
        """p = under-head bearing point (top plane for flat heads), d = direction the tip points, nut = distance from p to the nut face."""
        s.fix.append(Fix(kind, size, L, p, d, list(joins), list(bite), nut, group, note))
    def touch(s, a, b, how): s.contact.append((a, b, how))

HEAD = {('button', 'M3'): (5.7, 1.65), ('cap', 'M3'): (5.5, 3.0), ('cap', 'M4'): (7.0, 4.0), ('cap', 'M5'): (8.5, 5.0), ('button', 'M4'): (7.6, 2.2), ('cap', 'M2'): (3.8, 2.0), ('pan', 'M2'): (3.8, 1.6), ('wood', '#6'): (6.8, 2.2), ('button-brass', 'M3'): (5.7, 1.7), ('stud', 'M5'): (8.5, 5.0)}
DIA = {'M2': 2.0, 'M3': 3.0, 'M4': 4.0, 'M5': 5.0, '#6': 3.5}
def fix_solid(f):
    """Simple solid of a screw (and its nut)."""
    d = DIA[f.size]
    if f.kind == 'flat':
        s = Pos(0, 0, -.85) * Cone(d / 2, d - .25, 1.7) + Cz(0, 0, -f.L, 0, d)
    else:
        hd, hh = HEAD[(f.kind, f.size)]; s = Cz(0, 0, 0, hh, hd) + Cz(0, 0, -f.L, 0, d)
    if f.nut is not None:
        af, nh = NUT[f.size]; s = s + hexz(0, 0, -f.nut - nh, -f.nut, af)
    v = Vector(*f.d); return Plane(origin=f.p, z_dir=-v) * s
