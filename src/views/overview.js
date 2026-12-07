import { createViewer, hasWebGL, reducedMotion } from '../engine/stage.js';
import { buildDockScene } from './dockScene.js';
import data from '../data/parts.json';
import prints from '../data/prints.json';
import { buyTotals, gramsByMaterial } from '../data/totals.js';
import { hardwareCost } from '../data/hardware.js';
import { DOCK, CARTRIDGE } from '../data/wiring.js';

const HEADLINE = 'A drone dock that swaps in the right emergency payload, and checks it is ready.';
const n = (x) => x.toLocaleString('en-US');
const budget = () => `$${n(Math.round(buyTotals(data.buy).must + hardwareCost()))}`; // the bench build: must-have lines only

// Two ways in: a reviewer's short tour, and the build team's reference tabs with live facts from the data.
const TOUR = [
  ['#dock', 'Pull the dock apart', 'Drag any part out, run the lift and carousel.'],
  ['#swap', 'Watch the swap', 'Eight steps from landing to a ready cartridge.'],
  ['#practice', 'Try a practice call', 'Approve a drop, then try a forged token and watch it fail.'],
];
function build() {
  const grams = Object.values(gramsByMaterial(prints)).reduce((a, g) => a + g, 0);
  const printed = prints.reduce((a, p) => a + p.qty, 0);
  return [
    ['#parts', budget(), 'Parts', `must-have parts, ${data.buy.filter((b) => b.tier === 'Must-have').length} buy lines, prices checked`],
    ['#print', `${n(grams)} g`, 'Print', `${printed} printed parts in PLA and PETG`],
    ['#wiring', `${DOCK.length + CARTRIDGE.length}`, 'Wiring', 'connections, each with a proposed pin'],
  ];
}

// The three claims carry equal weight (PRODUCT.md), so each gets one column.
const CLAIMS = () => [
  ['Buildable from a parts list', `Every buy line, printed part and wire is listed with a price, a print bed or a pin. The bench build needs about ${budget()} in must-have parts, at prices checked in November 2026 (screw and insert pack prices are estimates).`],
  ['Nothing drops without a person', 'The cartridge latch opens only after a person signs a one-time approval; a forged or reused approval token is refused. Before launch the dock checks the cartridge’s mass, expiry, charge and seating against the drone. The AI only suggests a module, and stays silent when unsure.'],
  ['One cartridge, any drone', 'Each drone model gets one printed adapter plate. The cartridge and the rail it slides on stay the same, so the dock does not care which drone landed. Four modules, plus an optional fifth, fill the carousel\'s five slots.'],
];

const links = (items, mark) => items.map((it, i) => {
  const [href, h, p, fact] = it;
  return `<li><a href="${href}"><b${mark ? ' data-count' : ''}>${mark ? fact : i + 1}</b><span><strong>${h}</strong>${p}</span></a></li>`;
}).join('');

let v;

export function mount(root) {
  root.innerHTML = `
    <div class="hero">
      <div class="hero-text">
        <h1 class="hero-title">${HEADLINE}</h1>
        <p class="hero-note">Bench design: nothing has flown, and costs are estimates. <a href="#why">See the limits</a></p>
        <p class="lead">A police drone lands on the dock, and the dock swaps a self-powered smart cartridge under it: bleed control, overdose response, communications or flotation. The latch opens only after a person signs a one-time approval. One printed adapter plate per drone model; the cartridge stays the same.</p>
        <div class="row" style="margin-top:18px"><a class="btn primary" href="#dock">Pull the dock apart</a></div>
      </div>
      <div class="stage hero-stage" data-stage>
        <p class="hint" aria-hidden="true">Drag to turn the dock</p>
        <div class="nogl" hidden><p><b>3D needs WebGL, which this browser has turned off.</b><br>The <a href="#parts">Parts</a> and <a href="#print">Print</a> tables still work.</p></div>
      </div>
    </div>
    <div class="doors">
      <nav class="door" aria-label="See Aegis in 2 minutes">
        <h2>See it in 2 minutes</h2>
        <ol>${links(TOUR, false)}</ol>
      </nav>
      <nav class="door door-build" aria-label="Build it" data-build>
        <h2>Build it</h2>
        <ul>${links(build().map(([href, fact, h, p]) => [href, h, p, fact]), true)}</ul>
      </nav>
    </div>
    <h2 class="section-title">The design in three claims</h2>
    <div class="cards3">${CLAIMS().map(([h, p]) => `<article class="card feature"><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>`;

  if (!hasWebGL()) { root.querySelector('.nogl').hidden = false; root.querySelector('.hint').hidden = true; return; }
  v = createViewer(root.querySelector('[data-stage]'), { size: 620, target: [-40, 280, 0], floorY: 0, label: 'Assembled Aegis dock with the drone mock and a loaded cartridge, slowly rotating' });
  v.controls.autoRotate = !reducedMotion();
  v.controls.autoRotateSpeed = 0.6;
  v.controls.addEventListener('start', () => { v.controls.autoRotate = false; });
  buildDockScene(v).then((D) => {
    D.apply({ arms: 1, lift: 0, pin: 0, turn: -D.step, used: 0, next: 'adapter' });
    if (reducedMotion()) return;
    let k = 0; // the dock rises into place once
    const stop = v.onFrame((dt) => { k = Math.min(1, k + dt / 1.4); v.content.position.y = -180 * (1 - k) ** 3; if (k === 1) stop(); });
  });
}

export function show() { v?.start(); }
export function hide() { v?.stop(); }
