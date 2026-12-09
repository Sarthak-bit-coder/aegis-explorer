import * as THREE from 'three';
import { P } from '../params.js';
import { DRONES } from '../data/fleet.js';
import { createViewer, hasWebGL, reducedMotion } from '../engine/stage.js';
import { buildDockScene } from './dockScene.js';
import { icon } from '../ui/icons.js';

const CAPTIONS = [
  'The drone has landed with a used cartridge.',
  'The centering arms close and square the drone over the swap point.',
  'The lift rises and the release pin opens the mount catch.',
  'The used cartridge rides down into an empty carousel slot to charge and be logged.',
  'The carousel turns the next module under the lift.',
  'The dock reads the NFC tag, weighs the module and checks its passport against the X10 profile.',
  'The lift pushes the module up until the catch clicks into the adapter rail.',
  'The arms open; the app shows Ready and which module is aboard.',
];

// Sample passport for the next module (fictional values, same as the Practice run).
const CHECKS = [
  ['Mass 152 g', `under the X10's ${DRONES[0].cartridgeMaxG} g limit after the bracket`],
  ['Passport expires 2027-09', 'not expired'],
  ['Charge 90%', 'at least 50%'],
  ['Pouch seated', 'seat switch closed'],
];

const DUR = 1700;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let v, D, steps, i = 0, cur, from, to, t0 = 0, timer = null, el;

function stepStates(D) {
  const up = D.liftMax, turn = -D.step, read = 148;
  return [
    { arms: 1, lift: 0, pin: 0, turn: 0, used: 'adapter', next: 1, cam: 'overview' },
    { arms: 0, lift: 0, pin: 0, turn: 0, used: 'adapter', next: 1, cam: 'deck' },
    { arms: 0, lift: up, pin: 1, turn: 0, used: 'adapter', next: 1, cam: 'catch' },
    { arms: 0, lift: 0, pin: 0, turn: 0, used: 'lift', next: 1, cam: 'carousel' },
    { arms: 0, lift: 0, pin: 0, turn, used: 0, next: 1, cam: 'top' },
    { arms: 0, lift: read, pin: 0, turn, used: 0, next: 'lift', cam: 'reader', check: true },
    { arms: 0, lift: up, pin: 0, turn, used: 0, next: 'lift', cam: 'adapter' },
    { arms: 1, lift: 0, pin: 0, turn, used: 0, next: 'adapter', cam: 'overview', ready: true },
  ];
}

const SHOTS = {
  deck: [[420, 720, 560], [0, 470, 0]],
  catch: [[-430, 560, 430], [-40, 470, 40]],
  carousel: [[320, 520, 620], [-60, 220, 0]],
  top: [[-130, 820, 330], [-130, 140, 0]],
  reader: [[320, 340, 620], [-30, 300, 0]],
  adapter: [[-380, 560, 440], [0, 460, 0]],
};

function camera(name) {
  if (name === 'overview' || !SHOTS[name]) return v.preset('3D');
  const [p, t] = SHOTS[name];
  v.glide(new THREE.Vector3(...p), new THREE.Vector3(...t));
}

function render() {
  const s = steps[i];
  el.querySelector('[data-cap]').textContent = `${i + 1}. ${CAPTIONS[i]}`;
  el.querySelector('[data-count]').textContent = `Step ${i + 1} of ${steps.length}`;
  el.querySelector('[data-prev]').disabled = i === 0;
  el.querySelector('[data-next]').disabled = i === steps.length - 1;
  el.querySelectorAll('[data-step]').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.step === i)));
  const card = el.querySelector('[data-card]');
  card.hidden = !(s.check || s.ready);
  card.innerHTML = s.ready
    ? `<h3><span class="pill ok">Ready</span> NAL-02 aboard</h3><p class="small muted" style="margin:0">Overdose response module, seated and latched. Release still needs a signed one-time approval.</p>`
    : `<h3>Readiness check · NAL-02 <span class="pill ok">Pass</span></h3><ul class="checks">${CHECKS.map(([a, b]) => `<li><span class="pill ok">Pass</span> <span><b>${a}</b> <span class="muted">${b}</span></span></li>`).join('')}</ul>
       <p class="small muted" style="margin:6px 0 0">Sample values. An expired or underweight module would be blocked and the next one tried.</p>`;
}

