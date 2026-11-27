import { part, add, rbox, finish, M } from './_kit.js';

// Seat-sense micro limit switch; its lever is pressed when the rail is fully seated.
export function build() {
  const g = part([40, 22, -22]);
  add(g, rbox(12.8, 6.5, 5.8, 0.6), M.chip);
  add(g, rbox(2, 1.4, 2.4, 0.3), M.petgRed, [-2, 3.6, 0]);
  add(g, rbox(14, 0.4, 3.2, 0.1), M.steel, [1, 5.2, 0], [0, 0, 0.18]);
  for (const x of [-4.5, 0, 4.5]) add(g, rbox(0.6, 3.5, 3, 0.1), M.brass, [x, -5, 0]);
  return finish(g);
}
