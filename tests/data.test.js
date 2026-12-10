import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import cad from '../src/data/cad.json' with { type: 'json' };
import { buyTotals, gramsByMaterial } from '../src/data/totals.js';
import { P } from '../src/params.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const { meshes, buy } = load('parts.json');
const prints = load('prints.json');

test('flight demo list: $490.99 of must-have lines, which is over the $400 parts cap and the site says so', () => {
  const t = buyTotals(buy); for (const k in t) t[k] = +t[k].toFixed(2);
  assert.deepEqual(t, { must: 490.99, later: 69, optional: 99, all: 658.99 });
  for (const f of ['parts', 'canvas']) assert.match(readFileSync(new URL(`../src/views/${f}.js`, import.meta.url), 'utf8'), /over/, f);
});

test('every deferred line says why', () => {
  for (const b of buy.filter((x) => x.tier === 'Later')) assert.match(b.notes, /Deferred|Cut/, b.id);
});

test('print grams as listed: PLA 1,019 g, PETG 671 g', () => {
  assert.deepEqual(gramsByMaterial(prints), { PLA: 1019, PETG: 671 });
});

test('line counts match the brief', () => {
  assert.equal(buy.length, 60);
  assert.equal(prints.length, 37);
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

test('nothing exceeds the 400 mm bed warning, and each print has its files', () => {
  assert.ok(prints.every((p) => p.longest <= P.bed.warnOver));
  for (const p of prints) assert.ok(existsSync(new URL(`../cad/out/stl/${p.file}.stl`, import.meta.url)), p.file);
});

test('every mesh has a CAD model or a code model', () => {
  for (const m of meshes) {
    const has = (p) => existsSync(new URL(p, import.meta.url));
    assert.ok(cad.homes[m.id] ? has(`../public/models/${cad.files[m.id] ?? m.id}.glb`) : has(`../src/parts/${m.id}.js`), m.id);
  }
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
  for (const f of ['parts.json', 'prints.json', 'cad.json']) {
    const s = readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8');
    assert.ok(!/�|Ã.|â€/.test(s), f);
  }
});
