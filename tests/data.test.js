import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { schedule } from '../src/data/hardware.js';
import { buyTotals, gramsByMaterial, packBeds } from '../src/data/totals.js';
import { P } from '../src/params.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const { meshes, buy } = load('parts.json');
const prints = load('prints.json');

test('buy totals without the two lines replaced by computed hardware: must-have $381, optional $202, all $583', () => {
  assert.deepEqual(buyTotals(buy), { must: 381, optional: 202, all: 583 });
  assert.deepEqual(buy.filter((b) => b.supersededBy).map((b) => b.id), ['m3-kit', 'inserts']);
});

test('computed hardware adds $100 (estimated pack prices): must-have $481 is OVER the $400 cap, flagged on the Parts tab', () => {
  const hw = schedule().reduce((n, r) => n + r.cost, 0), t = buyTotals(buy);
  assert.equal(hw, 100);
  assert.deepEqual({ must: t.must + hw, all: t.all + hw }, { must: 481, all: 683 });
});

test('print grams as listed: PLA 1,327 g, PETG 760 g', () => {
  assert.deepEqual(gramsByMaterial(prints), { PLA: 1327, PETG: 760 });
});

test('print grams with waste factor: PLA 2,083 g, PETG 1,353 g', () => {
  assert.deepEqual(gramsByMaterial(prints, P.wasteFactor), { PLA: 2083, PETG: 1353 });
});

test('line counts match the brief', () => {
  assert.equal(buy.length, 43);
  assert.equal(prints.length, 27);
});

test('every meshId points to a known mesh; ids are unique', () => {
  const ids = new Set(meshes.map((m) => m.id));
  assert.equal(ids.size, meshes.length);
  for (const l of [...buy, ...prints]) for (const m of l.meshIds) assert.ok(ids.has(m), `${l.id} -> ${m}`);
});

test('every mesh has an explode vector and a group', () => {
  for (const m of meshes) {
    assert.equal(m.explode.length, 3, m.id);
    assert.ok(m.group && m.scene, m.id);
  }
});

test('nothing exceeds the 400 mm bed warning; packing keeps parts on the bed', () => {
  assert.ok(prints.every((p) => p.longest <= P.bed.warnOver));
  const items = prints.flatMap((p) => Array.from({ length: p.qty }, () => ({ size: p.longest })));
  for (const bed of packBeds(items, P.bed.x, P.bed.y))
    for (const it of bed) assert.ok(it.x + it.size <= P.bed.x && it.y + it.size <= P.bed.y);
});

test('every mesh has a procedural model in src/parts/<id>.js', () => {
  for (const m of meshes) assert.ok(existsSync(new URL(`../src/parts/${m.id}.js`, import.meta.url)), m.id);
});
test('every buy line links to at least one 3D part', () => {
  for (const b of buy) assert.ok(b.meshIds.length > 0, b.id);
});
test('wiring: every link names real parts, and every wired dock link has a 3D route', async () => {
  const { DOCK, CARTRIDGE } = await import('../src/data/wiring.js');
  const ids = new Set(meshes.map((m) => m.id));
  for (const l of [...DOCK, ...CARTRIDGE]) { assert.ok(ids.has(l.from), l.id + ' from'); assert.ok(ids.has(l.to), l.id + ' to'); }
  const src = readFileSync(new URL('../src/parts/_routes.js', import.meta.url), 'utf8');
  for (const l of DOCK.filter((l) => !l.wireless && !l.optional)) assert.match(src, new RegExp('\\b' + l.id + ':'), l.id);
  for (const l of CARTRIDGE.filter((l) => !['c2', 'c4'].includes(l.id))) assert.match(src, new RegExp('\\b' + l.id + ':'), l.id);
});
