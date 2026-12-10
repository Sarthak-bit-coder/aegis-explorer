// Part audit, run in a browser by scripts/audit.mjs (parts need a canvas for labels). Two checks over every part:
//  1. build: it builds, is not empty, has finite sizes and fits in a metre.
//  2. wires: every link in src/data/wiring.js that has a drawn route starts on its "from" part and ends on its "to" part
//     (branches may start on another wire of the same link); every wire end touches one of the two parts or a sibling wire.
// Holes and screws are checked in the CAD itself: cad/aegis/check.py.
// Building 90 parts at full detail is heavy, so summarize() builds a few at a time (the runner gives each batch a fresh page)
// and keeps only boxes; check() then works on those summaries.
import * as THREE from 'three';
import { P } from '../src/params.js';
import { M } from '../src/parts/_kit.js';
import { DOCK, CARTRIDGE } from '../src/data/wiring.js';
import { routes, cartRoutes } from '../src/parts/_routes.js';
import catalog from '../src/data/parts.json';
import { buildPart } from '../src/models/loader.js';

const WIRES = Object.entries(M).filter(([k]) => /^wire/.test(k)).map(([, v]) => v);
const arr = (b) => (b.isEmpty() ? null : [b.min.toArray(), b.max.toArray()]);
const rev = (a) => (a ? new THREE.Box3(new THREE.Vector3(...a[0]), new THREE.Vector3(...a[1])) : new THREE.Box3());
const boxDist = (a, b) => Math.hypot(Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x), Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y), Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z));

export const partIds = () => catalog.meshes.map((m) => m.id);

export async function summarize(ids) {
  const out = {};
  for (const id of ids) {
    let g;
    try { g = await buildPart(id, P); g.updateMatrixWorld(true); } catch (e) { out[id] = { error: e.message }; continue; }
    const wire = new THREE.Box3();
    g.traverse((o) => {
      if (!o.isMesh) return;
      if (WIRES.includes(o.material)) wire.union(new THREE.Box3().setFromObject(o));
    });
    out[id] = { box: arr(new THREE.Box3().setFromObject(g)), wire: arr(wire) };
    g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  }
  return out;
}

export function check(sum, tolDock = 12, tolCart = 4) {
  const bad = [], notes = [];
  for (const id of partIds()) {
    const s = sum[id];
    if (!s) { bad.push(`build: ${id} was not audited`); continue; }
    if (s.error) { bad.push(`build: ${id} did not build (${s.error})`); continue; }
    const b = rev(s.box), z = b.getSize(new THREE.Vector3());
    if (b.isEmpty() || ![z.x, z.y, z.z].every(Number.isFinite)) bad.push(`build: ${id} is empty or has a non-finite size`);
    else if (Math.max(z.x, z.y, z.z) > 1000) bad.push(`build: ${id} is ${Math.round(Math.max(z.x, z.y, z.z))} mm long (units wrong?)`);
  }

  const R = routes(P), C = cartRoutes();
  for (const [links, rt, most] of [[DOCK, R, tolDock], [CARTRIDGE, C, tolCart]]) {
    for (const l of links) {
      const tol = l.id === 'w12' ? 25 : most; // w12 stops at the carousel centre: its last 22 mm turn with the disc and are not drawn
      const wires = rt[l.id];
      if (l.wireless || (l.optional && !wires)) continue;
      const A = sum[l.from], B = sum[l.to];
      if (!A || !B || A.error || B.error) { bad.push(`wires: ${l.id} needs ${l.from} and ${l.to} to build`); continue; }
      const bA = rev(A.box), bB = rev(B.box);
      if (!wires) { // drawn inside a part file (a lead built into the board or cell): its wire meshes must reach the other part
        const d = Math.min(A.wire ? boxDist(rev(A.wire), bB) : 1e9, B.wire ? boxDist(rev(B.wire), bA) : 1e9);
        if (d > tol) bad.push(`wires: ${l.id} (${l.from} -> ${l.to}) has no drawn route and no lead that reaches the other part (${d > 1e8 ? 'no lead' : d.toFixed(0) + ' mm'})`);
        continue;
      }
      const ends = [];
      wires.forEach((w, i) => { ends.push([i, new THREE.Vector3(...w.pts[0])], [i, new THREE.Vector3(...w.pts[w.pts.length - 1])]); });
      const near = (p) => Math.min(bA.distanceToPoint(p), bB.distanceToPoint(p));
      const onSibling = (i, p) => wires.some((w, j) => j !== i && w.pts.some((q) => new THREE.Vector3(...q).distanceTo(p) < 8));
      if (!ends.some(([, p]) => bA.distanceToPoint(p) <= tol)) bad.push(`wires: ${l.id} has no wire that starts on ${l.from}`);
      if (!ends.some(([, p]) => bB.distanceToPoint(p) <= tol)) bad.push(`wires: ${l.id} has no wire that reaches ${l.to}`);
      for (const [i, p] of ends) if (near(p) > tol && !onSibling(i, p)) bad.push(`wires: ${l.id} wire ${i} has a loose end ${near(p).toFixed(0)} mm from ${l.from} / ${l.to}`);
    }
  }

  notes.push(`${partIds().length} parts built`);
  return { bad, notes };
}
