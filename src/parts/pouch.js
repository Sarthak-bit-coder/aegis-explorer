import { part, add, rbox, THREE, finish, M } from './_kit.js';

// The payload pouch, the only part that drops. Contents vary by module.
export function build(P) {
  const g = part([0, -P.cartridge.h / 2 - 24, 0]);
  add(g, rbox(100, 28, 60, 7, 4), M.silicone);
  add(g, rbox(88, 1, 2.4, 0.5), M.rubber, [4, 14, 0]);                                     // zip
  add(g, rbox(34, 12, 0.6, 1), M.white, [22, 0, 30.1]);                                     // ID patch
  add(g, new THREE.TorusGeometry(4.5, 1.1, 8, 24), M.rubber, [-31, 17, 0]);                 // webbing loop
  return finish(g);
}
