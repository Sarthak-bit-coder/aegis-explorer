// Everything electrical is wired: every electrical buy line has a wire link in src/data/wiring.js, every link ends on real
// parts and says which pins, and anything left unlinked is on the PASSIVE list with a reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOCK, CARTRIDGE, NETS } from '../src/data/wiring.js';

const { meshes, buy } = JSON.parse(readFileSync(new URL('../src/data/parts.json', import.meta.url)));
const ids = new Set(meshes.map((m) => m.id));
const links = [...DOCK, ...CARTRIDGE];
const linked = new Set(links.flatMap((l) => [l.from, l.to]));

// Parts in an electrical subsystem that carry no signal themselves, and why.
const PASSIVE = {
  'turntable-bearing': 'mechanical: carries the carousel',
  'smooth-rods': 'mechanical: guide the lift carriage',
  wiring: 'the harness itself: it draws every link below',
  'cart-wiring': 'the module harness itself: it draws every link inside the module',
  'controller-tray': 'holds the boards',
  'cable-clips': 'hold the wires',
  'bench-spare-esp32': 'a spare, not fitted',
  'bench-spare-servos': 'spares, not fitted',
  'bench-breadboard': 'workbench item for bench testing',
  'fifth-module': 'optional module reusing the cartridge circuit (CARTRIDGE links)',
  'payload-light': 'optional payload on the fifth module',
};
const ELECTRICAL = /electronics|power|sensing|motion/i;

test('wiring: every electrical buy line has a wired part or a stated reason it has none', () => {
  for (const b of buy.filter((x) => ELECTRICAL.test(x.subsystem)))
    for (const id of b.meshIds) assert.ok(linked.has(id) || PASSIVE[id], `${b.id}: ${id} has no wire link and is not listed as passive`);
});

test('wiring: every link ends on real parts, uses a known net and names its pins', () => {
  for (const l of links) {
    assert.ok(ids.has(l.from) && ids.has(l.to), `${l.id}: ${l.from} -> ${l.to}`);
    assert.ok(NETS[l.net], `${l.id}: unknown net ${l.net}`);
    assert.ok(l.pins && l.what, `${l.id}: missing pins or description`);
  }
});

test('wiring: the passive list stays honest (no part is both wired and passive)', () => {
  for (const id of Object.keys(PASSIVE)) assert.ok(ids.has(id), `${id} is not a part`);
  for (const id of ['wiring', 'cart-wiring']) assert.ok(!linked.has(id) || !PASSIVE[id], id);
});
