import { part, add, cyl, THREE, finish, M } from './_kit.js';

// NTAG 424 DNA sticker on the inside of the back wall: white disc with a copper coil.
export function build(P) {
  const g = part([-5, -12, -P.cartridge.w / 2 + 2.6]);
  add(g, cyl(12.5, 0.3, 40), M.white, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (const r of [9, 10, 11]) add(g, new THREE.TorusGeometry(r, 0.22, 4, 48), M.copper, [0, 0, 0.2]);
  return finish(g);
}
