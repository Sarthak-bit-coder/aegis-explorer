import { part, add, rbox, cyl, THREE, finish, M } from './_kit.js';
import { POUCH_CENTRE } from './_payload.js';

// Weighted printed flotation dummy: an orange shell with a grab line and a ballast slug.
export function build(P) {
  const g = part(POUCH_CENTRE(P));
  add(g, rbox(94, 24, 54, 10, 4), M.orange);
  add(g, new THREE.TorusGeometry(20, 1.4, 8, 32), M.white, [0, 12.5, 0], [Math.PI / 2, 0, 0]); // grab line
  add(g, cyl(8, 6, 20), M.steel, [30, 10, 0]);                                                   // ballast plug
  return finish(g);
}
