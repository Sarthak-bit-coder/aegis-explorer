// Bench relay: holds the signing key, knows who the officer is, signs approvals and keeps the approval log. The page only asks.
//   node firmware/relay/relay.mjs          then open the officer page and connect with the access code it prints
// Env: AEGIS_HMAC_KEY (64 hex), AEGIS_OFFICERS ("badge-4471:code,badge-12:code"), AEGIS_AUDIT (file), PORT, AEGIS_ORIGINS.
// A real dock: AEGIS_DOCKS ("dock-01:code"), and for the dock to reach this computer AEGIS_TLS_CERT, AEGIS_TLS_KEY (files) and AEGIS_HOST.
// Bench only: docks not named in AEGIS_DOCKS are simulated (dock-sim.js), access codes stand in for the agency's sign-in, and without a
// certificate it listens on this computer only.
import { createServer } from 'node:http';
import { createServer as createTls } from 'node:https';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { SimDock } from '../../Module/Police app software/dock-sim.js';
import { signApproval, WINDOW_S } from '../../Module/Police app software/approval.js';
import { appendAudit, memoryStore, verifyAudit } from '../../Module/Police app software/audit.js';
import { DRONES, stock } from '../../Module/Police app software/catalog.js';
import { WireDock, acceptDocks } from './wire-dock.mjs';

const ID = /^[A-Za-z0-9-]{1,23}$/, MAX_BODY = 4096, PER_MIN = 60;
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

/** Log kept as one JSON line per entry. Refuses to start on a log that was edited. */
export async function fileStore(path) {
  const rows = existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const v = await verifyAudit(rows);
  if (!v.ok) throw new Error(`approval log ${path} was changed at entry ${v.brokenAt + 1}`);
  let cur = rows;
  return { get: () => cur, set: (next) => { for (const e of next.slice(cur.length)) appendFileSync(path, `${JSON.stringify(e)}\n`); cur = next; } };
}

