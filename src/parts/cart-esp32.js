import { part, add, rbox, silk, finish, M } from './_kit.js';
import { wire, plug } from './real.js';

// ESP32-C3 mini board on the tray, with the 3-wire servo lead.
export function build() {
  const g = part([-16, -21.2, -10]);
  add(g, rbox(22.5, 1.2, 18, 0.4), M.pcbBlack);
  add(g, rbox(12, 2.2, 12, 0.3), M.alu, [2, 1.7, 0]);              // RF shield can
  add(g, rbox(7.4, 3.2, 9, 1.3), M.steel, [-10.2, 2.2, 0]);        // USB-C
  add(g, rbox(3, 1, 1.6, 0.2), M.chip, [9, 1.1, 6]);               // antenna
  silk(g, 'ESP32-C3', 9, 2.2, [2, 2.85, 0], { color: '#5b636b' });
  for (let i = 0; i < 8; i++) for (const z of [-8.3, 8.3]) add(g, rbox(1.3, 0.3, 1.4, 0.1), M.brass, [-8 + i * 2.54, 0.7, z]);
  const lead = (dz, mat) => wire(g, [[6, 0.8, 9 + dz], [2, 6, 12 + dz], [-14, 14, 13 + dz], [-24, 18, 10 + dz]], 0.55, mat, { tip: false });
  lead(0, M.wireYellow); lead(1.2, M.wireRed); lead(2.4, M.wireBlack);
  plug(g, [-27.5, 18, 12.2], 3);
  return finish(g);
}
