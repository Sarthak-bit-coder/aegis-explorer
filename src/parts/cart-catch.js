import { part, add, rbox, extrude, cyl, spring, finish, M } from './_kit.js';

// Red spring mount catch: a lever with a tooth that clicks into the adapter rail notch.
export function build(P) {
  const g = part([-40, P.cartridge.h / 2 + 14, 0]);
  add(g, rbox(20, 3, 10, 1), M.petgRed, [0, 1.6, 0], [0, 0, 0.12]);
  add(g, extrude([[0, 0], [6, 0], [6, 5]], 10, 0.3), M.petgRed, [4, 2.2, 0]);
  add(g, cyl(1.2, 12, 12), M.steel, [-9, 0.8, 0], [Math.PI / 2, 0, 0]); // pivot pin
  add(g, spring(2.2, 6, 5, 0.35), M.steel, [5, -3, 0]);
  return finish(g);
}
