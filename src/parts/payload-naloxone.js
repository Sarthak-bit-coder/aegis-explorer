import { THREE, part, add, cyl, rbox, finish, M } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';
import { POUCH_CENTRE } from './_payload.js';

// Printed dummy nasal spray lying in a foam insert. Training item: no medicine.
export function build(P) {
  const g = part(POUCH_CENTRE(P));
  add(g, rbox(90, 10, 50, 3), M.plaGray, [0, -8, 0]);                         // foam insert
  add(g, cyl(11, 44, 24), M.white, [-6, 4, 0], [0, 0, Math.PI / 2]);          // body
  add(g, cyl(4, 16, 16, 2.5), M.white, [24, 4, 0], [0, 0, -Math.PI / 2]);     // nozzle
  add(g, rbox(6, 26, 30, 2), M.white, [14, 4, 0]);                            // finger flange
  add(g, new THREE.PlaneGeometry(30, 12), labelMaterial(['DUMMY · TRAINING'], { w: 512, h: 160 }), [-6, 15.2, 0], [-Math.PI / 2, 0, 0]);
  return finish(g);
}
