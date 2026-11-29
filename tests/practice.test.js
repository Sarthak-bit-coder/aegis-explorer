import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALLS, recommend, pickModule, signToken, verifyToken, nonce, DRONE } from '../src/practice/logic.js';

test('AI recommends overdose response for INC-4100 with evidence', () => {
  const r = recommend(CALLS[0].text);
  assert.equal(r.abstain, false);
  assert.equal(r.type, 'NAL');
  assert.ok(r.evidence.length >= 2);
});

test('AI recommends flotation for INC-4101', () => {
  assert.equal(recommend(CALLS[1].text).type, 'FLT');
});

test('AI abstains on the unclear call INC-4102', () => {
  assert.equal(recommend(CALLS[2].text).abstain, true);
});

test('AI abstains on a tie', () => {
  assert.equal(recommend('bleeding and blood, overdose and pills').abstain, true);
});

test('expired NAL-01 is blocked and NAL-02 is chosen', () => {
  const { results, chosen } = pickModule('NAL');
  assert.equal(results[0].module.id, 'NAL-01');
  assert.equal(results[0].ok, false);
  assert.equal(chosen.id, 'NAL-02');
});

test('low-charge COM-01 is blocked and nothing is chosen', () => {
  assert.equal(pickModule('COM').chosen, null);
});

test('signed token verifies once; replay, wrong module, expiry and forgery are rejected', async () => {
  const body = { incident: 'INC-4100', module: 'NAL-02', drone: DRONE, expires: 600, nonce: nonce() };
  const tok = await signToken(body);
  const used = new Set();
  const ctx = { module: 'NAL-02', drone: DRONE, now: 100, used };
  assert.equal((await verifyToken(tok, ctx)).ok, true);
  used.add(body.nonce);
  assert.equal((await verifyToken(tok, ctx)).reason, 'token already used');
  assert.match((await verifyToken(tok, { ...ctx, used: new Set(), module: 'NAL-01' })).reason, /not NAL-01/);
  assert.equal((await verifyToken(tok, { ...ctx, used: new Set(), now: 700 })).reason, 'token expired');
  const forged = { ...tok, sig: '0'.repeat(64) };
  assert.equal((await verifyToken(forged, { ...ctx, used: new Set() })).reason, 'signature does not match');
  const edited = { ...tok, msg: tok.msg.replace('NAL-02', 'BLD-01') };
  assert.equal((await verifyToken(edited, { ...ctx, used: new Set(), module: 'BLD-01' })).reason, 'signature does not match');
});

test('abstain reasons read as sentences: no details, one detail', () => {
  assert.equal(recommend(CALLS[2].text).reason, 'Nothing in the call points to one module.');
  assert.equal(recommend('A man fell near the river.').reason, 'Only one detail in the call points to a module.');
});

test('a good token reports what matched in plain words', async () => {
  const body = { incident: 'INC-4100', module: 'NAL-02', drone: DRONE, expires: 600, nonce: nonce() };
  const v = await verifyToken(await signToken(body), { module: 'NAL-02', drone: DRONE, now: 100, used: new Set() });
  assert.equal(v.reason, 'signature, module, drone, expiry and one-time number all match');
});
