// Fleet readiness rules, drone matching, alerts and the audit log. Covers Module/Police app software/fleet.js and audit.js
// (tests/police.test.js covers the single-drone passport check; protocol.test.js covers the message shapes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../src/practice/logic.js';
import { DRONES, DEFAULT_POLICY, checkPolicy, checkPair, daysToExpiry, rechargeMin, scorecard, matchFleet, alerts } from '../Module/Police app software/fleet.js';
import { appendAudit, verifyAudit, memoryStore, toCsv } from '../Module/Police app software/audit.js';

const TODAY = '2026-12-08';
const mod = (id) => MODULES.find((m) => m.id === id);
const drone = (id) => DRONES.find((d) => d.id === id);
const warn = { ...DEFAULT_POLICY, expiry: 'warn', charge: 'warn' };

test('policy: only expiry and charge may be warn, and the numbers must make sense', () => {
  assert.ok(checkPolicy(DEFAULT_POLICY).ok && checkPolicy(warn).ok);
  assert.ok(!checkPolicy({ ...DEFAULT_POLICY, expiry: 'ignore' }).ok);
  assert.ok(!checkPolicy({ ...DEFAULT_POLICY, minCharge: 0 }).ok);
  assert.ok(!checkPolicy({ ...DEFAULT_POLICY, warnCharge: 60 }).ok); // above the minimum
  assert.ok(!checkPolicy(undefined).ok);
});

test('expiry: valid through the last day of the month, in whole days', () => {
  assert.equal(daysToExpiry('2026-12', '2026-12-31'), 0);
  assert.equal(daysToExpiry('2026-12', '2027-01-01'), -1);
  assert.equal(daysToExpiry('2026-12', TODAY), 23);
  assert.equal(rechargeMin(100), 0);
  assert.ok(rechargeMin(50) > rechargeMin(90));
});

test('pair check: a good module on the X10 is go and has no reasons', () => {
  const r = checkPair(mod('NAL-02'), drone('X10-1'), DEFAULT_POLICY, TODAY);
  assert.equal(r.verdict, 'go'); assert.deepEqual(r.reasons, []);
  assert.deepEqual(r.checks.map((c) => c.code), ['mass', 'expiry', 'charge', 'seat']);
});

test('pair check: mass is a hard block on a lighter drone whatever the policy', () => {
  for (const p of [DEFAULT_POLICY, warn]) {
    const r = checkPair(mod('FLT-01'), drone('M4TD-1'), p, TODAY);
    assert.equal(r.verdict, 'blocked'); assert.ok(r.reasons.includes('mass'));
  }
  assert.equal(checkPair(mod('NAL-02'), drone('M4TD-1'), DEFAULT_POLICY, TODAY).verdict, 'go'); // a light cartridge is fine
});

test('pair check: expiry blocks or warns as the agency sets it', () => {
  assert.equal(checkPair(mod('NAL-01'), drone('X10-1'), DEFAULT_POLICY, TODAY).verdict, 'blocked');
  const w = checkPair(mod('NAL-01'), drone('X10-1'), warn, TODAY);
  assert.equal(w.verdict, 'warn'); assert.deepEqual(w.reasons, ['expiry']);
});

test('pair check: low charge warns only between the warn floor and the minimum', () => {
  const low = { ...mod('COM-01'), grams: 100 };
  assert.equal(checkPair(low, drone('X10-1'), DEFAULT_POLICY, TODAY).verdict, 'blocked');
  assert.equal(checkPair(low, drone('X10-1'), warn, TODAY).verdict, 'warn'); // 41 %, floor 20 %
  assert.equal(checkPair({ ...low, charge: 19 }, drone('X10-1'), warn, TODAY).verdict, 'blocked');
});

test('pair check: an unseated cartridge always blocks', () => {
  const r = checkPair({ ...mod('NAL-02'), seated: false }, drone('X10-1'), warn, TODAY);
  assert.equal(r.verdict, 'blocked'); assert.deepEqual(r.reasons, ['seat']);
});

test('pair check: reasons are exactly the failed checks, as the protocol requires', () => {
  for (const m of MODULES) for (const d of DRONES) for (const p of [DEFAULT_POLICY, warn]) {
    const r = checkPair(m, d, p, TODAY);
    assert.deepEqual(r.reasons, r.checks.filter((c) => !c.ok).map((c) => c.code));
  }
});

test('scorecard: one row per module, a cell per launchable drone, a CAD-only drone left out', () => {
  const cad = { id: 'CAD-1', name: 'CAD only', limitG: 999, src: 'CAD only', cadOnly: true, at: { lat: 0, lon: 0 } };
  const rows = scorecard(MODULES, [...DRONES, cad], DEFAULT_POLICY, TODAY);
  assert.equal(rows.length, MODULES.length);
  assert.ok(rows.every((r) => r.cells.map((c) => c.drone).join() === 'X10-1,M4TD-1'));
  const onM4td = rows.filter((r) => r.cells.find((c) => c.drone === 'M4TD-1').verdict === 'go').map((r) => r.module.id);
  assert.deepEqual(onM4td, ['BLD-01', 'NAL-02']); // COM is low on charge, NAL-01 is expired, FLT is over the limit
});

