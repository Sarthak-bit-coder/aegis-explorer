import { part, finish } from './_kit.js';
import { standalone, addBody } from './_drone.js';

// Drone tab: fuselage, cameras and short legs of the generic X10-class drone (see _drone.js).
export function build(P) {
  const d = standalone(P);
  const g = part([0, d.belly, 0]);
  addBody(g, d);
  return finish(g);
}
