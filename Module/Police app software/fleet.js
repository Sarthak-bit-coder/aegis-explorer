// Fleet readiness: every module on every drone, the agency's warn-or-block rules, and which drone and module to send.
// Pure functions (no page, no clock unless you pass `today`), so Node tests can run them. A check result has the same shape as a
// `passport` message in firmware/PROTOCOL.md, and uses the codes in firmware/reason-codes.json.
import { MODULES, MIN_CHARGE } from '../../src/practice/logic.js';
import { CHARGE_PCT_PER_MIN } from '../../src/practice/dock.js';

// Cartridge limits per drone. Both numbers are unverified, and the department's real drone list is not confirmed yet
// (station visit pending). The ANAFI USA was dropped: only about 144 g spare. A drone with `cadOnly` is never offered for a launch.
export const DRONES = [
  { id: 'X10-1', name: 'Skydio X10', limitG: 385, src: 'Skydio figure, unverified', at: { lat: 40.7812, lon: -73.9732 } },
  { id: 'M4TD-1', name: 'DJI Matrice 4TD', limitG: 240, src: 'about 240 g spare, unverified', at: { lat: 40.7680, lon: -73.9810 } },
];

// Only expiry and low charge may be set to warn. Everything else (mass, seating, token faults) always blocks.
export const DEFAULT_POLICY = { expiry: 'block', charge: 'block', minCharge: MIN_CHARGE, warnCharge: 20 };

export function checkPolicy(p) {
  const errors = [];
  for (const k of ['expiry', 'charge']) if (!['warn', 'block'].includes(p?.[k])) errors.push(`${k} must be "warn" or "block"`);
  if (!Number.isInteger(p?.minCharge) || p.minCharge < 1 || p.minCharge > 100) errors.push('minCharge must be a whole number from 1 to 100');
  if (!Number.isInteger(p?.warnCharge) || p.warnCharge < 0 || p.warnCharge > (p?.minCharge ?? 0)) errors.push('warnCharge must be a whole number from 0 up to minCharge');
  return { ok: !errors.length, errors };
}

const lastDay = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)); }; // a passport is valid through its expiry month
const dayMs = 86400000;
const toDay = (iso) => new Date(`${iso}T00:00:00Z`);
export const daysToExpiry = (expires, today) => Math.round((lastDay(expires) - toDay(today)) / dayMs);
export const rechargeMin = (charge) => (charge >= 100 ? 0 : Math.ceil((100 - charge) / CHARGE_PCT_PER_MIN));

/** One module on one drone under the agency's rules. severity per check: ok, warn or block. */
export function checkPair(m, drone, policy = DEFAULT_POLICY, today) {
  const days = daysToExpiry(m.expires, today);
  const mass = { code: 'mass', ok: m.grams < drone.limitG, detail: `${m.grams} g ${m.grams < drone.limitG ? 'under' : 'over'} ${drone.limitG} g (${drone.name}, ${drone.src})` };
  const expiry = { code: 'expiry', ok: days >= 0, detail: days >= 0 ? `expires ${m.expires}, ${days} days left` : `expired ${m.expires}, ${-days} days ago` };
  const charge = { code: 'charge', ok: m.charge >= policy.minCharge, detail: `${m.charge} %, minimum ${policy.minCharge} %` };
  const seat = { code: 'seat', ok: !!m.seated, detail: m.seated ? 'seat switch closed' : 'not seated' };
  mass.severity = mass.ok ? 'ok' : 'block';
  expiry.severity = expiry.ok ? 'ok' : policy.expiry;
  charge.severity = charge.ok ? 'ok' : policy.charge === 'warn' && m.charge >= policy.warnCharge ? 'warn' : 'block';
  seat.severity = seat.ok ? 'ok' : 'block';
  const checks = [mass, expiry, charge, seat], bad = checks.filter((c) => !c.ok);
  const verdict = bad.some((c) => c.severity === 'block') ? 'blocked' : bad.length ? 'warn' : 'go';
  return { module: m.id, drone: drone.id, verdict, checks, reasons: bad.map((c) => c.code) };
}

const usable = (drones) => drones.filter((d) => !d.cadOnly);

/** The readiness grid: one row per module, one cell per drone you can launch, plus days left and minutes to full charge. */
export function scorecard(modules = MODULES, drones = DRONES, policy = DEFAULT_POLICY, today) {
  return modules.map((m) => ({
    module: m, days: daysToExpiry(m.expires, today), rechargeMin: rechargeMin(m.charge),
    cells: usable(drones).map((d) => checkPair(m, d, policy, today)),
  }));
}

const km = (a, b) => { // haversine, kilometres
  const R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/**
 * Which drone and module to send for a module type. Only pairs that are not blocked are offered; a clean pair beats a warned
 * one, then the nearer drone, then the module that expires first (so stock rotates). `at` is the incident { lat, lon } or null.
 */
export function matchFleet({ type, at = null }, modules = MODULES, drones = DRONES, policy = DEFAULT_POLICY, today) {
  const pairs = [], refused = [];
  for (const m of modules.filter((x) => x.type === type)) {
    for (const d of usable(drones)) {
      const r = checkPair(m, d, policy, today);
      if (r.verdict === 'blocked') { refused.push(r); continue; }
      pairs.push({ ...r, km: at ? km(d.at, at) : 0, days: daysToExpiry(m.expires, today) });
    }
  }
  const rank = { go: 0, warn: 1 };
  pairs.sort((a, b) => rank[a.verdict] - rank[b.verdict] || a.km - b.km || a.days - b.days || a.module.localeCompare(b.module));
  return { best: pairs[0] ?? null, alternatives: pairs.slice(1), refused };
}

/** Things to look at, worst first. Facts about the stock, whatever the policy says. */
export function alerts(modules = MODULES, policy = DEFAULT_POLICY, today) {
  const out = [];
  for (const m of modules) {
    const days = daysToExpiry(m.expires, today);
    if (days < 0) out.push({ level: 'bad', module: m.id, text: `${m.id} expired ${-days} days ago (${m.expires})` });
    else if (days <= 30) out.push({ level: 'warn', module: m.id, text: `${m.id} expires in ${days} days (${m.expires})` });
    if (m.charge < policy.minCharge) out.push({ level: m.charge >= policy.warnCharge && policy.charge === 'warn' ? 'warn' : 'bad', module: m.id, text: `${m.id} is at ${m.charge} % charge, minimum ${policy.minCharge} %; full in about ${rechargeMin(m.charge)} min` });
    if (!m.seated) out.push({ level: 'bad', module: m.id, text: `${m.id} is not seated` });
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'bad' ? -1 : 1));
}
