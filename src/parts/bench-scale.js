import { part, add, rbox, finish, M } from './_kit.js';
import { SPOT } from './_bench.js';

// 0.1 g pocket scale with its weighing pan.
export function build() {
  const g = part([SPOT.scale[0], 0, SPOT.scale[1]]);
  add(g, rbox(120, 18, 140, 8), M.pcbBlack, [0, 9, 0]);
  add(g, rbox(100, 2, 90, 6), M.steel, [0, 19, -18]);       // pan
  add(g, rbox(60, 0.6, 18, 2), M.foil, [0, 18.3, 48]);      // display
  for (const x of [-30, 30]) add(g, rbox(14, 1.6, 8, 2), M.chip, [x, 18.5, 62]);
  return finish(g);
}
