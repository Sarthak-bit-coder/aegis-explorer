// Shared modules: every file in modules/ passes the dock's rules and the sharing rules, and bad ones are refused with a reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { checkAll, checkShared, shareUrl } from '../Module/Police app software/community.js';

const dir = new URL('../modules/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const files = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').map((file) => ({ file, def: read(file) }));
const good = read('example-hypothermia.json');
const other = { ...good, type: 'LGT', name: 'Scene light', keywords: ['pitch black', 'no streetlight'], modules: [{ ...good.modules[0], id: 'LGT-01' }] };

test('modules: every shared file passes, and the index lists only files that exist', () => {
  assert.ok(files.length >= 1);
  assert.deepEqual(checkAll(files).errors, []);
  for (const m of read('index.json').modules) assert.ok(files.some((f) => f.file === m.file), m.file);
});

test('modules: sharing needs an author, the licence, the contents, a lot and an agency, and no made-up fields', () => {
  const bad = (patch, re) => assert.match(checkShared({ ...good, ...patch }).errors.join(' | '), re);
  bad({ author: 'not a name!' }, /GitHub username/);
  bad({ license: 'All rights reserved' }, /license must be CERN-OHL-P-2.0/);
  bad({ contents: [] }, /contents must list/);
  bad({ contents: ['<img src=x>'] }, /contents must list/);
  bad({ spec: undefined }, /spec is required/);
  bad({ weightClass: 'light' }, /"weightClass" is not a field/);
  bad({ payloadG: 290 }, /strongest drone/);
  bad({ modules: [{ id: 'HYP-01', expires: '2029-05', charge: 90 }] }, /lot is required.*agency is required/);
  for (const x of [null, [], 'x', 7, { modules: [null] }]) assert.equal(checkShared(x).ok, false);
});

test('modules: two that replace the same slot can both be listed, but not two with one type or keyword', () => {
  const r = checkAll([{ file: 'a.json', def: good }, { file: 'b.json', def: other }]);
  assert.deepEqual(r.errors, []);
  assert.equal(r.index.length, 2);
  const errs = (def, file = 'b.json') => checkAll([{ file: 'a.json', def: good }, { file, def }]).errors.map((e) => e.error).join(' | ');
  assert.match(errs({ ...other, type: 'HYP', modules: good.modules }), /type HYP is already used by a\.json/);
  assert.match(errs({ ...other, keywords: ['freezing', 'pitch black'] }), /keyword "freezing" is already used by a\.json/);
  assert.match(errs(other, 'My Module.json'), /file name/);
});

test('modules: the weight class is worked out from the mass', () => {
  const [light, heavy] = checkAll([{ file: 'a.json', def: { ...good, payloadG: 5 } }, { file: 'b.json', def: { ...other, payloadG: 60 } }]).index;
  assert.deepEqual([light.weightClass, light.drones], ['standard', ['X10-1']]); // an empty box is already over the 4TD's limit
  assert.deepEqual([heavy.weightClass, heavy.drones], ['standard', ['X10-1']]);
});

test('modules: the share link carries the exact definition and a safe file name', () => {
  const u = new URL(shareUrl({ ...good, name: 'Cold & wet: ../kit' }));
  assert.equal(u.host, 'github.com');
  assert.equal(u.searchParams.get('filename'), 'modules/cold-wet-kit/module.json');
  assert.deepEqual(JSON.parse(new URL(shareUrl(good)).searchParams.get('value')), good);
});
