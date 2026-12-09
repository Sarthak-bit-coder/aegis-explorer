// Bench refusal log: drives the dock through bad cartridges and bad approvals and records what it did.
//   node tests/bench/refusal-log.mjs            35 cycles on the simulated dock, writes docs/bench/refusal-log.csv
//   docs/bench/refusal-sheet.html               the same cycles as a sheet to print and fill in by hand at the real dock
// A row passes when the dock refused with the expected code AND no latch opened. Good cycles are mixed in, because a dock that
// refuses everything would otherwise look perfect.
import { mkdirSync, writeFileSync } from 'node:fs';
import { signApproval } from '../../Module/Police app software/approval.js';
import { SimDock } from '../../Module/Police app software/dock-sim.js';
import { DRONES, stock, kitMassG } from '../../Module/Police app software/catalog.js';

const KEY = 'bench-key-not-secret', drone = DRONES[0], good = stock().find((m) => m.id === 'NAL-02');
const CASES = { // what the person at the bench does, and what must happen
  expired: { setup: 'Load a cartridge whose passport is past its date', expect: 'expiry' },
  overweight: { setup: `Load a cartridge over ${drone.limitG} g`, expect: 'mass' },
  'low charge': { setup: 'Load a cartridge under 50 % charge', expect: 'charge' },
  'weight mismatch': { setup: 'Add 20 g to a good cartridge after its passport is written', expect: 'weigh' },
  forged: { setup: 'Send an approval signed with another key', expect: 'token_forged' },
  replayed: { setup: 'Send an approval that was already used', expect: 'token_replayed' },
  good: { setup: 'Good cartridge, fresh approval', expect: 'release' },
};

export async function run(perCase = 5) {
  const rows = [];
  let t = 1796800000, n = 0;
  for (let i = 0; i < perCase; i++) for (const [name, c] of Object.entries(CASES)) {
    t += 60;
    const now = () => t, d = new SimDock({ id: 'dock-01', drone, modules: [], key: KEY, now, bootEpoch: t - 3600 });
    const m = { ...good, ...(name === 'expired' && { expires: '2026-10' }), ...(name === 'overweight' && { grams: kitMassG('FLT', 'standard') }), ...(name === 'low charge' && { charge: 10 * i }) };
    d.load([m]);
    if (name === 'weight mismatch') d.faults = { extraG: i % 2 ? 20 : -20 };
    const a = await signApproval({ sub: 'bench', incident: 'INC-BENCH', module: m.id, drone: drone.id, now: t }, name === 'forged' ? 'some-other-bench-key' : KEY);
    const send = () => d.handle({ v: 1, type: 'approval', dock: 'dock-01', seq: 1, ...a });
    if (name === 'replayed') { await send(); t += 30; }
    const before = d.latchOpens, [r] = await send(), opened = d.latchOpens - before, got = r.ok ? 'release' : (r.reasons ?? [r.code]).join(' ');
    rows.push({ cycle: ++n, time: new Date(t * 1000).toISOString(), test: name, expect: c.expect, got, stoppedAt: r.blockedAt ?? (r.ok ? '' : 'before any movement'), latchOpened: opened, pass: got === c.expect && opened === (name === 'good' ? 1 : 0) });
  }
  return rows;
}

const sheet = (rows) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>Aegis bench refusal log</title>
<style>body{font:12px system-ui;margin:16mm}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:4px 6px;text-align:left;height:20px}h1{font-size:18px}tr{break-inside:avoid}thead{display:table-header-group}</style>
<h1>Aegis bench refusal log</h1>
<p>Date ____________ &nbsp; Tester ____________ &nbsp; Witness ____________ &nbsp; Dock firmware ____________</p>
<p>Use dummy payloads only. Write what really happened, also when it fails. A row passes only if the dock gave the expected answer and the latch did what it should.</p>
<table><thead><tr><th>#</th><th>Do this</th><th>Expected</th><th>What the dock said</th><th>Latch opened?</th><th>Pass?</th><th>Scale reading (g)</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${r.cycle}</td><td>${CASES[r.test].setup}</td><td>${r.expect === 'release' ? 'releases once' : `refuses: ${r.expect}`}</td><td></td><td></td><td></td><td></td></tr>`).join('\n')}
</tbody></table></html>\n`;

if (process.argv[1]?.endsWith('refusal-log.mjs')) {
  const rows = await run(), dir = new URL('../../docs/bench/', import.meta.url), cols = Object.keys(rows[0]);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('refusal-log.csv', dir), `source,${cols.join(',')}\n${rows.map((r) => ['simulated', ...cols.map((c) => r[c])].join(',')).join('\n')}\n`);
  writeFileSync(new URL('refusal-sheet.html', dir), sheet(rows));
  const bad = rows.filter((r) => r.test !== 'good');
  console.log(`${rows.length} cycles on the simulated dock: ${bad.filter((r) => r.pass).length} of ${bad.length} bad ones refused with the right code and the latch shut, ${rows.filter((r) => r.test === 'good' && r.pass).length} of ${rows.length - bad.length} good ones released once.`);
  if (rows.some((r) => !r.pass)) { console.table(rows.filter((r) => !r.pass)); process.exit(1); }
}
