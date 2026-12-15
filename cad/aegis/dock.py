"""Dock geometry. REST is the platform top with the carriage down; full lift is 369: the pouch frame then clears the 366 deck by 3."""
from math import cos, sin, radians, hypot
from .core import *

TX, RY = 110, 85                 # lift tower x, guide rod y
REST, FULL = 160, 369
DECK0, DECK1 = 360, 366
HOME_A = 234   # disc angle of the home bump: between two index notches (180 and 252), clear of the lift and the index post
CX, SLOT_R, DISC0, DISC1 = -137, 137, 164, 170   # carousel centre puts cup 0 exactly on the lift axis
BASE = (-340, 260, -210, 210)
POST = 200.5
WOOD = 4.0
UP, DN = (0, 0, 1), (0, 0, -1)
DEMO_CUPS = 5

def csk(x, y, z):   # countersink plus clearance for an M3 flat head whose top is at z
    return Cz(x, y, z - 40, z + 1, 3.4) + Pos(x, y, z - .95) * Cone(1.6, 3.2, 1.9)
def hole(x, y, z0, z1, s='M3'): return Cz(x, y, z0, z1, CLR[s])
def about(x, y, ang): return Pos(x, y, 0) * Rot(0, 0, ang)

def frame(m):
    x0, x1, y0, y1 = BASE
    base = B(x0, x1, y0, y1, -18, 0)
    deck = cut(B(-210, 210, -210, 210, DECK0, DECK1), B(-45, 45, -75, 75, DECK0 - 1, DECK1 + 1))
    deck = cut(deck, Cz(30, -104, DECK0 - 1, DECK1 + 1, 12), Cz(-100, 60, DECK0 - 1, DECK1 + 1, 12), Cz(-60, 100, DECK0 - 1, DECK1 + 1, 12))
    m.add('base', 'Plywood base 600 x 420, 3/4 in', 'cut', base, mat='PLY', buy='ply34', step=1)
    m.add('deck', 'Plywood deck 420 x 420, 1/4 in', 'cut', deck, mat='PLY', buy='ply14', step=5)
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        x, y = sx * POST, sy * POST
        post = B(x - 9.5, x + 9.5, y - 9.5, y + 9.5, 0, DECK0)
        m.add(f'post{i}', 'Deck post, 3/4 in square dowel x 360', 'cut', post, mat='WOOD', buy='dowel34', step=2)
        fx, fy = x - sx * 9.5, y - sy * 9.5           # inner faces of the post
        for lvl, nm in ((0, 'b'), (1, 't')):
            z0, z1 = (0, 5) if not lvl else (DECK0 - 5, DECK0)
            zz = (0, 34) if not lvl else (DECK0 - 34, DECK0)
            g = fuse(B(fx, fx - sx * 34, fy, fy - sy * 34, z0, z1), B(fx, fx - sx * 5, fy + sy * 18, fy - sy * 34, *zz), B(fx + sx * 18, fx - sx * 34, fy, fy - sy * 5, *zz))
            hz, hz2 = (13, 27) if not lvl else (DECK0 - 13, DECK0 - 27)
            g = cut(g, Cx(fx + sx, fx - sx * 7, fy + sy * 9.5, hz, WOOD), Cy(fx + sx * 9.5, fy + sy, fy - sy * 7, hz2, WOOD))
            bx, by = fx - sx * 21, fy - sy * 21
            pid = f'corner{i}{nm}'
            if not lvl:
                g = cut(g, Cz(bx, by, -1, 6, WOOD)); m.screw('wood', '#6', 19, (bx, by, 5), DN, [pid, 'base'], ['base'])
            else:
                g = cut(g, hole(bx, by, DECK0 - 6, DECK0 + 1)); m.parts['deck'].solid -= csk(bx, by, DECK1)
                m.screw('flat', 'M3', 16, (bx, by, DECK1), DN, ['deck', pid], [], nut=11)
            m.screw('wood', '#6', 19, (fx - sx * 5, fy + sy * 9.5, hz), (sx, 0, 0), [pid, f'post{i}'], [f'post{i}'])
            m.screw('wood', '#6', 19, (fx + sx * 9.5, fy - sy * 5, hz2), (0, sy, 0), [pid, f'post{i}'], [f'post{i}'])
            m.add(pid, 'Corner bracket', 'print', g, mat='PETG', rot=(180, 0, 0) if lvl else (0, 0, 0), step=2 + 3 * lvl)

def deck_flat(m, x, y, pid, t, L=16):
    m.parts['deck'].solid -= csk(x, y, DECK1); m.screw('flat', 'M3', L, (x, y, DECK1), DN, ['deck', pid], [], nut=6 + t)

