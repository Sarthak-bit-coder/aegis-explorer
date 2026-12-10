import { P } from '../params.js';
import { layout } from '../parts/_dock.js';
import { ARM_OPEN } from '../parts/centering-arms.js';
import { PIN_TRAVEL } from '../parts/release-pin.js';
import { reducedMotion } from '../engine/stage.js';
import { setFinish } from '../engine/materials.js';
import { icon } from '../ui/icons.js';
import { createExplorer } from './explorer.js';

let ex;

const LABELS = new Set(['deck', 'funnel', 'centering-arms', 'lift-carriage', 'lead-screw', 'carousel-disc', 'slot-cups', 'release-pin',
  'nfc-reader', 'load-cell', 'controller', 'psu', 'drone-mock', 'adapter-plate', 'cartridge-unit', 'cartridge-spares',
  'bench-filament', 'bench-m3-kit', 'bench-scale', 'opt-display', 'opt-mgn12', 'x10-approx', 'x10-bracket']);

const BUILD = ['base', 'corner-brackets', 'deck-posts', 'carousel-motor-bracket', 'carousel-motor', 'turntable-bearing', 'carousel-disc', 'slot-cups',
  'lift-motor-bracket', 'lift-motor', 'rod-holders', 'smooth-rods', 'lead-screw', 'limit-switches', 'lift-carriage', 'load-cell-mount', 'load-cell',
  'controller-tray', 'controller', 'driver-boards', 'buck', 'psu', 'deck', 'funnel', 'nfc-mount', 'nfc-reader', 'release-pin-holder', 'release-pin',
  'arm-servos', 'centering-arms', 'wiring', 'cable-clips', 'cartridge-spares', 'drone-mock', 'adapter-plate', 'cartridge-unit',
  'enclosure-panels', 'door-hinges', 'front-door', 'door-fittings'];
const DOOR = ['front-door', 'door-fittings'];

const SPIN = ['carousel-disc', 'slot-cups', 'cartridge-spares', 'fifth-module'];
const LIFT = ['lift-carriage', 'load-cell', 'load-cell-mount'];

/** Mechanism controls: values ease toward targets every frame. */
function mechanisms(ia, el, v) {
  const L = layout(P), maxLift = L.seatY - L.discTop, step = (2 * Math.PI) / P.carousel.slots;
  const cur = { arms: 0, lift: 0, turn: 0, pin: 0, door: 0 }, goal = { ...cur };
  el.innerHTML = `<div class="card mech"><h2>Operate the dock</h2>
    <div class="mech-rows">
      <div class="mech-row"><label for="m-arms">Centering arms</label><div class="ctl"><span class="small muted">Closed</span><input id="m-arms" type="range" min="0" max="100" value="0" data-m="arms" aria-label="Arms: closed to open"><span class="small muted">Open</span></div><span></span></div>
      <div class="mech-row"><label for="m-lift">Lift height</label><div class="ctl"><input id="m-lift" type="range" min="0" max="${Math.round(maxLift)}" value="0" data-m="lift" aria-label="Lift height in millimetres"></div><output data-lift-out>0 mm</output></div>
      <div class="mech-row"><span>Carousel</span><div class="ctl"><button type="button" data-turn="-1" aria-label="Turn carousel back one slot">${icon('chevron-left')}Slot</button><button type="button" data-turn="1" aria-label="Turn carousel forward one slot">Slot${icon('chevron-right')}</button></div><output data-slot-out>Slot 0 under lift</output></div>
      <div class="mech-row"><span>Front door</span><div class="ctl"><button type="button" data-door aria-pressed="false">Open door</button></div><output data-door-out>Door closed</output></div>
      <div class="mech-row"><span>Release pin</span><div class="ctl"><button type="button" data-pin>Press the catch</button></div><span></span></div>
    </div>
    <p class="small muted" style="margin:8px 0 0">Moves the parts in place. The full sequence with cartridges is on the <a href="#swap">Swap</a> page.</p></div>`;
  const slotOut = el.querySelector('[data-slot-out]');
  let slot = 0, pinTimer = null;
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.m;
    if (k === 'arms') goal.arms = e.target.value / 100;
    if (k === 'lift') { goal.lift = +e.target.value; el.querySelector('[data-lift-out]').textContent = `${e.target.value} mm`; }
  });
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-turn]');
    if (t) {
      slot = (slot + +t.dataset.turn + P.carousel.slots) % P.carousel.slots;
      goal.turn = slot * step; // always 0 to 288° from home: it reverses rather than winding the charge loop
      slotOut.textContent = `Slot ${slot} under lift`;
    }
    const door = e.target.closest('[data-door]');
    if (door) {
      goal.door = goal.door ? 0 : 1;
      door.setAttribute('aria-pressed', String(!!goal.door)); door.textContent = goal.door ? 'Close door' : 'Open door';
      el.querySelector('[data-door-out]').textContent = goal.door ? 'Door open' : 'Door closed';
    }
    if (e.target.closest('[data-pin]')) {
      goal.pin = 1;
      clearTimeout(pinTimer);
      pinTimer = setTimeout(() => (goal.pin = 0), 900);
    }
  });
  const arms = ia.parts.get('centering-arms').object.children;
  v.onFrame((dt) => {
    const k = reducedMotion() ? 1 : 1 - Math.pow(0.002, dt);
    for (const key in cur) cur[key] += (goal[key] - cur[key]) * k;
    arms.forEach((a, i) => (a.rotation.y = (i === 0 ? -1 : 1) * ARM_OPEN * cur.arms));
    for (const id of LIFT) ia.parts.get(id).offset.y = cur.lift;
    for (const id of SPIN) if (ia.parts.has(id)) ia.parts.get(id).object.rotation.y = cur.turn;
    ia.parts.get('release-pin').offset.x = PIN_TRAVEL * cur.pin;
    for (const id of DOOR) if (ia.parts.has(id)) ia.parts.get(id).object.rotation.y = -P.enclosure.openMax * cur.door; // swings outward (+z) about the hinge axis
  });
  return () => {
    Object.assign(goal, { arms: 0, lift: 0, pin: 0, turn: 0, door: 0 });
    const db = el.querySelector('[data-door]'); db.setAttribute('aria-pressed', 'false'); db.textContent = 'Open door'; el.querySelector('[data-door-out]').textContent = 'Door closed';
    slot = 0; slotOut.textContent = 'Slot 0 under lift';
    el.querySelectorAll('input[type=range]').forEach((i) => (i.value = 0));
    el.querySelector('[data-lift-out]').textContent = '0 mm';
  };
}

