// Hand-calculation stress checks on the parts that carry load. Beam formulas, conservative printed-plastic strengths and a
// 3 g shock factor for landings and jolts. Each prints its numbers and fails if a part's safety factor drops below 2.
// These are estimates, not FEA: they catch an undersized part early; print and load-test the real parts before trusting them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { P } from '../src/params.js';
import { SPECS as S, g } from '../src/data/specs.js';
import { DRONES } from '../src/data/fleet.js';

const prints = JSON.parse(readFileSync(new URL('../src/data/prints.json', import.meta.url)));
const printG = (id) => prints.find((p) => p.id === id).grams;
const log = (...a) => console.log('  stress:', ...a);
const SHOCK = 3;                                  // landing or jolt, in g
// Allowable bending stress for FDM parts: about 40% of the plastic's tensile strength (PLA about 50 MPa, PETG about 45 MPa),
// because the bond between layers is the weak direction. Plywood about 30 MPa across the face.
const ALLOW = { PLA: 20, PETG: 18, plywood: 30 }; // MPa
const Z = (b, h) => (b * h * h) / 6;              // section modulus of a b x h rectangle bent across h, mm^3
const heaviest = 0.375;                           // kg, the full flotation module (tests/masses.test.js)
const lightest = 0.167;                           // kg, an empty module

function check(name, sigma, mat) {
  const sf = ALLOW[mat] / sigma;
  log(`${name}: ${sigma.toFixed(2)} MPa in ${mat}, safety factor ${sf.toFixed(1)}`);
  assert.ok(sf >= 2, `${name} safety factor ${sf.toFixed(2)}`);
}

test('stress: lift carriage arm with the heaviest cartridge and a 3 g jolt', () => {
  const kg = heaviest + (printG('p-carriage') + printG('p-platform') + 30) / 1000;
  const M = kg * g * SHOCK * 91;                    // load at the lift axis, arm root 91 mm away on the carriage plate (cad/aegis/dock.py)
  check('carriage arm', M / Z(36, 12), 'PETG');    // 36 x 12 mm, without counting its two side ribs
});

test('stress: carousel disc between the bearing and a loaded cup', () => {
  const F = (heaviest + printG('p-cups') / 1000) * g * SHOCK;
  const lever = P.carousel.slotRadius - P.carousel.bearing / 2;  // bearing edge to the cup centre
  const width = P.carousel.cup[0];                                // the cup opening's inner edge
  check('disc root', (F * lever) / Z(width, 6), 'PLA');
});

test('stress: plywood deck when a loaded X10 lands hard', () => {
  const kg = P.x10.massKg[1] + DRONES[0].bracketG / 1000 + heaviest; // drone, mount, module
  const F = kg * g * SHOCK, span = P.deck.w - 2 * P.deck.post;
  const width = P.deck.d - P.deck.opening[0];     // the landing opening takes out the middle
  check('deck', (F * span / 4) / Z(width, P.deck.t), 'plywood');
});

test('load: the 1 kg load cell stays inside its rating with the heaviest cartridge and a jolt', () => {
  const grams = heaviest * 1000 + printG('p-platform');
  log(`load cell: ${grams.toFixed(0)} g static, ${(grams * SHOCK / 1000).toFixed(2)} kg in a 3 g jolt (typical safe overload 1.5 kg)`);
  assert.ok(grams < 1000 * 0.5);
  assert.ok(grams * SHOCK < 1500);
});

test('contact: the cup pogo pins never lift the lightest module off its seat', () => {
  const push = S.pogo.count * S.pogo.midStrokeGf, weight = lightest * 1000;
  log(`pogo: ${S.pogo.count} pins x ${S.pogo.midStrokeGf} gf = ${push} gf against a ${weight} g module (${((push / weight) * 100).toFixed(0)}%)`);
  assert.ok(push <= 0.5 * weight, 'pin force must stay under half the lightest module');
});
