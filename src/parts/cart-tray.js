import { part, add, rbox, cyl, screw, finish, M } from './_kit.js';

// Printed PLA tray that carries the ESP32, LiPo and charger.
export function build() {
  const g = part([10, -26, 0]);
  add(g, rbox(80, 2.4, 56, 1.2), M.pla);
  for (const [x, z] of [[-31, -14], [-31, -4], [-19, -14], [-19, -4]]) add(g, cyl(1.8, 3, 14), M.pla, [x, 2.7, z]); // ESP32 standoffs
  add(g, rbox(2, 5, 27, 0.6), M.pla, [-2, 3.7, -10]); // LiPo fences
  add(g, rbox(2, 5, 27, 0.6), M.pla, [30, 3.7, -10]);
  for (const x of [-36, 36]) for (const z of [-24, 24]) screw(g, [x, 1.2, z]);
  return finish(g);
}
