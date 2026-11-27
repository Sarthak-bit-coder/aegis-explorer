import { part, add, rbox, cyl, silk, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// 12 V to 5 V buck converter board.
export function build(P) {
  const L = layout(P);
  const g = part([TRAY.x, L.baseTop + 8, 85]);
  add(g, rbox(21, 1.4, 43, 0.6), M.pcbBlue);
  add(g, cyl(6, 7, 20), M.chip, [0, 4.2, 4]);                       // inductor
  for (const z of [-14, 15]) { add(g, cyl(3, 8, 16), M.chip, [5, 4.7, z]); add(g, cyl(3, 0.4, 16), M.alu, [5, 8.9, z]); }
  add(g, rbox(4, 5, 9, 0.5), M.servoBlue, [-6, 3, -8]);              // trim pot
  silk(g, 'IN', 6, 3, [-6, 0.75, -18]);
  silk(g, 'OUT 5V', 12, 3, [-4, 0.75, 18]);
  return finish(g);
}
