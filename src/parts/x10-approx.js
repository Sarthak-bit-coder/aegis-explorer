import { THREE, part, add, rbox, cyl, tube, finish, M } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';
import { x10 } from './_x10.js';

const shell = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.48, metalness: 0.15 });
const propMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5 });
const disc = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.3, transparent: true, opacity: 0.12, depthWrite: false });

// Generic X10-class quadcopter sized to Skydio's published envelope (790 x 650 x 145 mm unfolded
// with propellers). Not Skydio's design: no logos, and the real attachment points are not modelled.
export function build(P) {
  const { bw, bh, bl, belly, r, rotor, feetY, legs } = x10(P);
  const g = part([0, belly, 0]);
  add(g, rbox(bw, bh, bl, 22, 4), shell, [0, bh / 2, 0]);                          // fuselage
  add(g, rbox(bw - 30, bh - 30, 40, 12), shell, [0, bh / 2 - 6, bl / 2 + 12]);       // nose pod
  add(g, cyl(17, 6, 32), M.glass, [0, bh / 2 - 6, bl / 2 + 32], [Math.PI / 2, 0, 0]); // main camera
  for (const [x, z] of [[-40, 100], [40, 100], [-40, -100], [40, -100]]) add(g, cyl(6, 3, 20), M.glass, [x, bh + 0.5, z]); // nav cameras (generic)
  for (const [x, z] of [[-40, 100], [40, -100]]) add(g, cyl(6, 3, 20), M.glass, [x, -0.5, z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [rx, rz] = [sx * rotor.x, sz * rotor.z], my = bh - 8;
    add(g, tube([[sx * (bw / 2 - 12), bh - 26, sz * (bl / 2 - 50)], [sx * (bw / 2 + 40), bh - 14, sz * (bl / 2 + 10)], [rx, my - 14, rz]], 9, 24), shell); // folding arm
    add(g, cyl(19, 22, 24), M.aluDark, [rx, my, rz]);                                // motor
    add(g, cyl(6, 6, 16), M.alu, [rx, my + 14, rz]);                                 // prop hub
    for (const a of [0, Math.PI]) add(g, rbox(r - 12, 2.4, 22, 1), propMat, [rx + Math.cos(a + sx) * (r / 2), my + 14, rz + Math.sin(a + sx) * (r / 2)], [0, -(a + sx), 0.06]);
    add(g, cyl(r, 0.6, 48), disc, [rx, my + 14, rz]);                                // propeller sweep
  }
  for (const [x, z] of legs) add(g, cyl(6, belly - feetY, 16), shell, [x, -(belly - feetY) / 2, z]); // short landing legs
  add(g, new THREE.PlaneGeometry(90, 30), labelMaterial(['X10-CLASS', 'Approximate · published envelope'], { w: 512, h: 170 }), [0, bh + 0.6, -20], [-Math.PI / 2, 0, 0]);
  return finish(g);
}
