import { test } from 'node:test';
import assert from 'node:assert/strict';
import { snip } from '../src/ui/palette.js';

const text = 'The lift carriage carries the cartridge up from the carousel to the drone, past the electronics tray, the latch servo and the charge pads.';

test('search snippets start and end on whole words', () => {
  const s = snip(text, 'electronics');
  const body = s.replace(/^…/, '').replace(/…$/, '');
  assert.ok(text.includes(body), 'snippet is a slice of the text');
  const start = text.indexOf(body), end = start + body.length;
  assert.ok(start === 0 || text[start - 1] === ' ', `starts mid-word: "${s}"`);
  assert.ok(end === text.length || text[end] === ' ', `ends mid-word: "${s}"`);
});

test('no ellipsis after a sentence that already ends', () => {
  assert.ok(!/\.…$/.test(snip(text, 'charge pads')), snip(text, 'charge pads'));
  assert.ok(!/\.\.$/.test(snip(text, 'charge pads')));
});
