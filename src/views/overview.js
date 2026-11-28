import { P } from '../params.js';
import { createViewer, hasWebGL, reducedMotion } from '../engine/stage.js';
import { buildDockScene } from './dockScene.js';
import data from '../data/parts.json';
import { buyTotals } from '../data/totals.js';
import { MODULES } from '../parts/_cartridge.js';

const HEADLINE = 'A drone dock that swaps in the right emergency payload, and proves it is ready.';
const words = (t) => t.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');

function stats() {
  return [
    [MODULES.length, '', '', 'Payload modules: bleed control, overdose, comms, flotation'],
    [P.carousel.slots, '', '', 'Ready cartridges the dock holds'],
    [data.meshes.length, '', '', 'Parts modelled in 3D, every one explorable'],
    [buyTotals(data.buy).all, '$', '', 'Bench parts budget (estimate)'],
  ];
}

/** Count each stat up from zero the first time the strip scrolls into view. */
function countUp(el) {
  const run = () => el.querySelectorAll('[data-to]').forEach((b) => {
    const to = +b.dataset.to, t0 = performance.now();
    const fmt = (n) => `${b.dataset.pre}${Math.round(n).toLocaleString('en-US')}${b.dataset.post}`;
    if (reducedMotion()) { b.textContent = fmt(to); return; }
    const step = (t) => { const k = Math.min(1, (t - t0) / 1200); b.textContent = fmt(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); run(); } }, { threshold: 0.4 }).observe(el);
}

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
        <h1 class="hero-title" aria-label="${HEADLINE}"><span aria-hidden="true">${words(HEADLINE)}</span></h1>
        <p class="lead">A police drone lands on the dock, and the dock swaps a self-powered smart cartridge under it: bleed control, overdose response, communications or flotation. The latch opens only after a signed one-time approval. One printed adapter plate per drone model; the cartridge stays the same.</p>
        <div class="row" style="margin-top:18px">
          <a class="btn primary" href="#dock">Explore the dock</a>
          <a class="btn" href="#practice">Try a practice call</a>
        </div>
      </div>
      <div class="stage hero-stage" data-stage>
        <div class="nogl" hidden><p><b>3D needs WebGL, which this browser has turned off.</b><br>The <a href="#parts">Parts</a> and <a href="#print">Print</a> tables still work.</p></div>
      </div>
    </div>
    <nav class="path" aria-label="See Aegis in 2 minutes">
      <h2>See it in 2 minutes</h2>
      <ol>
        <li><a href="#dock"><b>1</b><span><strong>Pull the dock apart</strong>Drag any part out, run the lift and carousel.</span></a></li>
        <li><a href="#swap"><b>2</b><span><strong>Watch the swap</strong>Eight steps from landing to a ready cartridge.</span></a></li>
        <li><a href="#practice"><b>3</b><span><strong>Try a practice call</strong>Approve a drop, then try a forged token and watch it fail.</span></a></li>
      </ol>
    </nav>
    <div class="statbar" data-stats>${stats().map(([to, pre, post, l]) => `<div><b data-to="${to}" data-pre="${pre}" data-post="${post}">${pre}${to.toLocaleString('en-US')}${post}</b><span>${l}</span></div>`).join('')}</div>
    <h2 class="section-title">What makes it different</h2>
    <div class="cards3">${CARDS.map(([h, p]) => `<article class="card feature"><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
    <p class="small muted" style="margin-top:16px">Bench prototype: nothing has flown or been flight tested. Skydio figures are unverified and part prices are estimates. See <a href="#why">Why Aegis</a> for the limits.</p>`;

  countUp(root.querySelector('[data-stats]'));
  if (!hasWebGL()) { root.querySelector('.nogl').hidden = false; return; }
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