def lift(m):
    # motor with the 300 mm screw built in, and its bracket
    mot = fuse(B(TX - 21, TX + 21, -21, 21, 0, 40), Cz(TX, 0, 40, 42, 22), Cz(TX, 0, 40, 340, 8))
    for sx in (1, -1):
        for sy in (1, -1): mot -= Cz(TX + sx * 15.5, sy * 15.5, 35, 41, 2.5)
    m.add('lift-motor', 'NEMA 17 stepper with built-in 300 mm T8 screw', 'buy', mot, mat='METAL', buy='nema-lift', step=3)
    br = fuse(B(75, 145, -28, 28, 40, 45), B(75, 80, -28, 28, 0, 45), B(140, 145, -28, 28, 0, 45), B(60, 80, -28, 28, 0, 6), B(140, 160, -28, 28, 0, 6))
    br -= Cz(TX, 0, 39, 46, 22.8)
    for sx in (1, -1):
        for sy in (1, -1):
            x, y = TX + sx * 15.5, sy * 15.5; br -= hole(x, y, 39, 46)
            m.screw('cap', 'M3', 8, (x, y, 45), DN, ['lift-motor-bracket', 'lift-motor'], ['lift-motor'])
            x, y = TX + sx * 42, sy * 18; br -= Cz(x, y, -1, 7, WOOD)
            m.screw('wood', '#6', 19, (x, y, 6), DN, ['lift-motor-bracket', 'base'], ['base'])
    m.add('lift-motor-bracket', 'Lift motor bracket', 'print', br, mat='PETG', rot=(90, 0, 0), step=3)
    # rods 10..310 and their clamps
    for s, n in ((1, 'a'), (-1, 'b')):
        y = s * RY; m.add(f'rod-{n}', 'Guide rod 8 x 300 mm', 'buy', Cz(TX, y, 10, 310, 8), mat='METAL', buy='rods', step=3)
        bot = fuse(B(96, 132, y - 12, y + 12, 0, 22), B(76, 150, y - 14, y + 14, 0, 6))
        bot = cut(bot, Cz(TX, y, 10, 23, 8.3), B(TX, 133, y - .6, y + .6, 8, 23), Cy(124, y - 13, y + 13, 16, 3.4), Cy(124, y + s * 8.6, y + s * 13, 16, 6.2),
                  Rot(0, 0, 0) * (Pos(124, y - s * 8.8, 16) * Rot(s * 90, 0, 0) * hexz(0, 0, 0, 4, 5.8, 30)))
        for x in (83, 143): bot -= Cz(x, y, -1, 7, WOOD); m.screw('wood', '#6', 19, (x, y, 6), DN, [f'rod-foot-{n}', 'base'], ['base'])
        m.screw('cap', 'M3', 20, (124, y + s * 8.6, 16), (0, -s, 0), [f'rod-foot-{n}'], [], nut=17.4, note='pinch')
        m.add(f'rod-foot-{n}', 'Rod clamp, bottom', 'print', bot, mat='PETG', step=3); m.touch(f'rod-foot-{n}', f'rod-{n}', 'clamp')
        top = fuse(B(96, 132, y - 12, y + 12, 298, DECK0), B(78, 150, y - 14, y + 14, DECK0 - 6, DECK0))
        top = cut(top, Cz(TX, y, 297, 310, 8.3), B(TX, 133, y - .6, y + .6, 297, 312), Cy(124, y - 13, y + 13, 304, 3.4), Cy(124, y + s * 8.6, y + s * 13, 304, 6.2),
                  Pos(124, y - s * 8.8, 304) * Rot(s * 90, 0, 0) * hexz(0, 0, 0, 4, 5.8, 30))
        for x in (87, 141): top -= hole(x, y, DECK0 - 7, DECK0 + 1); deck_flat(m, x, y, f'rod-top-{n}', 6)
        m.screw('cap', 'M3', 20, (124, y + s * 8.6, 304), (0, -s, 0), [f'rod-top-{n}'], [], nut=17.4, note='pinch')
        m.add(f'rod-top-{n}', 'Rod clamp, top', 'print', top, mat='PETG', rot=(180, 0, 0), step=5); m.touch(f'rod-top-{n}', f'rod-{n}', 'clamp'); m.touch('switch-top', 'carriage', 'press'); m.touch('switch-bottom', 'carriage', 'press')
    # end stops: bottom on the base, top under the deck
    for nm, z0, L, up in (('bottom', 0, 57.5, 1), ('top', DECK0, 69, -1)):
        Z = lambda a: z0 + up * a
        g = fuse(B(82, 96, 46, 60, *sorted((Z(0), Z(L - 4)))), B(62, 96, 46, 60, *sorted((Z(0), Z(6)))))
        zs = Z(L - 8)
        for dx in (-3.25, 3.25): g -= Cy(89 + dx, 45, 61, zs, 1.7)
        pid = f'stop-{nm}'
        for x in (68,):
            if up > 0: g -= Cz(x, 53, -1, 7, WOOD); m.screw('wood', '#6', 19, (x, 53, 6), DN, [pid, 'base'], ['base'])
            else: g -= hole(x, 53, DECK0 - 7, DECK0 + 1); deck_flat(m, x, 53, pid, 6)
        sw = fuse(B(82.6, 95.4, 40, 46, *sorted((Z(L - 11), Z(L - 4.5)))), B(91, 93, 42, 44, *sorted((Z(L - 4.5), Z(L - 3)))))
        for dx in (-3.25, 3.25): sw -= Cy(89 + dx, 39, 47, zs, 2.2); m.screw('pan', 'M2', 12, (89 + dx, 40, zs), (0, 1, 0), [f'switch-{nm}', pid], [pid], note='self-tapping into 1.7 mm hole')
        m.add(f'switch-{nm}', 'Micro limit switch', 'buy', sw, mat='BLACK', buy='limit-sw', step=3 if up > 0 else 5)
        m.add(pid, f'End-stop post, {nm}', 'print', g, mat='PETG', rot=(0, 0, 0) if up > 0 else (180, 0, 0), step=3 if up > 0 else 5)

