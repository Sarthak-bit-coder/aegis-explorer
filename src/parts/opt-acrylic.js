import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Optional clear acrylic side panels around the base (left, right, back); the front stays open.
export function build(P) {
  const L = layout(P), { w, d, offsetX } = P.base, h = L.deckBottom - L.baseTop, t = 3;
  const g = part([offsetX, L.baseTop, 0]);
  add(g, rbox(t, h, d, 1), M.acrylic, [-w / 2 - t / 2, h / 2, 0]);
  add(g, rbox(t, h, d, 1), M.acrylic, [w / 2 + t / 2, h / 2, 0]);
  add(g, rbox(w, h, t, 1), M.acrylic, [0, h / 2, -d / 2 - t / 2]);
  for (const y of [20, h - 20]) {
    for (const z of [-d / 2 + 20, d / 2 - 20]) for (const s of [-1, 1]) screw(g, [s * (w / 2 + t), y, z], [0, 0, -s * Math.PI / 2]);
    for (const x of [-w / 2 + 20, w / 2 - 20]) screw(g, [x, y, -d / 2 - t], [-Math.PI / 2, 0, 0]);
  }
  return finish(g);
}
