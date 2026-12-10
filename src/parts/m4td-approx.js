import { THREE, part, add, finish } from './_kit.js';
import { standalone } from './_drone.js';
import { BUILD } from '../show/drones.js';
import { labelMaterial } from '../engine/materials.js';

// Drone tab: a generic Matrice 4TD-class quadcopter on DJI's published wheelbase and body size, the same shape as the homepage.
// Not DJI's design: no logos, and the gimbal, legs and battery bay are placed by eye. Props are static (only the X10 folds and spins).
export function build(P) {
  const g = part([0, standalone(P, P.m4td).belly, 0]);
  g.add(BUILD.m4td());
  add(g, new THREE.PlaneGeometry(84, 28), labelMaterial(['M4TD-CLASS', 'Approximate · published size'], { w: 512, h: 170 }), [0, 124.6, -15], [-Math.PI / 2, 0, 0]);
  return finish(g);
}