def carriage(m):
    R = REST; G = 'lift'
    c = fuse(B(91, 99, -104, 104, R - 106, R - 74), B(91, 99, 64, 104, R - 136, R - 74), B(91, 99, -104, -64, R - 136, R - 74), B(91, 99, -40, 40, R - 106, R - 74), B(91, 99, -37, 37, R - 75, R - 26.7),
             B(34, 99, -18, 18, R - 38.7, R - 26.7), B(34, 62, -8, 8, R - 27, R - 23.7))
    for s in (1, -1): c += poly_y([(91.5, R - 98), (91.5, R - 38), (42, R - 38)], min(s * 13, s * 18), max(s * 13, s * 18))
    for x in (40, 55): c = cut(c, slotz(x, 0, R - 40, R - 23, 5.6, 9), slotz(x, 0, R - 39, R - 38.7 + 5.4, 9.8, 13))
    m.screw('cap', 'M5', 16, (40, 0, R - 33.3), UP, ['carriage', 'load-cell'], ['load-cell'], group=G)
    m.screw('cap', 'M5', 16, (55, 0, R - 33.3), UP, ['carriage', 'load-cell'], ['load-cell'], group=G)
    # overload stop: a tongue under the free end of the cell with an M3 screw in an insert. Set it to just touch at 3 kg,
    # so a jam goes into the carriage and not the cell. Head stays below the tongue, so it turns from underneath.
    # x = -7.5 is midway between the platform holes, so the tip cannot drop into one. 45 degree flare and fillet at the root.
    c += B(-14, 34, -8, 8, R - 38.7, R - 26.7) + Pos(0, 0, R - 38.7) * extrude(make_face(Polyline((24, -8), (34, -18), (35, -18), (35, 18), (34, 18), (24, 8), close=True)), 12, dir=(0, 0, 1))
    c += poly_y([(31, R - 26.8), (34.1, R - 26.8), (34.1, R - 23.7)], -8, 8)
    c = cut(c, Cz(-7.5, 0, R - 40, R - 26, CLR['M3']), Cz(-7.5, 0, R - 26.7 - INSERT_L, R - 26, INSERT_D))
    m.screw('cap', 'M3', 16, (-7.5, 0, R - 40.2), UP, ['carriage'], ['carriage'], group=G, note='insert')
    # bearing blocks, two per rod
    for s, n in ((1, 'a'), (-1, 'b')):
        for k in (0, 1):
            y, z0 = s * RY, R - 134 + 30 * k; zc = z0 + 15; pid = f'bearing-{n}{k}'
            b = cut(B(99, 121, y - 17, y + 17, z0 + .1, z0 + 29.9), Cz(TX, y, z0 - 1, z0 + 31, 8.05))
            for dy, dz in ((12, 9), (12, -9), (-12, 9), (-12, -9)): b -= Cx(98, 122, y + dy, zc + dz, 4.3)
            for dy, dz in ((12, 9), (-12, -9)):
                c = c - tear_x(90, 100, y + dy, zc + dz, 4.5); m.screw('cap', 'M4', 35, (91, y + dy, zc + dz), (1, 0, 0), ['carriage', pid], [], nut=30, group=G)
            m.add(pid, 'LM8UU bearing in aluminium block (SC8UU)', 'buy', b, G, 'METAL', buy='rods', step=4); m.touch(pid, f'rod-{n}', 'slide')
    # nut bracket
    nb = fuse(B(99, 105, -30, 30, R - 102, R - 74), B(99, 128, -17, 17, R - 102, R - 92))
    nb = cut(nb, Cz(TX, 0, R - 103, R - 70, 10.6), B(99, 130, -10, 10, R - 92, R - 70))
    for sx in (1, -1):
        for sy in (1, -1):
            x, y = TX + sx * 5.657, sy * 5.657; nb -= hole(x, y, R - 103, R - 91)
            m.screw('cap', 'M3', 16, (x, y, R - 105.5), UP, ['lead-nut', 'nut-bracket'], [], nut=13.5, group=G)
    for y in (24, -24):
        for z in (R - 97, R - 80):
            nb -= tear_x(98, 106, y, z, 3.4); c = cut(c, tear_x(90, 100, y, z, 3.4), tear_x(90, 94, y, z, 6.2))
            m.screw('cap', 'M3', 16, (94, y, z), (1, 0, 0), ['carriage', 'nut-bracket'], [], nut=11, group=G)
    ln = fuse(Cz(TX, 0, R - 105.5, R - 102, 22), Cz(TX, 0, R - 107, R - 92, 10.2)) - Cz(TX, 0, R - 110, R - 90, 8.05)
    for sx in (1, -1):
        for sy in (1, -1): ln -= Cz(TX + sx * 5.657, sy * 5.657, R - 106, R - 101, 3.5)
    m.add('lead-nut', 'T8 brass nut (comes with the motor)', 'buy', ln, G, 'BRASS', buy='nema-lift', step=4); m.touch('lead-nut', 'lift-motor', 'thread')
    m.add('nut-bracket', 'Lead nut bracket', 'print', nb, G, 'PETG', rot=(0, 0, 0), step=4)
    # zip-tie slots for the sensor cable
    for y in (26, 34): c -= B(90, 100, y - 1, y + 1, R - 60, R - 55)
    m.add('carriage', 'Lift carriage', 'print', c, G, 'PETG', rot=(0, 90, 0), step=4)
    cell = B(-20, 60, -6.35, 6.35, R - 23.7, R - 11)
    for x, d in ((-15, 3.3), (0, 3.3), (40, 4.2), (55, 4.2)): cell -= Cz(x, 0, R - 25, R - 10, d)
    cell -= Cy(20, -7, 7, R - 17.35, 8)
    m.add('load-cell', '5 kg bar load cell, 80 x 12.7 x 12.7', 'buy', cell, G, 'METAL', buy='loadcell', step=4)
    p = fuse(B(-21, 16, -15, 15, R - 8, R), B(-16, 16, -55, 55, R - 8, R), B(-20, 5, -6.3, 6.3, R - 11, R - 7.9))
    for s in (1, -1): p += B(-14, 14, s * 48.8, s * 50.4, R - .1, R + 2) + poly_y([(-4, R - .1), (4, R - .1), (2.4, R + 1.6), (-2.4, R + 1.6)], min(s * 51.2, s * 54.6), max(s * 51.2, s * 54.6))
    for x in (-15, 0):
        p = cut(p, slotz(x, 0, R - 12, R + 1, 4.5, 8), slotz(x, 0, R - 4.3, R + 1, 7.8, 11.4))
        m.screw('cap', 'M4', 16, (x, 0, R - 4.3), DN, ['platform', 'load-cell'], ['load-cell'], group=G)
    m.add('platform', 'Lift platform', 'print', p, G, 'PETG', rot=(180, 0, 0), support=True, step=4)
    hx = B(66, 87, -17, 17, R - 25.5, R - 24)
    m.add('hx711', 'HX711 load cell amplifier', 'buy', hx + B(70, 80, -6, 6, R - 24, R - 22), G, 'PCB', buy='loadcell', step=4)
    m.add('tape-hx711', 'Foam tape under the HX711', 'buy', B(68, 85, -15, 15, R - 26.7, R - 25.5), G, 'BLACK', buy='foam-tape', step=4)
    m.touch('tape-hx711', 'carriage', 'glue'); m.touch('tape-hx711', 'hx711', 'glue')

