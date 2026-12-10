import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { enclosure } from './_enclosure.js';

// Two side panels and a back panel of 6 mm birch plywood around the base, with two steel magnet catches on the right front edge.
export function build(P) {
  const { L, h, w, d, offsetX, E } = enclosure(P), t = E.panelT;
  const g = part([offsetX, L.baseTop, 0]);
  for (const s of [-1, 1]) add(g, rbox(t, h, d, 1), M.panel, [s * (w / 2 + t / 2), h / 2, 0]);        // sides
  add(g, rbox(w, h, t, 1), M.panel, [0, h / 2, -d / 2 - t / 2]);                                      // back
  for (const y of [h * 0.25, h * 0.75]) add(g, cyl(5, 3, 24), M.steel, [w / 2 + t / 2, y, d / 2 + 0.5], [Math.PI / 2, 0, 0]); // catches
  return finish(g);
}
