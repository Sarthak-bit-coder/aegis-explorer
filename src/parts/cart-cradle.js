import { part, add, rbox, screw, finish, M } from './_kit.js';

// Open PLA frame under the housing that keeps the pouch square until release.
export function build(P) {
  const [l, h, w] = P.cartridge.cradle; // 110 x 70 x 40 (length, width, height)
  const g = part([0, -P.cartridge.h / 2 - w / 2, 0]);
  const y = w / 2 - 2, bar = 5;
  for (const yy of [y, -y]) {
    for (const z of [-h / 2 + bar / 2, h / 2 - bar / 2]) add(g, rbox(l, 4, bar, 1.2), M.plaGray, [0, yy, z]);
    for (const x of [-l / 2 + bar / 2, l / 2 - bar / 2]) add(g, rbox(bar, 4, h, 1.2), M.plaGray, [x, yy, 0]);
  }
  for (const x of [-l / 2 + bar / 2, l / 2 - bar / 2]) for (const z of [-h / 2 + bar / 2, h / 2 - bar / 2]) add(g, rbox(bar, w, bar, 1.2), M.plaGray, [x, 0, z]);
  for (const x of [-20, 20]) add(g, rbox(bar, 3, h, 1), M.plaGray, [x, -y, 0]); // floor slats
  for (const x of [-l / 2 + bar / 2, l / 2 - bar / 2]) screw(g, [x, -y - 2, 0], [Math.PI, 0, 0]);
  return finish(g);
}
