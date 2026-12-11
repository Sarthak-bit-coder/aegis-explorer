// Approvals, the protocol-speaking dock and the relay. One rule above all: after any refusal, no latch opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { signApproval, openApproval, verifyApproval, Cartridge } from '../Module/Police app software/approval.js';
import { SimDock } from '../Module/Police app software/dock-sim.js';
import { DRONES, stock } from '../Module/Police app software/catalog.js';
import { memoryStore, verifyAudit } from '../Module/Police app software/audit.js';
import { createRelay, fileStore } from '../firmware/relay/relay.mjs';
import WebSocket from 'ws';

const KEY = 'bench-key-for-tests', T = 1796000100; // 2026-11-30
const codes = JSON.parse(readFileSync(new URL('../firmware/reason-codes.json', import.meta.url))).codes;
const base = { sub: 'badge-4471', incident: 'INC-4100', module: 'NAL-02', drone: 'X10-1', now: T };
const expect = { incident: 'INC-4100', module: 'NAL-02', drone: 'X10-1' };
const clock = (now = T) => ({ synced: true, now, bootEpoch: T - 3600 });
const dock = (n = 0, opt = {}) => new SimDock({ id: DRONES[n].dock, drone: DRONES[n], modules: stock().filter((m) => m.dock === DRONES[n].dock), key: KEY, now: () => T, bootEpoch: T - 3600, ...opt });
const approve = async (d, over = {}, key = KEY) => (await d.handle({ v: 1, type: 'approval', dock: d.id, seq: 1, ...(await signApproval({ ...base, ...over }, key)) }))[0];

test('approval: signed with HMAC-SHA256 over the exact bytes, as Node computes it', async () => {
  const a = await signApproval(base, KEY);
  assert.equal(a.sig, createHmac('sha256', KEY).update(a.msg).digest('hex'));
});

test('approval: an approval dated 30 s ahead cannot be replayed late in its life', async () => {
  const used = new Map(), a = await signApproval({ ...base, now: T + 30 }, KEY), v = (c) => verifyApproval(a.msg, a.sig, KEY, expect, c, used).then((r) => r.code);
  assert.equal(await v(clock(T)), null);
  assert.equal(await v(clock(T + 650)), 'token_replayed'); // still before exp + skew (T + 660), so the nonce must still be remembered
});

test('approval: good once, then every attack is refused with its own code', async () => {
  const used = new Map(), a = await signApproval(base, KEY), v = (m, s, c = clock(), e = expect) => verifyApproval(m, s, KEY, e, c, used).then((r) => r.code);
  assert.equal(await v(a.msg, a.sig), null);
  assert.equal(await v(a.msg, a.sig), 'token_replayed');
  assert.equal(await v(a.msg.replace('NAL-02', 'FLT-01'), a.sig), 'token_forged');
  assert.equal(await v(...Object.values(await signApproval(base, 'another-long-enough-key'))), 'token_forged');
  const b = await signApproval(base, KEY);
  assert.equal(await v(b.msg, b.sig, clock(T + 631)), 'token_expired');
  assert.equal(await v(b.msg, b.sig, clock(T - 31)), 'token_wrong'); // dated in the future
  assert.equal(await v(b.msg, b.sig, { ...clock(), bootEpoch: T + 1 }), 'token_replayed'); // signed before the dock booted
  assert.equal(await v(b.msg, b.sig, { ...clock(), synced: false }), 'clock_unknown');
  for (const k of Object.keys(expect)) assert.equal(await v(b.msg, b.sig, clock(), { ...expect, [k]: 'OTHER' }), 'token_wrong');
  assert.equal((await openApproval(b.msg, b.sig, '')).code, 'token_forged'); // no key means nothing is accepted
});

test('approval: fields that could confuse the dock are never signed', async () => {
  for (const bad of [{ sub: '' }, { sub: 'a"b' }, { sub: 'x'.repeat(40) }, { incident: 'INC\\1' }, { win: 0 }, { win: 301 }, { module: 'caf\u00e9' }]) await assert.rejects(signApproval({ ...base, ...bad }, KEY));
});

test('cartridge: closed by default, times its own window, one release, closes on low battery', async () => {
  const c = new Cartridge('NAL-02', KEY), a = await signApproval({ ...base, win: 60 }, KEY);
  assert.equal(c.mayRelease(0), false);
  assert.equal(await c.arm(a.msg, a.sig, 100, 3400), 'charge');
  assert.equal(await c.arm(a.msg, a.sig, 100), null);
  assert.equal(c.mayRelease(159), true); assert.equal(c.mayRelease(160), false); assert.equal(c.mayRelease(101), false);
  assert.equal(await c.arm(a.msg, a.sig, 200), 'token_replayed');
  const back = new Cartridge('NAL-02', KEY, c.lastIat), next = await signApproval({ ...base, now: T + 1 }, KEY); // power lost and back
  assert.equal(await back.arm(a.msg, a.sig, 0), 'token_replayed'); assert.equal(await back.arm(next.msg, next.sig, 0), null);
});

