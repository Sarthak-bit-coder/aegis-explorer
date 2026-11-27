import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Optional MGN12 rail and carriage beside the lift tower (an alternative to the smooth rods).
export function build(P) {
  const L = layout(P), len = 300;
  const g = part([L.towerX + 26, L.baseTop + 30, -45]);
  add(g, rbox(12, len, 8, 0.8), M.steel, [0, len / 2, 0]);
  add(g, rbox(27, 45, 14, 1.5), M.steel, [0, len * 0.45, 4]);
  add(g, rbox(27, 6, 14, 1), M.petgRed, [0, len * 0.45 - 24, 4]);   // end seal
  add(g, rbox(20, len + 10, 4, 1), M.petg, [0, len / 2 - 5, -6]);   // printed backing strip
  for (let y = 20; y < len; y += 60) screw(g, [0, y, 4], [Math.PI / 2, 0, 0]);
  return finish(g);
}
