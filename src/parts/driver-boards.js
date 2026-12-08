import { part, add, rbox, silk, finish, M } from './_kit.js';
import { D, pinRow } from './real.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// Two TMC2209 driver modules on headers, each with a finned heatsink.
export function build(P) {
  const L = layout(P);
  const g = part([TRAY.x, L.baseTop + 4, 30]);
  add(g, rbox(60, 1.6, 50, 1), M.pcbBlack, [0, 10, 0]);                // carrier board
  for (const x of [-15, 15]) {
    add(g, rbox(15, 1.4, 20, 0.4), M.servoBlue, [x, 19, 0]);
    for (const z of [-8, 8]) add(g, rbox(2.5, 8, 18, 0.3), M.chip, [x + z * 0.6, 14.5, 0]);
    for (let f = 0; f < 5; f++) add(g, rbox(1, 7, 9, 0.2), M.alu, [x - 4 + f * 2, 23.5, 0]);
    add(g, rbox(9, 1.2, 9, 0.2), M.alu, [x, 20.3, 0]);
    for (const z of [-D.tmc2209.size[1] / 2 + 1.3, D.tmc2209.size[1] / 2 - 1.3]) pinRow(g, [x, 10.8, z], 8, D.tmc2209.pin, 4); // 8-pin headers
    silk(g, 'TMC2209', 12, 3, [x, 19.75, 8]);
  }
  add(g, rbox(4, 6, 6, 0.6), M.chip, [-26, 10, -18]);
  return finish(g);
}
