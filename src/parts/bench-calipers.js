import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { SPOT } from './_bench.js';

// 150 mm digital calipers lying flat: beam, fixed and sliding jaws, display body.
export function build() {
  const g = part([SPOT.calipers[0], 2, SPOT.calipers[1]]);
  add(g, rbox(16, 3, 230, 0.8), M.steel, [0, 0, 10]);
  add(g, rbox(48, 3.4, 8, 0.6), M.steel, [-20, 0, -100]);                // fixed jaw
  add(g, rbox(44, 3.4, 8, 0.6), M.steel, [-18, 0, -78]);                 // sliding jaw
  add(g, rbox(30, 12, 64, 4), M.pcbBlack, [8, 4, -48]);                  // display body
  add(g, rbox(20, 0.6, 30, 1), M.foil, [8, 10.3, -56]);                  // LCD
  for (const z of [-28, -34]) add(g, cyl(3, 1.2, 16), M.petgRed, [14, 10.2, z]);
  add(g, cyl(4, 6, 16), M.steel, [20, 4, -30], [0, 0, Math.PI / 2]);     // thumb roller
  return finish(g);
}
