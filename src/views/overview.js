import data from '../data/parts.json';
import prints from '../data/prints.json';
import { buyTotals, gramsByMaterial } from '../data/totals.js';
import { hardwareCost } from '../data/hardware.js';
import { picture } from '../ui/page.js';
import { DOCK, CARTRIDGE } from '../data/wiring.js';

const HEADLINE = 'A drone dock that swaps in the right emergency payload, and checks it is ready.';
const n = (x) => x.toLocaleString('en-US');
const budget = () => `$${n(Math.round(buyTotals(data.buy).must + hardwareCost()))}`; // the bench build: must-have lines only

// Two ways in: a reviewer's short tour, and the build team's reference tabs with live facts from the data.
const TOUR = [
  ['#dock', 'Pull the dock apart', 'Drag any part out, run the lift and carousel.'],
  ['#modules', 'See what each drone can carry', 'Pick a job and compare two drones and two weights.'],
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

// The order follows the pitch: passport check, signed approval, shared modules (docs/CONRAD-TODO.md).
const CLAIMS = () => [
  ['Checked before it flies', 'The dock reads each module\'s passport and weighs it against the exact drone it is about to fly on. Too heavy, expired, low on charge or not seated means it stays in the dock.'],
  ['Nothing drops without a person', 'The cartridge latch opens only after a person signs a one-time approval; a forged or reused approval is refused. The AI only suggests a module, shows its evidence, and stays silent when unsure.'],
  ['One module set, different drones', 'Each drone model gets one printed bracket, and the rail stays the same. Every module has a light and a standard version, so a smaller drone can still carry something that helps.'],
];

const links = (items, mark) => items.map((it, i) => {
  const [href, h, p, fact] = it;
  return `<li><a href="${href}"><b${mark ? ' data-count' : ''}>${mark ? fact : i + 1}</b><span><strong>${h}</strong>${p}</span></a></li>`;
}).join('');

let v, shown = true;

export function mount(root) {
  root.innerHTML = `
    <div class="hero">
      <div class="hero-text">
        <h1 class="hero-title">${HEADLINE}</h1>
        <p class="hero-note">Bench design: nothing has flown, and costs are estimates. <a href="#why">See the limits</a></p>
        <p class="lead">A police drone lands on the dock, and the dock swaps a self-powered smart cartridge under it: bleed control, overdose response, communications or flotation. The latch opens only after a person signs a one-time approval. The same modules work on drones from different makers, through one printed bracket per model.</p>
        <div class="row" style="margin-top:18px"><a class="btn primary" href="#dock">Pull the dock apart</a></div>
      </div>
      <div class="stage hero-stage" data-stage>
        <p class="hint" aria-hidden="true">Drag to turn the dock</p>
        <div class="nogl" hidden>${picture('dock', 'The Aegis dock with a drone on top and spare cartridges on the carousel below', 1600, 1200)}<p><b>3D needs WebGL, which this browser has turned off.</b><br>The <a href="#parts">Parts</a> and <a href="#print">Print</a> tables still work.</p></div>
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
    <h2 class="section-title">What makes it different</h2>
    <div class="cards3">${CLAIMS().map(([h, p]) => `<article class="card feature"><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
    <div class="split show">${picture('exploded', 'The cartridge pulled apart: rail and catch, housing, electronics, latch and pouch frame', 1050, 1400)}
      <div><h2>Everything the module needs is inside it</h2><p>A battery, a chip, a passport tag and a latch sit in one printed shell. The drone only holds a rail, so it needs no payload port and no wiring.</p>
        <p>The light version uses the same shell with a shallower pouch. That one change is what lets a smaller drone help.</p>
        <div class="row"><a class="btn" href="#cartridge">Open the cartridge</a><a class="btn" href="#modules">Compare the versions</a></div></div></div>
    <div class="split show flip"><a class="app-link" href="#app"><span class="app-shot">${picture('app-fleet', 'The fleet readiness page of the officer app: modules, drones and what is ready', 1280, 800)}</span></a>
      <div><h2>The app suggests. A person decides</h2><p>The officer app reads the call, compares the drones and modules that are ready, and explains its pick. Nothing is released until a named person signs for it.</p>
        <div class="row"><a class="btn" href="#app">See the officer app</a></div></div></div>`;

  // The words show at once; the 3D engine (the biggest file on the site) loads after them.
  Promise.all([import('../engine/stage.js'), import('./dockScene.js')]).then(([stage, dock]) => startHero(root, stage, dock));
}

function startHero(root, { createViewer, hasWebGL, reducedMotion }, { buildDockScene }) {
  if (!hasWebGL()) { root.querySelector('.nogl').hidden = false; root.querySelector('.hint').hidden = true; return; }
  v = createViewer(root.querySelector('[data-stage]'), { size: 620, target: [-40, 280, 0], floorY: 0, label: 'Assembled Aegis dock with the drone mock and a loaded cartridge, slowly rotating' });
  v.controls.autoRotate = !reducedMotion();
  v.controls.autoRotateSpeed = 0.6;
  v.controls.addEventListener('start', () => { v.controls.autoRotate = false; });
  if (shown) v.start(); else v.stop(); // the visitor may have left while this loaded
  buildDockScene(v).then((D) => {
    D.apply({ arms: 1, lift: 0, pin: 0, turn: -D.step, used: 0, next: 'adapter' });
    if (reducedMotion()) return;
    let k = 0; // the dock rises into place once
    const stop = v.onFrame((dt) => { k = Math.min(1, k + dt / 1.4); v.content.position.y = -180 * (1 - k) ** 3; if (k === 1) stop(); });
  });
}

export function show() { shown = true; v?.start(); }
export function hide() { shown = false; v?.stop(); }
