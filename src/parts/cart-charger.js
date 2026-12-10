import { part, add, rbox, silk, finish, M } from './_kit.js';
import { usbC } from './_detail.js';

// TP4056 USB-C charger board.
export function build() {
  const g = part([26, -24.2, 17]);
  add(g, rbox(26, 1.2, 17, 0.3), M.pcbBlue);
  usbC(g, [-15.2, 2.2, 0], [0, Math.PI, 0]);
  add(g, rbox(5, 1.5, 4, 0.2), M.chip, [1, 1.3, 0]);
  add(g, rbox(1.6, 0.8, 0.8, 0.1), M.ledRed, [6, 1, -5]);
  for (const z of [-6, 6]) add(g, rbox(2.2, 0.3, 2.5, 0.1), M.brass, [11.5, 0.7, z]);
  silk(g, 'TP4056', 10, 2.5, [1, 0.65, -5]);
  silk(g, 'B+  B-', 6, 2, [8, 0.65, 0]);
  return finish(g);
}
