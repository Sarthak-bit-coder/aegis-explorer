import { part, add, rbox, finish, M } from './_kit.js';

// Printed battery sled: the LiPo rides in it and it slides out of the +x end wall by its pull tab,
// so a cell can be swapped without opening the housing. Its JST plug meets the charger lead at the inner end.
export function build(P) {
  const { l } = P.cartridge, [cl, cw, ct] = P.cartridge.lipo, s = P.cartridge.batterySled;
  const len = l / 2 - s.innerX;                                 // from the inner stop to the outside of the end wall
  const g = part([s.innerX + len / 2, s.y, s.z]);
  add(g, rbox(len, 1.6, cw + 4, 0.6), M.pla, [0, -ct / 2 - 0.8, 0]);                        // floor
  for (const z of [-(cw + 2) / 2, (cw + 2) / 2]) add(g, rbox(len - 6, ct + 1, 2, 0.6), M.pla, [-3, 0, z]); // side walls
  add(g, rbox(2, ct + 1, cw + 4, 0.6), M.pla, [-len / 2 + 1, 0, 0]);                         // inner stop
  add(g, rbox(2.4, s.slot[1], s.slot[0], 0.8), M.pla, [len / 2 - 1.2, 0.2, 0]);              // end cap, flush with the wall
  add(g, rbox(4, 3, 10, 1.4), M.pla, [len / 2 + 2, 0, 0]);                                   // pull tab
  add(g, rbox(cl + 2, 0.4, 3, 0.2), M.rubber, [-len / 2 + 4 + cl / 2, ct / 2 + 0.8, 0]);    // hook-and-loop strap over the cell
  return finish(g);
}
