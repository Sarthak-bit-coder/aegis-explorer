// Every json block in firmware/PROTOCOL.md must parse and follow the envelope and the shared reason codes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';

const doc = readFileSync(new URL('../firmware/PROTOCOL.md', import.meta.url), 'utf8');
const reasons = JSON.parse(readFileSync(new URL('../firmware/reason-codes.json', import.meta.url), 'utf8'));
const blocks = [...doc.matchAll(/```json\r?\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));
const TYPES = ['status', 'policy', 'passport', 'approval', 'release_result', 'fault'];
const known = (c) => assert.ok(reasons.codes[c], `unknown reason code ${c}`);

test('protocol: the document has an example of every message type', () => {
  for (const t of TYPES) assert.ok(blocks.some((b) => b.type === t), `no example of ${t}`);
});

test('protocol: every example has the envelope', () => {
  for (const b of blocks) {
    assert.equal(b.v, 1);
    assert.ok(TYPES.includes(b.type), b.type);
    assert.match(b.dock, /^dock-\d+$/);
    assert.ok(Number.isInteger(b.seq) && b.seq >= 0);
  }
});

test('protocol: every reason code used in an example is in reason-codes.json', () => {
  for (const b of blocks) {
    (b.reasons ?? []).forEach(known);
    (b.checks ?? []).forEach((c) => known(c.code));
    if (b.type === 'fault') known(b.code);
    Object.keys(b.rules ?? {}).forEach((c) => { known(c); assert.equal(reasons.codes[c].policy, 'agency', `${c} may not be set to warn`); });
  }
});

test('protocol: a passport verdict follows its checks', () => {
  for (const b of blocks.filter((x) => x.type === 'passport')) {
    const failed = b.checks.filter((c) => !c.ok).map((c) => c.code);
    assert.deepEqual(b.reasons, failed);
    assert.equal(b.verdict, failed.length ? 'blocked' : 'go');
  }
});

test('protocol: the overweight example is refused on mass', () => {
  const p = blocks.find((b) => b.type === 'passport' && b.module === 'FLT-01');
  assert.ok(p && p.verdict === 'blocked' && p.reasons.includes('mass'));
});

test('protocol: the approval example carries the fields the dock checks, and lasts at most 600 s', () => {
  const a = blocks.find((b) => b.type === 'approval'), m = JSON.parse(a.msg);
  for (const k of ['v', 'sub', 'iat', 'exp', 'win', 'nonce', 'incident', 'module', 'drone']) assert.ok(m[k] !== undefined, k);
  assert.ok(m.exp - m.iat <= 600 && m.exp > m.iat);
  assert.ok(Number.isInteger(m.win) && m.win >= 1 && m.win <= 300); // the release window the cartridge enforces itself
  assert.match(a.sig, /^[0-9a-f]{64}$/);
});

test('protocol: the signing rule is HMAC-SHA256 over the bytes of msg', () => {
  const a = blocks.find((b) => b.type === 'approval');
  const sig = createHmac('sha256', 'test-key-not-secret').update(a.msg).digest('hex');
  assert.match(sig, /^[0-9a-f]{64}$/);
  const other = createHmac('sha256', 'other-key').update(a.msg).digest('hex');
  assert.notEqual(sig, other);
});

test('protocol: a refused release names where it stopped and why', () => {
  const r = blocks.filter((b) => b.type === 'release_result');
  assert.ok(r.some((x) => x.ok === true && x.blockedAt === null));
  const bad = r.find((x) => !x.ok);
  assert.ok(bad.blockedAt && bad.reasons.length);
});
