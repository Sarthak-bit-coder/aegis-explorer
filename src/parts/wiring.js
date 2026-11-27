import { part, add, tube, finish, M } from './_kit.js';
import { routes } from './_routes.js';

// The dock harness: every wired link in src/data/wiring.js, colour-coded by signal (simplified routes).
export function build(P) {
  const g = part([0, 0, 0]);
  for (const wires of Object.values(routes(P))) for (const w of wires) add(g, tube(w.pts, w.r, 90), M[w.mat]);
  return finish(g);
}
