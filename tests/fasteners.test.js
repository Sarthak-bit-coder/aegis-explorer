// Fastener joints: every printed hole that takes hardware is used by a joint, and each joint's axis lines up with every hole it passes through (0.05 mm).
import test from 'node:test';
import assert from 'node:assert/strict';
import { initCsg } from '../src/print/csg.js';
import fj from '../src/data/fasteners.json' with { type: 'json' };
import { schedule, jointQty } from '../src/data/hardware.js';

globalThis.__wasm = await initCsg();
const { BUILDERS, cartHoles } = await import('../src/print/registry.js');
const TOL = 0.05;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
/** Distance from point p to the line through q with direction d. */
const lineDist = (p, q, d) => { const w = p.map((v, i) => v - q[i]), t = dot(w, d), c = w.map((v, i) => v - t * d[i]); return Math.hypot(...c); };
const onAxis = (j, at, h) => { const a = norm(j.a), b = norm(h.ac); return Math.abs(dot(a, b)) > 0.9999 && lineDist(at, h.pc, b) <= TOL; };

test('every joint axis lines up with a hole in each printed part it joins (within 0.05 mm)', () => {
  for (const j of fj.joints.filter((x) => x.check !== false)) for (const part of j.parts.filter((p) => p in BUILDERS)) {
    const holes = cartHoles(part).filter((h) => h.fastener);
    for (const at of j.at) assert.ok(holes.some((h) => onAxis(j, at, h)), `${j.id}: no hole in ${part} on the axis through ${at}`);
  }
});

test('every fastener hole in every printed part is used by a joint', () => {
  for (const id of Object.keys(BUILDERS)) for (const h of cartHoles(id).filter((x) => x.fastener)) {
    const used = fj.joints.some((j) => j.parts.includes(id) && j.at.some((at) => onAxis(j, at, h)));
    assert.ok(used, `${id}: ${h.kind} at ${h.pc.map((v) => +v.toFixed(2))} is not used by any joint`);
  }
});

test('hardware counts come from the joints', () => {
  const s = Object.fromEntries(schedule().map((r) => [r.id, r]));
  assert.equal(s['m3x30-shcs'].needed, 16);           // 4 per cartridge x 4 cartridges
  assert.equal(s['m3-insert'].needed, 4 * 4 + 2 * 4 + 2 * 4 + 2 + 4); // lid + rail + cradle (per cartridge, x4), carriage arm, PN532
  assert.equal(s['m3x30-shcs'].spares, 2);            // 10 % spares, rounded up
  assert.equal(s['m3x30-shcs'].packs, 1);
  assert.ok(fj.joints.every((j) => jointQty(j) > 0));
});

test('copies multiply the count: eight corner brackets, three wood screws each', () => {
  const s = Object.fromEntries(schedule().map((r) => [r.id, r]));
  const corner = fj.joints.filter((j) => j.id.startsWith('corner-')).reduce((n, j) => n + jointQty(j), 0);
  assert.equal(corner, 24);
  assert.ok(s['wood-screw'].needed >= 24);
});
