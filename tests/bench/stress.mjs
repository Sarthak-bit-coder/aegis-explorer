// Stress runs against the real relay code over HTTP and the simulated docks.
//   node tests/bench/stress.mjs [soak minutes, default 10]
// One rule is checked everywhere: the number of latch openings equals the number of approvals the relay reported as released.
import { createRelay } from '../../firmware/relay/relay.mjs';
import { signApproval } from '../../Module/Police app software/approval.js';
import { SimDock } from '../../Module/Police app software/dock-sim.js';
import { DRONES, stock } from '../../Module/Police app software/catalog.js';
import { memoryStore, verifyAudit } from '../../Module/Police app software/audit.js';

const KEY = 'ab'.repeat(32), raw = Buffer.from(KEY, 'hex'), CODE = 'a-long-access-code', SOAK_MIN = Number(process.argv[2] ?? 10);
const out = [], check = (name, ok, detail) => { out.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`); };
const pct = (a, p) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(0);
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = (a) => a[Math.floor(rnd() * a.length)];

async function relay(opt = {}) {
  const store = memoryStore(), r = createRelay({ key: KEY, officers: new Map([['badge-1', CODE]]), store, perMin: 1e9, ...opt });
  await new Promise((ok) => r.server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${r.server.address().port}`;
  const post = async (path, body) => { const t = performance.now(), res = await fetch(url + path, { method: 'POST', headers: { authorization: `Bearer ${CODE}` }, body: JSON.stringify(body) }); return { status: res.status, ms: performance.now() - t, j: await res.json() }; };
  return { ...r, store, post, opens: () => r.docks.reduce((n, d) => n + d.latchOpens, 0), close: () => new Promise((ok) => { r.server.closeAllConnections?.(); r.server.close(ok); }) };
}

