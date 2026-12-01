import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// Printed tray for the ESP32 controller, stepper drivers and buck converter.
export function build(P) {
  const L = layout(P), { w, l } = TRAY;
  const g = part([TRAY.x, L.baseTop, 0]);
  add(g, rbox(w, 4, l, 2), M.pla, [0, 2, 0]);
  for (const x of [-w / 2 + 1.5, w / 2 - 1.5]) add(g, rbox(3, 8, l, 1), M.pla, [x, 6, 0]);
  for (const x of [-12.7, 12.7]) add(g, rbox(5, 6, 52, 1), M.pla, [x, 7, -55]); // rails under the controller's header sockets
  for (const z of [-l / 2 + 10, l / 2 - 10]) for (const x of [-30, 30]) screw(g, [x, 4, z]);
  return finish(g);
}
