import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSUME, benchTotal, dockParts, moduleParts, model } from '../src/data/money.js';
import { MODULE_VERSIONS, balancePoint } from '../src/data/fleet.js';

test('money: the dock, three modules and the stand-ins add back up to the parts list', () => {
  assert.ok(Math.abs(dockParts() + 3 * moduleParts() + 15 + 7 + 8 + 12 + 5 + 6 + 5 - (benchTotal() + 150)) < 0.01);
  assert.equal(+benchTotal().toFixed(2), 419.94);
  assert.ok(moduleParts() > 20 && moduleParts() < 40, String(moduleParts()));
});
test('money: the city total is the sum of its lines, and more docks cost more', () => {
  const m = model();
  assert.equal(m.first, m.kit + m.stock + m.plan + m.refills);
  assert.equal(m.threeYears, m.first + 2 * m.yearly);
  assert.ok(model({ ...ASSUME, docks: 3 }).first > m.first);
});
test('balance point: below the shell centre, inside the module, and lower for the fuller version', () => {
  for (const m of MODULE_VERSIONS) assert.ok(balancePoint(m) > 0 && balancePoint(m) < 70, `${m.id} ${balancePoint(m)}`);
  for (const t of ['BLD', 'NAL', 'COM', 'FLT']) { const f = (v) => balancePoint(MODULE_VERSIONS.find((m) => m.type === t && m.version === v)); assert.ok(f('S') > f('L'), t); }
});