test('dock: a good approval runs all seven steps and opens the latch once', async () => {
  const d = dock(), r = await approve(d);
  assert.equal(r.ok, true); assert.equal(d.latchOpens, 1); assert.equal(d.state, 'idle');
  assert.deepEqual(r.steps.map((s) => s.name), ['carousel', 'lift', 'nfc', 'weigh', 'token', 'endstop', 'release']);
});

test('dock: each fault stops at its step with a known code, and the latch stays shut', async () => {
  const cases = [
    [{ jam: 'carousel' }, 'carousel', 'jam'], [{ jam: 'lift' }, 'lift', 'jam'], [{ jam: 'endstop' }, 'endstop', 'jam'], [{ jam: 'release' }, 'release', 'jam'],
    [{ brownout: 'lift' }, 'lift', 'brownout'], [{ brownout: 'release' }, 'release', 'brownout'], [{ moving: true }, 'carousel', 'overlap'],
    [{ tag: 'wrong' }, 'nfc', 'tag'], [{ extraG: 16 }, 'weigh', 'weigh'], [{ extraG: -16 }, 'weigh', 'weigh'],
    [{ noClock: true }, 'pick', 'clock_unknown'], [{ cartridgeSilent: true }, 'token', 'link_lost'], [{ cartBattMv: 3400 }, 'token', 'charge'],
  ];
  for (const [faults, at, code] of cases) {
    const d = dock(); d.faults = faults;
    const r = await approve(d);
    assert.equal(r.ok, false); assert.equal(r.blockedAt, at, JSON.stringify(faults)); assert.deepEqual(r.reasons, [code]); assert.ok(codes[code]);
    assert.equal(d.latchOpens, 0); assert.equal(d.drop('NAL-02', 30), false, 'the cartridge must not stay armed after a refusal');
  }
});

test('dock: passport refusals, a missing cartridge, the wrong drone and forged signatures', async () => {
  const x = dock();
  assert.deepEqual((await approve(x, { module: 'NAL-01' })).reasons, ['expiry']);
  assert.deepEqual((await approve(x, { module: 'COM-01' })).reasons, ['charge']);
  assert.deepEqual((await approve(x, { module: 'BLD-99' })).reasons, ['no_cartridge']);
  assert.deepEqual((await approve(x, { drone: 'M4TD-1' })).reasons, ['token_wrong']);
  const f = await approve(x, {}, 'another-long-enough-key');
  assert.equal(f.type, 'fault'); assert.equal(f.code, 'token_forged');
  const heavy = dock(1); heavy.load([{ ...stock().find((m) => m.id === 'FLT-01'), dock: 'dock-02' }]);
  assert.deepEqual((await approve(heavy, { module: 'FLT-01', drone: 'M4TD-1' })).reasons, ['mass']);
  assert.equal(x.latchOpens + heavy.latchOpens, 0);
});

test('dock: an agency warning lets an expired cartridge go and is reported; a policy that breaks the limits is refused', async () => {
  const d = dock(), send = (o) => d.handle({ v: 1, type: 'policy', dock: d.id, seq: 1, ...o });
  assert.equal((await send({ rules: { expiry: 'ignore' } }))[0].type, 'fault');
  assert.equal((await send({ rules: { expiry: 'warn', charge: 'block' }, minCharge: 50, warnCharge: 20 }))[0].type, 'passport');
  const r = await approve(d, { module: 'NAL-01' });
  assert.equal(r.ok, true); assert.deepEqual(r.warns, ['expiry']);
});

test('dock: the same approval sent twice at the same moment releases once', async () => {
  const d = dock(), a = await signApproval(base, KEY), m = { v: 1, type: 'approval', dock: d.id, seq: 1, ...a };
  const r = (await Promise.all([d.handle(m), d.handle(m)])).flat();
  assert.equal(r.filter((x) => x.ok).length, 1); assert.equal(d.latchOpens, 1);
  assert.deepEqual((await d.handle(m))[0].reasons, ['token_replayed']);
});

test('dock: the link and the dock can die after arming, and the cartridge still closes on time', async () => {
  const d = dock(); await approve(d, { win: 60 });
  assert.equal(d.drop('NAL-02', 500), false);
  const e = dock(); await approve(e, { win: 300 });
  assert.equal(e.drop('NAL-02', 40, 3400), false); // battery sagged: stay shut
  const g = dock(); await approve(g, { win: 300 });
  assert.equal(g.drop('NAL-02', 40), true); assert.equal(g.drop('NAL-02', 41), false); // one release
});

