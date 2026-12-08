import test from 'node:test';
import assert from 'node:assert/strict';
import { initCsg } from '../src/print/csg.js';

await initCsg();
const { runFit, fitMarkdown } = await import('../src/print/fit.js');
const results = runFit();

test('every fit check has a status and numbers behind it', () => {
  assert.ok(results.length >= 15);
  for (const r of results) {
    assert.ok(['pass', 'fail', 'could-not-check'].includes(r.status), r.id);
    assert.ok(r.detail.length > 20, `${r.id} detail`);
  }
  assert.ok(results.some((r) => r.status === 'could-not-check'), 'unchecked items are listed, not hidden');
});

test('the two housing halves do not overlap each other', () => {
  const pair = results.find((r) => r.id === 'pair-printed');
  assert.ok(!pair.detail.includes('cart-shell-upper / cart-shell-lower'));
});

test('the report names every failure and keeps the untested warning', () => {
  const md = fitMarkdown(results, '2000-01-01');
  assert.match(md, /Untested/);
  for (const r of results.filter((x) => x.status === 'fail')) assert.ok(md.includes(r.title), r.title);
  assert.ok(!/Smallest fix: lift\.\s*$/m.test(md), 'proposals are not cut at the first dot');
});
