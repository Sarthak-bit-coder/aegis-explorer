import { part, add, rbox, tube, finish, M } from './_kit.js';

// 1S LiPo pouch cell with JST lead to the charger board.
export function build(P) {
  const [l, d, t] = P.cartridge.lipo; // 30 x 25 x 5
  const g = part([24, -22.3, -10]);
  add(g, rbox(l, t, d, 1.6), M.foil);
  add(g, rbox(l - 6, 0.2, 6, 0.1), M.wireYellow, [0, t / 2 + 0.05, 0]); // kapton tab tape
  add(g, rbox(5, 3, 3.5, 0.5), M.white, [-6, 1, 21]);                    // JST plug
  add(g, tube([[-6, 0, d / 2], [-6, 0.6, 16], [-6, 1, 19.5]], 0.5, 12), M.wireRed);
  add(g, tube([[-8, 0, d / 2], [-8, 0.6, 16], [-7.4, 1, 19.5]], 0.5, 12), M.wireBlack);
  return finish(g);
}
