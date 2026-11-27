import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed U bracket over the lift motor; the motor face bolts to its top plate.
export function build(P) {
  const L = layout(P);
  const g = part([L.towerX, L.baseTop, 0]);
  add(g, rbox(70, 5, 56, 2), M.petg, [0, 42.5, 0]);
  for (const x of [-32.5, 32.5]) add(g, rbox(5, 45, 56, 2), M.petg, [x, 22.5, 0]);
  for (const x of [-15.5, 15.5]) for (const z of [-15.5, 15.5]) screw(g, [x, 45, z]);
  for (const x of [-40, 40]) add(g, rbox(14, 4, 56, 1.5), M.petg, [x, 2, 0]);
  for (const x of [-42, 42]) for (const z of [-18, 18]) screw(g, [x, 4, z]);
  return finish(g);
}
