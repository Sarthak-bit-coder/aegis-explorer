import { part, add, rbox, insert, finish, M } from './_kit.js';

// Lower housing half with brass heat-set inserts for the four M3 screws.
export function build(P) {
  const { l, w, h, fillet } = P.cartridge;
  const g = part([0, -h / 4, 0]);
  add(g, rbox(l, h / 2, w, fillet, 4), M.petg);
  for (const x of [-l / 2 + 9, l / 2 - 9]) for (const z of [-w / 2 + 8, w / 2 - 8]) insert(g, [x, h / 4 - 2.5, z]);
  // Servo spline exit hole rim
  add(g, rbox(10, 0.6, 10, 2), M.chip, [-37, -h / 4 - 0.2, 0]);
  return finish(g);
}
