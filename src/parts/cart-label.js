import { part, add, THREE } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';

// Sticker on the front face of the lower half. Sample module ID.
export function build(P, lines = ['BLD-01  Bleed control', 'Sample ID · fictional']) {
  const { h, w } = P.cartridge;
  const g = part([-6, -h / 4, w / 2 + 0.15]);
  add(g, new THREE.PlaneGeometry(84, 21), labelMaterial(lines));
  return g;
}