test('dock: junk, other versions, unknown types and messages for another dock never throw or move anything', async () => {
  const d = dock();
  for (const m of [null, 7, 'x', {}, { v: 2 }, { v: 1, dock: d.id, type: 'open' }, { v: 1, dock: d.id, type: 'approval' }, { v: 1, dock: d.id, type: 'approval', msg: {}, sig: 'x' }]) assert.equal((await d.handle(m))[0].type, 'fault');
  assert.deepEqual(await d.handle({ v: 1, dock: 'dock-99', type: 'approval' }), []);
  assert.equal(d.latchOpens, 0); assert.equal(d.status().slots.length, 5);
  for (const p of d.passports()) assert.ok(p.lot && p.agency && p.kit);
});

test('reason codes: every code the firmware names is in the shared list, and the other way round', () => {
  const src = readFileSync(new URL('../firmware/lib/aegis_core/src/rules.cpp', import.meta.url), 'utf8');
  const names = [...src.slice(src.indexOf('names[]'), src.indexOf('};', src.indexOf('names[]'))).matchAll(/"(\w+)"/g)].map((m) => m[1]).filter((n) => n !== 'none');
  assert.deepEqual(names.sort(), Object.keys(codes).sort());
});

// ---- relay ----
async function withRelay(fn, opt = {}) {
  const store = memoryStore(), r = createRelay({ key: 'ab'.repeat(32), officers: new Map([['badge-4471', 'a-long-access-code']]), store, now: () => T, ...opt });
  await new Promise((ok) => r.server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${r.server.address().port}`;
  const call = (path, { body, code = 'a-long-access-code', headers = {}, raw } = {}) => fetch(url + path, { method: body || raw ? 'POST' : 'GET', headers: { ...(code && { authorization: `Bearer ${code}` }), ...headers }, body: raw ?? (body && JSON.stringify(body)) });
  try { await fn({ ...r, call, store }); } finally { await new Promise((ok) => r.server.close(ok)); }
}
const want = { incident: 'INC-4100', module: 'NAL-02', drone: 'X10-1' };

test('relay: approves as the signed-in officer whatever the page claims, writes the request before the result, and keeps the token', async () => withRelay(async ({ call, store, docks }) => {
  const res = await call('/approve', { body: { ...want, sub: 'the-chief' } }), j = await res.json();
  assert.equal(res.status, 200); assert.equal(j.result.ok, true); assert.equal(j.result.sub, 'badge-4471');
  assert.equal(JSON.stringify(j).includes('"sig"'), false);
  assert.deepEqual(store.get().map((e) => e.result), ['requested', 'approved']); assert.ok(store.get().every((e) => e.sub === 'badge-4471' && e.lot));
  assert.equal((await verifyAudit(store.get())).ok, true); assert.equal(docks[0].latchOpens, 1);
}));

test('relay: no code, a wrong code, another website and bad input are refused and move nothing', async () => withRelay(async ({ call, docks, store }) => {
  assert.equal((await call('/approve', { body: want, code: null })).status, 401);
  assert.equal((await call('/state', { code: 'wrong' })).status, 401);
  assert.equal((await call('/approve', { body: want, headers: { origin: 'https://evil.example' } })).status, 403);
  for (const b of [{ ...want, module: '../x' }, { ...want, win: 9999 }, { ...want, incident: 5 }, {}]) assert.equal((await call('/approve', { body: b })).status, 400);
  assert.equal((await call('/approve', { raw: '{not json' })).status, 400);
  assert.equal((await call('/approve', { raw: 'x'.repeat(5000) })).status, 413);
  assert.equal((await call('/approve', { body: { ...want, drone: 'NOPE' } })).status, 404);
  assert.equal(docks.reduce((n, d) => n + d.latchOpens, 0), 0); assert.equal(store.get().length, 0);
}));

test('relay: if the log cannot be written, nothing is released', async () => withRelay(async ({ call, docks }) => {
  const err = console.error; console.error = () => {};
  try { assert.equal((await call('/approve', { body: want })).status, 500); } finally { console.error = err; }
  assert.equal(docks[0].latchOpens, 0);
}, { store: { get: () => [], set() { throw new Error('disk full'); } } }));

test('relay: too many requests are slowed down', async () => withRelay(async ({ call }) => {
  const s = []; for (let i = 0; i < 8; i++) s.push((await call('/state')).status);
  assert.ok(s.includes(200) && s.includes(429));
}, { perMin: 3 }));

test('relay: refuses to start on a weak key or an edited log', async () => {
  for (const key of [undefined, 'short', 'replace-with-64-hex-characters']) assert.throws(() => createRelay({ key, officers: new Map([['a', 'b']]) }), /64 hex/);
  const file = join(mkdtempSync(join(tmpdir(), 'aegis-')), 'log.jsonl');
  await withRelay(async ({ call }) => { await call('/approve', { body: want }); }, { store: await fileStore(file) });
  assert.equal((await fileStore(file)).get().length, 2);
  writeFileSync(file, readFileSync(file, 'utf8').replace('badge-4471', 'badge-0001'));
  await assert.rejects(fileStore(file), /was changed at entry 1/);
});

test('cartridge: after the slow lift there is still time to fly 1.5 km and drop', async () => {
  const d = dock(), r = await approve(d), ms = (n) => r.steps.find((s) => s.name === n).tMs / 1000;
  const there = ms('release') + 1500 / DRONES[0].speedMs + 30; // the swap, the flight and 30 s over the scene
  assert.ok(ms('release') - ms('token') > 50, 'the window is already running while the lift moves');
  assert.equal(d.drop('NAL-02', there), true);
});

// ---- a real dock on the relay: a stand-in that speaks the firmware's messages over a real socket ----
const CODE = 'dock-code-long-enough';
const dial = (port, code = CODE) => new Promise((ok, no) => { const w = new WebSocket(`ws://127.0.0.1:${port}/dock`, { headers: code ? { authorization: `Bearer ${code}` } : {} }); w.on('open', () => ok(w)); w.on('error', no); });
const until = async (f) => { for (let i = 0; i < 100; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail('waited too long'); };

test('real dock: an approval reaches it signed, the page can follow the move, and its answer is logged', async () => withRelay(async ({ call, server, store, docks }) => {
  let r = (await (await call('/approve', { body: want })).json()).result;
  assert.equal(r.code, 'link_lost'); assert.equal(r.real, true); // nothing is connected, so nothing is sent
  const ws = await dial(server.address().port), got = [];
  await until(() => docks[0].online);
  ws.on('message', (x) => got.push(JSON.parse(x)));
  const asked = call('/approve', { body: want });
  await until(() => got.length);
  assert.equal(got[0].type, 'approval'); assert.equal(JSON.parse(got[0].msg).module, 'NAL-02'); assert.match(got[0].sig, /^[0-9a-f]{64}$/);
  assert.equal((await (await call('/approve', { body: { ...want, incident: 'INC-2' } })).json()).result.code, 'overlap');
  const send = (m) => ws.send(JSON.stringify({ v: 1, dock: 'dock-01', seq: 1, ...m }));
  send({ type: 'status', state: 'swapping', step: 'carousel' });
  await until(async () => (await (await call('/state')).json()).docks[0].status.step === 'carousel');
  send({ type: 'release_result', incident: 'INC-OTHER', ok: true, reasons: [], steps: [] }); // an answer about another call is not this one's
  send({ type: 'release_result', incident: want.incident, ok: true, blockedAt: null, reasons: [], steps: [{ name: 'carousel', wire: 'w6' }] });
  r = (await (await asked).json()).result;
  assert.equal(r.ok, true); assert.equal(r.steps.length, 1); assert.equal(store.get().at(-1).result, 'approved');
  ws.terminate();
}, { wired: new Map([['dock-01', CODE]]) }));

test('real dock: one that vanishes during a swap is an error, never a success or a refusal', async () => withRelay(async ({ call, server, store, docks }) => {
  const ws = await dial(server.address().port); await until(() => docks[0].online);
  ws.on('message', () => ws.terminate());
  const err = console.error; console.error = () => {};
  try { assert.equal((await call('/approve', { body: want })).status, 500); } finally { console.error = err; }
  assert.deepEqual(store.get().map((e) => e.result), ['requested']); // the log says what is known
}, { wired: new Map([['dock-01', CODE]]) }));

test('real dock: no code, a wrong code or a short one cannot connect', async () => withRelay(async ({ server, docks }) => {
  for (const c of [null, 'a-wrong-code-of-length', 'short']) await assert.rejects(dial(server.address().port, c), /401/);
  assert.equal(docks[0].online, false);
  assert.throws(() => createRelay({ key: 'ab'.repeat(32), officers: new Map([['a', 'b']]), wired: new Map([['dock-01', 'short']]) }), /16 characters/);
}, { wired: new Map([['dock-01', CODE]]) }));

test('Lite module: the dock loads it without arming, still checks the approval, and it can never drop by itself', async () => {
  const d = dock(1), want = { module: 'NAL-12', drone: 'M4TD-1' }, r = await approve(d, want);
  assert.equal(r.ok, true); assert.match(r.steps.find((s) => s.name === 'token').detail, /nothing to arm/); assert.equal(d.drop('NAL-12', 100), false);
  const silent = dock(1); silent.faults.cartridgeSilent = true; assert.equal((await approve(silent, want)).ok, true);
  const heavy = dock(1); heavy.faults.extraG = 40; assert.deepEqual((await approve(heavy, want)).reasons, ['weigh']);
  assert.equal((await approve(dock(1), want, 'wrong-key')).code, 'token_forged');
});
