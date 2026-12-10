"""Shaded pictures of the assembly, a small z-buffer renderer so no graphics driver is needed."""
import sys; sys.path.insert(0, '.')
import numpy as np
from t import build
from aegis import check
from aegis.core import *
COL = dict(PLY=(205,170,120), WOOD=(190,150,100), PLA=(225,228,232), PETG=(60,105,190), METAL=(150,156,163), BRASS=(205,165,70), BLACK=(45,47,52), PCB=(35,120,70), SERVO=(40,90,200), ACRYLIC=(190,220,235), RED=(200,60,50), GREEN=(60,170,80))
def tris(items):
    V, C = [], []
    for s, c in items:
        v, f = s.tessellate(.3, .4); v = np.array([tuple(q) for q in v]); V.append(v[np.array(f)]); C.append(np.tile(c, (len(f), 1)))
    return np.concatenate(V), np.concatenate(C)
def render(items, path, az, el, size=(1500, 1100), clip=None):
    from PIL import Image
    T, C = tris(items); a, e = np.radians(az), np.radians(el)
    f = np.array([np.cos(e)*np.cos(a), np.cos(e)*np.sin(a), np.sin(e)]); r = np.array([-np.sin(a), np.cos(a), 0]); u = np.cross(f, r)
    n = np.cross(T[:,1]-T[:,0], T[:,2]-T[:,0]); n /= np.linalg.norm(n, axis=1)[:,None] + 1e-9
    lt = np.array([.35*r[i] + .55*u[i] + .75*f[i] for i in range(3)]); lt /= np.linalg.norm(lt); sh = .35 + .65*np.abs(n @ lt)
    P = np.stack([T @ r, T @ u, T @ f], -1); lo, hi = P[...,:2].min((0,1)), P[...,:2].max((0,1)); W, H = size; s = min((W-40)/(hi-lo)[0], (H-40)/(hi-lo)[1])
    X = (P[...,0]-(lo+hi)[0]/2)*s + W/2; Y = H/2 - (P[...,1]-(lo+hi)[1]/2)*s; Z = P[...,2]
    zb = np.full((H, W), -1e9); im = np.full((H, W, 3), 250, np.uint8); idb = np.zeros((H, W), int)
    for i in range(len(T)):
        x, y, z = X[i], Y[i], Z[i]; x0, x1 = max(int(x.min()),0), min(int(x.max())+1,W-1); y0, y1 = max(int(y.min()),0), min(int(y.max())+1,H-1)
        d = (y[1]-y[2])*(x[0]-x[2]) + (x[2]-x[1])*(y[0]-y[2])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        gy, gx = np.mgrid[y0:y1+1, x0:x1+1]
        a_ = ((y[1]-y[2])*(gx-x[2]) + (x[2]-x[1])*(gy-y[2]))/d; b_ = ((y[2]-y[0])*(gx-x[2]) + (x[0]-x[2])*(gy-y[2]))/d; c_ = 1-a_-b_
        zz = a_*z[0]+b_*z[1]+c_*z[2]; sub = zb[y0:y1+1, x0:x1+1]; k = (a_>=-1e-3)&(b_>=-1e-3)&(c_>=-1e-3)&(zz>sub)
        sub[k] = zz[k]; im[y0:y1+1, x0:x1+1][k] = C[i]*sh[i]
    e1 = np.abs(np.diff(zb, axis=0, append=zb[-1:]))>2.5; e2 = np.abs(np.diff(zb, axis=1, append=zb[:,-1:]))>2.5
    im[(e1|e2)&(zb>-1e8)] = (im[(e1|e2)&(zb>-1e8)]*.45).astype(np.uint8)
    Image.fromarray(im).resize((W*2//3, H*2//3), 3).save(path)
def assembly(m, scene, skip=(), screws=True, groups=None):
    g = dict(check.scenes())[scene]; out = []
    for p in m.parts.values():
        if p.id in skip or any(p.id.startswith(s) for s in skip) or (groups and p.group not in groups): continue
        for suf, loc in g.get(p.group, []): out.append((loc * p.solid, COL[p.mat]))
    if screws:
        for f in m.fix:
            if groups and f.group not in groups: continue
            for suf, loc in g.get(f.group, []): out.append((loc * fix_solid(f), (120, 125, 130)))
    return out
if __name__ == '__main__':
    from pathlib import Path
    m = build(); O = Path('out/img'); O.mkdir(exist_ok=True)
    render(assembly(m, 'module latched, lift down', skip=('panel',)), O/'dock.png', -55, 25)
    render(assembly(m, 'lift at 300', skip=('panel', 'deck', 'guide', 'post1','post2','post3','nfc')), O/'lift.png', -35, 18)
    I = [(p.solid, COL[p.mat]) for p in m.parts.values() if p.group == 'cart' and p.id != 'mod-lid']; render(I, O/'module-open.png', -60, 45)
    render([(s.mirror(Plane.XY), c) for s, c in I if 1], O/'module-under.png', -60, 40)
    render([(p.solid, COL[p.mat]) for p in m.parts.values() if p.group in ('drone', 'slide') and not p.id.startswith(('saddle', 'pad'))], O/'mount.png', -60, 40)
