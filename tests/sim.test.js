// Bench checks on the parts list: cartridge weight, power budget, motor and servo torque, and print material.
// Each check prints its numbers so the team can quote them; each fails if a part swap breaks it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { P } from '../src/params.js';
import { SPECS as S, g } from '../src/data/specs.js';
import { MODULES, MASS_LIMIT_G } from '../src/practice/logic.js';
import { gramsByMaterial } from '../src/data/totals.js';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const { buy } = load('parts.json');
const prints = load('prints.json');
const printG = (id) => prints.find((p) => p.id === id).grams;
const log = (...a) => console.log('  sim:', ...a);

const shellG = ['p-tub', 'p-lid', 'p-cradle', 'p-hook'].reduce((s, id) => s + printG(id), 0);
const elecG = Object.values(S.cartElectronicsG).reduce((a, b) => a + b, 0);
const loaded = (type) => Math.round(shellG + elecG + S.lightG[type]);

test('weight: every light module is under what the X10 may carry with our mount on', () => {
  for (const type of Object.keys(S.payloadG)) {
    const m = loaded(type);
    log(`${type} cartridge ${m} g (shell ${shellG} g + electronics ${elecG.toFixed(0)} g + payload ${S.lightG[type]} g), limit ${MASS_LIMIT_G} g`);
    assert.ok(m < MASS_LIMIT_G, `${type} is ${m} g`);
  }
});

test('weight: the practice-run passports stay within 25 g of the computed masses', () => {
  for (const m of MODULES) assert.ok(Math.abs(m.grams - loaded(m.type)) <= 25, `${m.id}: passport ${m.grams} g, computed ${loaded(m.type)} g`);
});

// The firmware moves one mechanism at a time.
const fiveV = {
  releasing: S.releaseServo.stallA + S.controller.peakA + S.cupCharge.perCupA * S.cupCharge.cups,
  charging: S.controller.peakA + S.cupCharge.perCupA * S.cupCharge.cups,
};
const twelveFrom5 = (a) => (a * S.buck.outV) / S.buck.efficiency / S.psu.v;

test('power: the 5 V rail stays inside the buck converter in every phase', () => {
  const cap = S.buck.ratedA * S.buck.derate;
  for (const [phase, a] of Object.entries(fiveV)) {
    log(`5 V ${phase}: ${a.toFixed(2)} A of ${cap} A usable`);
    assert.ok(a <= cap, phase);
  }
});

test('power: the 12 V supply covers the steppers and the buck in every phase', () => {
  const cap = S.psu.ratedA * S.psu.derate, hold = 2 * S.stepper.supplyA12V; // both steppers energised to hold position
  for (const [phase, a] of Object.entries(fiveV)) {
    const total = hold + twelveFrom5(a);
    log(`12 V ${phase}: ${total.toFixed(2)} A of ${cap} A usable`);
    assert.ok(total <= cap, phase);
  }
});

test('torque: the lift stepper has at least 2x margin on the T8 screw', () => {
  const kg = (printG('p-carriage') + 30 + shellG + elecG + Math.max(...Object.values(S.payloadG))) / 1000; // 30 g load cell bar
  const need = (kg * g * S.leadScrew.leadMm / 1000) / (2 * Math.PI * S.leadScrew.efficiency);
  const have = S.stepper.holdingNm * S.stepper.usableFraction, margin = have / need;
  log(`lift: ${kg.toFixed(2)} kg needs ${(need * 1000).toFixed(1)} mN·m, stepper gives ${(have * 1000).toFixed(0)} mN·m (${margin.toFixed(1)}x)`);
  assert.ok(margin >= 2);
});

test('print: filament covers the parts: PETG with 30% to spare, PLA with 10% counting the 150 g from home', () => {
  const need = gramsByMaterial(prints.filter((p) => !p.optional)), have = { PLA: buy.find((x) => x.id === 'pla').qty * 1000 + 150, PETG: buy.find((x) => x.id === 'petg').qty * 1000 };
  for (const m of ['PLA', 'PETG']) {
    log(`${m}: need ${need[m]} g, have ${have[m]} g`);
    assert.ok(have[m] >= need[m] * (m === 'PLA' ? 1.1 : 1.3), m); // a failed carousel disc (223 g) would still need a second PLA spool
  }
});
