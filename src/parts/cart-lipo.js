import { part, add, rbox, finish, M } from './_kit.js';
import { jstPlug } from './_detail.js';

// 1S LiPo pouch cell (SparkFun PRT-13851, 36.9 x 26.5 x 5 mm) lying in the battery sled, JST lead toward the charger.
export function build(P) {
  const [l, d, t] = P.cartridge.lipo, s = P.cartridge.batterySled;
  const g = part([s.innerX + 4 + l / 2, s.y, s.z]);
  add(g, rbox(l, t, d, 1.6), M.foil);
  add(g, rbox(l - 6, 0.2, 6, 0.1), M.wireYellow, [0, t / 2 + 0.05, 0]); // kapton tab tape
  jstPlug(g, [-l / 2 - 5, 1, -3], [0, Math.PI, 0], 5);                    // JST-PH plug at the sled's inner stop, wires to the cell tab
  return finish(g);
}
