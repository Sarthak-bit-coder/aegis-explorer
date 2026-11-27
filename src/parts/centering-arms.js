import { THREE, add, rbox, cyl, screw, finish, M } from './_kit.js';
import { armPivot } from './arm-servos.js';

export const ARM_OPEN = 0.55; // radians each arm swings out when open

/** One arm, pivoting about its servo horn. Exported so the Swap view can turn each arm. */
export function buildArm(P, side) {
  const len = P.arms.length;
  const pivot = new THREE.Group();
  pivot.position.set(...armPivot(P, side));
  pivot.position.x -= side * 10; // spline axis
  const inner = side * (P.arms.mockPlate / 2 + 2) - pivot.position.x; // pad touches the plate edge when closed
  add(pivot, cyl(9, 6, 24), M.pla, [0, 3, 0]);
  add(pivot, rbox(16, 10, len, 3), M.pla, [inner / 2 + side * 4, 4, len / 2]);
  add(pivot, rbox(8, 18, len - 40, 2), M.rubber, [inner + side * 1, 4, len / 2 + 10]);
  screw(pivot, [0, 6, 0]);
  return finish(pivot);
}

// Two 220 mm centering arms, shown closed (drone squared over the swap point).
export function build(P) {
  const g = new THREE.Group();
  for (const side of [-1, 1]) g.add(buildArm(P, side));
  return g;
}
