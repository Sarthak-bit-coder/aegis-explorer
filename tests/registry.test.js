// Module registry: a new module must fit the real limits (slots, drone mass, keywords) and then works end to end,
// through the suggestion model, the dock simulator and the field model. Registrations last for this process only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shellG, elecG } from '../src/practice/mass.js';
import { registerModule, REFERENCE } from '../Module/Police app software/registry.js';
import { assess } from '../Module/Police app software/model.js';
import { MODULES, TYPES, recommend } from '../src/practice/logic.js';
import { runDock } from '../src/practice/dock.js';

const good = { type: 'HYP', name: 'Cold exposure blanket', keywords: ['hypothermia', 'freezing', 'exposure'], research: 'Cold exposure: a foil blanket slows heat loss until crews arrive. Unverified.',
  payloadG: 60, reference: 'Space_blanket', replaces: 'NAL-01', modules: [{ id: 'HYP-01', expires: '2029-05', charge: 90 }] };

test('registry: bad definitions are refused with a reason and change nothing', () => {
  const before = JSON.stringify(MODULES);
  const bad = (patch, re) => { const r = registerModule({ ...good, ...patch }); assert.equal(r.ok, false); assert.match(r.errors.join(' | '), re); };
  bad({ type: 'hyp' }, /three capital letters/);
  bad({ type: 'BLD' }, /already exists/);
  bad({ keywords: ['water', 'freezing'] }, /"water" already belongs to FLT/);
  bad({ keywords: ['x'] }, /at least two keywords/);
  bad({ keywords: ['Cold!', 'freezing'] }, /lowercase/);
  bad({ payloadG: 300 }, /over the 271 g the strongest drone can carry/);
  bad({ payloadG: -5 }, /payloadG must be/);
  bad({ research: 'short' }, /research note/);
  bad({ modules: [] }, /at least one module passport/);
  bad({ modules: [{ id: 'NAL-02', expires: '2029-05', charge: 90 }] }, /passport id must look like HYP-01/);
  bad({ modules: [{ id: 'HYP-01', expires: '2029-13', charge: 90 }] }, /expires must be YYYY-MM/);
  bad({ modules: [{ id: 'HYP-01', expires: '2029-05', charge: 140 }] }, /charge must be 0 to 100/);
  bad({ replaces: 'ZZZ-09' }, /no passport ZZZ-09/);
  bad({ replaces: undefined }, /carousel has 5 slots and 5 are taken/); // the carousel is full: a new module must swap one out
  assert.equal(JSON.stringify(MODULES), before);
  assert.equal(TYPES.HYP, undefined);
  assert.equal(registerModule(null).ok, false);
});

test('registry: a valid module takes the slot of the one it replaces and works through the whole chain', async () => {
  const slot = MODULES.findIndex((m) => m.id === 'NAL-01');
  assert.deepEqual(registerModule(good), { ok: true, errors: [] });
  assert.equal(MODULES.length, 5);
  assert.equal(MODULES[slot].id, 'HYP-01'); // same slot, so the carousel angle is unchanged
  assert.equal(REFERENCE.HYP, 'Space_blanket');
  assert.equal(MODULES[slot].grams, Math.round(shellG + elecG + 60)); // computed from the parts, so a new print mass does not break it
  const r = recommend('Man found freezing, signs of hypothermia and exposure.');
  assert.equal(r.type, 'HYP');
  const a = assess({ text: 'Man found freezing, signs of hypothermia and exposure.' });
  assert.equal(a.name, 'Cold exposure blanket'); assert.equal(a.module, 'HYP-01'); assert.equal(a.canApprove, true);
  const d = await runDock({ type: 'HYP' });
  assert.equal(d.ok, true);
  assert.equal(d.chosen.id, 'HYP-01');
  assert.match(d.steps.find((s) => s.name === 'carousel').detail, new RegExp(`slot ${slot} `));
  assert.equal((await runDock({ type: 'HYP', extraG: 40 })).blockedAt, 'weigh'); // the load cell checks the new module too
  assert.equal(registerModule(good).ok, false); // cannot register the same type twice
  // the old base modules still work
  assert.equal((await runDock({ type: 'NAL' })).chosen.id, 'NAL-02');
});
