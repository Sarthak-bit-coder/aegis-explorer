import { P } from '../params.js';
import { layout } from '../parts/_dock.js';
import { reducedMotion } from '../engine/stage.js';
import { setFinish } from '../engine/materials.js';
import { icon } from '../ui/icons.js';
import { createExplorer } from './explorer.js';
import { LIFT, smallMoves, indexPull } from './dockScene.js';

let ex;

const LABELS = new Set(['deck', 'funnel', 'lift-carriage', 'lift-motor', 'carousel-disc', 'slot-cups', 'carousel-index', 'release-pin', 'nfc-reader', 'load-cell', 'controller', 'psu',
  'adapter-plate', 'latch-slide', 'drone-saddle', 'cartridge-unit', 'cartridge-spares', 'bench-filament', 'bench-m3-kit', 'bench-scale', 'opt-display', 'x10-approx']);

// The order in cad/BUILD-GUIDE.md.
const BUILD = ['base', 'corner-brackets', 'deck-posts', 'lift-motor-bracket', 'lift-motor', 'rod-holders', 'smooth-rods', 'limit-switches', 'lift-carriage', 'load-cell', 'load-cell-mount',
  'deck', 'nfc-mount', 'nfc-reader', 'carousel-motor-bracket', 'turntable-bearing', 'carousel-index', 'carousel-motor', 'carousel-disc', 'slot-cups',
  'controller-tray', 'power-jack', 'buck', 'controller', 'driver-boards', 'cable-clips', 'wiring', 'psu', 'funnel', 'release-pin-holder', 'release-pin', 'enclosure-panels', 'front-door',
  'cartridge-spares', 'cartridge-unit', 'latch-slide', 'adapter-plate', 'drone-saddle'];

const SPIN = ['carousel-disc', 'slot-cups', 'cartridge-spares', 'fifth-module'];

/** Mechanism controls: values ease toward targets every frame. */
function mechanisms(ia, el, v) {
  const L = layout(P), maxLift = L.seatY - L.restY, step = (2 * Math.PI) / P.carousel.slots;
  const cur = { lift: 0, turn: 0, pin: 0, door: 0 }, goal = { ...cur };
  el.innerHTML = `<div class="card mech"><h2>Operate the dock</h2>
    <div class="mech-rows">
      <div class="mech-row"><label for="m-lift">Lift height</label><div class="ctl"><input id="m-lift" type="range" min="0" max="${Math.round(maxLift)}" value="0" data-m="lift" aria-label="Lift height in millimetres"></div><output data-lift-out>0 mm</output></div>
      <div class="mech-row"><span>Carousel</span><div class="ctl"><button type="button" data-turn="-1" aria-label="Turn carousel back one slot">${icon('chevron-left')}Slot</button><button type="button" data-turn="1" aria-label="Turn carousel forward one slot">Slot${icon('chevron-right')}</button></div><output data-slot-out>Slot 0 under lift</output></div>
      <div class="mech-row"><span>Front window</span><div class="ctl"><button type="button" data-door aria-pressed="false">Lift out</button></div><output data-door-out>In place</output></div>
      <div class="mech-row"><span>Release finger</span><div class="ctl"><button type="button" data-pin>Push the latch slide</button></div><span></span></div>
    </div>
    <p class="small muted" style="margin:8px 0 0">Moves the parts in place. The full sequence with modules is on the <a href="#swap">Swap</a> page.</p></div>`;
  const slotOut = el.querySelector('[data-slot-out]');
  let slot = 0, pinTimer = null;
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.m;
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
      door.setAttribute('aria-pressed', String(!!goal.door)); door.textContent = goal.door ? 'Put back' : 'Lift out';
      el.querySelector('[data-door-out]').textContent = goal.door ? 'Out' : 'In place';
    }
    if (e.target.closest('[data-pin]')) {
      goal.pin = 1;
      clearTimeout(pinTimer);
      pinTimer = setTimeout(() => (goal.pin = 0), 900);
    }
  });
  const moves = smallMoves(ia.parts.get('release-pin').object, ia.parts.get('carousel-index').object);
  v.onFrame((dt) => {
    const k = reducedMotion() ? 1 : 1 - Math.pow(0.002, dt);
    for (const key in cur) cur[key] += (goal[key] - cur[key]) * k;
    for (const id of LIFT) ia.parts.get(id).offset.y = cur.lift;
    for (const id of SPIN) if (ia.parts.has(id)) ia.parts.get(id).object.rotation.y = cur.turn;
    ia.parts.get('latch-slide').offset.z = P.mount.slide * cur.pin;
    moves.finger(cur.pin); moves.index(indexPull(cur.turn));
    ia.parts.get('front-door').offset.set(0, 12 * cur.door, 170 * cur.door); // it has no hinge: turn two buttons and it lifts out
  });
  return () => {
    Object.assign(goal, { lift: 0, pin: 0, turn: 0, door: 0 });
    const db = el.querySelector('[data-door]'); db.setAttribute('aria-pressed', 'false'); db.textContent = 'Lift out'; el.querySelector('[data-door-out]').textContent = 'In place';
    slot = 0; slotOut.textContent = 'Slot 0 under lift';
    el.querySelectorAll('input[type=range]').forEach((i) => (i.value = 0));
    el.querySelector('[data-lift-out]').textContent = '0 mm';
  };
}

