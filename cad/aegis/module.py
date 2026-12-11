"""Cartridge ("module") and drone mount. Module frame: x along the 130 mm length, y across, z = 0 at the underside of the housing."""
from math import cos, sin, radians, degrees, atan2, hypot
from .core import *
UP, DN = (0, 0, 1), (0, 0, -1)
L, W, TUB, H, CR = 130, 70, 57.5, 60, 40
WALL, FLOOR = .9, 1.2              # two print lines; thin because every gram comes off the payload
COL = [(sx * 58, sy * 28) for sx in (1, -1) for sy in (1, -1)]
SX, STUD = -10, 30                       # latch servo shaft x, stud x
BOSS, HEADZ = 66.5, 76.9                 # stud boss top, underside of the stud head
MOUNT = BOSS                             # underside of the drone mount in the module frame

def rbox(l, w, z0, z1, r): return Pos(0, 0, z0) * extrude(RectangleRounded(l, w, r), z1 - z0)

def module(m, payload=True):
    G = 'cart'
    t = rbox(L, W, 0, TUB, 6) - rbox(L - 2 * WALL, W - 2 * WALL, FLOOR, TUB + 1, 5.1)
    env = rbox(L, W, 0, TUB, 6)
    for x, y in COL:
        sx, sy = (1 if x > 0 else -1), (1 if y > 0 else -1)
        for a, b in ((0, 7.5), (TUB - 12, TUB)):
            t += (B(x - sx * 4.5, sx * L / 2, y - sy * 4.5, sy * W / 2, a, b)) & env
        # 45 degree flare so the upper blocks print without support
        t += loft([Pos(sx * 62, sy * 32, TUB - 22) * Rectangle(3, 3), Pos(x + sx * 1.25, y + sy * 1.25, TUB - 12) * Rectangle(11.5, 11.5)]) & env
        t = cut(t, Cz(x, y, -1, INSERT_L + .5, INSERT_D), Cz(x, y, TUB - INSERT_L - .5, TUB + 1, INSERT_D))
        m.screw('cap', 'M3', 8, (x, y, H), DN, ['mod-lid', 'mod-tub'], ['mod-tub'], group=G, note='insert')
        m.screw('cap', 'M3', 8, (x, y, -3), UP, ['mod-frame', 'mod-tub'], ['mod-tub'], group=G, note='insert')
    # latch servo, shaft down
    bc = SX - 5.5
    for x0, x1 in ((bc - 16.4, bc - 11.8), (bc + 11.8, bc + 16.4)): t += B(x0, x1, -6, 6, 1, 10.1)
    for dx in (-13.9, 13.9): t -= Cz(bc + dx, 0, 2.2, 11, 1.6); m.screw('pan', 'M2', 8, (bc + dx, 0, 12.6), DN, ['mod-servo', 'mod-tub'], ['mod-tub'], group=G)
    t -= Cz(SX, 0, -1, 3, 13)
    # board and battery nests
    def nest(x0, x1, y0, y1, h=5):
        o = B(x0 - 1.2, x1 + 1.2, y0 - 1.2, y1 + 1.2, 1, h) - B(x0, x1, y0, y1, 0, h + 1); xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
        return cut(o, B(xm - 7, xm + 7, y0 - 2, y1 + 2, FLOOR, h + 1), B(x0 - 2, x1 + 2, ym - 5, ym + 5, FLOOR, h + 1))
    t += nest(10, 48, -31, -3.5) + nest(14, 42.8, 8, 25.6) + nest(-52, -29, 9, 27.5)
    for x in (18, 40): t -= B(x - 1.5, x + 1.5, -33.2, -31.9, 0, 2) ; 
    # pouch switch on a rib, lever through the floor
    t += B(-46, -32, -14, -9, 1, 10); t -= B(-46, -32, -20.5, -14.5, -1, 3)
    for x in (-42.25, -35.75): t -= Cy(x, -15, -9.8, 6.5, 1.7); m.screw('pan', 'M2', 10, (x, -20, 6.5), (0, 1, 0), ['mod-switch', 'mod-tub'], ['mod-tub'], group=G)
    t -= Cy(-8, W / 2 - WALL - 1, W / 2 - WALL + .2, 35, 26)       # seat for the NFC sticker
    for y in (-12, 0, 12): t -= Cx(-L / 2 - 1, -L / 2 + 3, y, 42, 3.2)
    for s in (1, -1):
        t -= Cz(60.4, s * 12, -1, 3, 3.4); m.screw('button-brass', 'M3', 8, (60.4, s * 12, 0), UP, ['mod-tub'], [], nut=FLOOR, group=G, note='charge contact')
    t -= B(-40, 40, -W / 2 - .1, -W / 2 + .25, 20, 48)              # label recess
    m.add('mod-tub', 'Module tub', 'print', t, G, 'PETG', rot=(0, 0, 0), step=11)
    # lid with the two steel studs
    l = rbox(L, W, TUB, TUB + 1.4, 6)
    for x, y in COL: l += Cz(x, y, TUB, H, 9) & rbox(L, W, TUB, H, 6)
    for s in (1, -1): l += Cz(s * STUD, 0, TUB, BOSS, 18)
    l += B(-STUD, STUD, -1.5, 1.5, TUB + 1, BOSS - 1)
    for s in (1, -1): l += B(s * STUD - 1.2, s * STUD + 1.2, -30, 30, TUB + 1, H + 2)
    for s in (1, -1):
        l = cut(l, Cz(s * STUD, 0, TUB - 1, BOSS + 1, 5.3), hexz(s * STUD, 0, TUB - 1, TUB + 4.2, 8.15))
        m.screw('stud', 'M5', 20, (s * STUD, 0, HEADZ), DN, ['mod-lid'], [], group=G, note='two nuts: one trapped under the lid, one on top')
    for x, y in COL: l -= Cz(x, y, TUB - 1, H + 1, 3.4)
    m.add('mod-lid', 'Module lid', 'print', l, G, 'PETG', rot=(0, 0, 0), step=11)
    # pouch frame: top ring, two end walls, corner walls that stand on the cup ledges
    f = B(-63, 63, -35, 35, -3, 0) - B(-50.5, 50.5, -29, 29, -4, 1)
    f -= B(50, 64, -23, 23, -4, 1); f -= B(-64, -50, -23, 23, -4, 1)
    for s in (1, -1):
        e = B(s * 50.5, s * 52.1, -35, 35, -CR, 0) + poly_y([(s * 50.5, -CR), (s * 55, -CR), (s * 55, -CR + 2), (s * 52, -CR + 5)], -35, 35) + B(s * 50.5, s * 55, -35, 35, -3, 0)
        for y in (-17, 0, 17): e -= Pos(s * 52, y, -19) * Rot(45, 0, 0) * Box(12, 15, 15)
        e -= poly_x([(-4.4, -CR - .1), (4.4, -CR - .1), (2.7, -CR + 2), (-2.7, -CR + 2)], *sorted((s * 50, s * 56)))     # locating notch for the lift platform
        f += e
        for q in (1, -1): f += B(s * 40, s * 63, q * 33.4, q * 35, -CR, 0)
    for q in (1, -1): f += B(-2.5, 5.5, q * 3.5, q * 35, -9.6, 0)
    f = cut(f, Cz(SX, 0, -6.1, 1, 34.8))
    for x, y in COL: f = cut(f, Cz(x, y, -4, 1, 3.4))
    m.add('mod-frame', 'Pouch frame', 'print', f, G, 'PETG', rot=(180, 0, 0), support=True, step=11)
    # latch: an arc on the servo horn threads the pouch loop between the two lugs
    ring = (Cz(SX, 0, -5.6, -1.6, 33) - Cz(SX, 0, -6, -1, 25))
    sec = Pos(SX, 0, -6) * extrude(make_face(Polyline((0, 0), (30 * cos(radians(52)), 30 * sin(radians(52))), (40, 0), (30 * cos(radians(52)), -30 * sin(radians(52))), close=True)), 6)
    a = (ring & sec) + Cz(SX, 0, -5.6, -.6, 14) + (B(SX, SX + 14, -4, 4, -5.6, -1.6))
    a = (Cz(SX, 0, -5.6, -.6, 14)) + (ring & sec) + about(SX, 46) * B(0, 14, -3, 3, -5.6, -.6)
    a = cut(a, Cz(SX, 0, -2.6, 0, 7.2), about(SX, 46) * B(0, 13, -2.2, 2.2, -2.2, 0), Cz(SX, 0, -6, 0, 2.6), Cz(SX, 0, -6, -4.2, 5))
    m.screw('pan', 'M2', 6, (SX, 0, -4.2), UP, ['mod-latch', 'mod-servo'], ['mod-servo'], group=G, note='screw supplied with servo')
    m.add('mod-latch', 'Pouch latch arm', 'print', a, 'cart', 'PETG', rot=(0, 0, 0), step=11)
    sv = B(bc - 11.4, bc + 11.4, -6.1, 6.1, 6, 28.5) + B(bc - 16.1, bc + 16.1, -6.1, 6.1, 10.1, 12.6) + Cz(SX, 0, 2, 6.1, 11.8) + Cz(SX, 0, -2.2, 2.1, 4.8)
    for dx in (-13.9, 13.9): sv -= Cz(bc + dx, 0, 10, 13, 2.2)
    m.add('mod-servo', 'MG90S servo (pouch latch)', 'buy', sv, G, 'SERVO', buy='mg90s', step=11)
    m.add('mod-lipo', 'LiPo cell 400 mAh', 'buy', B(10.5, 47.5, -30.7, -3.7, 2.4, 7.4), G, 'METAL', buy='lipo', step=11)
    m.add('mod-charger', 'TP4056 charger board', 'buy', B(14.3, 42.3, 8.3, 25.3, 2.6, 4.2) + B(36, 42.3, 12, 21, 4.1, 7), G, 'PCB', buy='tp4056', step=11)
    m.add('mod-esp32', 'ESP32-C3 mini board', 'buy', B(-51.8, -29.3, 9.3, 27.3, 2.6, 4) + B(-46, -34, 12, 24, 3.9, 6), G, 'PCB', buy='esp32c3', step=11)
    for p, (x, y) in (('mod-lipo', (29, -17)), ('mod-charger', (28, 17)), ('mod-esp32', (-40.5, 18))):
        m.add('tape-' + p[4:], 'Foam tape', 'buy', B(x - 9, x + 9, y - 7, y + 7, FLOOR, 2.4 if p == 'mod-lipo' else 2.6), G, 'BLACK', buy='foam-tape', step=11); m.touch('tape-' + p[4:], p, 'glue'); m.touch('tape-' + p[4:], 'mod-tub', 'glue')
    sw = B(-45.4, -32.6, -20, -14.1, 2, 8.6) + B(-44, -33, -18.5, -16, -3, 2.1)
    for x in (-42.25, -35.75): sw -= Cy(x, -21, -13, 6.5, 2.2)
    m.add('mod-switch', 'Micro limit switch (pouch seated)', 'buy', sw, G, 'BLACK', buy='limit-sw', step=11)
    m.add('mod-tag', 'NTAG 424 DNA sticker, 25 mm', 'buy', Cy(-8, W / 2 - WALL, W / 2 - WALL + .3, 35, 25), G, 'PCB', buy='ntag', step=11); m.touch('mod-tag', 'mod-tub', 'glue')
    for i, y in enumerate((-12, 12)):
        m.add(f'mod-led{i}', '3 mm LED', 'buy', Cx(-L / 2 - 1.5, -L / 2 + 5, y, 42, 3), G, 'RED' if y < 0 else 'GREEN', buy='leds', step=11); m.touch(f'mod-led{i}', 'mod-tub', 'glue')
    if payload:
        p = B(-46, 46, -29, 29, -37, -14) + B(.4, 1.4, -2.8, 2.8, -14.5, -.4) + B(7, 8, -2.8, 2.8, -14.5, -.4) + B(.4, 8, -2.8, 2.8, -1.4, -.4)
        m.add('mod-pouch', 'Payload pouch with a webbing loop', 'buy', p, G, 'RED', buy='pouch', step=11); m.touch('mod-pouch', 'mod-latch', 'loop')

