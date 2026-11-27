import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed 70 mm cage: holds the carousel motor and carries the turntable bearing on top.
export function build(P) {
  const L = layout(P), h = L.discTop - 34 - L.baseTop; // up to the bearing
  const g = part([L.carouselX, L.baseTop, 0]);
  add(g, rbox(70, 5, 70, 2), M.pla, [0, h - 2.5, 0]);
  add(g, rbox(70, 4, 70, 2), M.pla, [0, 2, 0]);
  for (const x of [-30, 30]) for (const z of [-30, 30]) add(g, rbox(10, h, 10, 2), M.pla, [x, h / 2, z]);
  for (const x of [-30, 30]) for (const z of [-30, 30]) screw(g, [x, h, z]);
  return finish(g);
}
