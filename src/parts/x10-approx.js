import { part, finish } from './_kit.js';
import { addBody, arm } from './_drone.js';
import { x10 } from './_x10.js';

// Generic X10-class quadcopter in the dock (see _drone.js). Static: arms and props merged.
export function build(P) {
  const d = x10(P);
  const g = part([0, d.belly, 0]);
  addBody(g, d);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(arm(d, sx, sz));
  return finish(g);
}
