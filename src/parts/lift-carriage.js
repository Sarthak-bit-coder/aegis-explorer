import { part, add, rbox, cyl, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Lift carriage: 140 x 80 platform on the lift axis, an arm out to the bearing block on the tower.
// Home = platform top at rest, just under a cartridge sitting in the slot-0 cup.
export function build(P) {
  const L = layout(P), [cz, cx] = P.lift.carriage, z0 = P.lift.rodSpacing / 2, t = L.towerX;
  const g = part([0, L.discTop, 0]);
  add(g, rbox(cx, 8, cz, 3), M.petg, [0, -4, 0]);
  add(g, rbox(t - cx / 2 + 6, 10, 40, 2), M.petg, [(cx / 2 + t) / 2, -14, 0]);
  add(g, rbox(20, 12, 2 * z0, 2), M.petg, [t, -12, 0]);
  for (const z of [-z0, z0]) {
    add(g, rbox(26, 36, 26, 3), M.petg, [t, -12, z]);
    add(g, cyl(7.5, 40, 24), M.alu, [t, -12, z]);   // LM8UU
  }
  add(g, cyl(11, 3.5, 28), M.brass, [t, -31.75, 0]);  // lead nut flange
  add(g, cyl(5.1, 14, 20), M.brass, [t, -24, 0]);
  for (const x of [-cx / 2 + 8, cx / 2 - 8]) for (const z of [-cz / 2 + 8, cz / 2 - 8]) screw(g, [x, 0, z]);
  return finish(g);
}
