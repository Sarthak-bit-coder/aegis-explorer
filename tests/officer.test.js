// The officer app's newer parts: accounts, reports, the chain from call to approval, the map, the registry and the AI call reader.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO, ROLES, signIn, signOut, signUp, user } from '../Module/Police app software/auth.js';
import { addReport, reports } from '../Module/Police app software/reports.js';
import { chain, heard, needs } from '../Module/Police app software/link-call.js';
import { mapSvg, project, shapesFor } from '../Module/Police app software/map.js';
import { designFor, openModules } from '../Module/Police app software/open-modules.js';
import { grounded, readCall } from '../Module/Police app software/read-call.js';
import { handle, MODEL, SCHEMA } from '../api/read-call.js';
import { parseTerrain } from '../Module/Police app software/web.js';

const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const resp = (json, ok = true, status = 200) => ({ ok, status, json: async () => json });

test('accounts: only officers, responders and dispatchers approve, and a forged session is ignored', () => {
  assert.deepEqual(Object.keys(ROLES).filter((r) => ROLES[r].approve), ['officer', 'responder', 'dispatcher']);
  const s = store(), l = store();
  assert.equal(signIn(DEMO[0].id.toUpperCase(), s, l).role, 'officer'); assert.equal(user(s).id, DEMO[0].id);
  signOut(s); assert.equal(user(s), null);
  for (const bad of ['{', 'null', '[]', '{"id":"abc","name":"A","role":"admin"}', '{"id":"abc","name":"A","role":"toString"}', '{"id":"<b>","name":"A","role":"officer"}']) { s.setItem('aegis.session', bad); assert.equal(user(s), null, bad); }
});

test('accounts: sign up says what to fix, refuses a taken ID and signs the new person in', () => {
  const s = store(), l = store();
  assert.equal(signUp({ id: 'x', name: '', role: 'admin' }, s, l).length, 3); assert.equal(user(s), null);
  assert.match(signUp({ id: DEMO[0].id, name: 'A', role: 'officer' }, s, l)[0], /taken/);
  assert.deepEqual(signUp({ id: 'badge-9', name: ' Ana ', role: 'responder' }, s, l), []); assert.equal(user(s).name, 'Ana');
  assert.match(signUp({ id: 'BADGE-9', name: 'B', role: 'other' }, s, l)[0], /taken/);
  signOut(s); assert.equal(signIn('badge-9', s, l).role, 'responder'); assert.equal(signIn('nobody', s, l), null);
});

test('reports: need words and a real place, keep the last 20, and survive damaged storage', () => {
  const l = store();
  assert.equal(addReport({ text: 'short', lat: '', lon: '999' }, l).errors.length, 2);
  for (let i = 0; i < 22; i++) addReport({ text: `Person hurt near bench ${i}`, lat: '37.5', lon: '-121.9' }, l);
  assert.equal(reports(l).length, 20); assert.equal(reports(l).at(-1).id, 'RPT-0022');
  l.setItem('aegis.reports', '{oops'); assert.deepEqual(reports(l), []);
});

const A = { abstain: false, name: 'Overdose response', evidence: ['pills'], flight: { go: true } }, P = { best: { module: 'NAL-02', drone: 'x10', verdict: 'go' } };
test('chain: the same call carries through to the module, the drone and the person, and never approves by itself', () => {
  const c = chain({ incident: 'INC-1', a: A, pick: P, slot: 2, tagOk: true, officer: 'b1' });
  assert.deepEqual(c.map((x) => x.state), ['ok', 'ok', 'ok', 'ok', 'todo']);
  assert.equal(c[0].title, 'INC-1'); assert.match(c[2].detail, /slot 3.*Nothing moves/); assert.equal(c[4].title, 'A person approves');
  assert.equal(chain({ incident: 'INC-1', a: A, pick: P, done: 'approved', officer: 'b1' })[4].detail, 'By b1');
  assert.equal(chain({ a: { abstain: true }, pick: null })[1].state, 'warn');
  assert.equal(chain({ a: A, pick: { best: null } })[2].state, 'bad');
  assert.equal(chain({ a: { ...A, flight: { go: false } }, pick: P })[3].state, 'bad');
  assert.equal(chain({ a: { ...A, flight: { go: null } }, pick: P })[3].state, 'warn');
});

test('needs: names the next missing step, role first', () => {
  const n = (o) => needs({ a: A, best: P.best, go: true, tagOk: true, officer: 'b1', ...o });
  assert.match(n({ mayApprove: false }), /role/); assert.match(n({ a: null }), /Get suggestion/); assert.match(n({ best: null }), /No module/);
  assert.match(n({ go: false }), /weather/); assert.match(n({ tagOk: false, officer: '' }), /scan the tag and enter/); assert.match(n(), /Ready/);
});

test('heard: points out dangers in the words without choosing anything', () => {
  assert.deepEqual(heard('Man with a gun on the highway'), ['a weapon', 'moving traffic']);
  assert.deepEqual(heard('He has begun to feel better'), []);
});

