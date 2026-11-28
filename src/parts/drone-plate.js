import { part, finish } from './_kit.js';
import { standalone } from './_drone.js';
import { addPlate } from './_bracket.js';

// Drone tab: the bracket's belly plate with the standard Aegis rail. Shared by both mounting options.
export function build(P) {
  const d = standalone(P);
  const g = part([0, d.plateBottom, 0]);
  addPlate(g, P, d);
  return finish(g);
}
