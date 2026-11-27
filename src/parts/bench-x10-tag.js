import { THREE, part, add, rbox, finish, M } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';
import { SPOT } from './_bench.js';

// A standing card marking the real X10 fit check (optional agency loan, after CAD).
export function build() {
  const g = part([SPOT.tag[0], 0, SPOT.tag[1]]);
  add(g, rbox(90, 4, 30, 2), M.plaGray, [0, 2, 0]);
  add(g, new THREE.PlaneGeometry(110, 55), labelMaterial(['Real X10 fit check', 'Agency loan · after CAD'], { w: 512, h: 256 }), [0, 34, 3], [-0.25, 0, 0]);
  add(g, rbox(112, 57, 2, 1), M.white, [0, 34, 1.5], [-0.25, 0, 0]);
  return finish(g);
}
