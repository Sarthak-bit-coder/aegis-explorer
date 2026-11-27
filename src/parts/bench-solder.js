import { part, add, cyl, rbox, finish, M } from './_kit.js';
import { SPOT } from './_bench.js';

// Solder reel, flux pen and a bundle of heat-shrink tubing.
export function build() {
  const g = part([SPOT.solder[0], 0, SPOT.solder[1]]);
  add(g, cyl(28, 3, 32), M.chip, [-25, 1.5, 0]);
  add(g, cyl(26, 26, 32), M.foil, [-25, 16, 0]);
  add(g, cyl(28, 3, 32), M.chip, [-25, 30.5, 0]);
  add(g, cyl(5, 120, 16), M.wireYellow, [30, 5, 0], [Math.PI / 2, 0, 0]);       // flux pen
  add(g, cyl(5.2, 22, 16), M.chip, [30, 5, -62], [Math.PI / 2, 0, 0]);
  [M.wireRed, M.wireBlack, M.servoBlue, M.ledGreen].forEach((m, i) => add(g, cyl(2 + i * 0.6, 100, 12), m, [55 + i * 9, 3 + i * 0.6, 0], [Math.PI / 2, 0, 0]));
  add(g, rbox(46, 1, 20, 0.5), M.white, [-25, 0.5, -50]);
  return finish(g);
}
