import { P } from '../params.js';
import { DRONES, MODULE_VERSIONS, fits, cgShift, balancePoint, commonG, electronicsG } from '../data/fleet.js';
import drops from '../data/droptests.json'; // after real tests: [{ "heightM": 3, "speedMs": 7.1, "module": "BLD-S", "opened": false }]
import { head, section, table, picture, flow, ext } from '../ui/page.js';

const speed = (h) => Math.sqrt(2 * 9.81 * h), HEIGHTS = [1, 2, 3, 5]; // fall speed with no air drag

function budget(d) {
  const cap = d.cartridgeMaxG + d.bracketG, pct = (g) => `${(g / cap * 100).toFixed(1)}%`;
  return `<article class="budget"><h3>${d.name}</h3><div class="stack" aria-hidden="true"><span class="s1" style="width:${pct(d.bracketG)}"></span><span class="s2" style="width:${pct(d.cartridgeMaxG)}"></span></div>
    <dl><div><dt>Allowed, set by ${d.binds}</dt><dd>${cap} g</dd></div><div><dt><i class="k1"></i>Our bracket, straps, pads and legs</dt><dd>${d.bracketG} g</dd></div><div><dt><i class="k2"></i>Left for a loaded cartridge</dt><dd><b>${d.cartridgeMaxG} g</b></dd></div></dl>
    <p class="small muted">${d.status}. ${ext(d.src, 'Source')}</p></article>`;
}

