import { part, finish } from './_kit.js';
import { standalone } from './_drone.js';
import { addClamps } from './_bracket.js';

// Drone tab, option A: two padded bands with cam buckles hold the plate to the fuselage.
export function build(P) {
  const d = standalone(P);
  const g = part([0, d.plateBottom, 0]);
  addClamps(g, d, d.belly - d.plateBottom);
  return finish(g);
}