{ // 50 incidents approved at the same moment: each dock does one swap at a time, and a cartridge takes one approval a second
  const t0 = Math.floor(Date.now() / 1000), r = await relay({ now: () => t0 }), res = await Promise.all(Array.from({ length: 50 }, (_, i) => r.post('/approve', i % 2 ? { incident: `INC-${5000 + i}`, module: 'NAL-02', drone: 'X10-1' } : { incident: `INC-${5000 + i}`, module: 'NAL-12', drone: 'M4TD-1' })));
  const ok = res.filter((x) => x.j.result?.ok).length, busy = res.filter((x) => x.j.result?.code === 'overlap' || x.j.result?.reasons?.[0] === 'token_replayed').length, mass = res.filter((x) => x.j.result?.reasons?.[0] === 'mass').length, log = await verifyAudit(r.store.get());
  check('50 incidents at once', res.every((x) => x.status === 200) && ok === r.opens() && ok === 1 && busy === 24 && mass === 25 && ok + busy + mass === 50 && log.ok && r.store.get().length === 100, `${ok} released, ${busy} refused because the dock was busy or the cartridge already gone, ${mass} refused as too heavy for the Matrice 4TD, ${r.opens()} latch openings, log of ${r.store.get().length} entries ${log.ok ? 'intact' : 'BROKEN'}, slowest ${pct(res.map((x) => x.ms), 1)} ms`);
  await r.close();
}
{ // 500 approve and reject cycles, 100 seconds apart on the docks' clock (a swap takes about 80 s at the firmware's lift speed)
  let t = 1796800000; const r = await relay({ now: () => t }), ms = []; let ok = 0, rej = 0;
  for (let i = 0; i < 500; i++, t += 100) {
    const b = { incident: `INC-${6000 + i}`, module: 'NAL-02', drone: 'X10-1' };
    if (i % 2) { const x = await r.post('/reject', b); rej += x.j.ok === true; ms.push(x.ms); }
    else { const x = await r.post('/approve', b); ms.push(x.ms); if (x.j.result.ok) ok++; }
  }
  const log = await verifyAudit(r.store.get());
  check('500 approve and reject cycles', ok === r.opens() && ok === 250 && rej === 250 && log.ok, `${ok} released, ${rej} rejected, ${r.opens()} latch openings, log intact, median ${pct(ms, 0.5)} ms, 99th percentile ${pct(ms, 0.99)} ms`);
  await r.close();
}
{ // one captured approval sent 1,000 times, some at the same moment
  const d = new SimDock({ id: 'dock-01', drone: DRONES[0], modules: stock().filter((m) => m.dock === 'dock-01'), key: raw }), now = Math.floor(Date.now() / 1000);
  const m = { v: 1, type: 'approval', dock: 'dock-01', seq: 1, ...await signApproval({ sub: 'badge-1', incident: 'INC-1', module: 'NAL-02', drone: 'X10-1', now }, raw) };
  for (let i = 0; i < 100; i++) await Promise.all(Array.from({ length: 10 }, () => d.handle(m)));
  check('replay attack, 1,000 copies', d.latchOpens === 1, `${d.latchOpens} latch opening`);
}
{ // dock offline: every command fails, nothing opens, and the log still says it was asked for
  const r = await relay(), silent = r.docks[0]; silent.faults = { cartridgeSilent: true };
  const x = await r.post('/approve', { incident: 'INC-9', module: 'NAL-02', drone: 'X10-1' });
  silent.handle = async () => { throw new Error('dock link lost'); };
  const err = console.error; console.error = () => {};
  const y = await r.post('/approve', { incident: 'INC-10', module: 'NAL-02', drone: 'X10-1' }); console.error = err;
  check('dock or cartridge offline', x.j.result.reasons[0] === 'link_lost' && y.status === 500 && r.opens() === 0 && r.store.get().at(-1).result === 'requested', `silent cartridge refused with link_lost, dead dock gives "${y.j.error}", 0 latch openings`);
  await r.close();
}
const FAULTS = [{}, {}, {}, { jam: 'carousel' }, { jam: 'lift' }, { jam: 'release' }, { brownout: 'lift' }, { tag: 'wrong' }, { extraG: 20 }, { extraG: -20 }, { extraG: 10 }, { cartridgeSilent: true }, { noClock: true }, { missing: true }, { cartBattMv: 3400 }];
async function swaps(stop) { // random swaps on both docks; a good one must release once, a bad one never
  let n = 0, good = 0, refused = 0, wrong = 0, t = 1796800000; const by = {};
  while (!stop(n)) {
    const dr = pick(DRONES), mods = stock().filter((m) => m.dock === dr.dock), f = { ...pick(FAULTS) }, type = dr.id === 'X10-1' ? 'NAL-02' : 'NAL-12';
    const d = new SimDock({ id: dr.dock, drone: dr, modules: f.missing ? mods.filter((m) => m.id !== type) : mods, key: raw, now: () => t, bootEpoch: t - 3600 }); d.faults = f; t += 60;
    const a = await signApproval({ sub: 'badge-1', incident: `INC-${n}`, module: type, drone: dr.id, now: t }, raw), [r] = await d.handle({ v: 1, type: 'approval', dock: d.id, seq: 1, ...a });
    const bad = dr.id === 'M4TD-1' || (Object.keys(f).length > 0 && f.extraG !== 10); // no module is light enough for the 4TD with the new mount
    n++; // 10 g is inside the scale's tolerance
    if (r.ok) good++; else { refused++; for (const c of r.reasons ?? [r.code]) by[c] = (by[c] ?? 0) + 1; }
    if (r.ok === bad || d.latchOpens !== (r.ok ? 1 : 0)) wrong++;
  }
  return { n, good, refused, wrong, by };
}
{
  const s = await swaps((n) => n >= 1000);
  check('1,000 random swaps with faults', s.wrong === 0, `${s.good} released, ${s.refused} refused (${Object.entries(s.by).map(([k, v]) => `${k} ${v}`).join(', ')}), ${s.wrong} wrong`);
}
{
  const end = Date.now() + SOAK_MIN * 60000, r = await relay(); globalThis.gc?.();
  const heap0 = process.memoryUsage().heapUsed; let posts = 0, badPosts = 0;
  const load = (async () => { while (Date.now() < end) { const x = await r.post('/reject', { incident: `INC-${posts}`, module: 'NAL-02', drone: 'X10-1' }); posts++; if (x.status !== 200) badPosts++; await new Promise((ok) => setTimeout(ok, 50)); } })();
  const total = { n: 0, wrong: 0 }; while (Date.now() < end) { const s = await swaps((n) => n >= 200); total.n += s.n; total.wrong += s.wrong; await new Promise((ok) => setTimeout(ok, 5)); }
  await load; globalThis.gc?.();
  const log = await verifyAudit(r.store.get());
  check(`${SOAK_MIN} minute soak`, total.wrong === 0 && badPosts === 0 && log.ok, `${total.n} swaps, ${total.wrong} wrong, ${posts} relay requests, ${badPosts} failed, log of ${r.store.get().length} intact, heap ${(heap0 / 1e6).toFixed(0)} to ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)} MB`);
  await r.close();
}
console.log(out.every(Boolean) ? 'All stress runs passed.' : 'SOME STRESS RUNS FAILED.'); process.exit(out.every(Boolean) ? 0 : 1);
