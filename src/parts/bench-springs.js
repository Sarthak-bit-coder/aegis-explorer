import { part, add, spring, finish, M } from './_kit.js';
import { SPOT, organiser } from './_bench.js';

// Compression spring assortment.
export function build() {
  const g = part([SPOT.springs[0], 0, SPOT.springs[1]]);
  organiser(g, [90, 22, 60], 3, 1, (gg, [x, y, z], k) => add(gg, spring(1.6 + k * 0.6, 8 + k * 2, 5, 0.3), M.steel, [x, y, z], [Math.PI / 2, 0, 0]));
  return finish(g);
}
