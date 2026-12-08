import test from 'node:test';
import assert from 'node:assert/strict';
import D from '../src/data/purchased.json' with { type: 'json' };

const rows = Object.entries(D).filter(([k]) => k[0] !== '_');

test('every bought-part entry names its source', () => {
  for (const [id, p] of rows) {
    assert.ok(['standard', 'typical', 'guess'].includes(p.source), `${id}: source`);
    assert.ok(p.name && p.note, `${id}: name and note`);
    assert.ok(Array.isArray(p.guess), `${id}: guess list`);
  }
});

test('guessed fields exist, and a guess-source part lists at least one', () => {
  for (const [id, p] of rows) {
    for (const k of p.guess) assert.ok(k in p, `${id}.${k} is listed as a guess but missing`);
    if (p.source === 'guess') assert.ok(p.guess.length > 0, `${id}: guess part with no guess fields`);
  }
});
