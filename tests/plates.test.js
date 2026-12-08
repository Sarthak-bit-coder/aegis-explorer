import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { initCsg } from '../src/print/csg.js';
import { packPlates, layoutProblems, waveParts, LAYOUT } from '../src/print/plates.js';
import { analyse, fromStl } from '../src/print/mesh.js';

await initCsg();
const { BUILDERS } = await import('../src/print/registry.js');
const { buildPlan, buildZip, plateStl } = await import('../src/print/bundle.js');

test('packer: no overlaps, inside margins, deterministic, too-big items reported', () => {
  const items = Array.from({ length: 40 }, (_, i) => ({ key: `k${i}`, w: 20 + (i * 37) % 90, d: 15 + (i * 53) % 70 }));
  items.push({ key: 'huge', w: 500, d: 30 });
  const a = packPlates(items), b = packPlates(items);
  assert.deepEqual(a, b);
  assert.deepEqual(a.tooBig.map((t) => t.key), ['huge']);
  assert.equal(a.plates.flat().length, 40);
  for (const pl of a.plates) assert.deepEqual(layoutProblems(pl), []);
  assert.ok(a.plates.length >= 2, 'forty parts should need more than one plate');
});

test('layout checker catches an overlap and a margin break', () => {
  const bad = layoutProblems([{ key: 'a', x: 10, y: 10, w: 50, d: 50 }, { key: 'b', x: 58, y: 10, w: 50, d: 50 }, { key: 'c', x: 2, y: 200, w: 20, d: 20 }]);
  assert.equal(bad.length, 2);
});

test('every printable part in the print list lands on a plate with the right copy count', () => {
  const { parts, missing } = waveParts(new Set(Object.keys(BUILDERS)));
  const n = (id) => parts.filter((p) => p.id === id).reduce((s, p) => s + p.copies, 0);
  assert.equal(n('cart-shell-upper'), 4);
  assert.equal(n('corner-bracket'), 8);
  assert.equal(n('rod-clamp-bottom'), 1);
  assert.ok(missing.length > 0 && missing.every((m) => !(m.id in BUILDERS)));
});

test('plan: every plate valid, plates are closed solids that fit the bed, Wave 0 exists', () => {
  const plan = buildPlan();
  assert.ok(plan.plates.some((p) => p.wave === 0), 'wave 0 plate');
  assert.deepEqual(plan.tooBig, []);
  for (const pl of plan.plates) {
    assert.deepEqual(pl.problems, [], `${pl.file}`);
    const a = analyse(fromStl(plateStl(plan, pl)));
    assert.ok(a.open === 0 && a.nonManifold === 0 && a.flipped === 0, `${pl.file} closed`);
    assert.equal(a.shells, pl.items.length, `${pl.file} shells`);
    assert.ok(a.size[0] <= LAYOUT.x && a.size[1] <= LAYOUT.y, `${pl.file} fits ${a.size}`);
  }
});

test('zip holds every part, every plate, the manifest and the README with the untested warning', () => {
  const plan = buildPlan(), z = unzipSync(buildZip(plan));
  for (const [, e] of plan.exports) assert.ok(`parts/${e.file}` in z, e.file);
  for (const pl of plan.plates) assert.ok(pl.file in z, pl.file);
  assert.match(strFromU8(z['README.txt']), /UNTESTED/);
  assert.match(strFromU8(z['manifest.csv']), /calibration plate/);
});
