// The bench demo to film, seven steps on one simulated dock. Press Enter for each step.
//   npm run demo             docs/DEMO-SCRIPT.md says what to say and do at each step
//   npm run demo -- --all    no pauses
// Exits with an error if any step does not do what the script says, so a take is never filmed on a broken build.
import { createInterface } from 'node:readline/promises';
import { signApproval } from '../../Module/Police app software/approval.js';
import { SimDock } from '../../Module/Police app software/dock-sim.js';
import { DRONES, stock, kitMassG } from '../../Module/Police app software/catalog.js';

const KEY = 'bench-key-not-secret', drone = DRONES[0], good = stock().find((m) => m.id === 'NAL-02');
const heavy = kitMassG('FLT', 'standard');

/** Runs the seven steps and yields { n, title, expect, got, latch, ok } after each one. */
export async function* demo() {
  let t = 1796800000, first;
  const dock = new SimDock({ id: 'dock-01', drone, modules: [], key: KEY, now: () => t, bootEpoch: t - 3600 });
  const sign = (key = KEY) => signApproval({ sub: 'bench', incident: 'INC-DEMO', module: good.id, drone: drone.id, now: t }, key);
  const steps = [
    ['Good cartridge, signed approval', 'release', {}, async () => (first = await sign())],
    [`Too heavy: ${heavy} g, and the ${drone.name} can take ${drone.limitG} g`, 'mass', { grams: heavy }, () => sign()],
    ['Expired cartridge', 'expiry', { expires: '2026-10' }, () => sign()],
    ['Cartridge not seated', 'seat', { seated: false }, () => sign()],
    ['Good cartridge, forged approval', 'token_forged', {}, () => sign('some-other-bench-key')],
    ['Good cartridge, the approval from step 1 used again', 'token_replayed', {}, () => first],
    ['Good cartridge, new signed approval', 'release', {}, () => sign()],
  ];
  for (const [i, [title, expect, patch, approval]] of steps.entries()) {
    t += 60;
    dock.load([{ ...good, ...patch }]);
    const before = dock.latchOpens, [r] = await dock.handle({ v: 1, type: 'approval', dock: 'dock-01', seq: i + 1, ...(await approval()) });
    const latch = dock.latchOpens - before, got = r.ok ? 'release' : (r.reasons ?? [r.code]).join(' ');
    yield { n: i + 1, title, expect, got, latch, ok: got === expect && latch === (expect === 'release' ? 1 : 0) };
  }
}

if (process.argv[1]?.endsWith('demo.mjs')) {
  const rl = process.argv.includes('--all') ? null : createInterface({ input: process.stdin, output: process.stdout });
  console.log('AEGIS BENCH DEMO. SIMULATED DOCK, DUMMY CONTENTS.\n');
  let bad = 0;
  if (rl) await rl.question('Press Enter for step 1 ');
  for await (const s of demo()) {
    console.log(`${s.n}. ${s.title}\n   ${s.got === 'release' ? 'RELEASED' : `REFUSED (${s.got})`}. Latch ${s.latch ? `opened ${s.latch === 1 ? 'once' : `${s.latch} times`}` : 'stayed shut'}.${s.ok ? '' : ` WRONG, expected ${s.expect}`}\n`);
    bad += !s.ok;
    if (rl && s.n < 7) await rl.question(`Press Enter for step ${s.n + 1} `);
  }
  rl?.close();
  console.log(bad ? `${bad} steps went wrong. Do not film this build.` : 'All 7 steps did what they should.');
  process.exitCode = bad ? 1 : 0;
}
