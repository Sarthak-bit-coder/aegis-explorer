import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { schedule } from '../src/data/hardware.js';
import { buyTotals, gramsByMaterial, packBeds } from '../src/data/totals.js';
import { P } from '../src/params.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const { meshes, buy } = load('parts.json');
const prints = load('prints.json');

test('flight demo list fits the $400 parts cap: $299 of must-have lines plus $77 of computed hardware', () => {
  assert.deepEqual(buyTotals(buy), { must: 299, later: 109, optional: 187, all: 595 });
  assert.deepEqual(buy.filter((b) => b.supersededBy).map((b) => b.id), ['inserts']);
  const hw = schedule().reduce((n, r) => n + r.cost, 0);
  assert.equal(hw, 77);
  assert.ok(buyTotals(buy).must + hw <= 400);
});

test('every deferred line says why', () => {
  for (const b of buy.filter((x) => x.tier === 'Later')) assert.match(b.notes, /Deferred|Cut/, b.id);
});

test('one PETG spool covers the dock, two modules and one bracket', () => {
  const g = prints.filter((p) => p.material === 'PETG' && (!p.optional || p.id === 'p-x10-plate')).reduce((n, p) => n + p.grams * (p.goesIn === 'Cartridge' ? 2 : p.qty), 0);
  assert.ok(g * P.wasteFactor.PETG < 1000, String(g * P.wasteFactor.PETG));
});

test('print grams as listed: PLA 1,300 g, PETG 688 g', () => {
  assert.deepEqual(gramsByMaterial(prints), { PLA: 1300, PETG: 688 });
});

test('print grams with waste factor: PLA 2,040 g, PETG 1,225 g', () => {
  assert.deepEqual(gramsByMaterial(prints, P.wasteFactor), { PLA: 2040, PETG: 1225 });
});

test('line counts match the brief', () => {
  assert.equal(buy.length, 45);
  assert.equal(prints.length, 29);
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

test('text files are clean UTF-8: no garbled characters in anything the site shows', () => {
  for (const f of ['fasteners.json', 'parts.json', 'prints.json', 'printpose.json', 'purchased.json']) {
    const s = readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8');
    assert.ok(!/�|Ã.|â€/.test(s), f);
  }
});
