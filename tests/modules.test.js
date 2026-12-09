// Every community module definition in modules/ must pass the registry rules (slots, drone mass, keywords, passports).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registerModule } from '../Module/Police app software/registry.js';

const dir = new URL('../modules/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

test('modules: at least the example definition is present', () => assert.ok(files.length >= 1));

for (const f of files) {
  test(`modules: ${f} passes the registry rules`, () => {
    const def = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    const r = registerModule(def);
    assert.equal(r.ok, true, r.errors.join(' | '));
  });
}
