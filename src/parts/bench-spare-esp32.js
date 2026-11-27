import { part, add, rbox, finish, M } from './_kit.js';
import { SPOT, tag } from './_bench.js';

// Two spare ESP32-C3 boards in an anti-static bag.
export function build() {
  const g = part([SPOT.esp[0], 0, SPOT.esp[1]]);
  add(g, rbox(80, 2, 110, 2), M.foil, [0, 1, 0]);
  for (const z of [-22, 22]) {
    add(g, rbox(22.5, 1.2, 18, 0.4), M.pcbBlack, [0, 2.6, z]);
    add(g, rbox(12, 2.2, 12, 0.3), M.alu, [2, 4.3, z]);
    add(g, rbox(7.4, 3.2, 9, 1.3), M.steel, [-10.2, 4.8, z]);
  }
  tag(g, 'Spare ESP32 x2', [0, 0.5, 68]);
  return finish(g);
}
