// 100 simulated runs of the whole chain: random call, AI layer, suggestion model, then the dock simulator (passport pick,
// carousel, lift, NFC tag, load cell, signed token, release) on a jittered circuit with an optional injected fault.
// Needs >= 50 passes and a streak of 5. A run passes when the dock does exactly what the rules say it should.
// The field layers join the chain: fake weather through the real fetch and parse code, the scored model, and the no-go block.
// Usage: node scripts/sim-runs.mjs [runs=100] [seed=1]
import { SPECS as S } from '../src/data/specs.js';
import { LEXICON } from '../src/practice/layer.js';
import { recommend, signToken, verifyToken, nonce, DRONE, MODULES, MASS_LIMIT_G } from '../src/practice/logic.js';
import { runDock, nominal, CHARGE_PCT_PER_MIN } from '../src/practice/dock.js';
import { fetchContext } from '../Module/Police app software/web.js';
import { assess } from '../Module/Police app software/model.js';

const RUNS = +process.argv[2] || 100, SEED = +process.argv[3] || 1;
let s = SEED >>> 0; // mulberry32: same seed, same runs
const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const jit = (v, pct) => v * (1 + (rnd() * 2 - 1) * pct);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => a.map((v) => [rnd(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// shortcut: tolerances are guesses (+-10% loads, +-3% buck, +-5% supply), not measured; replace with bench data.
function circuit() {
  const n = nominal();
  return {
    currents: { rel: jit(n.rel, 0.1), ctl: jit(n.ctl, 0.1), cups: jit(n.cups, 0.1) },
    eff: S.buck.efficiency * (1 + (rnd() * 2 - 1) * 0.03), psuV: jit(S.psu.v, 0.05), stepperA: jit(S.stepper.supplyA12V, 0.1),
  };
}

const FILLER = ['Caller is panicking.', 'Happened a minute ago.', 'Crowd is gathering.', 'Please hurry.'];
function call() {
  const types = Object.keys(LEXICON), type = pick(types), other = pick(types.filter((t) => t !== type));
  const kind = pick(['clear', 'clear', 'clear', 'negated', 'vague']);
  if (kind === 'vague') return { text: `${pick(FILLER)} ${pick(LEXICON[type])}.`, expect: null }; // one detail only
  const own = shuffle(LEXICON[type]).slice(0, kind === 'negated' ? 2 : 3); // 2 own hits vs 2 negated ones: a tie if negation breaks
  let text = `Reports of ${own.join(', ')}. ${pick(FILLER)}`;
  if (kind === 'negated') text += ` Caller says no ${LEXICON[other][0]} and no ${LEXICON[other][1]}.`; // must not count toward another type
  return { text, expect: type };
}

// Where the dock must stop, worked out from the scenario alone (not from dock.js).
const STOP = { none: null, tag: 'nfc', heavy: 'weigh', forged: 'token', overlap: 'sequence' };
const COM_START = MODULES.find((m) => m.type === 'COM').charge;

// Live context from a fake web: random weather (sometimes down), sometimes a map answer. Goes through the real fetch and parse code.
// Expected go or no-go is worked out here from the limits, not by calling the model's own check.
const F = S.flight;
async function webCase() {
  const down = rnd() < 0.15, v = { t: jit(12, 2), w: rnd() * 16, g: rnd() * 20, p: rnd() * 4 };
  const body = { current: { interval: 900, time: 'sim', temperature_2m: v.t, wind_speed_10m: v.w, wind_gusts_10m: v.g, precipitation: v.p / 4 } };
  const fake = async (url) => {
    if (url.includes('api.open-meteo')) return down ? { ok: false, status: 500 } : { ok: true, json: async () => body };
    if (url.includes('marine')) return { ok: true, json: async () => ({ current: {} }) };
    return { ok: false, status: 502 };
  };
  const ctx = await fetchContext({ lat: 40 + rnd(), lon: -70 - rnd() }, fake);
  const over = v.w > F.maxWindMs || v.g > F.maxGustMs || v.p > F.maxPrecipMmH || v.t < F.minTempC || v.t > F.maxTempC;
  return { ctx, want: down ? null : !over };
}

let meta; // what the last run did, for --json
async function chain() {
  const fails = [], { text, expect } = call(), r = recommend(text);
  meta = { scenario: expect === null ? 'vague call' : 'clean', type: expect ?? 'none', fault: 'none', idleMin: 0, a5: 0, a12: 0, secs: 0, stop: null };
  const { ctx: web, want: goWant } = await webCase(), a = assess({ text, ctx: web });
  if (a.flight.go !== goWant) fails.push(`flight go ${a.flight.go}, wanted ${goWant}`);
  if (a.flight.go === false && a.canApprove) fails.push('approval allowed in a no-go');
  if (expect === null) { if (!r.abstain || !a.abstain || a.canApprove) fails.push(`should abstain: "${text}"`); return fails; }
  if (r.abstain || r.type !== expect) return [...fails, `wanted ${expect}, got ${r.abstain ? 'abstain' : r.type}: "${text}"`];
  if (a.abstain || a.type !== r.type) fails.push(`model changed the type: ${a.type} vs ${r.type}`);
  if (!r.research) fails.push('no research point');
  if (goWant === false) { meta = { ...meta, scenario: 'no-go', type: r.type, stop: 'flight' }; return fails; } // blocked before the dock runs

  const fault = pick(['none', 'none', 'none', 'none', 'tag', 'heavy', 'forged', 'overlap']), idleMin = Math.floor(rnd() * 91);
  const opts = { type: r.type, idleMin, ...circuit(), scaleErrG: (rnd() * 2 - 1) * S.loadCell.errG };
  if (fault === 'tag') opts.tag = pick(['wrong', 'blank']);
  if (fault === 'heavy') opts.extraG = 25 + rnd() * 55;
  if (fault === 'forged') opts.token = 'forged';
  if (fault === 'overlap') opts.overlap = true;
  const d = await runDock(opts);

  const lowCom = r.type === 'COM' && COM_START + idleMin * CHARGE_PCT_PER_MIN < 50;
  const heavyKit = MODULES.find((m) => m.type === r.type).grams >= MASS_LIMIT_G; // flotation: over the X10's limit, so it never leaves its cup
  const want = lowCom || heavyKit ? 'pick' : STOP[fault], tag = `${r.type} idle ${idleMin} min fault ${fault}`;
  meta = { scenario: heavyKit ? 'too heavy' : lowCom ? 'low charge' : fault === 'none' ? 'clean' : fault, type: r.type, fault, idleMin, a5: d.rail.a5, a12: d.rail.a12, secs: d.steps.at(-1).t, stop: d.blockedAt };
  if ((d.blockedAt ?? null) !== want) return [...fails, `${tag}: dock stopped at ${d.blockedAt} (${d.reason}), wanted ${want}`];
  if (want !== null) return fails;
  if (!d.ok || d.steps.length !== 8) fails.push(`${tag}: ${d.steps.length} steps, ok ${d.ok}`);
  if (d.steps.some((x) => x.name !== 'pick' && !x.wire)) fails.push(`${tag}: a step has no wire`);

  // The signed approval must also refuse replay and expiry after a good run.
  const body = { incident: 'SIM', module: d.chosen.id, drone: DRONE, expires: 600, nonce: nonce() }, tok = await signToken(body);
  const ctx = { module: d.chosen.id, drone: DRONE, now: 10, used: new Set() };
  if (!(await verifyToken(tok, ctx)).ok) fails.push('good token refused');
  if ((await verifyToken(tok, { ...ctx, used: new Set([body.nonce]) })).ok) fails.push('replay accepted');
  if ((await verifyToken(tok, { ...ctx, now: 601 })).ok) fails.push('expired token accepted');
  return fails;
}

let pass = 0, streak = 0, best = 0;
const failed = [], rows = [], json = process.argv.includes('--json'), say = json ? console.error : console.log;
for (let i = 1; i <= RUNS; i++) {
  const fails = await chain();
  rows.push({ run: i, pass: !fails.length, ...meta });
  if (fails.length) { streak = 0; failed.push(`run ${i}: ${fails.join('; ')}`); } else { pass++; best = Math.max(best, ++streak); }
}
failed.slice(0, 10).forEach((f) => say('  FAIL', f));
say(`sim-runs seed ${SEED}: ${pass}/${RUNS} passed, longest streak ${best}`);
if (json) console.log(JSON.stringify(rows)); // per-run scenario, rail peaks and dock time, for graphs
process.exit(pass >= 50 && best >= 5 && RUNS >= 100 ? 0 : 1);
