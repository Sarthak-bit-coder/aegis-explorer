import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { SPOT, tag } from './_bench.js';

// Four spare MG90S servos lying on the bench.
export function build() {
  const g = part([SPOT.servos[0], 0, SPOT.servos[1]]);
  for (let i = 0; i < 4; i++) {
    const x = -27 + (i % 2) * 54, z = -24 + Math.floor(i / 2) * 48;
    add(g, rbox(22.8, 12.2, 22.5, 0.8), M.servoBlue, [x, 6.1, z]);
    add(g, rbox(32.5, 2.5, 12.2, 0.5), M.servoBlue, [x, 6.1, z]);
    add(g, cyl(2.4, 4, 16), M.white, [x + 6, 14, z]);
  }
  tag(g, 'Spare MG90S x4', [0, 0.5, 60]);
  return finish(g);
}