def basket(m, G='alt-lite', pid='lite-basket'):
    """Lite module: one open printed basket under the same lid. No servo, battery or board; a person opens the strap. Same cup, lift, tag and latch fit."""
    t = None
    def add(x):
        nonlocal t
        t = x if t is None else t + x
    env = rbox(L, W, 0, TUB, 6); shell = env - rbox(L - 2.4, W - 2.4, -1, TUB + 1, 4.8)
    for s in (1, -1):
        e = B(s * 50.5, s * 52.1, -35, 35, -CR, -CR + 8) + poly_y([(s * 50.5, -CR), (s * 55, -CR), (s * 55, -CR + 2), (s * 52, -CR + 5)], -35, 35)
        add(e - poly_x([(-4.4, -CR - .1), (4.4, -CR - .1), (2.7, -CR + 2), (-2.7, -CR + 2)], *sorted((s * 50, s * 56))))
        for q in (1, -1):
            add(B(*sorted((s * 50.5, s * 52.1)), *sorted((q * 26, q * 35)), -CR, 2)); add(B(*sorted((s * 46, s * 59)), *sorted((q * 33.6, q * 35)), -CR, .1))
            # the rounded end starts at the side wall and climbs at 45 degrees
            add((shell & B(*sorted((s * 46, s * 66)), *sorted((q * 24, q * 36)), 0, TUB)) - poly_x([(q * 20, -1), (q * 35, -1), (q * 34.9, 0), (q * 20, 14.9)], *sorted((s * 59.5, s * 70))))
            # 45 degree webs carry the corner column out from the lower wall to the housing corner
            add(poly_y([(s * 51, -14), (s * 64.5, 0), (s * 64.5, 8), (s * 51, 8)], *sorted((q * 33.6, q * 35))) & B(-65, 65, -35, 35, -20, 10))
            x, y = s * 58, q * 28
            add(B(*sorted((x - s * 4.5, s * L / 2)), *sorted((y - q * 4.5, q * W / 2)), TUB - 12, TUB) & env)
            add(loft([Pos(s * 62, q * 32, TUB - 22) * Rectangle(3, 3), Pos(x + s * 1.25, y + q * 1.25, TUB - 12) * Rectangle(11.5, 11.5)]) & env)
            # side chevrons, half each
            add(poly_y([(s * 52, -24), (s * 52, -17), (0, 35), (0, 28)], *sorted((q * 33.8, q * 35))))
    for y in (-20, 20): add(B(-51, 51, y - 4, y + 4, -CR, -CR + 1.2))
    add(Cy(-8, W / 2 - 1.2, W / 2, 35, 28))
    for s in (1, -1):
        for q in (1, -1): t = cut(t, Cz(s * 58, q * 28, TUB - INSERT_L - .5, TUB + 1, INSERT_D))
    m.add(pid, 'Lite module basket', 'print', t, G, 'PETG', rot=(0, 0, 0), step=11)

