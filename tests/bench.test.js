// Keeps the suggestion engine's one firm promise on the benchmark calls: it may stay silent, but it does not point to the wrong module.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calls, holdout, score, scored } from './bench/ai-benchmark.mjs';
import { assess } from '../Module/Police app software/model.js';

test('suggestions: never the wrong module, and silent when no module helps, on 200 made-up calls', () => {
  for (const set of [calls, holdout]) {
    const r = score(scored, set);
    assert.equal(set.length, 100); assert.equal(r.wrong, 0); assert.equal(r.quietRight, r.quietTotal);
  }
  assert.ok(score(scored, holdout).right >= 30); // must not get worse on the calls it was not tuned to
});

test('suggestions: a person\'s choice beats the model, and an unknown type is ignored', () => {
  const a = assess({ text: 'She is drowning in the lake', chosen: 'BLD' });
  assert.equal(a.type, 'BLD'); assert.equal(a.byPerson, true); assert.equal(a.suggested, 'FLT');
  assert.equal(assess({ text: 'hello', chosen: 'COM' }).abstain, false);
  assert.equal(assess({ text: 'hello', chosen: 'XXX' }).abstain, true);
});