def carousel(m):
    top = B(CX - 78, CX + 78, -78, 78, 130, 136); walls = None
    c = fuse(top, B(CX - 78, CX - 70, -26, 26, 0, 131), B(CX + 70, CX + 78, -26, 26, 0, 131), B(CX - 26, CX + 26, -78, -70, 0, 131), B(CX - 26, CX + 26, 70, 78, 0, 131))
    c = cut(c, Cz(CX, 0, 129, 137, 22.8), Cz(CX, 42, 129, 137, 14), Cz(CX, -42, 129, 137, 14))
    for a in (0, 90, 180, 270):
        for t in (-17, 17):
            v = Vector(74, t, 0).rotate(Axis.Z, a); c -= Cz(CX + v.X, v.Y, -1, 18, 2.8); m.parts['base'].solid -= Cz(CX + v.X, v.Y, -19, 1, WOOD)
            m.screw('wood', '#6', 32, (CX + v.X, v.Y, -18), UP, ['base', 'cage'], ['cage'])
    for sx in (1, -1):
        for sy in (1, -1):
            x, y = CX + sx * 15.5, sy * 15.5; c -= hole(x, y, 129, 137); m.screw('cap', 'M3', 10, (x, y, 136), DN, ['cage', 'carousel-motor'], ['carousel-motor'])
    low = cut(B(CX - 76.2, CX + 76.2, -76.2, 76.2, 136, 137.5), Cz(CX, 0, 135, 138, 119)) ; hi = cut(Pos(CX, 0, 0) * Rot(0, 0, 54 - 0) * B(-76.2, 76.2, -76.2, 76.2, 142.5, 144), Cz(CX, 0, 142, 145, 119))
    race = cut(Cz(CX, 0, 137.5, 142.5, 146), Cz(CX, 0, 137, 143, 128))
    for k in range(4):
        a = 45 + 90 * k; x, y = CX + 86 * cos(radians(a)), 86 * sin(radians(a)); low -= Cz(x, y, 135, 138, 4); c -= slotz(x, y, 129, 137, 3.6, 18, a)
        m.screw('button', 'M3', 12, (x, y, 137.5), DN, ['bearing-low', 'cage'], [], nut=7.5)
        b = 99 + 90 * k; hi -= Cz(CX + 86 * cos(radians(b)), 86 * sin(radians(b)), 142, 145, 4)
    m.add('cage', 'Carousel stand', 'print', c, mat='PLA', rot=(180, 0, 0), step=6)
    m.add('bearing-low', '6 in lazy-susan bearing (fixed plate)', 'buy', low, mat='METAL', buy='turntable', step=6)
    m.add('bearing-high', '6 in lazy-susan bearing (turning plate and balls)', 'buy', hi + race, 'turn', 'METAL', buy='turntable', step=6); m.touch('bearing-high', 'bearing-low', 'bearing')
    mot = fuse(B(CX - 21, CX + 21, -21, 21, 90, 130), Cz(CX, 0, 130, 132, 22), Cz(CX, 0, 130, 154, 5))
    for sx in (1, -1):
        for sy in (1, -1): mot -= Cz(CX + sx * 15.5, sy * 15.5, 125, 131, 2.5)
    mot -= B(CX + 2.0, CX + 3, -3, 3, 140, 155)       # the flat on the 5 mm shaft, 0.5 mm deep, where the hub's set screw bears
    m.add('carousel-motor', 'NEMA 17 stepper, 40 mm body, 5 mm D shaft: turns the disc directly', 'buy', mot, mat='METAL', buy='nema-carousel', step=12)
    # hub: shallow cup that bolts to the turning plate and carries the disc
    h = cut(Cz(CX, 0, 144, 164, 196), Cz(CX, 0, 150, 165, 184)) + Cz(CX, 0, 144, 164, 26)
    h = cut(h, Cz(CX, 0, 139, 165, 5.4), Cz(CX, 35, 143, 151, 16), Cz(CX, -35, 143, 151, 16))
    for a in range(0, 360, 60): h += about(CX, 0, a + 30) * B(12, 93, -1.5, 1.5, 149, 160)
    G = 'turn'
    for k in range(4):
        b = 99 + 90 * k; x, y = CX + 86 * cos(radians(b)), 86 * sin(radians(b))
        h = h + (about(CX, 0, b) * B(70, 94, -9, 9, 149, 150)); h = cut(h, about(CX, 0, b) * B(74, 91.9, -5.2, 5.2, 150, 165), slotz(x, y, 143, 151, 3.6, 14, b))
        m.screw('button', 'M3', 12, (x, y, 142.5), UP, ['bearing-high', 'hub'], [], nut=7.5, group=G)
    for k in range(5):
        a = 36 + 72 * k; x, y = CX + 82 * cos(radians(a)), 82 * sin(radians(a)); h += Cz(x, y, 149, 164, 10); h -= Cz(x, y, 157.5, 165, INSERT_D)
        m.screw('cap', 'M3', 12, (x, y, DISC1), DN, ['disc', 'hub'], ['hub'], nut=None, group=G, note='insert')
    h = cut(h, tear_x(CX, CX + 10, 0, 149, INSERT_D), tear_x(CX + 10, CX + 14, 0, 149, 6.2))      # insert, and a recess for the screw head
    m.screw('cap', 'M3', 8, (CX + 10, 0, 149), (-1, 0, 0), ['hub', 'carousel-motor'], ['hub'], group=G, note='in a brass insert; its tip bears on the flat of the motor shaft')
    m.add('hub', 'Carousel hub', 'print', h, G, 'PLA', step=6)
    d = cut(Cz(CX, 0, DISC0, DISC1, 382), Cz(CX, 0, DISC0 - 1, DISC1 + 1, 60))
    for k in range(5):
        a = 72 * k; T = about(CX, 0, a)
        d = cut(d, T * B(116, 157, -57.2, 57.2, DISC0 - 1, DISC1 + 1), T * B(112, 157, -18, 18, DISC0 - 1, DISC1 + 1), T * B(130, 200, -21, 21, DISC0 - 1, DISC1 + 1))
        for u in (-28, 28):
            for v in (-60.5, 60.5): d = cut(d, T * hole(SLOT_R + u, v, DISC0 - 1, DISC1 + 1), T * hexz(SLOT_R + u, v, DISC0 - 1, DISC0 + 2.7, 5.8))
        d = cut(d, T * slotz(SLOT_R + 8, 76, DISC0 - 1, DISC1 + 1, 6, 12))          # charge lead up to this cup
        T2 = about(CX, 0, a + 36)
        for r in (105, 135): d = cut(d, T2 * B(r - 2, r + 2, -5, -3, DISC0 - 1, DISC1 + 1), T2 * B(r - 2, r + 2, 3, 5, DISC0 - 1, DISC1 + 1))
        d = cut(d, T2 * Cz(82, 0, DISC0 - 1, DISC1 + 1, 3.4), T2 * Cz(194.5, 0, DISC0 - 1, DISC1 + 1, 15.4))     # index notch
    d += about(CX, 0, HOME_A) * B(190, 194.5, -3, 3, DISC0, DISC1)      # the one bump that closes the home switch
    m.add('disc', 'Carousel disc', 'print', d, G, 'PLA', rot=(0, 0, 0), step=7)
    for k in range(5):
        T = about(CX, 0, 72 * k) * Pos(SLOT_R, 0, 0); z = DISC1; n = f'cup{k}'
        c = cut(B(-39, 39, -69, 69, z, z + 30), B(-36, 36, -66, 66, z - 1, z + 31))
        c -= B(30, 40, -21, 21, z - 1, z + 31)
        for u in (-28, 28):
            for v in (-1, 1):
                c += B(u - 8, u + 8, v * 50, v * 66, z, z + 6) + B(u - 8, u + 8, v * 64, v * 66, z, z + 12)
                c = cut(c, hole(u, v * 60.5, z - 1, z + 7), Cz(u, v * 60.5, z + 2.7, z + 7, 6.2))
                p = T * Pos(u, v * 60.5, z + 2.7); m.screw('cap', 'M3', 10, tuple(p.position), DN, [n, 'disc'], [], nut=6, group=G)
        c -= Cy(0, 65, 70, z + 14, 3.4)
        m.add(n, 'Carousel cup', 'print', T * c, G, 'PLA', step=7)
        # charge post: two spring pogo pins push up on the module's two brass screw heads
        top_z = REST + 16 + 40 - 1.7          # underside of the charge screw heads
        ph = top_z - 4
        q = B(-17, 17, 57.7, 65.9, z, ph); q = cut(q, Cy(0, 59.5, 67, z + 14, INSERT_D))
        for u in (-12, 12): q = cut(q, Cz(u, 60.4, z - 1, ph + 1, 2.1), Cz(u, 60.4, z - 1, ph - 12, 4))
        q = cut(q, B(-9, 9, 63.5, 67, z - 1, z + 7))
        p = T * Pos(0, 69, z + 14); dv = (T * Pos(0, 68, z + 14)).position - p.position
        m.screw('cap', 'M3', 8, tuple(p.position), tuple(dv), [n, f'charge-post{k}'], [f'charge-post{k}'], group=G, note='insert')
        m.add(f'charge-post{k}', 'Charge post', 'print', T * q, G, 'PETG', rot=(0, 0, 0), step=7)
        for j, u in enumerate((-12, 12)):
            pin = Cz(u, 60.4, ph - 12, ph, 2) + Cz(u, 60.4, ph, top_z, 1.4)
            m.add(f'pogo{k}{j}', 'Spring pogo pin, 2 mm', 'buy', T * pin, G, 'BRASS', buy='pogo', step=7); m.touch(f'pogo{k}{j}', f'charge-post{k}', 'press')
    # index latch: a spring plunger clicks into a rim notch at every slot
    T = about(CX, 0, 324)
    post = fuse(B(199, 225, -12, 12, 0, 176), B(199, 203, -20, 20, 0, 6)); post = B(198, 226, -12, 12, 0, 176) + B(198, 226, -24, 24, 0, 6)
    post = cut(post, Cx(197, 219, 0, 167, 8.5), Cx(197, 227, 0, 167, 3.8), B(202, 222, -8, 8, 8, 150))
    for v in (-18, 18): post -= Cz(212, v, -1, 7, WOOD); p = T * Pos(212, v, 6); m.screw('wood', '#6', 19, tuple(p.position), DN, ['index-post', 'base'], ['base'])
    m.add('index-post', 'Carousel index post', 'print', T * post, mat='PETG', rot=(0, 0, 0), step=6)
    pl = fuse(Cx(189.5, 206, 0, 167, 8), Pos(189.5, 0, 167) * Sphere(2.6), Cx(205, 206, 0, 167, 8)) - Cx(199, 207, 0, 167, 2.5)
    m.add('index-pin', 'Index plunger', 'print', T * pl, 'index', mat='PETG', rot=Rot(0, 90, 0) * Rot(0, 0, -324), step=6); m.touch('index-pin', 'index-post', 'slide')
    m.add('index-spring', 'Compression spring 7 x 12 (assortment)', 'buy', T * cut(Cx(206.1, 218.9, 0, 167, 7), Cx(206, 219, 0, 167, 5.6)), mat='METAL', buy='springs', step=6); m.touch('index-spring', 'index-post', 'press'); m.touch('index-spring', 'index-pin', 'press')
    knob = cut(Cx(226.3, 238, 0, 167, 14), Cx(226, 239, 0, 167, 3.4), Cx(230, 239, 0, 167, 6.3)); p = T * Pos(230, 0, 167); dv = (T * Pos(229, 0, 167)).position - p.position
    m.add('index-knob', 'Index pull knob', 'print', T * knob, 'index', mat='PETG', rot=Rot(0, -90, 0) * Rot(0, 0, -324), step=6); m.screw('cap', 'M3', 30, tuple(p.position), tuple(dv), ['index-knob', 'index-pin'], ['index-pin'], group='index', note='self-tapping into 2.5 mm hole')

    # home switch: a micro switch on a post just outside the rim; the rim bump presses its lever once a turn, with cup 0 over the lift
    T = about(CX, 0, HOME_A)
    pst = B(196, 214, -16, 16, 0, 6) + B(202.8, 212, -10, 10, 0, 172)
    for v in (-11.5, 11.5): pst -= Cz(207, v, -1, 7, WOOD)
    for v in (-3.25, 3.25): pst -= Cx(202, 213, v, 167, 1.7)
    for v in (-11.5, 11.5): p = T * Pos(207, v, 6); m.screw('wood', '#6', 19, tuple(p.position), DN, ['home-post', 'base'], ['base'])
    m.add('home-post', 'Carousel home-switch post', 'print', T * pst, mat='PETG', step=6)
    sw = fuse(B(197, 202.8, -6.4, 6.4, 163.8, 170.2), B(195.6, 197, -6, -4.6, 164.8, 169.2), B(194.8, 195.6, -6, 5.5, 164.8, 169.2))      # drawn pressed by the bump: free, the lever sits 2 mm closer to the rim
    for v in (-3.25, 3.25):
        sw -= Cx(196, 203, v, 167, 2.2); p = T * Pos(197, v, 167); q = (T * Pos(198, v, 167)).position - p.position
        m.screw('pan', 'M2', 12, tuple(p.position), tuple(q), ['switch-home', 'home-post'], ['home-post'], note='self-tapping into 1.7 mm hole')
    m.add('switch-home', 'Micro limit switch, carousel home', 'buy', T * sw, mat='BLACK', buy='limit-sw', step=6)

