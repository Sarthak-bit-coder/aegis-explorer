import { THREE, part, add, rbox, cyl, tube, finish, M } from './_kit.js';
import { standalone, shell } from './_drone.js';
import { labelMaterial } from '../engine/materials.js';

// Drone tab: a generic Matrice 4TD-class quadcopter on DJI's published wheelbase and body size. Not DJI's design:
// no logos, and the gimbal, legs and battery bay are placed by eye. Props are static (only the X10 folds and spins).
const propMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5 });
const disc = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.3, transparent: true, opacity: 0.12, depthWrite: false });

export function build(P) {
  const d = standalone(P, P.m4td), { bw, bh, bl, r, rotor, belly, X } = d;
  const g = part([0, belly, 0]);
  add(g, rbox(bw, bh, bl, 26, 4), shell, [0, bh / 2, 0]);                                  // fuselage
  add(g, rbox(bw - 20, 34, 150, 10), M.aluDark, [0, bh + 14, -30]);                        // top battery
  add(g, rbox(70, 60, 70, 14), shell, [0, -10, bl / 2 - 30]);                              // gimbal yoke under the nose
  for (const x of [-16, 16]) add(g, cyl(13, 8, 28), M.glass, [x, -14, bl / 2 + 6], [Math.PI / 2, 0, 0]); // wide and thermal lenses
  for (const s of [-1, 1]) {
    add(g, rbox(8, X.legH, 8, 2), shell, [s * (bw / 2 + 10), -X.legH / 2, 0]);             // landing struts, outside the bracket plate
    add(g, rbox(10, 8, bl - 60, 4), shell, [s * (bw / 2 + 10), -X.legH, 0]);               // skids
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const m = [sx * rotor.x, bh - 6, sz * rotor.z];
    add(g, tube([[sx * (bw / 2 - 10), bh - 20, sz * (bl / 2 - 70)], [sx * (rotor.x - 40), bh - 14, sz * (rotor.z - 20)], [m[0], m[1] - 10, m[2]]], 10, 24), shell);
    add(g, cyl(18, 20, 24), M.aluDark, m);                                                 // motor
    add(g, cyl(6, 6, 16), M.alu, [m[0], m[1] + 13, m[2]]);
    for (const a of [0, Math.PI]) add(g, rbox(r - 12, 2.4, 22, 1), propMat, [m[0] + Math.cos(a) * r / 2, m[1] + 14, m[2] + Math.sin(a) * r / 2], [0, -a, 0.06]);
    add(g, cyl(r, 0.6, 48), disc, [m[0], m[1] + 14, m[2]]);
  }
  add(g, new THREE.PlaneGeometry(90, 30), labelMaterial(['M4TD-CLASS', 'Approximate · published size'], { w: 512, h: 170 }), [0, bh + 31.6, -30], [-Math.PI / 2, 0, 0]);
  return finish(g);
}
