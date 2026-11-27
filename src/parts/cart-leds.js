import { part, add, cyl, THREE, finish, M } from './_kit.js';

// Red (armed) and green (ready) 3 mm LEDs in the +x end wall.
export function build(P) {
  const g = part([P.cartridge.l / 2 - 2, 6, 12]);
  for (const [z, mat] of [[4, M.ledRed], [-4, M.ledGreen]]) {
    add(g, cyl(1.5, 4, 16), mat, [0, 0, z], [0, 0, -Math.PI / 2]);
    add(g, new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat, [2, 0, z], [0, 0, -Math.PI / 2]);
    add(g, new THREE.TorusGeometry(1.9, 0.35, 6, 20), M.rubber, [1.4, 0, z], [0, Math.PI / 2, 0]);
  }
  return finish(g);
}
