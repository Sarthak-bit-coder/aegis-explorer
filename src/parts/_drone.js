import { THREE, M, add, rbox, cyl, finish } from './_kit.js';
import { S, x10Arm, x10Body, X10_PIVOT } from '../show/drones.js';
import { labelMaterial } from '../engine/materials.js';

// Generic X10-class quadcopter sized to Skydio's published envelope (790 x 650 x 145 mm unfolded
// with propellers). Not Skydio's design: no logos, and the real attachment points are not modelled.
// Shared by the Dock tab (x10-approx) and the Drone tab (drone-body, drone-arms).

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

/** Drone tab layout: the mount's feet stand at y = 0, so every drone's belly is P.mount.height up. */
export function standalone(P, X = P.x10) {
  return { ...dims(P, P.mount.height, X), cartY: P.mount.height - P.mount.drop };
}

/** Two 25 mm hook-and-loop straps round the body, through the slots in the saddle. Belly-local coordinates. */
export function addStraps(g, d, strapZ, P) {
  const { bw, bh } = d, t = 1.6, w = P.mount.strapW;
  for (const s of [-1, 1]) {
    const z = s * strapZ;
    for (const x of [-1, 1]) add(g, rbox(t, bh, w, 0.6), M.rubber, [x * (bw / 2 + 1), bh / 2, z]);
    add(g, rbox(bw + 2, t, w, 0.6), M.rubber, [0, bh + 1, z]);
    for (const x of [-1, 1]) add(g, rbox(bw / 2 - 36, t, w, 0.6), M.rubber, [x * (bw / 4 + 18), -1, z]);
    add(g, rbox(t + 2, 30, w + 2, 1), M.petgRed, [bw / 2 + 2, bh / 2, z]); // overlap tab, red so it is easy to check
  }
}

/** Fuselage, cameras, short legs and label, in belly-local coordinates. The shape is shared with the homepage. */
export function addBody(g, d) {
  const { belly, feetY, legs } = d;
  x10Body(g);
  for (const [x, z] of legs) add(g, cyl(6, belly - feetY, 16), S.trim, [x, -(belly - feetY) / 2, z]); // short landing legs
  add(g, new THREE.PlaneGeometry(84, 28), labelMaterial(['X10-CLASS', 'Approximate · published envelope'], { w: 512, h: 170 }), [0, 97.6, -20], [-Math.PI / 2, 0, 0]);
}

/** One folding arm (pivot at the body) with its motor; the propeller is a child at userData.prop so it can spin. */
export function arm(d, sx, sz) {
  const piv = X10_PIVOT(sx, sz), pivot = new THREE.Group(), g = new THREE.Group();
  g.position.set(...piv).negate(); pivot.add(g); x10Arm(g, sx, sz);
  const prop = g.getObjectByName('prop'); prop.removeFromParent(); prop.position.add(g.position);
  finish(pivot); finish(prop); pivot.add(prop);
  pivot.position.set(...piv);
  pivot.userData = { prop, sx, sz };
  return pivot;
}
