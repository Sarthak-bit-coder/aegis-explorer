// Blank bracket and insert: closed solids that keep the shared rail and drop into the pouch frame, whatever is typed in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { P } from '../src/params.js';
import { initCsg } from '../src/print/csg.js';
import { bracketTemplate, insertTemplate, LIMITS } from '../src/print/templates.js';

await initCsg();

test('bracket template: closed at every corner of its range, and bad input falls back to a safe size', () => {
  const { width: w, length: l, strapZ: s } = LIMITS.bracket;
  for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) for (const k of [0, 1, 2]) {
    const b = bracketTemplate({ width: w[i], length: l[j], strapZ: s[k] });
    assert.ok(b.stats.open + b.stats.nonManifold === 0 && b.stats.shells === 1, `${w[i]} x ${l[j]} straps ${s[k]}`);
    assert.ok(Math.abs(b.stats.size[0] - w[i]) < 0.1 && b.strapZ + P.bracket.strap[0] / 2 < l[j] / 2);
    assert.ok(b.grams > 10 && b.grams < 120, `${b.grams} g`);
  }
  assert.equal(bracketTemplate({ width: 'abc', length: 9999 }).width, P.bracket.width);
  assert.equal(bracketTemplate({ length: 9999 }).length, l[1]);
});

test('insert template: fits inside the pouch frame and is shallower than it', () => {
  for (const [version, h] of [['L', P.cartridge.cradleLightH], ['S', P.cartridge.cradle[2]]]) {
    const i = insertTemplate({ version });
    assert.ok(i.stats.open + i.stats.nonManifold === 0);
    assert.ok(i.stats.size[0] < P.cartridge.cradle[0] - 2 * P.cartridge.cradleBar[0] && i.stats.size[1] < P.cartridge.cradle[1] - 2 * P.cartridge.cradleBar[0] && i.stats.size[2] < h);
    console.log(`  insert ${version}: ${i.grams} g, inside ${i.inside.join(' x ')} mm`);
  }
});
