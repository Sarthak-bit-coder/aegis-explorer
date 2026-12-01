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

const shellG = ['p-housing', 'p-rail', 'p-catch', 'p-hook', 'p-tray', 'p-sled', 'p-cradle'].reduce((s, id) => s + printG(id), 0);
const elecG = Object.values(S.cartElectronicsG).reduce((a, b) => a + b, 0);
const loaded = (type) => Math.round(shellG + elecG + S.payloadG[type]);

test('weight: every loaded cartridge is under the drone attachment limit', () => {
  for (const type of Object.keys(S.payloadG)) {
    const m = loaded(type);
    log(`${type} cartridge ${m} g (shell ${shellG} g + electronics ${elecG.toFixed(0)} g + payload ${S.payloadG[type]} g), limit ${MASS_LIMIT_G} g, target ${P.cartridge.targetMassG} g`);
    assert.ok(m < MASS_LIMIT_G, `${type} is ${m} g`);
  }
});

test('weight: the practice-run passports stay within 25 g of the computed masses', () => {
  for (const m of MODULES) assert.ok(Math.abs(m.grams - loaded(m.type)) <= 25, `${m.id}: passport ${m.grams} g, computed ${loaded(m.type)} g`);
});

// The firmware moves one mechanism at a time and pauses cup charging while the arm servos move (wiring notes).
const fiveV = {
  armsMoving: S.armServo.stallA5V * S.armServo.qty + S.controller.peakA,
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
  const kg = (printG('p-carriage') + printG('p-loadcell-mount') + 30 + Math.max(...Object.keys(S.payloadG).map(loaded))) / 1000; // 30 g load cell bar
  const need = (kg * g * S.leadScrew.leadMm / 1000) / (2 * Math.PI * S.leadScrew.efficiency);
  const have = S.stepper.holdingNm * S.stepper.usableFraction, margin = have / need;
  log(`lift: ${kg.toFixed(2)} kg needs ${(need * 1000).toFixed(1)} mN·m, stepper gives ${(have * 1000).toFixed(0)} mN·m (${margin.toFixed(1)}x)`);
  assert.ok(margin >= 2);
});

test('torque: each centering-arm servo can push a full X10 with 2x margin', () => {
  const needKgCm = (S.drone.massKg * S.drone.friction / S.armServo.qty) * (P.arms.length / 10); // kg force x cm
  const margin = S.armServo.torqueKgCm5V / needKgCm;
  log(`arms: ${needKgCm.toFixed(1)} kg·cm needed per arm, ${S.armServo.model} gives ${S.armServo.torqueKgCm5V} kg·cm (${margin.toFixed(1)}x)`);
  assert.ok(margin >= 2);
  assert.equal(P.arms.servo, S.armServo.model);
});

test('print: filament bought covers filament needed, waste included', () => {
  const need = gramsByMaterial(prints.filter((p) => !p.optional), P.wasteFactor); // the 4TD bracket is printed only if a 4TD is borrowed
  const kg = (id) => { const b = buy.find((x) => x.id === id); return b.qty * (id === 'pla' ? 4 : 1); }; // the PLA line is a 4 x 1 kg pack
  const have = { PLA: kg('pla') * 1000, PETG: kg('petg') * 1000 };
  for (const m of ['PLA', 'PETG']) {
    log(`${m}: need ${need[m]} g with waste, buying ${have[m]} g`);
    assert.ok(have[m] >= need[m], m);
  }
});

test('weight: on the Matrice 4TD no module fits with the current bracket (a real limit, shown on the Drone tab)', () => {
  const headroom = (P.m4td.mtowKg - P.m4td.massKg[1]) * 1000, plate = printG('p-m4td-plate');
  const fits = Object.keys(S.payloadG).filter((t) => loaded(t) + plate <= headroom);
  const lightest = Math.min(...Object.keys(S.payloadG).map(loaded));
  log(`M4TD: ${headroom.toFixed(0)} g headroom; with the ${plate} g bracket these fit: ${fits.join(', ') || 'none'}; the lightest module needs a bracket under ${Math.round(headroom - lightest)} g`);
  assert.deepEqual(fits, []);
  assert.ok(headroom - lightest > 0, 'a light enough bracket could still carry the lightest module');
});
