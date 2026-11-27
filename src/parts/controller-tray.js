import { part, add, rbox, cyl, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { TRAY } from './_elec.js';

// Printed tray for the Pi, stepper drivers and buck converter.
export function build(P) {
  const L = layout(P), { w, l } = TRAY;
  const g = part([TRAY.x, L.baseTop, 0]);
  add(g, rbox(w, 4, l, 2), M.pla, [0, 2, 0]);
  for (const x of [-w / 2 + 1.5, w / 2 - 1.5]) add(g, rbox(3, 8, l, 1), M.pla, [x, 6, 0]);
  for (const x of [-24.5, 24.5]) for (const z of [-84, -26]) add(g, cyl(2.5, 6, 12), M.brass, [x, 7, z]); // Pi standoffs
  for (const z of [-l / 2 + 10, l / 2 - 10]) for (const x of [-30, 30]) screw(g, [x, 4, z]);
  return finish(g);
}
