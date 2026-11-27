import { part, add, rbox, tube, finish, M } from './_kit.js';
import { SPOT } from './_bench.js';

// Half-size breadboard with a few jumper wires and a header strip.
export function build() {
  const g = part([SPOT.breadboard[0], 0, SPOT.breadboard[1]]);
  add(g, rbox(55, 9, 84, 1.5), M.white, [0, 4.5, 0]);
  add(g, rbox(3, 0.4, 80, 0.2), M.wireRed, [-22, 9.1, 0]);
  add(g, rbox(3, 0.4, 80, 0.2), M.servoBlue, [22, 9.1, 0]);
  for (let i = 0; i < 12; i++) for (const x of [-12, -6, 6, 12]) add(g, rbox(1.2, 0.3, 1.2, 0.1), M.chip, [x, 9.1, -36 + i * 6.5]);
  [[M.wireRed, -12, -30, 6, -10], [M.wireYellow, -6, -18, 12, 8], [M.servoBlue, 6, 0, -12, 22], [M.ledGreen, 12, 14, -6, 34]].forEach(([m, x1, z1, x2, z2]) =>
    add(g, tube([[x1, 9, z1], [x1, 22, z1 + 4], [x2, 22, z2 - 4], [x2, 9, z2]], 0.6, 16), m));
  return finish(g);
}
