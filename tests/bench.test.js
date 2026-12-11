// Keeps the suggestion engine's one firm promise on the benchmark calls: it may stay silent, but it does not point to the wrong module.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calls, holdout, score, scored } from './bench/ai-benchmark.mjs';
import { readFileSync } from 'node:fs';
import { demo } from './bench/demo.mjs';
import { compare, readCall } from '../Module/Police app software/call-ai.js';
import { TYPES } from '../src/practice/logic.js';
import { assess } from '../Module/Police app software/model.js';

const weights = async () => JSON.parse(readFileSync(new URL('../ai/call-parser/src/weights.json', import.meta.url)));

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

test('demo script: all seven filmed steps do what docs/DEMO-SCRIPT.md says', async () => {
  const steps = [];
  for await (const s of demo()) steps.push(s);
  assert.deepEqual(steps.map((s) => s.got), ['release', 'mass', 'expiry', 'seat', 'token_forged', 'token_replayed', 'release']);
  assert.ok(steps.every((s) => s.ok));
});

test('keywords and the call AI together: never the wrong module, quiet when none helps, and the page quotes the unseen-call result', async () => {
  const page = readFileSync(new URL('../Module/Police app software/index.html', import.meta.url), 'utf8');
  const both = new Map();
  for (const [, text] of [...calls, ...holdout]) { const said = assess({ text }); both.set(text, said.abstain ? compare(said, await readCall(text, weights), TYPES).type ?? 'NONE' : said.type); }
  for (const set of [calls, holdout]) {
    const r = score((t) => both.get(t), set);
    assert.equal(r.wrong, 0); assert.equal(r.quietRight, r.quietTotal);
    if (set === holdout) assert.ok(page.includes(`right on ${r.right} of the ${r.needs} that needed a module, left ${r.silent} to the officer and were never wrong`), JSON.stringify(r));
  }
});
