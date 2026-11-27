import { part, add, rbox, silk, finish, M } from './_kit.js';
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
  for (const z of [-17, -4]) add(g, rbox(8, 3, 6.5, 1), M.steel, [27, 2.2, z]);   // micro HDMI
  for (let i = 0; i < 20; i++) for (const dx of [-1.27, 1.27]) add(g, rbox(0.64, 6, 0.64, 0.1), M.brass, [-24 + dx, 12, -33 + i * 2.54]); // GPIO pins
  add(g, rbox(2.5, 0.6, 2.5, 0.2), M.ledRed, [-20, 1, -40]);
  add(g, rbox(2.5, 0.6, 2.5, 0.2), M.ledGreen, [-20, 1, -36]);
  silk(g, 'Raspberry Pi 4 Model B', 30, 5, [6, 0.75, 22]);
  return finish(g);
}
