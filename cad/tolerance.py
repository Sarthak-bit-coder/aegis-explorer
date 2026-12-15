"""Measures the real gaps in the model between parts that must slide, drop in or be pushed in. python tolerance.py"""
import sys; sys.path.insert(0, '.')
from t import build
from aegis.core import *
from aegis import check
m = build(); S = {k: p.solid for k, p in m.parts.items()}
def vol(a, b):
    try: r = a & b; return sum(s.volume for s in r.solids()) if r else 0
    except Exception: return 0
def play(a, b, ax, hi=3.0):
    """How far a can move each way along ax before it cuts into b by more than a sliver."""
    out = []
    for sg in (1, -1):
        base = vol(a, b); lo, h = 0, hi
        f = lambda d: vol(Pos(*[sg * d * c for c in ax]) * a, b) - base > .05
        if not f(hi): out.append(f'>{hi:g}'); continue
        while h - lo > .02:
            q = (lo + h) / 2
            if f(q): h = q
            else: lo = q
        out.append(f'{lo:.2f}')
    return out
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
if __name__ == '__main__':
    if '--ids' in sys.argv: print([(k, p.group, p.kind) for k, p in m.parts.items()]); sys.exit()
    mod = fuse(*[s for k, s in S.items() if m.parts[k].group == 'cart' and m.parts[k].kind == 'print'])
    # spare saddles: does either one cut into the mount, the module or the legs?
    for a in ('saddle-x10', 'saddle-m4td', 'saddle-any'):
        hits = {k: round(vol(S[a], s), 1) for k, s in S.items() if m.parts[k].group in ('mount', 'cart', S and m.parts['latch-core'].group) and k != a and not k.startswith('saddle') and check.hit(check.bbox(S[a]), check.bbox(s))}
        print('SADDLE', a, {k: v for k, v in hits.items() if v > .1} or 'no overlap', flush=True)
    for a, b in [('latch-slide', 'latch-core'), ('latch-slide', 'saddle-x10'), ('index-pin', 'index-post'), ('rod-a', 'rod-top-a'), ('rod-a', 'rod-foot-a')]:
        if a in S and b in S: print('GAP', a, 'in', b, {n: play(S[a], S[b], v) for n, v in (('x', X), ('y', Y), ('z', Z))}, flush=True)
        else: print('missing', a, b)
