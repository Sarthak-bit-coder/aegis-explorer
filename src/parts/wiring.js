import { part, add, tube, finish, M } from './_kit.js';
import { routes } from './_routes.js';

// Power and signal runs between the boards, motors, servos and sensors (simplified routes).
export function build(P) {
  const g = part([0, 0, 0]);
  for (const r of routes(P)) add(g, tube(r.pts, r.r, 80), M[r.mat]);
  return finish(g);
}
