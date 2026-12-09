// Audit log of every approval, rejection and refusal: who, when, which incident, module and drone, and why.
// Each entry carries the hash of the one before it, so editing or removing an old entry is visible (verifyAudit).
// shortcut: the log lives in this browser's localStorage, and `sub` is typed in. Both are stand-ins. The real log is written by
// the relay, with `sub` taken from the agency sign-in, so a person at the keyboard cannot change either.
const KEY = 'aegis.audit.v1';
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export const browserStore = () => ({
  get: () => JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '[]'),
  set: (rows) => globalThis.localStorage?.setItem(KEY, JSON.stringify(rows)),
});

export const memoryStore = () => { let rows = []; return { get: () => rows, set: (r) => { rows = r; } }; };

const body = (e) => JSON.stringify([e.at, e.sub, e.incident, e.module, e.drone, e.result, e.reasons, e.warns, e.prev]);

/** result: 'approved' | 'rejected' | 'refused'. reasons: codes that blocked it. warns: codes that were allowed with a warning. */
export async function appendAudit(store, { at = new Date().toISOString(), sub, incident, module, drone, result, reasons = [], warns = [] }) {
  if (!sub || !String(sub).trim()) throw new Error('an officer id is required');
  if (!['approved', 'rejected', 'refused'].includes(result)) throw new Error('result must be approved, rejected or refused');
  const rows = store.get(), prev = rows.length ? rows.at(-1).hash : '';
  const e = { at, sub: String(sub).trim(), incident, module, drone, result, reasons, warns, prev };
  e.hash = await sha(body(e));
  store.set([...rows, e]);
  return e;
}

/** { ok: true } or { ok: false, brokenAt: index } for the first entry whose hash or link is wrong. */
export async function verifyAudit(rows) {
  let prev = '';
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].prev !== prev || rows[i].hash !== (await sha(body(rows[i])))) return { ok: false, brokenAt: i };
    prev = rows[i].hash;
  }
  return { ok: true };
}

export const toCsv = (rows) => ['at,officer,incident,module,drone,result,reasons,warnings',
  ...rows.map((e) => [e.at, e.sub, e.incident, e.module, e.drone, e.result, e.reasons.join(' '), e.warns.join(' ')].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
