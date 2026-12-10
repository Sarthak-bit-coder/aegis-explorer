// Printable parts: watertight, single shell, sized for the bed, holes match the data, walls thick enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { initCsg } from '../src/print/csg.js';
import { P } from '../src/params.js';
import { PRINT } from '../src/print/printParams.js';
import { boxMM } from '../src/print/csg.js';
import { analyse, fromStl, minWall } from '../src/print/mesh.js';


globalThis.__wasm = await initCsg();
const { BUILDERS, exportPart, build } = await import('../src/print/registry.js');
const ids = Object.keys(BUILDERS);

for (const id of ids) {
  const e = exportPart(id), a = e.stats;
  test(`${id}: one closed, outward-facing shell`, () => {
    assert.equal(a.open, 0, 'open edges'); assert.equal(a.nonManifold, 0, 'non-manifold edges'); assert.equal(a.flipped, 0, 'inconsistent winding');
    assert.equal(a.shells, 1, 'shells'); assert.ok(a.volume > 0, 'positive volume'); assert.equal(a.degenerate, 0, 'degenerate triangles (< 0.0001 mm2)');
  });
  test(`${id}: lies on the bed and fits ${P.bed.x} x ${P.bed.y} x ${P.bed.z} mm`, () => {
    assert.ok(Math.abs(a.min[2]) < 1e-3, 'bottom on z = 0');
    assert.ok(e.longest <= 400, `longest ${e.longest.toFixed(1)}`);
    assert.ok(a.size[0] <= P.bed.x && a.size[1] <= P.bed.y && a.size[2] <= P.bed.z);
  });
  test(`${id}: STL round trip keeps the volume`, () => {
    const back = analyse(fromStl(e.stl()));
    assert.ok(Math.abs(back.volume - a.volume) / a.volume < 1e-4 && back.open === 0);
  });
  test(`${id}: every hole is the size the data says`, () => {
    const { solid, holes } = build(id);
    const { Manifold } = globalThis.__wasm;
    for (const h of holes) {
      if (h.box) { assert.ok(solid.intersect(boxMM(h.box[0].map((v) => v + 0.05), h.box[1].map((v) => v - 0.05))).volume() < 0.5, `${h.kind} is not clear`); continue; }
      const probe = (d) => {
        const c = Manifold.cylinder(h.depth, d / 2, d / 2, 48, false), ax = h.a;
        const r = ax[2] === 1 ? c : ax[2] === -1 ? c.rotate([180, 0, 0]) : ax[0] === 1 ? c.rotate([0, 90, 0]) : ax[0] === -1 ? c.rotate([0, -90, 0]) : ax[1] === 1 ? c.rotate([-90, 0, 0]) : c.rotate([90, 0, 0]);
        return solid.intersect(r.translate(h.p).translate(ax.map((v) => v * 0.01)));
      };
      assert.ok(probe(h.d - 0.1).volume() < 0.5, `${h.kind} d${h.d} at ${h.p} is not clear`);
      assert.ok(probe(h.d + 0.6).volume() > 0.2 || h.kind === 'light pipe', `${h.kind} d${h.d} is wider than the data`);
    }
  });
  const min = id.startsWith('cart-shell') ? PRINT.housingMinWall : PRINT.minWall;
  test(`${id}: walls at least ${min} mm (ray sample)`, () => {
    const w = minWall(e.mesh, 600);
    assert.ok(w.min >= min - 0.05, `thinnest ${w.min.toFixed(2)} mm near ${w.at?.map((v) => v.toFixed(1))}`);
  });
}