def electronics(m):
    """Open tray screwed to the base: perfboard (ESP32 + two drivers on headers), buck converter, screw-terminal barrel jack."""
    t = B(166, 256, -95, 95, 0, 3)
    def nest(x0, x1, y0, y1, h=7):
        o = B(x0 - 2, x1 + 2, y0 - 2, y1 + 2, 2.9, h) - B(x0, x1, y0, y1, 2, h + 1)
        xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
        return cut(o, B(xm - 14, xm + 14, y0 - 3, y1 + 3, 3, h + 1), B(x0 - 3, x1 + 3, ym - 12, ym + 12, 3, h + 1))
    t += nest(176, 246.5, -10, 80.5) + nest(180, 242, -62, -18) + nest(196, 222, -90, -70)
    for x, y in ((183, 0), (239, 0), (183, 70), (239, 70), (187, -56), (235, -56), (187, -24), (235, -24)): t += Cz(x, y, 2.9, 6, 6)
    for y in (35, -40, -80):
        for x in (192, 226) if y != -80 else (201, 217): t -= B(x - 2, x + 2, y - 8, y - 5.5, -1, 4); t -= B(x - 2, x + 2, y + 5.5, y + 8, -1, 4)
    for x, y in ((171, 90), (251, 90), (171, -90), (251, -90)): t -= Cz(x, y, -1, 4, WOOD); m.screw('wood', '#6', 19, (x, y, 3), DN, ['elec-tray', 'base'], ['base'])
    m.add('elec-tray', 'Electronics tray', 'print', t, mat='PLA', step=8)
    pb = B(176.2, 246.2, -9.8, 80.2, 6.1, 7.7)
    m.add('perfboard', 'Perfboard 70 x 90 with header sockets', 'buy', pb, mat='PCB', buy='perfboard', step=8)
    m.add('controller', 'ESP32 DevKitC board', 'buy', B(182, 210, 14, 69, 16.3, 17.9) + B(184, 208, 16, 69, 17.9, 21) + B(182.5, 185, 16, 67, 7.8, 16.3) + B(207, 209.5, 16, 67, 7.8, 16.3), mat='PCB', buy='esp32', step=8)
    for k, y in enumerate((20, 48)):
        m.add(f'driver{k}', 'TMC2209 stepper driver', 'buy', B(222, 237.5, y, y + 20.5, 16.3, 17.9) + B(222, 224.5, y, y + 20, 7.8, 16.3) + B(235, 237.5, y, y + 20, 7.8, 16.3) + B(225, 234, y + 5, y + 14, 17.9, 29), mat='PCB', buy='tmc2209', step=8)
        m.touch(f'driver{k}', 'perfboard', 'socket')
    m.add('buck', 'Buck converter 12 V to 5 V 10 A', 'buy', B(181, 241, -61, -19, 6.1, 7.7) + B(186, 236, -56, -24, 7.6, 24), mat='PCB', buy='buck', step=8)
    m.add('dc-jack', 'Barrel jack to screw terminal', 'buy', B(197, 221, -87, -73, 3.1, 15), mat='BLACK', buy='dcjack', step=8)
    m.touch('controller', 'perfboard', 'socket')
    for a in ('perfboard', 'buck', 'dc-jack'): m.touch(a, 'elec-tray', 'zip tie')
    for i, (x, y) in enumerate(((152, -60), (152, 60), (20, 190), (-100, 198), (20, -190), (170, 150))):
        c = cut(B(x - 12, x + 12, y - 5, y + 5, 0, 3) + (B(x + 0, x + 11, y - 5, y + 5, 2.9, 12) - B(x + 2, x + 9, y - 6, y + 6, 3, 10) - B(x + 4, x + 7, y - 6, y + 6, 9, 13)), Cz(x - 6, y, -1, 4, WOOD))
        m.screw('wood', '#6', 19, (x - 6, y, 3), DN, [f'clip{i}', 'base'], ['base']); m.add(f'clip{i}', 'Cable clip', 'print', c, mat='PETG', rot=(90, 0, 0), step=8)
    # NFC reader hangs under the deck beside the lift path
    n = fuse(B(-44, -40, -35, 19, 290, DECK0), B(-76, -40, -35, 19, DECK0 - 6, DECK0), B(-47, -43.9, -32.5, 16.5, 293, 341) - B(-48, -43, -30, 14, 296, 338.5) - B(-48, -44, -20, 4, 290, 345) - B(-48, -44, -40, 20, 306, 328))
    for y in (-25, 9): n += poly_y([(-43.9, 341), (-43.9, 355), (-58, 355)], y - 2, y + 2)
    for y in (-24, 5.5): n -= B(-51, -39, y, y + 2.5, 312, 324)
    for y in (-17, 1): n -= hole(-63, y, 350, 361); deck_flat(m, -63, y, 'nfc-bracket', 6)
    m.add('nfc-bracket', 'NFC reader bracket', 'print', n, mat='PLA', rot=(0, 90, 0), step=5)
    m.add('nfc-reader', 'PN532 NFC reader', 'buy', B(-48, -44, -29.5, 13.2, 296.8, 338), mat='PCB', buy='pn532', step=8); m.touch('nfc-reader', 'nfc-bracket', 'zip tie')

