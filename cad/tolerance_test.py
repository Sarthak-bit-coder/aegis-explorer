"""Printer tolerance test: one small plate and one loose tongue. Each row has three sizes, marked 1, 2, 3 notches. Number 2 is the size used in the CAD."""
import sys, json; sys.path.insert(0, '.')
from aegis.core import *
from printset import slice_, STL
ROWS = [('M3 screw', (3.2, 3.4, 3.6)), ('M3 insert', (3.9, 4.0, 4.1)), ('M4 screw', (4.3, 4.5, 4.7)), ('carbon tube 6 mm', (6.15, 6.3, 6.45)), ('rod 8 mm', (8.15, 8.3, 8.45))]
p = B(0, 66, 0, 78, 0, 8)
for j, (_, ds) in enumerate(ROWS):
    for i, d in enumerate(ds): p -= Cz(12 + 18 * i, 8 + 12 * j, -1, 9, d)
for i, d in enumerate((8.0, 8.15, 8.3)): p = p - hexz(12 + 18 * i, 69, 3.8, 9, d) - Cz(12 + 18 * i, 69, -1, 9, 5.3)
for i in range(3):
    for k in range(i + 1): p -= B(12 + 18 * i + 2.4 * (k - i / 2) - .6, 12 + 18 * i + 2.4 * (k - i / 2) + .6, -1, 1.5, -1, 9)
p += B(66, 100, 0, 78, 0, 8)
for i, g in enumerate((.2, .3, .4)): y = 14 + 25 * i; p -= B(70, 101, y - 10 - g, y + 10 + g, 3, 9); p -= fuse(*[B(99, 101, y - 12.5 + 2.4 * k, y - 11.3 + 2.4 * k, -1, 9) for k in range(i + 1)])
t = B(0, 45, 0, 20, 0, 4.8)
assert len(p.solids()) == 1 and p.is_valid
out = {}
for n, s in (('tolerance-test-plate', p), ('tolerance-test-tongue', t)):
    f = STL / f'{n}.stl'; export_stl(s, str(f), .05, .2); out[n] = slice_(f, 'PETG', False); print(n, s.bounding_box().size, out[n])
json.dump(out, open('build/tolerance_slice.json', 'w'))
