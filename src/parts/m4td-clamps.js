import { part, finish } from './_kit.js';
import { standalone, addStraps } from './_drone.js';

// Drone page: the same two straps on the Matrice 4TD.
export function build(P) {
  const d = standalone(P, P.m4td);
  const g = part([0, d.belly, 0]);
  addStraps(g, d, P.mount.drones.m4td.strapZ, P);
  return finish(g);
}
