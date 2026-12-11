import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extract, LEXICON, RESEARCH } from '../src/practice/layer.js';
import { recommend, KEYWORDS } from '../src/practice/logic.js';

test('layer finds keywords per type, with plurals', () => {
  const r = extract('He is unresponsive, there are pills and a needle by the rivers.');
  assert.deepEqual(r.hits.NAL, ['unresponsive', 'pills', 'needle']);
  assert.deepEqual(r.hits.FLT, ['river']);
});

test('layer ignores negated phrases and reports them', () => {
  const r = extract('There is no bleeding and not bleeding at all. He is unresponsive.');
  assert.deepEqual(r.hits.BLD, []);
  assert.deepEqual(r.negated, ['bleeding']);
  assert.deepEqual(r.hits.NAL, ['unresponsive']);
});

test('layer keeps phrases that start with a negator', () => {
  assert.deepEqual(extract('She is not breathing and has no phone.').hits, { BLD: [], NAL: ['not breathing'], COM: ['no phone'], FLT: [] });
});

test('layer survives empty and odd input', () => {
  for (const x of ['', '   ', null, undefined, 42, 'BLEEDING!!!']) assert.doesNotThrow(() => extract(x));
  assert.deepEqual(extract('BLEEDING and BLOOD').hits.BLD, ['bleeding', 'blood']);
});

test('every module type has keywords and a research point; the model reads the layer', () => {
  for (const t of Object.keys(LEXICON)) assert.ok(LEXICON[t].length && RESEARCH[t], t);
  assert.equal(KEYWORDS, LEXICON);
  const r = recommend('stab wound, blood everywhere');
  assert.equal(r.type, 'BLD');
  assert.equal(r.research, RESEARCH.BLD);
});

test('a negated call stays silent instead of guessing', () => {
  assert.equal(recommend('No bleeding, no blood, no wound.').abstain, true);
});
