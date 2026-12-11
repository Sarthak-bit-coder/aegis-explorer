import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTag, tagText } from '../Module/Police app software/flow.js';

test('tag: the right tag matches its module', () => {
  assert.deepEqual(checkTag(tagText('NAL-02'), 'NAL-02'), { ok: true, reason: 'tag matches NAL-02' });
  assert.equal(checkTag('  aegis:NAL-02\n', 'NAL-02').ok, true);
});

test('tag: wrong module, unknown module and junk are refused with a reason', () => {
  assert.equal(checkTag(tagText('FLT-01'), 'NAL-02').reason, 'tag is for FLT-01, not NAL-02');
  assert.equal(checkTag('aegis:ZZZ-99', 'NAL-02').reason, 'ZZZ-99 is not a known module');
  for (const x of ['', 'NAL-02', 'aegis:nal-02', 'aegis:NAL-02 extra', null, undefined, 7]) assert.equal(checkTag(x, 'NAL-02').reason, 'not an Aegis tag', String(x));
});
