import { part, add, rbox, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Bottom (slot height) and top (deck seat) end stops, clamped to a guide rod.
export function build(P) {
  const L = layout(P), z = P.lift.rodSpacing / 2 - 26;
  const g = part([L.towerX, L.baseTop, 0]);
  for (const y of [70, L.seatY - L.baseTop + 2]) {
    add(g, rbox(12.8, 6.5, 5.8, 0.6), M.chip, [-20, y, z]);
    add(g, rbox(14, 0.4, 3.2, 0.1), M.steel, [-20, y - 4, z], [0, 0, 0.15]);
    add(g, rbox(10, 10, 26, 2), M.petg, [-20, y, z + 14]);
  }
  return finish(g);
}
