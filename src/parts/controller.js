import { part, add, rbox, silk, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// ESP32 DevKitC-32E dock controller (about 55 x 28 mm) in two header sockets, micro-USB toward +z.
// It replaced the Raspberry Pi 4 to cut cost; the team laptop runs the dispatcher app and talks to it over Wi-Fi.
export function build(P) {
  const L = layout(P);
  const g = part([TRAY.x, L.baseTop + 10.7, -55]);
  for (const x of [-12.7, 12.7]) add(g, rbox(2.6, 8.5, 50, 0.4), M.chip, [x, -4.2, 0]); // header sockets
  add(g, rbox(28, 1.4, 55, 1.5), M.pcb);
  add(g, rbox(18, 3, 25.5, 0.6), M.alu, [0, 2.2, -12]);               // WROOM-32E module can
  add(g, rbox(18, 0.9, 6, 0.3), M.pcb, [0, 1.2, -27]);               // PCB antenna
  add(g, rbox(8, 3, 6, 0.8), M.steel, [0, 2.2, 25]);                  // micro-USB
  for (const x of [-8, 8]) add(g, rbox(4, 1.6, 3, 0.4), M.chip, [x, 1.5, 21]); // EN and BOOT buttons
  add(g, rbox(5, 1.2, 5, 0.3), M.chip, [0, 1.3, 12]);                 // USB-serial chip
  for (let i = 0; i < 19; i++) for (const x of [-12.7, 12.7]) add(g, rbox(0.64, 4, 0.64, 0.1), M.brass, [x, 2, -23 + i * 2.54]); // pins
  add(g, rbox(2, 0.6, 1.4, 0.2), M.ledRed, [6, 1, 16]);
  silk(g, 'ESP32-DevKitC', 22, 4, [0, 0.75, 4]);
  return finish(g);
}