def release(m):
    """Servo finger on the deck that pushes the drone mount's slide 5 mm to unlock the module."""
    py, pz = 79, 458
    g = B(-40, 12, 78, 118, DECK1, DECK1 + 6) + poly_x([(78, DECK1), (118, DECK1), (103, 467), (66.5, 467), (66.5, 448), (78, 436)], -18.6, -14.6)
    g += poly_y([(-39, DECK1 + 5), (-18.5, DECK1 + 5), (-18.5, 450)], 92, 97) + poly_y([(11, DECK1 + 5), (-14.7, DECK1 + 5), (-14.7, 430)], 104, 109)
    g -= B(-19, -14, py - 6.2, py + 17.2, pz - 6.4, 470)
    for dy in (-13.9, 13.9): g -= Cx(-19, -14, py + 5.5 + dy, pz, 1.6); m.screw('pan', 'M2', 8, (-12.1, py + 5.5 + dy, pz), (-1, 0, 0), ['release-servo', 'release-post'], ['release-post'])
    for x, y in ((-33, 84), (-33, 112), (5, 84), (5, 113)):
        g -= hole(x, y, DECK1 - 1, DECK1 + 7); m.parts['deck'].solid -= hole(x, y, DECK0 - 1, DECK1 + 1)
        m.screw('cap', 'M3', 16, (x, y, DECK1 + 6), DN, ['release-post', 'deck'], [], nut=12)
    m.add('release-post', 'Release servo post', 'print', g, mat='PLA', rot=(0, 0, 0), step=9)
    s = B(-30.5, -8, py - 5.9, py + 16.9, pz - 6.1, pz + 6.1) + B(-14.6, -12.1, py - 10.6, py + 21.6, pz - 6.1, pz + 6.1) + Cx(-8.1, -4, py, pz, 11.8) + Cx(-4.1, -1, py, pz, 4.8)
    for dy in (-13.9, 13.9): s -= Cx(-15, -12, py + 5.5 + dy, pz, 2.2)
    m.add('release-servo', 'MG90S servo (release)', 'buy', s, mat='SERVO', buy='mg90s', step=9)
    l = poly_x([(py - 6, pz - 6), (py + 6, pz - 6), (py + 4, pz + 29), (py - 6, pz + 32), (70, pz + 32), (70, pz + 26.5), (py - 4, pz + 22)], -3.4, 2.6) + Cx(-3.4, 2.6, py, pz, 14)
    l = cut(l, Cx(-4, -.8, py, pz, 7.2), B(-3.5, -1.6, py - 2.9, py + 2.9, pz, pz + 17), Cx(-4, 3, py, pz, 2.6), Cx(.6, 3, py, pz, 5))
    m.screw('pan', 'M2', 6, (.6, py, pz), (-1, 0, 0), ['release-finger', 'release-servo'], ['release-servo'], note='screw supplied with servo')
    m.add('release-finger', 'Release finger', 'print', l, 'finger', 'PETG', rot=(0, 90, 0), step=9)

