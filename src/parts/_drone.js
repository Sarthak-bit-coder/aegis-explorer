import { THREE, add, rbox, cyl, tube, finish, M } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';

// Generic X10-class quadcopter sized to Skydio's published envelope (790 x 650 x 145 mm unfolded
// with propellers). Not Skydio's design: no logos, and the real attachment points are not modelled.
// Shared by the Dock tab (x10-approx) and the Drone tab (drone-body, drone-arms).

export const shell = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.48, metalness: 0.15 });
const propMat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5 });
const disc = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.3, transparent: true, opacity: 0.12, depthWrite: false });

/** Numbers for a drone whose belly sits at height `belly` (drone forward = +z). X = P.x10 or P.m4td. */
export function dims(P, belly, X = P.x10) {
  const [bw, bh, bl] = X.body, r = X.rotorR;
  const half = X.wheelbase && X.frontRear / 2;
  return {
    X, bw, bh, bl, r, belly,
    // X10: rotor tips touch the published envelope. M4TD: motors on the published wheelbase.
    rotor: half ? { x: Math.sqrt((X.wheelbase / 2) ** 2 - half ** 2), z: half } : { x: X.width / 2 - r, z: X.length / 2 - r },
    feetY: belly - X.legH,
    legs: [[-bw / 2 + 15, -bl / 2 + 40], [bw / 2 - 15, -bl / 2 + 40], [-bw / 2 + 15, bl / 2 - 40], [bw / 2 - 15, bl / 2 - 40]],
  };
}

/** Drone tab layout, ground at y = 0: the pouch hangs 68 mm under the cartridge centre, 25 mm clear of the ground. */
export function standalone(P, X = P.x10) {
  const cartY = 68 + 25;
  const plateBottom = cartY + P.cartridge.h / 2 + 14; // same gap as the dock adapter (rail block on top of the cartridge)
  return { ...dims(P, plateBottom + P.adapter.t + 2, X), cartY, plateBottom };
}

/** Fuselage, cameras, short legs and label, in belly-local coordinates. */
export function addBody(g, d) {
  const { bw, bh, bl, belly, feetY, legs } = d;
  add(g, rbox(bw, bh, bl, 22, 4), shell, [0, bh / 2, 0]);                                // fuselage
  add(g, rbox(bw - 30, bh - 30, 40, 12), shell, [0, bh / 2 - 6, bl / 2 + 12]);             // nose pod
  add(g, cyl(17, 6, 32), M.glass, [0, bh / 2 - 6, bl / 2 + 32], [Math.PI / 2, 0, 0]);       // main camera
  for (const [x, z] of [[-40, 100], [40, 100], [-40, -100], [40, -100]]) add(g, cyl(6, 3, 20), M.glass, [x, bh + 0.5, z]); // nav cameras (generic)
  for (const [x, z] of [[-40, 100], [40, -100]]) add(g, cyl(6, 3, 20), M.glass, [x, -0.5, z]);
  for (const [x, z] of legs) add(g, cyl(6, belly - feetY, 16), shell, [x, -(belly - feetY) / 2, z]); // short landing legs
  add(g, new THREE.PlaneGeometry(90, 30), labelMaterial(['X10-CLASS', 'Approximate · published envelope'], { w: 512, h: 170 }), [0, bh + 0.6, -20], [-Math.PI / 2, 0, 0]);
}

/** One folding arm (pivot at the body) with its motor; the propeller is a child at userData.prop so it can spin. */
export function arm(d, sx, sz) {
  const { bw, bh, bl, r, rotor } = d;
  const piv = [sx * (bw / 2 - 12), bh - 26, sz * (bl / 2 - 50)];
  const rel = ([x, y, z]) => [x - piv[0], y - piv[1], z - piv[2]];
  const [rx, rz, my] = [sx * rotor.x, sz * rotor.z, bh - 8];
  const pivot = new THREE.Group();
  add(pivot, tube([rel(piv), rel([sx * (bw / 2 + 40), bh - 14, sz * (bl / 2 + 10)]), rel([rx, my - 14, rz])], 9, 24), shell);
  add(pivot, cyl(19, 22, 24), M.aluDark, rel([rx, my, rz]));                                // motor
  finish(pivot);
  const prop = new THREE.Group();
  add(prop, cyl(6, 6, 16), M.alu);                                                         // hub
  for (const a of [0, Math.PI]) add(prop, rbox(r - 12, 2.4, 22, 1), propMat, [Math.cos(a + sx) * (r / 2), 0, Math.sin(a + sx) * (r / 2)], [0, -(a + sx), 0.06]);
  add(prop, cyl(r, 0.6, 48), disc);                                                        // propeller sweep
  finish(prop);
  prop.position.set(...rel([rx, my + 14, rz]));
  pivot.add(prop);
  pivot.position.set(...piv);
  pivot.userData = { prop, sx, sz };
  return pivot;
}
