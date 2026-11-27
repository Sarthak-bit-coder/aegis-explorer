import { part, add, rbox, tube, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// 12 V 5 A power brick with its mains cord running off the base edge.
export function build(P) {
  const L = layout(P);
  const g = part([TRAY.x, L.baseTop, -160]);
  add(g, rbox(110, 30, 50, 6), M.chip, [0, 15, 0]);
  add(g, rbox(60, 0.4, 30, 0.2), M.plaGray, [0, 30.1, 0]);           // rating label
  add(g, tube([[55, 12, 0], [75, 10, 0], [90, 6, -30], [90, 4, -60]], 3, 20), M.rubber);
  return finish(g);
}