/** Calculated fall speed as a line. Measured drops appear as dots once droptests.json has rows. */
function dropChart() {
  const W = 720, H = 320, l = 56, r = 24, t = 26, b = 48;
  const x = (h) => l + (h / 5) * (W - l - r), y = (v) => H - b - (v / 12) * (H - t - b);
  const line = Array.from({ length: 51 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 10).toFixed(1)} ${y(speed(i / 10)).toFixed(1)}`).join('');
  return `<div class="chart-wrap"><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Calculated impact speed by drop height: ${HEIGHTS.map((h) => `${h} m gives ${speed(h).toFixed(1)} m/s`).join(', ')}. ${drops.length} measured drops.">
    ${[0, 3, 6, 9, 12].map((v) => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${l - 10}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${[0, 1, 2, 3, 4, 5].map((h) => `<text class="tick" x="${x(h)}" y="${H - b + 20}" text-anchor="middle">${h}</text>`).join('')}
    <text class="axis" x="${(l + W - r) / 2}" y="${H - 6}" text-anchor="middle">Drop height, metres</text><text class="axis" x="${l - 30}" y="${t - 12}">Impact speed, m/s</text>
    <path class="curve" pathLength="1" d="${line}"/>
    ${HEIGHTS.map((h) => `<g><title>${h} m: ${speed(h).toFixed(1)} m/s, calculated</title><circle class="hit" cx="${x(h)}" cy="${y(speed(h))}" r="14"/><circle class="plan" cx="${x(h)}" cy="${y(speed(h))}" r="5"/><text class="note" x="${x(h)}" y="${y(speed(h)) + 24}" text-anchor="middle">${speed(h).toFixed(1)}</text></g>`).join('')}
    ${drops.map((d) => `<g><title>${d.module}: ${d.heightM} m, ${d.speedMs} m/s measured</title><circle class="meas" cx="${x(d.heightM)}" cy="${y(d.speedMs)}" r="5"/></g>`).join('')}
    ${drops.length ? '' : `<text class="note strong" x="${W - r}" y="${H - b - 16}" text-anchor="end">No drops measured yet</text>`}</svg></div>`;
}

const PLAN = [
  ['Print the first test plate', 'Check wall strength, hole sizes and the rail fit before any full part.'],
  ['Weigh everything', 'Ten weighings each of the empty cartridge, both pouch frames and the bracket, on a 0.1 g scale.'],
  ['Pull on the latch', 'Hang weight from the closed latch: twice, three times, then five times the heaviest module.'],
  ['Drop it indoors', 'Dummy contents only. Five drops each from 1, 2, 3 and 5 m onto foam, then plywood. Film in slow motion.'],
  ['Score each drop', 'Did it stay shut? Are the contents whole? Does the chip still answer? Stop at the first battery damage.'],
];
const BUILT = [
  ['Limits first', 'The makers\' published weights set how much a cartridge may weigh. That number drives everything else.'],
  ['One file of sizes', 'Every length lives in one file. The 3D view, the printable parts and the fit checks all read it.'],
  ['Parts from code', 'Code builds the printable solids. Blender smooths them and renders the pictures on this site.'],
  ['Sliced, not guessed', 'Anycubic Slicer Next slices every part. Its grams replaced our guesses: the 4TD bracket went from 236 g to 30 g.'],
  ['Checked by tests', 'Automatic tests compare weights, fits, screws and wiring, and fail when two pages disagree.'],
];

export function mount(root) {
  const loads = DRONES.flatMap((d) => MODULE_VERSIONS.filter((m) => fits(d, m)).map((m) => {
    const s = cgShift(d, m);
    return [`${d.name}, ${m.name.toLowerCase()}`, `${m.massG} g`, `${s.down.toFixed(1)} mm`, `${s.along.toFixed(1)} mm`];
  }));
  const heavy = MODULE_VERSIONS.filter((m) => DRONES.some((d) => fits(d, m))).sort((a, b) => b.massG - a.massG)[0];
  root.innerHTML = `${head('Engineering', 'How much a drone can carry, what that does to its balance, how we will test a drop, and how the design was made.')}
    ${section('The weight budget decides everything', `<div class="two">${DRONES.map(budget).join('')}</div><div class="prose"><p>Every cartridge starts with ${commonG} g of printed shell and latch and ${Math.round(electronicsG)} g of electronics, before the pouch frame and the contents. We made modules lighter with thinner walls, cut-outs and a shallower pouch.</p></div>`)}
    <div class="split tall">${picture('exploded', 'The cartridge pulled apart: rail and catch on top, housing halves, electronics tray and battery, latch, and the pouch frame below', 1050, 1400)}
      <div>${section('What it does to the balance', `<p>A load under a drone pulls its centre of gravity down. If the load sits off centre, it pulls sideways too. The last column is the shift if the cartridge sits 5 mm off centre.</p>${table(['Drone and module', 'Loaded', 'Down', 'Sideways'], loads, 'Centre of gravity shift for each pair that fits')}
      <p class="small muted">Arithmetic, not a measurement. It assumes the drone's own centre of gravity is at half its height, which we have not found published. A real check hangs the drone from two points and marks where the lines cross.</p>`)}</div></div>
    ${section('Where each module balances', `<p>Hold a module at its balance point and it stays level. A deeper, fuller pouch moves that point down, which makes the module swing more.</p>${table(['Module', 'Loaded', 'Below the middle of the shell'], MODULE_VERSIONS.map((m) => [m.name, `${m.massG} g`, `${balancePoint(m).toFixed(0)} mm`]), 'Balance point of each module version')}<p class="small muted">Estimated from slicer weights. It treats the shell and electronics as centred and the contents as sitting in the middle of the pouch. Check it by balancing a printed module on a ruler, front to back and side to side.</p>`)}
    ${section('How we will test a drop', `${dropChart()}<p class="small muted">The line is a fall with no air drag. The heaviest module that flies, ${heavy.massG} g, would land from 5 m with about ${(0.5 * heavy.massG / 1000 * speed(5) ** 2).toFixed(0)} joules. Measured drops will appear as filled dots.</p>${flow(PLAN)}`)}
    ${section('How we built it', flow(BUILT))}
    ${section('What we have not proved', `<div class="prose"><p>No part has been printed, weighed, dropped or flown. The bracket's straps and legs are estimates. The ${P.bracket.t} mm bracket frame and the 1.2 mm housing walls are the biggest strength questions, so they come first.</p></div>`)}`;
}
