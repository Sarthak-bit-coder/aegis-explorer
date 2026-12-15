// Which module version fits which drone, from slicer grams and published drone weights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARRY, DRONES, MODULE_VERSIONS, emptyG, FAMILIES, fitTable, marginG } from '../src/data/fleet.js';
import { kitMassG } from '../Module/Police app software/catalog.js';

const drone = (id) => DRONES.find((d) => d.id === id), mod = (id) => MODULE_VERSIONS.find((m) => m.id === id);

test('takeoff margins are the published ones, and the mount comes out of them', () => {
  assert.equal(drone('x10').marginG, 590); assert.equal(drone('m4td').marginG, 240);
  for (const d of DRONES) assert.equal(d.cartridgeMaxG, Math.min(d.marginG, d.attachLimitG ?? Infinity) - d.bracketG);
});

test('eight versions in four families; a standard version weighs what the officer app says', () => {
  assert.equal(FAMILIES.length, 4); assert.equal(MODULE_VERSIONS.length, 8);
  for (const m of MODULE_VERSIONS.filter((x) => x.version === 'S')) assert.equal(m.massG, kitMassG(m.type, 'standard'), m.id);
  for (const m of MODULE_VERSIONS.filter((x) => x.version === 'L')) assert.equal(m.massG, kitMassG(m.type, 'light'), m.id);
  for (const t of ['BLD', 'NAL', 'COM', 'FLT']) assert.ok(mod(`${t}-L`).massG < mod(`${t}-S`).massG, t);
});

test('what fits: X10 takes everything but the full flotation kit; the 4TD takes only the single naloxone spray', () => {
  const on = (d) => fitTable().filter((m) => m.fits[d].ok).map((m) => m.id);
  assert.deepEqual(on('x10'), ['BLD-L', 'BLD-S', 'NAL-L', 'NAL-S', 'COM-L', 'COM-S', 'FLT-L']);
  assert.deepEqual(on('m4td'), ['NAL-L']);
  console.log('  fleet:', fitTable().map((m) => `${m.id} ${m.massG} g (X10 ${m.fits.x10.marginG}, 4TD ${marginG(drone('m4td'), m)})`).join('; '));
});

test('the module and other drones match the table in cad/DRONE-FIT.md', () => {
  const doc = readFileSync(new URL('../cad/DRONE-FIT.md', import.meta.url), 'utf8');
  assert.match(doc, new RegExp(`Module, empty pouch included\\*\\* \\| \\*\\*${emptyG}\\*\\*`));
  for (const d of CARRY) {
    const row = doc.split('\n').find((l) => l.startsWith('|') && l.includes(`](${d.src})) |`)), cell = (g) => (g < 0 ? `| ${-g} g over |` : g === 0 ? '| 0 g left' : `| ${g.toLocaleString('en-US')} g |`);
    assert.ok(row && row.includes(cell(d.roomG)), `${d.name}: ${row}`);
    if (d.police) assert.ok(row.includes(d.police[1]), d.name);
  }
});