let display = true;
function finish(ia, on) { display = on; setFinish(on); ia.repaint(); }

export function mount(root, arg) {
  const L = layout(P), h = P.deck.w / 2;
  let resetMech = () => {};
  ex = createExplorer(root, {
    scene: 'dock',
    title: 'Dock',
    lead: 'The full bench dock from our CAD, with an X10-class drone (approximate shape, published size) standing in the landing guides on its Aegis mount. Pull any part out, run the lift and the carousel, or build it in assembly order. Shown in our display finish; the bench build uses plywood, and one button switches to it. Nothing has been printed or measured yet.',
    intro: 'Select a part to see what it does, where it goes and what it costs. Optional parts start hidden; open Show or hide part groups below to show them.',
    viewer: { size: 700, target: [80, 240, 0], floorY: 0 },
    groups: [['frame', 'Frame'], ['carousel', 'Carousel'], ['lift', 'Lift'], ['sensors', 'Sensors'], ['electronics', 'Electronics'], ['x10', 'Drone'], ['adapter', 'Drone mount'],
      ['cartridges', 'Modules'], ['bench', 'Workbench'], ['enclosure', 'Enclosure'], ['optional', 'Optional']],
    hiddenGroups: ['optional', 'bench'], // the workbench stays one click away so the dock leads
    extra: [{ label: 'Plywood bench build', on: (on, ia) => finish(ia, !on) }],
    labelIds: LABELS,
    build: BUILD,
    dims: [
      [[P.base.offsetX - P.base.w / 2, 0, P.base.d / 2 + 40], [P.base.offsetX + P.base.w / 2, 0, P.base.d / 2 + 40], `Base ${P.base.w} mm`, [0, 0, 1]],
      [[h + 40, L.baseTop, h], [h + 40, L.deckBottom, h], `Deck ${P.deck.heightAboveBase} mm above base`, [1, 0, 0]],
      [[-h, L.deckTop + 70, h + 30], [h, L.deckTop + 70, h + 30], `Deck ${P.deck.w} mm`, [0, 1, 0]],
      [[L.towerX + 60, L.restY, 0], [L.towerX + 60, L.seatY, 0], `Lift travel ${P.lift.travel} mm`, [1, 0, 0]],
      [[L.carouselX - P.carousel.dia / 2, L.discTop + 4, -h - 30], [L.carouselX + P.carousel.dia / 2, L.discTop + 4, -h - 30], `Carousel ⌀${P.carousel.dia} mm`, [0, 0, 1]],
    ],
    ready: (ia, el, v) => {
      resetMech = mechanisms(ia, el, v);
      finish(ia, true);
    },
    onReset: (ia) => { resetMech(); finish(ia, true); root.querySelector('[data-x="0"]').setAttribute('aria-pressed', 'false'); },
  });
  ex.ready.then(() => arg && ex.select(arg));
}

export function show(arg) {
  setFinish(display); // the Swap and Overview pages always use the display finish
  ex?.viewer?.start();
  if (arg) ex?.ready.then(() => ex.select(arg));
}
export function hide() { ex?.viewer?.stop(); }
