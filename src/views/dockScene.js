// Animated dock: every dock part, with handles for the moving ones (arms, lift, release pin,
// carousel, and two individually placed cartridges). Used by the Swap and Overview pages.
import * as THREE from 'three';
import data from '../data/parts.json';
import { P } from '../params.js';
import { layout } from '../parts/_dock.js';
import { setFinish } from '../engine/materials.js';
import { buildPart } from '../models/loader.js';
import { buildArm, ARM_OPEN } from '../parts/centering-arms.js';
import { buildCartridge, MODULES, loadCartridgeModels } from '../parts/_cartridge.js';
import { PIN_TRAVEL } from '../parts/release-pin.js';

const SKIP = new Set(['centering-arms', 'cartridge-unit', 'cartridge-spares', 'drone-mock', 'adapter-plate']); // the X10-class drone and its bracket stand in for the mock
const LIFT = ['lift-carriage', 'load-cell', 'load-cell-mount'];
const SPIN = new Set(['carousel-disc', 'slot-cups']);

export async function buildDockScene(v) {
  const L = layout(P);
  setFinish(true); // same look as the homepage
  await loadCartridgeModels(P);
  const ids = data.meshes.filter((m) => m.scene === 'dock' && !SKIP.has(m.id) && !['bench', 'optional', 'enclosure'].includes(m.group)).map((m) => m.id).concat('enclosure-panels');
  const objs = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await buildPart(id, P)])));
  const pivot = new THREE.Group();
  pivot.position.set(L.carouselX, 0, 0);
  v.content.add(pivot);
  for (const [id, o] of Object.entries(objs)) { v.content.add(o); if (SPIN.has(id)) pivot.attach(o); }

  const lift = LIFT.map((id) => ({ o: objs[id], y: objs[id].position.y }));
  const pin = objs['release-pin'], pinX = pin.position.x;
  const arms = [-1, 1].map((side) => { const a = buildArm(P, side); v.content.add(a); return { a, side }; });
  const used = buildCartridge(P, MODULES[0], { withPouch: false }); // pouch already delivered
  const next = buildCartridge(P, MODULES[1]);
  for (const i of [2, 3]) {
    const c = buildCartridge(P, MODULES[i]), s = L.slot(i);
    c.position.set(s.x - L.carouselX, L.slotY + L.below, s.z);
    c.rotation.y = Math.PI / 2 + s.rotY;
    pivot.add(c);
  }
  v.content.add(used, next);

  function place(c, mode, s) {
    if (mode === 'adapter') { c.position.set(0, L.loadedY, 0); c.rotation.y = Math.PI / 2; return; }
    if (mode === 'lift') { c.position.set(0, Math.max(L.slotY, L.discTop + s.lift) + L.below, 0); c.rotation.y = Math.PI / 2; return; }
    const sl = L.slot(mode, s.turn); // a carousel slot index
    c.position.set(sl.x, L.slotY + L.below, sl.z);
    c.rotation.y = Math.PI / 2 + sl.rotY;
  }

  /** s: { arms: 0 closed..1 open, lift: mm, pin: 0..1, turn: rad, used: mode, next: mode } */
  function apply(s) {
    for (const { a, side } of arms) a.rotation.y = side * ARM_OPEN * s.arms;
    for (const { o, y } of lift) o.position.y = y + s.lift;
    pin.position.x = pinX + PIN_TRAVEL * s.pin;
    pivot.rotation.y = -s.turn;
    place(used, s.used, s);
    place(next, s.next, s);
  }

  v.loaded();
  return { apply, L, liftMax: L.seatY - L.discTop, step: (2 * Math.PI) / P.carousel.slots, objs, used, next };
}