test('match: the nearer drone wins between two clean pairs', () => {
  const nearM4td = { lat: 40.7681, lon: -73.9809 }, nearX10 = { lat: 40.7813, lon: -73.9731 };
  assert.equal(matchFleet({ type: 'NAL', at: nearM4td }, MODULES, DRONES, DEFAULT_POLICY, TODAY).best.drone, 'M4TD-1');
  assert.equal(matchFleet({ type: 'NAL', at: nearX10 }, MODULES, DRONES, DEFAULT_POLICY, TODAY).best.drone, 'X10-1');
});

test('match: the heavy cartridge goes only on the drone that can carry it, and refusals say why', () => {
  const m = matchFleet({ type: 'FLT', at: { lat: 40.7681, lon: -73.9809 } }, MODULES, DRONES, DEFAULT_POLICY, TODAY);
  assert.equal(m.best.drone, 'X10-1'); // the M4TD is nearer but cannot carry it
  assert.ok(m.refused.some((r) => r.drone === 'M4TD-1' && r.reasons.includes('mass')));
});

test('match: a clean pair beats a warned pair even when the warned one is nearer', () => {
  const m = matchFleet({ type: 'NAL', at: { lat: 40.7681, lon: -73.9809 } }, MODULES, DRONES, warn, TODAY);
  assert.equal(m.best.verdict, 'go'); assert.equal(m.best.module, 'NAL-02');
  assert.ok(m.alternatives.some((a) => a.module === 'NAL-01' && a.verdict === 'warn'));
});

test('match: nothing is offered when every pair is blocked, and the CAD-only drone is never offered', () => {
  assert.equal(matchFleet({ type: 'COM' }, MODULES, DRONES, DEFAULT_POLICY, TODAY).best, null); // low charge
  const cad = { id: 'CAD-1', name: 'CAD only', limitG: 999, src: 'CAD only', cadOnly: true, at: { lat: 40.7681, lon: -73.9809 } };
  const m = matchFleet({ type: 'NAL', at: { lat: 40.7681, lon: -73.9809 } }, MODULES, [...DRONES, cad], warn, TODAY);
  assert.ok([m.best, ...m.alternatives].every((p) => p.drone !== 'CAD-1'));
});

test('alerts: expired and low charge are bad, a month away is a warning, worst first', () => {
  const soon = { id: 'SOON-01', type: 'NAL', expires: '2026-12', charge: 90, seated: true, grams: 100 };
  const a = alerts([...MODULES, soon], DEFAULT_POLICY, TODAY);
  assert.ok(a.some((x) => x.module === 'NAL-01' && x.level === 'bad' && /expired/.test(x.text)));
  assert.ok(a.some((x) => x.module === 'COM-01' && x.level === 'bad' && /charge/.test(x.text)));
  assert.ok(a.some((x) => x.module === 'SOON-01' && x.level === 'warn' && /23 days/.test(x.text)));
  const levels = a.map((x) => x.level), firstWarn = levels.indexOf('warn');
  assert.ok(firstWarn === -1 || !levels.slice(firstWarn).includes('bad'));
});

test('audit: entries chain, and any edit or removal is caught', async () => {
  const s = memoryStore();
  const base = { sub: 'badge-4471', incident: 'INC-4100', module: 'NAL-02', drone: 'X10-1' };
  await appendAudit(s, { ...base, result: 'approved', at: '2026-12-08T10:00:00Z' });
  await appendAudit(s, { ...base, result: 'refused', reasons: ['token_replayed'], at: '2026-12-08T10:05:00Z' });
  await appendAudit(s, { ...base, result: 'rejected', at: '2026-12-08T10:09:00Z' });
  assert.deepEqual(await verifyAudit(s.get()), { ok: true });
  const edited = s.get().map((e, i) => (i === 1 ? { ...e, result: 'approved' } : e));
  assert.deepEqual(await verifyAudit(edited), { ok: false, brokenAt: 1 });
  assert.equal((await verifyAudit(s.get().filter((_, i) => i !== 0))).ok, false);
  assert.equal((await verifyAudit(s.get().slice(0, 2))).ok, true); // cutting the end off is not caught: the relay copy covers that
});

test('audit: an officer id and a valid result are required, and csv quotes are escaped', async () => {
  const s = memoryStore();
  await assert.rejects(appendAudit(s, { sub: ' ', incident: 'I', module: 'M', drone: 'D', result: 'approved' }));
  await assert.rejects(appendAudit(s, { sub: 'a', incident: 'I', module: 'M', drone: 'D', result: 'maybe' }));
  await appendAudit(s, { sub: 'Officer "Q"', incident: 'I', module: 'M', drone: 'D', result: 'approved' });
  assert.match(toCsv(s.get()), /"Officer ""Q"""/);
});
