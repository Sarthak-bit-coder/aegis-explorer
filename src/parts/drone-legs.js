import { part, finish } from './_kit.js';
import { standalone } from './_drone.js';
import { addLegs } from './_bracket.js';

// Drone tab: leg extenders so the hanging cartridge and pouch clear the ground.
export function build(P) {
  const d = standalone(P);
  const g = part([0, d.plateBottom, 0]);
  addLegs(g, d, d.plateBottom, 0);
  return finish(g);
}