export function createRelay({ key, officers, store = memoryStore(), origins = ['http://localhost:4173', 'http://localhost:5173'], now, docks, wired = new Map(), tls, perMin = PER_MIN } = {}) {
  if (!/^[0-9a-f]{64}$/i.test(key ?? '')) throw new Error('AEGIS_HMAC_KEY must be 64 hex characters');
  if (!officers?.size) throw new Error('at least one officer is required');
  const raw = Buffer.from(key, 'hex'), clock = now ?? (() => Math.floor(Date.now() / 1000));
  for (const id of wired.keys()) if (!docks && !DRONES.some((d) => d.dock === id)) throw new Error(`no drone is set up for ${id}`);
  docks ??= DRONES.map((d) => { const at = { id: d.dock, drone: d, modules: stock().filter((m) => m.dock === d.dock) }; return wired.has(d.dock) ? new WireDock({ ...at, code: wired.get(d.dock) }) : new SimDock({ ...at, key: raw, now: clock }); });
  const seen = new Map();
  let queue = Promise.resolve();
  const log = (e) => (queue = queue.catch(() => {}).then(() => appendAudit(store, e))); // one at a time, so the chain never forks
  const who = (req) => { const c = /^Bearer (\S{1,128})$/.exec(req.headers.authorization ?? '')?.[1]; let sub = null; if (c) for (const [s, code] of officers) if (same(c, code)) sub = s; return sub; };
  const limited = (k) => { const m = Math.floor(Date.now() / 60000), r = seen.get(k); if (!r || r.m !== m) { if (seen.size > 1000) seen.clear(); seen.set(k, { m, n: 1 }); return false; } return ++r.n > perMin; };

  async function route(req, body, sub) {
    const path = new URL(req.url, 'http://relay').pathname;
    if (req.method === 'GET' && path === '/state') return [200, { sub, docks: docks.map((d) => ({ real: !!d.real, status: d.status(), passports: d.passports() })) }];
    if (req.method === 'GET' && path === '/audit') return [200, { rows: store.get() }];
    if (req.method !== 'POST' || !['/approve', '/reject'].includes(path)) return [404, { error: 'no such route' }];
    const { incident, module, drone, win = WINDOW_S } = body ?? {};
    if (![incident, module, drone].every((x) => typeof x === 'string' && ID.test(x)) || !Number.isInteger(win) || win < 1 || win > 300) return [400, { error: 'incident, module, drone or win is not valid' }];
    const dock = docks.find((d) => d.drone.id === drone);
    if (!dock) return [404, { error: 'no dock serves that drone' }];
    const m = dock.slots.find((x) => x?.id === module), entry = { sub, incident, module, drone, lot: m?.lot, agency: m?.agency };
    if (path === '/reject') { await log({ ...entry, result: 'rejected' }); return [200, { ok: true }]; }
    await log({ ...entry, result: 'requested' }); // written first: if the log cannot be written, nothing moves
    const token = await signApproval({ sub, incident, module, drone, now: clock(), win }, raw);
    const [r] = await dock.handle({ v: 1, type: 'approval', dock: dock.id, seq: 0, ...token });
    const ok = r.type === 'release_result' && r.ok;
    await log({ ...entry, result: ok ? 'approved' : 'refused', reasons: r.reasons ?? (r.code ? [r.code] : []), warns: r.warns ?? [] });
    return [200, { result: { ...r, real: !!dock.real } }]; // the signed token stays here: the page has no use for it
  }

  const server = (tls ? createTls : createServer)(tls ?? {}, async (req, res) => {
    const origin = req.headers.origin, ok = !origin || origins.includes(origin);
    const send = (code, json) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'origin', ...(origin && ok && { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type' }) }); res.end(JSON.stringify(json)); };
    try {
      if (!ok) return send(403, { error: 'wrong origin' });
      if (req.method === 'OPTIONS') return send(200, {});
      const ip = req.socket.remoteAddress, sub = who(req);
      if (limited(sub ? `s:${sub}` : `ip:${ip}`)) return send(429, { error: 'too many requests, wait a minute' });
      if (!sub) return send(401, { error: 'access code not accepted' });
      let body = null;
      if (req.method === 'POST') {
        let size = 0; const parts = [];
        for await (const c of req) { size += c.length; if (size > MAX_BODY) return send(413, { error: 'request too large' }); parts.push(c); }
        try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { return send(400, { error: 'not JSON' }); }
      }
      send(...await route(req, body, sub));
    } catch (e) { console.error(e); if (!res.headersSent) send(500, { error: 'relay error: look at the dock before trying again' }); }
  });
  server.requestTimeout = 10000;
  acceptDocks(server, docks);
  return { server, docks, store };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.AEGIS_HMAC_KEY ?? randomBytes(32).toString('hex'), list = process.env.AEGIS_OFFICERS;
  const officers = new Map((list ?? `bench-officer:${randomBytes(12).toString('hex')}`).split(',').map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  for (const [s, c] of officers) if (!ID.test(s) || c.length < 16) { console.error(`officer "${s}": the name must be plain and the code at least 16 characters`); process.exit(1); }
  const port = Number(process.env.PORT ?? 8787), { AEGIS_TLS_CERT: cert, AEGIS_TLS_KEY: pem, AEGIS_DOCKS: dockList } = process.env;
  const tls = cert && pem ? { cert: readFileSync(cert), key: readFileSync(pem) } : undefined, host = tls ? process.env.AEGIS_HOST ?? '127.0.0.1' : '127.0.0.1';
  const wired = new Map((dockList ?? '').split(',').filter(Boolean).map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  if (wired.size && !process.env.AEGIS_HMAC_KEY) { console.error('A real dock needs AEGIS_HMAC_KEY, the same key as in its config.h'); process.exit(1); }
  const { server } = createRelay({ key, officers, wired, tls, store: await fileStore(process.env.AEGIS_AUDIT ?? 'approval-log.jsonl'), ...(process.env.AEGIS_ORIGINS && { origins: process.env.AEGIS_ORIGINS.split(',') }) });
  server.listen(port, host, () => {
    console.log(`Aegis bench relay on ${tls ? 'https' : 'http'}://${host === '127.0.0.1' ? 'localhost' : host}:${port}. ${wired.size ? `Waiting for ${[...wired.keys()].join(', ')}, other docks simulated.` : 'Docks simulated.'}`);
    if (!process.env.AEGIS_HMAC_KEY) console.log('No AEGIS_HMAC_KEY set: using a random key for this run only.');
    if (!list) console.log(`Access code for bench-officer, this run only: ${officers.get('bench-officer')}`);
  });
}
