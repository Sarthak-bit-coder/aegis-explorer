// Detail helpers for bought parts (motors, servos, boards, wires). Units: mm.
// Kept apart from _kit.js on purpose, so its detail level and every other part's hash stay as they are.
// Low segment counts: these are small, merged per material by finish().
import { THREE, add, cyl, rbox, tube, silk, M } from './_kit.js';
import D from '../data/purchased.json' with { type: 'json' };

export { D };

/** Dark disc lying on a face to read as a hole. `rot` turns +Y to the face normal. */
export function holeDisc(g, pos, d, rot = [0, 0, 0]) {
  return add(g, cyl(d / 2, 0.15, 12), M.chip, pos, rot);
}

/** Socket-head bolt seen on a purchased part: head, hex socket, no hole recorded (the body is not printed). */
export function bolt(g, pos, rot = [0, 0, 0], { r = 2.75, h = 3 } = {}) {
  const s = new THREE.Group();
  s.position.set(...pos);
  s.rotation.set(...rot);
  add(s, cyl(r, h, 12), M.steel, [0, h / 2, 0]);
  add(s, cyl(r * 0.45, 0.4, 6), M.chip, [0, h - 0.15, 0]);            // hex socket
  g.add(s);
}

/** Flat washer lying on +Y. */
export function flatWasher(g, pos, r = 3.5) {
  add(g, cyl(r, 0.5, 14), M.steel, pos);
  add(g, cyl(r * 0.45, 0.6, 10), M.chip, pos);                         // bore
}

/** Hex nut, axis +Y. */
export function hexNut(g, pos, af = 5.5, h = 2.4) {
  add(g, cyl(af / Math.sqrt(3), h, 6), M.steel, pos);
  add(g, cyl(af * 0.28, h + 0.1, 8), M.chip, pos);
}

/** Insulated wire through points, with a bared copper tip at the last point. */
export function wire(g, pts, r, mat, { tip = true } = {}) {
  add(g, tube(pts, r, Math.max(8, pts.length * 6)), mat);
  if (tip) {
    const [x, y, z] = pts[pts.length - 1];
    add(g, cyl(r * 0.55, 1.6, 6), M.copper, [x, y, z]);
  }
}

/** Dupont / JST style housing with n pins showing at the open end; axis +X, pins toward +X. */
export function plug(g, pos, n = 3, pitch = 2.54, mat = M.white) {
  const [x, y, z] = pos;
  add(g, new THREE.BoxGeometry(5, 2.6, pitch * n), mat, [x, y, z]);
  for (let i = 0; i < n; i++) add(g, cyl(0.3, 2.5, 5), M.brass, [x + 3.5, y, z + (i - (n - 1) / 2) * pitch], [0, 0, Math.PI / 2]);
}

/** Row of n header pins along +X at pitch, standing on +Y. */
export function pinRow(g, pos, n, pitch = 2.54, h = 6) {
  const [x, y, z] = pos;
  for (let i = 0; i < n; i++) add(g, new THREE.BoxGeometry(0.64, h, 0.64), M.brass, [x + (i - (n - 1) / 2) * pitch, y + h / 2, z]);
}

/** NEMA 17 (see data/purchased.json): flange with pilot, D-cut shaft, tapped holes with bolts, connector and a 4-wire lead. */
export function nema17Real(g, [x, y0, z], { shaft = 20 } = {}) {
  const n = D.nema17, f = n.face, h = n.pitch / 2;
  add(g, rbox(f, 8, f, 3), M.alu, [x, y0 + 4, z]);
  add(g, rbox(f - 1, 24, f - 1, 3), M.aluDark, [x, y0 + 20, z]);
  add(g, rbox(f, 8, f, 3), M.alu, [x, y0 + 36, z]);
  add(g, cyl(n.pilotD / 2, n.pilotH, 32), M.alu, [x, y0 + 40 + n.pilotH / 2, z]);
  add(g, cyl(n.shaftD / 2, shaft, 16), M.steel, [x, y0 + 40 + shaft / 2, z]);
  add(g, new THREE.BoxGeometry(1.2, shaft * 0.7, 1.6), M.aluDark, [x + n.shaftD / 2 - 0.4, y0 + 40 + shaft * 0.65, z]); // flat on the shaft
  for (const dx of [-h, h]) for (const dz of [-h, h]) bolt(g, [x + dx, y0 + 40, z + dz], [0, 0, 0], { r: 2.75, h: 3 });
  for (let i = 0; i < 5; i++) add(g, rbox(f + 0.4, 0.8, f + 0.4, 3), M.aluDark, [x, y0 + 11 + i * 4.5, z]); // lamination lines
  add(g, rbox(16, 8, 7, 1), M.white, [x, y0 + 6, z + 22]);                                                  // connector housing
  for (let i = 0; i < 4; i++) add(g, cyl(0.3, 2, 5), M.brass, [x - 4.5 + i * 3, y0 + 6, z + 25.8], [Math.PI / 2, 0, 0]);
  [M.wireBlack, M.wireBlue, M.wireRed, M.wireGreen].forEach((m, i) =>
    wire(g, [[x - 4.5 + i * 3, y0 + 6, z + 26], [x - 4.5 + i * 3, y0 + 4, z + 34], [x - 4.5 + i * 3, y0 + 2, z + 44]], 0.5, m));
  silk(g, 'NEMA 17', 20, 5, [x, y0 + 20, z - f / 2 - 0.1], { rot: [0, Math.PI, 0] });
}