def guides(m):
    """Four sloped corner guides that bring the mount's feet to one spot and one heading."""
    prof = [(112, DECK1), (112, DECK1 + 4), (138, DECK1 + 40), (144, DECK1 + 40), (144, DECK1)]
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        a = poly_y([(sx * x, z) for x, z in prof], *sorted((sy * 70, sy * 144))) + poly_x([(sy * y, z) for y, z in prof], *sorted((sx * 70, sx * 144)))
        for x, y in ((135, 110), (110, 135)):
            x *= sx; y *= sy; a -= Cz(x, y, DECK1 - 1, DECK1 + 6, INSERT_D); m.parts['deck'].solid -= hole(x, y, DECK0 - 1, DECK1 + 1)
            m.screw('cap', 'M3', 12, (x, y, DECK0), UP, ['deck', f'guide{i}'], [f'guide{i}'], note='insert')
        m.add(f'guide{i}', 'Landing corner guide', 'print', a, mat='PETG', step=9)

def panels(m):
    for s, nm, mat, buy, t in ((-1, 'front', 'ACRYLIC', 'acrylic', 3), (1, 'back', 'PLY', 'ply14', 6)):
        Y = lambda a: s * (210 + a)
        m.add(f'panel-{nm}', f'{"Clear acrylic front" if s < 0 else "Plywood back"} panel 380 x 350 x {t}', 'cut', B(-190, 190, *sorted((Y(.4), Y(.4 + t))), .2, 350), mat=mat, buy=buy, step=10)
        for j, x in enumerate((-150, 150)):
            g = B(x - 20, x + 20, *sorted((Y(0), Y(t + 4))), -18, 0) + B(x - 20, x + 20, *sorted((Y(t + 1), Y(t + 4))), -1, 10)
            pid = f'panel-foot-{nm}{j}'
            for dx in (-12, 12): g = cut(g, Cy(x + dx, Y(-1), Y(t + 5), -9, WOOD), Cy(x + dx, Y(4), Y(t + 5), -9, 7.4)); m.screw('wood', '#6', 19, (x + dx, Y(4), -9), (0, -s, 0), [pid, 'base'], ['base'])
            m.add(pid, f'Panel foot, {t} mm', 'print', g, mat='PETG', rot=(0, 0, 0), step=10); m.touch(f'panel-{nm}', pid, 'slot')
            PO = 'post%d' % {(1, 1): 0, (-1, 1): 1, (-1, -1): 2, (1, -1): 3}[(1 if j else -1, s)]
            px = (-1 if j == 0 else 1) * 200.5; inn = -1 if j else 1
            b = Cy(px, Y(0), Y(t + 1), 300, 14) + Cy(px, Y(t + .9), Y(t + 5), 300, 14) + B(*sorted((px, px + inn * 24)), *sorted((Y(t + .9), Y(t + 5))), 293, 307)
            b -= Cy(px, Y(-1), Y(t + 6), 300, WOOD); pid = f'panel-button-{nm}{j}'
            m.screw('wood', '#6', 32 if t > 3 else 19, (px, Y(t + 5), 300), (0, -s, 0), [pid, PO], [PO])
            m.add(pid, f'Panel turn button, {t} mm', 'print', b, mat='PETG', rot=(-90 * s, 0, 0), step=10)
