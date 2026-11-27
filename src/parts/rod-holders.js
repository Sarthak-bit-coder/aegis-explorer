import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed rod clamps: bottom clamps on the base, top clamps hung from the deck underside.
export function build(P) {
  const L = layout(P), z0 = P.lift.rodSpacing / 2, top = P.lift.rodLength + 20;
  const g = part([L.towerX, L.baseTop, 0]);
  for (const z of [-z0, z0]) {
    add(g, rbox(30, 20, 30, 3), M.petg, [0, 10, z]);
    add(g, rbox(46, 4, 30, 1.5), M.petg, [0, 2, z]);
    for (const x of [-18, 18]) screw(g, [x, 4, z]);
    add(g, rbox(30, 20, 30, 3), M.petg, [0, top - 8, z]);
    add(g, rbox(20, L.deckBottom - L.baseTop - top + 2, 20, 2), M.petg, [0, (top + L.deckBottom - L.baseTop) / 2, z]);
    screw(g, [12, top - 8, z], [0, 0, -Math.PI / 2]);
  }
  return finish(g);
}
