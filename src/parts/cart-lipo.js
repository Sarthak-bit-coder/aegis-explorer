import { part, add, rbox, tube, finish, M } from './_kit.js';

// 1S LiPo pouch cell (SparkFun PRT-13851, 36.9 x 26.5 x 5 mm) lying in the battery sled, JST lead toward the charger.
export function build(P) {
  const [l, d, t] = P.cartridge.lipo, s = P.cartridge.batterySled;
  const g = part([s.innerX + 4 + l / 2, s.y, s.z]);
  add(g, rbox(l, t, d, 1.6), M.foil);
  add(g, rbox(l - 6, 0.2, 6, 0.1), M.wireYellow, [0, t / 2 + 0.05, 0]); // kapton tab tape
  add(g, tube([[-l / 2, 0, -4], [-l / 2 - 3, 0.5, -4], [-l / 2 - 5, 1, -2]], 0.5, 12), M.wireRed);
  add(g, tube([[-l / 2, 0, -6], [-l / 2 - 3, 0.5, -6], [-l / 2 - 5, 1, -4]], 0.5, 12), M.wireBlack);
  add(g, rbox(3.5, 3, 5, 0.5), M.white, [-l / 2 - 6.5, 1, -3]);          // JST-PH plug at the sled's inner stop
  return finish(g);
}
