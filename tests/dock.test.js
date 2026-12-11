// Dock simulator checks: the launch sequence, every refusal, the rail limits, and that the code matches the Wiring tab data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runDock, STEP_WIRES, WARNINGS, SLOT_DEG, MAX_DEG, CHARGE_PCT_PER_MIN, nominal } from '../src/practice/dock.js';
import { MODULES } from '../src/practice/logic.js';
import { moduleMassG } from '../src/practice/mass.js';
import { DOCK, CARTRIDGE } from '../src/data/wiring.js';

const parts = JSON.parse(readFileSync(new URL('../src/data/parts.json', import.meta.url)));
const ids = new Set();
(function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (o.id) ids.add(o.id); Object.values(o).forEach(walk); } })(parts);

test('passports: mass is computed from the parts, not typed', () => {
  for (const m of MODULES) assert.equal(m.grams, moduleMassG(m.type), m.id);
});

test('dock: an overdose launch runs every step in order and releases', async () => {
  const r = await runDock({ type: 'NAL' });
  assert.equal(r.ok, true);
  assert.equal(r.chosen.id, 'NAL-02'); // NAL-01 is expired
  assert.deepEqual(r.steps.map((s) => s.name), ['pick', 'carousel', 'lift', 'nfc', 'weigh', 'token', 'endstop', 'release']);
  assert.ok(r.rail.a5 <= r.rail.cap5 && r.rail.a12 <= r.rail.cap12);
  console.log(`  dock: NAL-02 released after ${r.steps.at(-1).t.toFixed(0)} s, 5 V peak ${r.rail.a5.toFixed(2)} A of ${r.rail.cap5}, 12 V peak ${r.rail.a12.toFixed(2)} A of ${r.rail.cap12}`);
});

test('dock: every step names a real wire whose parts exist', async () => {
  const r = await runDock({ type: 'NAL' });
  for (const s of r.steps.filter((x) => x.wire)) {
    const w = [...DOCK, ...CARTRIDGE].find((x) => x.id === s.wire);
    assert.ok(w, `${s.name}: no wire ${s.wire}`);
    assert.ok(ids.has(w.from) && ids.has(w.to), `${s.name}: ${w.from} or ${w.to} is not a part`);
  }
  assert.deepEqual(Object.keys(STEP_WIRES).sort(), r.steps.filter((x) => x.wire).map((x) => x.name).sort());
});

test('dock: every carousel slot is reachable inside the 288 degree limit', () => {
  assert.equal(MAX_DEG, 288);
  for (let i = 0; i < MODULES.length; i++) assert.ok(i * SLOT_DEG <= MAX_DEG, `slot ${i}`);
});

test('dock: a low module is refused until the cups have charged it long enough', async () => {
  const need = (50 - MODULES.find((m) => m.type === 'COM').charge) / CHARGE_PCT_PER_MIN; // about 5.4 minutes
  assert.equal((await runDock({ type: 'COM', idleMin: 0 })).blockedAt, 'pick');
  assert.equal((await runDock({ type: 'COM', idleMin: Math.floor(need) })).blockedAt, 'pick');
  assert.equal((await runDock({ type: 'COM', idleMin: Math.ceil(need) })).ok, true);
});

test('dock: wrong or blank tag, heavy module, forged token and overlapping motion are each refused at their step', async () => {
  assert.equal((await runDock({ type: 'BLD', tag: 'wrong' })).blockedAt, 'nfc');
  assert.equal((await runDock({ type: 'BLD', tag: 'blank' })).reason, 'not an Aegis tag');
  const heavy = await runDock({ type: 'BLD', extraG: 40 });
  assert.equal(heavy.blockedAt, 'weigh');
  assert.match(heavy.reason, /weighs \d+ g, passport says \d+ g/);
  assert.equal((await runDock({ type: 'BLD', token: 'forged' })).blockedAt, 'token');
  const o = await runDock({ type: 'BLD', overlap: true });
  assert.equal(o.blockedAt, 'sequence');
  assert.match(o.violations[0], /carousel started while lift still moving/);
});

test('dock: light flotation is just under the X10 limit; a heavier one is stopped at the scale', async () => {
  const r = await runDock({ type: 'FLT' });
  assert.equal(r.ok, true);
  assert.equal((await runDock({ type: 'FLT', extraG: 60 })).blockedAt, 'weigh');
});

test('dock: scale noise inside the rating still passes', async () => {
  for (const e of [-5, 0, 5]) assert.equal((await runDock({ type: 'NAL', scaleErrG: e })).ok, true, String(e));
});

test('dock: an overloaded 5 V rail stops the launch', async () => {
  const c = nominal();
  const r = await runDock({ type: 'BLD', currents: { ...c, cups: c.cups * 6 } });
  assert.equal(r.blockedAt, 'power');
  assert.ok(r.violations.some((v) => /^5 V charging .* over 8 A$/.test(v)), r.violations.join('; '));
});

test('dock: it reports the latch servo voltage risk the wiring notes already flag', () => {
  assert.equal(WARNINGS.length, 1);
  assert.match(WARNINGS[0], /MG90S needs 4\.8 V/);
});

// ESP32 boot-strapping pins (0, 2, 5, 12, 15) can upset boot if a wire pulls them. The ESP32-C3 straps are 2, 8 and 9.
test('wiring: required wires keep off boot-strapping pins; only the optional display uses them', () => {
  const pins = (w) => [...w.pins.matchAll(/GPIO(\d+)/g)].map((m) => +m[1]);
  const bad = (list, straps) => list.filter((w) => !w.optional && pins(w).some((p) => straps.includes(p))).map((w) => w.id);
  assert.deepEqual(bad(DOCK, [0, 2, 5, 12, 15]), []);
  assert.deepEqual(bad(CARTRIDGE, [2, 8, 9]), []);
  const display = DOCK.find((w) => w.optional);
  console.log(`  wiring: optional display ${display.id} uses strapping pins ${pins(display).filter((p) => [0, 2, 5, 12, 15].includes(p))}; no free non-strapping output pin is left on the dock board`);
});
