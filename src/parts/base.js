import { part, add, rbox, cyl, finish, M } from './_kit.js';

// 600 x 420 x 20 plywood base, offset toward the carousel so the larger disc fits.
export function build(P) {
  const { w, d, t, offsetX } = P.base;
  const g = part([offsetX, 0, 0]);
  add(g, rbox(w, t, d, 2), M.ply, [0, t / 2, 0]);
  for (const x of [-w / 2 + 25, w / 2 - 25]) for (const z of [-d / 2 + 25, d / 2 - 25]) add(g, cyl(12, 3, 24), M.rubber, [x, -1.5, z]); // feet
  return finish(g);
}
