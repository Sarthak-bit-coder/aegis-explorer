import { P } from '../params.js';
import { createViewer, hasWebGL, reducedMotion } from '../engine/stage.js';
import { buildDockScene } from './dockScene.js';

let v;

const CARDS = [
  ['Fits the drones agencies already fly', 'Each drone model gets one cheap printed adapter plate. The cartridge and its rail stay the same, so the dock does not care which drone landed.'],
  ['Each cartridge proves it is ready', 'Every cartridge carries its own battery, chip and passport. Before launch the dock checks mass, expiry, charge and seating against the drone\'s profile.'],
  ['The latch is hardware-locked', 'The latch opens only after a signed one-time approval from a person. The AI only recommends, and it abstains when it is unsure.'],
];

export function mount(root) {
  root.innerHTML = `
    <div class="hero">
      <div class="hero-text">
        <p class="eyebrow">Conrad Challenge entry · Aerospace &amp; Aviation · bench design</p>
        <h1>A drone dock that swaps in the right emergency payload, and proves it is ready.</h1>
        <p class="lead">Aegis is a drone-as-first-responder dock. A police drone lands, and the dock swaps a small self-powered smart cartridge under it: bleed control, overdose response, communications or flotation. The cartridge's latch opens only after a signed one-time approval. Each drone model gets a cheap printed adapter plate; the cartridge and rail stay the same. The first target is a Skydio X10 placeholder (${P.drone.attachLimitG} g attachment limit, unverified).</p>
        <div class="row" style="margin-top:18px">
          <a class="btn primary" href="#dock">Explore the dock</a>
          <a class="btn" href="#cartridge">Look inside a cartridge</a>
          <a class="btn" href="#swap">Watch the swap</a>
          <a class="btn" href="#practice">Try a practice call</a>
        </div>
      </div>
      <div class="stage hero-stage" data-stage>
        <div class="nogl" hidden><p><b>3D needs WebGL, which this browser has turned off.</b><br>The <a href="#parts">Parts</a> and <a href="#print">Print</a> tables still work.</p></div>
      </div>
    </div>
    <h2 class="section-title">What makes it different</h2>
    <div class="cards3">${CARDS.map(([h, p], i) => `<article class="card feature"><span class="num-badge">${i + 1}</span><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
    <p class="small muted" style="margin-top:16px">Bench prototype: nothing has flown or been flight tested. Skydio figures are unverified and part prices are estimates. See <a href="#why">Why Aegis</a> for the limits.</p>`;

  if (!hasWebGL()) { root.querySelector('.nogl').hidden = false; return; }
  v = createViewer(root.querySelector('[data-stage]'), { size: 620, target: [-40, 280, 0], floorY: 0, label: 'Assembled Aegis dock with the drone mock and a loaded cartridge, slowly rotating' });
  v.controls.autoRotate = !reducedMotion();
  v.controls.autoRotateSpeed = 0.6;
  v.controls.addEventListener('start', () => { v.controls.autoRotate = false; });
  buildDockScene(v).then((D) => D.apply({ arms: 1, lift: 0, pin: 0, turn: -D.step, used: 0, next: 'adapter' }));
}

export function show() { v?.start(); }
export function hide() { v?.stop(); }
