import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { POUCH_CENTRE } from './_payload.js';

// Training tourniquet, folded: strap, windlass rod, buckle and red tip.
export function build(P) {
  const g = part(POUCH_CENTRE(P));
  add(g, rbox(84, 9, 38, 3), M.rubber, [0, -4, 0]);
  add(g, rbox(84, 4, 34, 2), M.rubber, [2, 4, 0]);
  add(g, cyl(4, 70, 16), M.chip, [0, 9, 0], [Math.PI / 2, 0, 0]);   // windlass rod
  add(g, rbox(14, 6, 24, 1.5), M.chip, [-34, 6, 0]);                // windlass clip
  add(g, rbox(10, 5, 30, 1), M.steel, [36, 2, 0]);                  // buckle
  add(g, rbox(12, 2, 18, 1), M.petgRed, [-42, 7, 0]);               // red tip
  return finish(g);
}
