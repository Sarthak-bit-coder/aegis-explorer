import { part, add, cyl, spring, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// T8 lead screw, 300 mm, on a flexible coupler above the lift motor.
export function build(P) {
  const L = layout(P), len = P.lift.screwLength;
  const g = part([L.towerX, L.baseTop + 58, 0]);
  add(g, cyl(4, len, 20), M.steel, [0, len / 2, 0]);
  add(g, spring(4.05, len - 4, 75, 0.45), M.steel, [0, len / 2, 0]); // thread
  add(g, cyl(9.5, 25, 28), M.alu, [0, -2, 0]);                      // coupler
  return finish(g);
}
