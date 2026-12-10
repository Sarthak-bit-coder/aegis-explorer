import { part, finish } from './_kit.js';
import { standalone, addStraps } from './_drone.js';

// Drone page: the two straps that hold the X10 saddle.
export function build(P) {
  const d = standalone(P);
  const g = part([0, d.belly, 0]);
  addStraps(g, d, P.mount.drones.x10.strapZ, P);
  return finish(g);
}
