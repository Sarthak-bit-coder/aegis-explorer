import { add, rbox, cyl, screw, silk, M } from './_kit.js';

/** NEMA 17 body (42 x 42 x 40) standing on y = y0, shaft up. */
export function nema17(g, [x, y0, z], { shaft = 20 } = {}) {
  add(g, rbox(42, 8, 42, 3), M.alu, [x, y0 + 4, z]);
  add(g, rbox(41, 24, 41, 3), M.aluDark, [x, y0 + 20, z]);
  add(g, rbox(42, 8, 42, 3), M.alu, [x, y0 + 36, z]);
  add(g, cyl(11, 2, 32), M.alu, [x, y0 + 41, z]);
  add(g, cyl(2.5, shaft, 16), M.steel, [x, y0 + 40 + shaft / 2, z]);
  add(g, rbox(16, 8, 7, 1), M.white, [x, y0 + 6, z + 22]); // connector
  for (const dx of [-15.5, 15.5]) for (const dz of [-15.5, 15.5]) screw(g, [x + dx, y0 + 40, z + dz]);
  for (let i = 0; i < 5; i++) add(g, rbox(42.4, 0.8, 42.4, 3), M.aluDark, [x, y0 + 11 + i * 4.5, z]); // lamination lines
  silk(g, 'NEMA 17', 20, 5, [x, y0 + 20, z - 20.8], { rot: [0, Math.PI, 0] });
}
