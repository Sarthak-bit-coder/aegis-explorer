import { part, add, rbox, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// Raspberry Pi 4 (85 x 56 mm) on standoffs, USB and Ethernet toward +z.
export function build(P) {
  const L = layout(P);
  const g = part([TRAY.x, L.baseTop + 10.7, -55]);
  add(g, rbox(56, 1.4, 85, 2.5), M.pcb);
  add(g, rbox(15, 1.4, 15, 0.4), M.alu, [4, 1.4, 4]);                 // SoC lid
  add(g, rbox(10, 1.2, 14, 0.3), M.chip, [4, 1.3, -14]);             // RAM
  for (const x of [-18, 0]) add(g, rbox(13, 16, 17.5, 0.8), M.steel, [x, 8.7, 37]); // USB stacks
  add(g, rbox(16, 13.5, 21, 0.8), M.steel, [18, 7.4, 34]);           // Ethernet
  add(g, rbox(5, 8.5, 51, 0.5), M.chip, [-24, 5, -9]);              // GPIO header
  add(g, rbox(3, 3, 49, 0.3), M.brass, [-24, 9.8, -9]);
  add(g, rbox(9, 3.2, 7.4, 1.3), M.steel, [27, 2.3, -30]);          // USB-C power
  return finish(g);
}
