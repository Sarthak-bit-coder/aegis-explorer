import { part, add, rbox, cyl, screw, silk, finish, M } from './_kit.js';
import { servoPlug } from './_detail.js';

// MG90S micro servo, output shaft pointing down through the housing floor.
export function build() {
  const g = part([-42, -11, 0]);
  add(g, rbox(22.8, 22.5, 12.2, 0.8), M.servoBlue);
  add(g, rbox(32.5, 2.5, 12.2, 0.5), M.servoBlue, [0, 5, 0]);             // mounting tabs
  add(g, cyl(6, 4, 24), M.servoBlue, [5, -13, 0]);                        // gear tower
  add(g, cyl(2.4, 9, 16), M.white, [5, -19.5, 0]);                        // spline through the floor
  add(g, rbox(20, 1.8, 5, 0.8), M.white, [9, -21, 0]);                    // horn under the housing
  for (const x of [-14, 14]) screw(g, [x, 6.25, 0]);
  silk(g, 'MG90S', 14, 4, [0, -2, 6.15], { rot: [0, 0, 0] });
  servoPlug(g, [-30, 4, 0], [0, Math.PI, 0], 6);                           // 3-pin signal plug on the cable
  return finish(g);
}
