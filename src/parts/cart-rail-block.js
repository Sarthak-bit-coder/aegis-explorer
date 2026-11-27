import { part, add, rbox, extrude, cyl, finish, M } from './_kit.js';

// Standard Aegis dovetail: a base pad plus a 100 mm dovetail that slides into the adapter rail.
export function build(P) {
  const { h } = P.cartridge;
  const len = P.adapter.railLength;
  const g = part([0, h / 2, 0]);
  add(g, extrude([[-11, 4], [11, 4], [17, 14], [-17, 14]], len, 0.6), M.petg, [0, 0, 0], [0, Math.PI / 2, 0]);
  add(g, rbox(len + 10, 4, 40, 1.5), M.petg, [0, 2, 0]);
  for (const x of [-30, 30]) add(g, cyl(2.8, 0.5, 20), M.steel, [x, 14.4, 0]); // countersunk screw heads, flush
  add(g, rbox(6, 6, 22, 1), M.petg, [len / 2 + 2, 7, 0]); // end stop
  return finish(g);
}
