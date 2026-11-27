import { part, add, rbox, cyl, finish, M } from './_kit.js';

// Two brass charge pads on the bottom; they meet the pogo pins in each carousel cup.
export function build(P) {
  const g = part([22, -P.cartridge.h / 2 - 0.3, 0]);
  for (const z of [-12, 12]) add(g, cyl(4, 0.8, 24), M.brass, [0, -0.2, z]);
  add(g, rbox(14, 0.8, 38, 1), M.pcbBlack);
  return finish(g);
}
