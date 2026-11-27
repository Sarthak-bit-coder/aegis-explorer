import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { POUCH_CENTRE } from './_payload.js';

// Old phone (communications module), screen up.
export function build(P) {
  const g = part(POUCH_CENTRE(P));
  add(g, rbox(92, 9, 48, 6), M.pcbBlack);
  add(g, rbox(84, 0.6, 42, 4), M.glass, [0, 4.6, 0]);
  add(g, cyl(1.6, 0.8, 12), M.alu, [-40, 4.8, 0]);                  // camera
  for (const z of [-24.5, 24.5]) add(g, rbox(14, 2, 0.8, 0.3), M.alu, [10, 0, z]); // buttons
  return finish(g);
}
