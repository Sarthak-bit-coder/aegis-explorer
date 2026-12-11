import { part, finish } from './_kit.js';
import { addStraps } from './_drone.js';
import { x10 } from './_x10.js';

// Dock page: the two straps round the X10-class drone.
export function build(P) {
  const d = x10(P);
  const g = part([0, d.belly, 0]);
  addStraps(g, d, P.mount.drones.x10.strapZ, P);
  return finish(g);
}