def lite(m):
    """The Lite module in place of the full one, used by the checks."""
    module(m)
    lid = m.parts['mod-lid']
    for k in [k for k, p in m.parts.items() if p.group == 'cart' and k != 'mod-lid']: del m.parts[k]
    m.contact = [c for c in m.contact if c[0] in m.parts and c[1] in m.parts]
    m.fix = [f for f in m.fix if f.group != 'cart' or 'mod-lid' in f.joins]
    basket(m, 'cart', 'mod-tub')
    m.add('mod-tag', 'NTAG 424 DNA sticker, 25 mm', 'buy', Cy(-8, W / 2 - 1.5, W / 2 - 1.2, 35, 25), 'cart', 'PCB', buy='ntag', step=11); m.touch('mod-tag', 'mod-tub', 'glue')

def about(x, ang): return Pos(x, 0, 0) * Rot(0, 0, ang)

# ---------------------------------------------------------------- drone mount
FOOT = 104
SOCK = (48, 52)
def mount(m):
    """Latch core: carries the spring slide, four legs and (on top) the drone saddle, which also closes it. Same frame as the module."""
    G, z0 = 'drone', MOUNT
    c = B(-62, 62, -14.5, 14.5, z0, z0 + 16) - B(-59, 62.5, -12.3, 12.3, z0 + 4, z0 + 17)
    c = cut(c, B(-19, 19, -8, 8, z0 - 1, z0 + 5), B(42, 56, -7, 7, z0 - 1, z0 + 5), B(-24, 24, -20, 20, z0 + 11.5, z0 + 17))
    for x in (32, -32):
        for y in (16.2, -16.2): c += Cz(x, y, z0, z0 + 16, 8.4) - B(-62, 62, -12.3, 12.3, z0 + 4, z0 + 17)
    top = z0 + 13
    for sx in (1, -1):
        for sy in (1, -1):
            p0, p1 = Vector(sx * SOCK[1], sy * SOCK[0], top), Vector(sx * FOOT, sy * FOOT, -35)
            d = (p1 - p0).normalized(); pl = Plane(origin=p0, z_dir=d)
            # leg socket on a narrow U-shaped arm
            for xr in (46.6, 57.4): c += B(*sorted((sx * (xr - .9), sx * (xr + .9))), *sorted((sy * 12.4, sy * 50)), z0, z0 + 16)
            c += B(*sorted((sx * 46, sx * 58)), *sorted((sy * 12.4, sy * 48)), z0, z0 + 1.4)
            at = lambda z: p0 + d * ((z - p0.Z) / d.Z)
            c += loft([Pos(*at(z)) * RegularPolygon(6.6, 8, major_radius=False, rotation=22.5) for z in (z0, z0 + 16)])
            c -= pl * Pos(0, 0, 20) * Cylinder(3.15, 40)
            k = f'{"+" if sx > 0 else "-"}{"+" if sy > 0 else "-"}'
            ln = (p1 - p0).length
            tube = pl * Pos(0, 0, ln / 2) * Cylinder(3, ln) - pl * Pos(0, 0, ln / 2) * Cylinder(2, ln + 2)
            m.add(f'leg{k}', f'Carbon tube 6 x 4 mm, cut {round(ln)} mm', 'buy', tube, G, 'BLACK', buy='tube', step=12); m.touch(f'leg{k}', 'latch-core', 'glue')
            ft = Pos(sx * FOOT, sy * FOOT, 0) * (Cz(0, 0, FEET, FEET + 4, 14) + Pos(0, 0, FEET + 12) * Cone(7, 5, 16)); ft = ft - (pl * Pos(0, 0, ln / 2) * Cylinder(3.15, ln))
            ft = cut(ft, B(-200, 200, -200, 200, FEET - 10, FEET))
            m.add(f'foot{k}', 'Mount foot', 'print', ft, G, 'PETG', step=12); m.touch(f'foot{k}', f'leg{k}', 'glue')
    for s in (1, -1):
        c = cut(c, Cz(s * STUD, 0, z0 - 1, z0 + 5, 10.6), Pos(s * STUD, 0, z0 + 1.1) * Cone(7.6, 5.3, 2.3))
        for q in (1, -1): x, y = s * 32, q * 16.2; c -= Cz(x, y, z0 + 16 - 6.5, z0 + 17, INSERT_D)
    m.add('latch-core', 'Drone mount latch core', 'print', c, G, 'PETG', rot=(0, 0, 0), step=12)
    z1 = z0 + 4.2; s = B(-50, 66, -12, 12, z1, z1 + 6)
    for q in (1, -1):
        hx = q * STUD + 5
        s = cut(s, Cz(hx, 0, z1 - 1, z1 + 7, 9.4), Pos(hx, 0, z1 + 2.3 - .001) * Cone(9.3, 4.7, 4.6), slotz(hx - 3, 0, z1 - 1, z1 + 7, 5.6, 11.8))
    s = cut(s, Cx(-51, -46, 0, z1 + 3, 5.8), B(-17, 21, -8, 8, z1 - 1, z1 + 7), B(44, 60, -7, 7, z1 - 1, z1 + 7))
    m.add('latch-slide', 'Latch slide', 'print', s, 'slide', 'PETG', rot=(180, 0, 0), step=12); m.touch('latch-slide', 'latch-core', 'slide')
    m.add('latch-spring', 'Compression spring 5 x 15 (assortment)', 'buy', cut(Cx(-58.9, -46.1, 0, z1 + 3, 5), Cx(-60, -45, 0, z1 + 3, 3.8)), G, 'METAL', buy='springs', step=12); m.touch('latch-spring', 'latch-core', 'press'); m.touch('latch-spring', 'latch-slide', 'press')
    # fixed drone-side joint pattern: 64 x 32.4, four M3
