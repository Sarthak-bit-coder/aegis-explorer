// Which module version fits which drone, from slicer grams and published drone weights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DRONES, MODULE_VERSIONS, FAMILIES, fitTable, marginG } from '../src/data/fleet.js';
import { kitMassG } from '../Module/Police app software/catalog.js';
import { slicerGrams, lineGrams } from '../scripts/sync-grams.mjs';
import prints from '../src/data/prints.json' with { type: 'json' };

const drone = (id) => DRONES.find((d) => d.id === id), mod = (id) => MODULE_VERSIONS.find((m) => m.id === id);

test('print list grams are the slicer grams (run scripts/sync-grams.mjs after slicing)', () => {
  const g = slicerGrams(readFileSync('docs/SLICER-REPORT.md', 'utf8'));
  assert.ok(Object.keys(g).length >= 21);
  for (const p of prints) { const n = lineGrams(p, g); if (n != null) assert.equal(p.grams, n, p.id); }
});

test('takeoff margins are the published ones, and the bracket comes out of them', () => {
  assert.equal(drone('x10').marginG, 590); assert.equal(drone('m4td').marginG, 240);
  for (const d of DRONES) assert.equal(d.cartridgeMaxG, Math.min(d.marginG, d.attachLimitG ?? Infinity) - d.bracketG);
});

test('eight versions in four families; a standard version weighs what the officer app says', () => {
  assert.equal(FAMILIES.length, 4); assert.equal(MODULE_VERSIONS.length, 8);
  for (const m of MODULE_VERSIONS.filter((x) => x.version === 'S')) assert.equal(m.massG, kitMassG(m.type, 'standard'), m.id);
  for (const t of ['BLD', 'NAL', 'COM', 'FLT']) assert.ok(mod(`${t}-L`).massG < mod(`${t}-S`).massG, t);
});

test('what fits: X10 takes all but the standard flotation; the 4TD takes overdose response only', () => {
  const on = (d) => fitTable().filter((m) => m.fits[d].ok).map((m) => m.id);
  assert.deepEqual(on('x10'), ['BLD-L', 'BLD-S', 'NAL-L', 'NAL-S', 'COM-L', 'COM-S', 'FLT-L']);
  assert.deepEqual(on('m4td'), ['NAL-L']);
  console.log('  fleet:', fitTable().map((m) => `${m.id} ${m.massG} g (X10 ${m.fits.x10.marginG}, 4TD ${marginG(drone('m4td'), m)})`).join('; '));
});
