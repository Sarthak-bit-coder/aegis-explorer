// 100 simulated runs of the dock circuit and the dispatch chain (AI layer, suggestion model, module check, signed token).
// Each run jitters the electrical numbers and builds a random call. Needs >= 50 passes and a streak of 5.
// Usage: node scripts/sim-runs.mjs [runs=100] [seed=1]
import { SPECS as S } from '../src/data/specs.js';
import { LEXICON } from '../src/practice/layer.js';
import { recommend, pickModule, signToken, verifyToken, nonce, DRONE, MODULES } from '../src/practice/logic.js';
import { checkTag, tagText } from '../Module/Police app software/flow.js';

const RUNS = +process.argv[2] || 100, SEED = +process.argv[3] || 1;
let s = SEED >>> 0; // mulberry32: same seed, same runs
const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const jit = (v, pct) => v * (1 + (rnd() * 2 - 1) * pct);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => a.map((v) => [rnd(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// shortcut: tolerances are guesses (+-10% loads, +-3% buck), not measured; replace with bench data.
function circuit() {
  const arm = jit(S.armServo.stallA5V, 0.1) * S.armServo.qty, rel = jit(S.releaseServo.stallA, 0.1);
  const ctl = jit(S.controller.peakA, 0.1), cups = jit(S.cupCharge.perCupA, 0.1) * S.cupCharge.cups;
  const eff = S.buck.efficiency * (1 + (rnd() * 2 - 1) * 0.03), volts = S.psu.v * (1 + (rnd() * 2 - 1) * 0.05);
  const phases = { armsMoving: arm + ctl, releasing: rel + ctl + cups, charging: ctl + cups };
  const fails = [];
  for (const [p, a] of Object.entries(phases)) {
    if (a > S.buck.ratedA * S.buck.derate) fails.push(`5V ${p} ${a.toFixed(2)}A`);
    const total = 2 * jit(S.stepper.supplyA12V, 0.1) + (a * S.buck.outV) / eff / volts;
    if (total > S.psu.ratedA * S.psu.derate) fails.push(`12V ${p} ${total.toFixed(2)}A`);
  }
  return fails;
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

async function chain() {
  const fails = [], { text, expect } = call(), r = recommend(text);
  if (expect === null) { if (!r.abstain) fails.push(`should abstain: "${text}"`); return fails; }
  if (r.abstain || r.type !== expect) return [`wanted ${expect}, got ${r.abstain ? 'abstain' : r.type}: "${text}"`];
  if (!r.research) fails.push('no research point');
  const { chosen } = pickModule(r.type);
  if (r.type === 'COM') { if (chosen) fails.push('COM passed a low-charge module'); return fails; }
  if (!chosen) return [...fails, `no ready ${r.type} module`];
  const body = { incident: 'SIM', module: chosen.id, drone: DRONE, expires: 600, nonce: nonce() }, tok = await signToken(body);
  const ctx = { module: chosen.id, drone: DRONE, now: 10, used: new Set() };
  if (!(await verifyToken(tok, ctx)).ok) fails.push('good token refused');
  if ((await verifyToken(tok, { ...ctx, used: new Set([body.nonce]) })).ok) fails.push('replay accepted');
  if ((await verifyToken({ ...tok, sig: nonce().repeat(4) }, ctx)).ok) fails.push('forgery accepted');
  if ((await verifyToken(tok, { ...ctx, now: 601 })).ok) fails.push('expired token accepted');
  if (!checkTag(tagText(chosen.id), chosen.id).ok) fails.push('right NFC tag refused');
  const other = MODULES.find((m) => m.id !== chosen.id);
  if (checkTag(tagText(other.id), chosen.id).ok) fails.push('wrong NFC tag accepted');
  if (checkTag(`aegis:${chosen.id.toLowerCase()}`, chosen.id).ok) fails.push('malformed NFC tag accepted');
  return fails;
}

let pass = 0, streak = 0, best = 0;
const failed = [];
for (let i = 1; i <= RUNS; i++) {
  const fails = [...circuit(), ...(await chain())];
  if (fails.length) { streak = 0; failed.push(`run ${i}: ${fails.join('; ')}`); } else { pass++; best = Math.max(best, ++streak); }
}
failed.slice(0, 10).forEach((f) => console.log('  FAIL', f));
console.log(`sim-runs seed ${SEED}: ${pass}/${RUNS} passed, longest streak ${best}`);
process.exit(pass >= 50 && best >= 5 && RUNS >= 100 ? 0 : 1);