/** Show the X10-class drone and its clamp bracket in place of the bench mock and adapter plate. */
function swapDrone(root, ia, on, pick = true) {
  ia.setGroupVisible('x10', on);
  for (const g of ['drone', 'adapter']) {
    ia.setGroupVisible(g, !on);
    root.querySelector(`[data-g="${g}"]`).setAttribute('aria-pressed', String(!on));
  }
  if (on && pick) ia.select('x10-bracket');
}

let display = true;
function finish(ia, on) { display = on; setFinish(on); ia.repaint(); }

export function mount(root, arg) {
  const L = layout(P), h = P.deck.w / 2;
  let resetMech = () => {};
  ex = createExplorer(root, {
    scene: 'dock',
    title: 'Dock',
    lead: 'The full bench dock with an X10-class drone (approximate shape, published size) and its clamp bracket landed, next to the workbench of tools and spares. Drag any part out, run the lift and carousel, or build it in assembly order. Shown in our display finish; the bench build uses plywood, and one button switches to it. Dimensions are placeholders until CAD.',
    intro: 'Select a part to see what it does, where it goes and what it costs. Optional parts start hidden; open Show or hide part groups below to show them.',
    viewer: { size: 700, target: [80, 240, 0], floorY: 0 },
    groups: [['frame', 'Frame'], ['carousel', 'Carousel'], ['lift', 'Lift'], ['arms', 'Arms'], ['sensors', 'Sensors'], ['electronics', 'Electronics'],
      ['drone', 'Drone mock'], ['adapter', 'Adapter'], ['cartridges', 'Cartridges'], ['bench', 'Workbench'], ['enclosure', 'Enclosure'], ['optional', 'Optional'], ['x10', 'X10 drone']],
    hiddenGroups: ['optional', 'x10', 'bench'], // the workbench stays one click away so the dock leads
    noChip: ['x10'],
    extra: [{ label: 'X10 drone + bracket', on: (on, ia) => swapDrone(root, ia, on) }, { label: 'Plywood bench build', on: (on, ia) => finish(ia, !on) }],
    labelIds: LABELS,
    build: BUILD,
    dims: [
      [[P.base.offsetX - P.base.w / 2, 0, P.base.d / 2 + 40], [P.base.offsetX + P.base.w / 2, 0, P.base.d / 2 + 40], `Base ${P.base.w} mm`, [0, 0, 1]],
      [[h + 40, L.baseTop, h], [h + 40, L.deckBottom, h], `Deck ${P.deck.heightAboveBase} mm above base`, [1, 0, 0]],
      [[-h, L.deckTop + 70, h + 30], [h, L.deckTop + 70, h + 30], `Deck ${P.deck.w} mm`, [0, 1, 0]],
      [[L.towerX + 60, L.slotY, 0], [L.towerX + 60, L.seatY, 0], `Lift travel ${P.lift.travel} mm`, [1, 0, 0]],
      [[L.carouselX - P.carousel.dia / 2, L.discTop + 4, -h - 30], [L.carouselX + P.carousel.dia / 2, L.discTop + 4, -h - 30], `Carousel ⌀${P.carousel.dia} mm`, [0, 0, 1]],
    ],
    ready: (ia, el, v) => {
      resetMech = mechanisms(ia, el, v);
      root.querySelector('[data-x="0"]').setAttribute('aria-pressed', 'true'); // X10 + bracket shown by default
      swapDrone(root, ia, true, false);
      finish(ia, true);
    },
    onReset: (ia) => { resetMech(); finish(ia, true); root.querySelector('[data-x="1"]').setAttribute('aria-pressed', 'false'); root.querySelector('[data-x="0"]').setAttribute('aria-pressed', 'true'); swapDrone(root, ia, true, false); },
  });
  ex.ready.then(() => arg && ex.select(arg));
}

export function show(arg) {
  setFinish(display); // the Swap and Overview pages always use the display finish
  ex?.viewer?.start();
  if (arg) ex?.ready.then(() => ex.select(arg));
}
export function hide() { ex?.viewer?.stop(); }
