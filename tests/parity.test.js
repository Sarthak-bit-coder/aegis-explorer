// The browser, the relay and the firmware each hold a copy of the safety numbers. This fails when one copy moves and the others do not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_VALID_S, SKEW_S, MAX_WINDOW_S } from '../Module/Police app software/approval.js';
import { DRONES } from '../Module/Police app software/catalog.js';
import { SPECS } from '../src/data/specs.js';
import { SLOT_DEG } from '../src/practice/dock.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rules = read('firmware/lib/aegis_core/src/rules.h'), swap = read('firmware/lib/aegis_core/src/swap.h');
const num = (src, name) => Number(new RegExp(`${name} = ([\\d.]+)`).exec(src)[1]);

test('parity: approval times, weigh tolerance, slots and low battery match the firmware', () => {
  assert.equal(num(rules, 'kMaxValiditySec'), MAX_VALID_S);
  assert.equal(num(rules, 'kSkewSec'), SKEW_S);
  assert.equal(num(rules, 'kMaxWindowSec'), MAX_WINDOW_S);
  assert.equal(num(swap, 'kWeighTolG'), SPECS.loadCell.tolG);
  assert.equal(360 / num(swap, 'kSlots'), SLOT_DEG);
  const js = read('Module/Police app software/approval.js');
  assert.equal(num(swap, 'kLowBattMv'), num(js, 'LOW_BATT_MV'));
  assert.ok(read('firmware/lib/aegis_core/src/swap.cpp').includes('a.iat <= lastIat_') && js.includes('o.body.iat <= this.lastIat'));
});

test('parity: drone limits are the same in the app, the firmware example config and the protocol', () => {
  const cfg = read('firmware/include/config.example.h'), proto = read('firmware/PROTOCOL.md');
  for (const d of DRONES) {
    assert.ok(cfg.includes(`{"${d.id}", ${d.limitG}}`), `config.example.h: ${d.id}`);
    assert.match(proto, new RegExp(`\\| \`${d.id}\` [^|]+\\| ${d.limitG} g \\|`));
  }
});