test('map: the call is a triangle in the middle, north is up, and the recommended dock stays in view', () => {
  const call = { lat: 37.55, lon: -121.97 }, dock = { id: 'd', name: 'A<b>', at: { lat: 37.59, lon: -121.99 } };
  const { xy } = project(call, [dock.at]), [x, y] = xy(dock.at);
  assert.deepEqual(xy(call), [300, 170]); assert.ok(x < 300 && x > 0 && y < 170 && y > 0);
  const svg = mapSvg({ call, drones: [dock], best: 'd' });
  assert.match(svg, /class="call" d="M300 151l17 30h-34Z"/); assert.match(svg, /class="fly"/); assert.ok(!svg.includes('A<b>'));
  assert.match(mapSvg({ call: null }), /Enter a latitude/);
});

test('map: saved streets are used only around the sample calls', () => {
  const live = [{ kind: 'road', pts: [] }];
  assert.ok(shapesFor({ lat: 37.5485, lon: -121.9665 }).some((s) => s.kind === 'water'));
  assert.equal(shapesFor({ lat: 40, lon: -100 }, live), live); assert.equal(shapesFor(null, live), live);
});

test('terrain: distance is to the nearest bank, not the middle of the lake', () => {
  const at = { lat: 37, lon: -122 }, t = parseTerrain({ elements: [{ tags: { natural: 'water' }, center: { lat: 37.01, lon: -122 }, geometry: [{ lat: 37.001, lon: -122 }, { lat: 37.02, lon: -122 }, null] }] }, at, 500);
  assert.ok(Math.abs(t.waterM - 111) < 2); assert.equal(t.shapes[0].pts.length, 2);
});

test('registry: reads the live list, drops bad entries, and falls back to the saved copy', async () => {
  const good = { folder: 'modules/cold-kit', type: 'HYP', kit: 'light', name: 'Cold', author: 'a', grams: 120 };
  const r = await openModules(async () => resp({ modules: [good, { ...good, folder: '../../evil' }, { ...good, folder: 'javascript:x' }, { ...good, grams: '9' }, null] }));
  assert.equal(r.live, true); assert.deepEqual(r.modules, [good]);
  for (const f of [async () => { throw new Error('offline'); }, async () => resp({}, false, 500), async () => resp({ modules: 'x' }), async () => resp({ modules: [] })]) {
    const s = await openModules(f); assert.equal(s.live, false); assert.ok(s.modules.length >= 8);
  }
  assert.match(designFor('NAL', 'light'), /^https:\/\/github\.com\/Sarthak-bit-coder\/aegis-modules\/tree\/main\/modules\//); assert.equal(designFor('ZZZ', 'light'), null);
});

const TYPES = { BLD: 'Bleed control', NAL: 'Overdose response' }, CALL = 'My friend took  pills and is blue. There is a dog here.';
test('AI call reader: quotes that are not in the call are thrown away, and no quote means no module', () => {
  const f = { type: 'NAL', quote: 'took pills', people: 1, hazards: ['a dog', 'a gunman'], place: 'Main Street' };
  assert.deepEqual(grounded(f, CALL, TYPES), { type: 'NAL', quote: 'took pills', people: 1, hazards: ['a dog'], place: null });
  assert.equal(grounded({ ...f, quote: 'bleeding heavily' }, CALL, TYPES).type, null);
  for (const type of ['NONE', 'toString', undefined]) assert.equal(grounded({ ...f, type }, CALL, TYPES).type, null);
  for (const junk of [null, 'x', { hazards: 'x', people: -1 }]) assert.equal(grounded(junk, CALL, TYPES).type, null);
});

test('AI call reader client: any reader with the same JSON works, and a missing one says so', async () => {
  let sent; const ok = await readCall(CALL, TYPES, async (url, init) => { sent = { url, body: JSON.parse(init.body) }; return resp({ fields: { type: 'NAL', quote: 'pills' } }); });
  assert.deepEqual([ok.ok, ok.type, sent.url, sent.body], [true, 'NAL', '/api/read-call', { text: CALL }]);
  assert.match((await readCall(CALL, TYPES, async () => resp({}, false, 503))).reason, /no model key/);
  assert.match((await readCall(CALL, TYPES, async () => resp({}))).reason, /Not available/);
  assert.match((await readCall(CALL, TYPES, async () => { throw new Error('x'); })).reason, /Could not reach/);
});

test('AI call reader server: the call goes in as data, a cut-off answer is refused, and it never sees the fleet', async () => {
  const env = { ANTHROPIC_API_KEY: 'k' }, fields = { type: 'NONE', quote: '', people: 0, hazards: [], place: '' }; let body;
  const reply = (stop_reason) => async (_, init) => { body = JSON.parse(init.body); return resp({ stop_reason, content: [{ type: 'thinking' }, { type: 'text', text: JSON.stringify(fields) }] }); };
  assert.deepEqual(await handle({ text: CALL }, env, reply('end_turn')), { status: 200, json: { fields } });
  assert.equal(body.model, MODEL); assert.deepEqual(body.output_config.format.schema, SCHEMA); assert.deepEqual(JSON.parse(body.messages[0].content), { call: CALL });
  for (const why of ['max_tokens', 'refusal']) assert.equal((await handle({ text: CALL }, env, reply(why))).status, 502);
  for (const text of [undefined, ' ', 'x'.repeat(1001), 5]) assert.equal((await handle({ text }, env)).status, 400);
  assert.equal((await handle({ text: CALL }, {})).status, 503);
});
