import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed cradle under the load cell; it ties the cell to the carriage arm.
export function build(P) {
  const L = layout(P);
  const g = part([0, L.discTop - 24, 0]);
  add(g, rbox(30, 4, 90, 1.5), M.pla, [0, -2, 0]);
  add(g, rbox(16, 3.3, 16, 0.6), M.pla, [0, 1.65, -30]);
  add(g, rbox(40, 9, 30, 2), M.pla, [30, 4.5, 0]);
  for (const z of [-38, 38]) screw(g, [0, -4, z], [Math.PI, 0, 0]);
  return finish(g);
}