def saddle(m, kind, main=True):
    """Drone-specific plate. Changing drone means swapping this one plate (four screws)."""
    G, z = 'drone' if main else 'alt-' + kind, MOUNT + 16
    sp = {'x10': (124, 100, (45,), 43), 'm4td': (124, 112, (40,), 49), 'any': (150, 120, (20, 52), 53)}[kind]
    l, w, ys, off = sp
    p = Pos(0, 0, z) * extrude(RectangleRounded(l, w, 6), 3)
    for q in (1, -1):
        for r in (1, -1): p += B(*sorted((r * 26, r * 44)), *sorted((q * 8.4, q * 11.8)), z - 5.6, z + .1)
    for x in (-46, -15.5, 15.5, 46): p -= B(x - 12, x + 12, -7.5, 7.5, z - 1, z + 4)        # lightening windows over the slide
    for q in (1, -1):
        for y in ys:
            for r in (1, -1): p -= B(r * y - 13, r * y + 13, q * off - 1.8, q * off + 1.8, z - 1, z + 4)
        for x in (0,): p -= B(-26, 26, q * 22, q * 36, z - 1, z + 4)
        if kind == 'any':
            for r in (1, -1): p -= slotz(r * 52, q * 32, z - 1, z + 4, 4.4, 28, 90)
    pid = f'saddle-{kind}'
    for sx in (1, -1):
        for q in (1, -1):
            x, y = sx * 32, q * 16.2; p = cut(p, Cz(x, y, z - 1, z + 4, 3.4), Pos(x, y, z + 2.1) * Cone(1.6, 3.2, 1.9))
            if main: m.screw('flat', 'M3', 8, (x, y, z + 3), DN, [pid, 'latch-core'], ['latch-core'], group=G, note='insert')
    nm = {'x10': 'Saddle, Skydio X10', 'm4td': 'Saddle, DJI Matrice 4TD', 'any': 'Saddle, universal'}[kind]
    m.add(pid, nm, 'print', p, G, 'PETG', rot=(180, 0, 0), step=12)
    if main:
        for i, (x, y) in enumerate(((46, 32), (-46, 32), (46, -32), (-46, -32))): m.add(f'pad{i}', 'Foam pad 20 x 14 x 6', 'buy', B(x - 10, x + 10, y - 7, y + 7, z + 3, z + 9), G, 'BLACK', buy='foam-tape', step=12); m.touch(f'pad{i}', pid, 'glue')
FEET = -43                               # deck top in the module frame when latched (366 - 409)
