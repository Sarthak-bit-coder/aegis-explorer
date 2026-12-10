// Animated dock: every dock part, with handles for the moving ones (lift, release finger, latch slide, carousel and its index pin,
// and two modules placed one by one). Used by the Swap and Overview pages; the Dock page shares the moves.
import * as THREE from 'three';
import data from '../data/parts.json';
import { P } from '../params.js';
import { layout } from '../parts/_dock.js';
import { M, setFinish } from '../engine/materials.js';
import { buildPart } from '../models/loader.js';
import { buildCartridge, MODULES, loadCartridgeModels } from '../parts/_cartridge.js';

const SKIP = new Set(['cartridge-unit', 'cartridge-spares']);
export const LIFT = ['lift-carriage', 'load-cell', 'load-cell-mount'];
const SPIN = new Set(['carousel-disc', 'slot-cups']);

// The moves the CAD was checked at (cad/aegis/check.py): the finger turns 17 degrees and pushes the slide 5 mm forward; the index pin
// pulls out 5.2 mm along its own line while the disc turns.
const FINGER = 17 * Math.PI / 180, INDEX = [4.2, 0, 3.06];
const child = (part, mat) => { let hit = null; part.traverse((o) => { if (o.isMesh && (o.userData.base || o.material) === mat) hit ||= o; }); return hit; };
/** The two small moves inside a part: the finger on its servo (0 to 1) and the index pin in its post (0 to 1). */
export function smallMoves(releasePart, indexPart) {
  const finger = child(releasePart, M.petgRed), pin = child(indexPart, M.petg), at = pin?.position.clone();
  return { finger: (t) => { if (finger) finger.rotation.x = FINGER * t; }, index: (t) => pin?.position.set(at.x + INDEX[0] * t, at.y, at.z + INDEX[2] * t) };
}
/** How far the index pin is pulled for a carousel turn (rad): out between stops, in at each of them. */
export const indexPull = (turn) => Math.min(1, 8 * Math.abs(Math.sin(turn * P.carousel.slots / 2)));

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
  const slide = objs['latch-slide'], moves = smallMoves(objs['release-pin'], objs['carousel-index']), liftMax = L.seatY - L.restY;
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
    if (mode === 'mount') { c.position.set(0, L.loadedY, 0); c.rotation.y = Math.PI / 2; return; }
    if (mode === 'lift') { c.position.set(0, Math.max(L.slotY, L.restY + s.lift) + L.below, 0); c.rotation.y = Math.PI / 2; return; }
    const sl = L.slot(mode, s.turn); // a carousel slot index
    c.position.set(sl.x, L.slotY + L.below, sl.z);
    c.rotation.y = Math.PI / 2 + sl.rotY;
  }

  /** s: { lift: mm, pin: 0..1 release finger, turn: rad, used: mode, next: mode }. A mode is 'mount', 'lift' or a carousel slot. */
  function apply(s) {
    for (const { o, y } of lift) o.position.y = y + s.lift;
    // Going up, the studs push the slide aside for the last few millimetres, then its spring shuts it under their heads.
    const click = s.next === 'lift' ? Math.max(0, 1 - Math.abs(liftMax - 4 - s.lift) / 4) : 0;
    slide.position.z = P.mount.slide * Math.max(s.pin, click);
    moves.finger(s.pin); moves.index(indexPull(s.turn));
    pivot.rotation.y = -s.turn;
    place(used, s.used, s);
    place(next, s.next, s);
  }

  v.loaded();
  return { apply, L, liftMax, step: (2 * Math.PI) / P.carousel.slots, objs, used, next };
}
