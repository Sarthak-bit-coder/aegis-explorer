import { part, add, cyl, finish, M } from './_kit.js';
import { SPOT, organiser } from './_bench.js';

// Box of brass M3 heat-set inserts.
export function build() {
  const g = part([SPOT.inserts[0], 0, SPOT.inserts[1]]);
  organiser(g, [90, 22, 60], 2, 1, (gg, p) => add(gg, cyl(2.3, 5, 12), M.brass, p));
  return finish(g);
}
