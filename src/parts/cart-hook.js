import { part, add, rbox, tube, finish, M } from './_kit.js';

// Printed J hook on the servo horn; it holds the pouch webbing loop until release.
export function build() {
  const g = part([-37, -33, 0]);
  add(g, rbox(7, 2.4, 7, 1), M.petg);
  add(g, tube([[0, 0, 0], [0, -4, 0], [1.5, -7, 0], [5, -8, 0], [8, -5.5, 0]], 1.3, 24), M.petg);
  return finish(g);
}
