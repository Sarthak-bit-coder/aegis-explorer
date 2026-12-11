// node --test ai/call-parser/bench/parser.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadModel, parseCall } from '../src/parser.js';
loadModel(JSON.parse(readFileSync(new URL('../src/weights.json', import.meta.url))));

test('hazard words match whole words only', () => {
  for (const t of ['I need the police', 'I left a voicemail', 'that bag is mine', 'he was causing trouble', 'the price of rice'])
    assert.deepEqual(parseCall(t).hazards, [], t);
  assert.ok(parseCall('he fell through the ice').hazards.includes('water'));
  assert.ok(parseCall('trapped in a collapsed mine').hazards.includes('terrain'));
});

test('never decides', () => {
  assert.equal(parseCall('he is bleeding everywhere').decides, false);
});