function go(n, animate = true) {
  i = Math.max(0, Math.min(steps.length - 1, n));
  from = { ...cur };
  to = steps[i];
  t0 = performance.now();
  if (!animate || reducedMotion()) { cur = { ...to }; D?.apply(cur); t0 = 0; }
  if (D) camera(to.cam);
  render();
}

function play(on) {
  clearTimeout(timer);
  timer = null;
  const btn = el.querySelector('[data-play]');
  btn.textContent = on ? 'Pause' : 'Play';
  btn.setAttribute('aria-pressed', String(on));
  if (!on) return;
  if (i === steps.length - 1) go(0, false);
  const tick = () => {
    if (i >= steps.length - 1) return play(false);
    go(i + 1);
    timer = setTimeout(tick, DUR + 1400);
  };
  timer = setTimeout(tick, 600);
}

export function mount(root) {
  el = root;
  root.innerHTML = `
    <div class="view-head"><h1>Swap</h1><p class="lead">How the dock trades a used cartridge for a ready one in eight steps. The camera follows the action; drag to look around at any time.</p></div>
    <div class="explorer">
      <div class="stage-col">
        <div class="stage" data-stage>
          <div class="check-card card" data-card aria-live="polite" hidden></div>
          <div class="nogl" hidden><p><b>3D needs WebGL, which this browser has turned off.</b><br>The steps below still describe the swap.</p></div>
        </div>
        <div class="toolbar">
          <button type="button" data-prev aria-label="Previous step">${icon('chevron-left')}Previous</button>
          <button type="button" class="primary" data-play aria-pressed="false">Play</button>
          <button type="button" data-next aria-label="Next step">Next${icon('chevron-right')}</button>
          <button type="button" data-reset>Reset</button>
          <span class="muted small" data-count></span>
        </div>
        <p class="caption" data-cap aria-live="polite"></p>
      </div>
      <aside class="side">
        <ol class="steps">${CAPTIONS.map((c, n) => `<li><button type="button" data-step="${n}" aria-current="false"><b>${n + 1}</b><span>${c}</span></button></li>`).join('')}</ol>
        <p class="small muted">Bench animation of the planned sequence. Nothing here has been built or flown yet.</p>
      </aside>
    </div>`;
  root.querySelector('[data-prev]').addEventListener('click', () => { play(false); go(i - 1, false); });
  root.querySelector('[data-next]').addEventListener('click', () => { play(false); go(i + 1); });
  root.querySelector('[data-reset]').addEventListener('click', () => { play(false); go(0, false); });
  root.querySelector('[data-play]').addEventListener('click', (e) => play(e.currentTarget.getAttribute('aria-pressed') !== 'true'));
  root.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => { play(false); go(+b.dataset.step, false); }));

  steps = stepStates({ liftMax: 246, step: (2 * Math.PI) / P.carousel.slots });
  cur = { ...steps[0] };
  render();
  if (!hasWebGL()) { root.querySelector('.nogl').hidden = false; return; }

  v = createViewer(root.querySelector('[data-stage]'), { size: 620, target: [-40, 260, 0], floorY: 0, label: 'Animated dock showing the eight-step cartridge swap' });
  buildDockScene(v).then((d) => {
    D = d;
    steps = stepStates(D);
    cur = { ...steps[i] };
    D.apply(cur);
    v.onFrame(() => {
      if (!t0) return;
      const k = ease(Math.min(1, (performance.now() - t0) / DUR));
      const s = { ...to };
      for (const key of ['arms', 'lift', 'pin', 'turn']) s[key] = from[key] + (to[key] - from[key]) * k;
      cur = s;
      D.apply(s);
      if (k >= 1) t0 = 0;
    });
  });
}

export function show() { v?.start(); }
export function hide() { v?.stop(); play(false); }
