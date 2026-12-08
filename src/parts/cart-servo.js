import { part, add, rbox, cyl, silk, finish, M } from './_kit.js';
import { D, bolt, holeDisc, plug, wire } from './real.js';

// MG90S micro servo, output shaft pointing down through the housing floor. Sizes: src/data/purchased.json (mg90s).
export function build() {
  const s = D.mg90s, [bw, bh, bd] = s.body, sp = s.earHoleSpacing / 2;
  const g = part([-42, -11, 0]);
  add(g, rbox(bw, bh, bd, 0.8), M.servoBlue);
  add(g, rbox(s.ears, 2.5, bd, 0.5), M.servoBlue, [0, 5, 0]);             // mounting tabs
  add(g, cyl(6, 4, 24), M.servoBlue, [5, -13, 0]);                        // gear tower
  add(g, cyl(2.4, 9, 16), M.white, [5, -19.5, 0]);                        // spline through the floor
  add(g, rbox(20, 1.8, 5, 0.8), M.white, [9, -21, 0]);                    // horn under the housing
  for (const x of [-sp, sp]) { holeDisc(g, [x, 6.3, 0], s.earHoleD); bolt(g, [x, 6.25, 0], [0, 0, 0], { r: 1.9, h: 1.6 }); }
  wire(g, [[-bw / 2, -4, 0], [-bw / 2 - 5, -4, 0], [-bw / 2 - 9, -6, 2]], 0.7, M.wireBlack, { tip: false });
  plug(g, [-bw / 2 - 11, -6.5, 2], 3);
  silk(g, 'MG90S', 14, 4, [0, -2, bd / 2 + 0.05], { rot: [0, 0, 0] });
  return finish(g);
}
