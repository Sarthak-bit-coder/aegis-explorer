import { part, finish } from './_kit.js';
import { standalone } from './_drone.js';
import { addPlate, addClamps, addLegs } from './_bracket.js';

// Drone tab: the Matrice 4TD bracket. Same Aegis rail as every plate, sized to the narrower body, with clamp bands
// and leg extenders so the hanging cartridge clears the ground. Only this part changes per drone model.
export function build(P) {
  const d = standalone(P, P.m4td);
  const g = part([0, d.plateBottom, 0]);
  addPlate(g, P, d);
  addClamps(g, d, d.belly - d.plateBottom);
  addLegs(g, { ...d, legs: [[-d.bw / 2 - 10, -60], [d.bw / 2 + 10, -60], [-d.bw / 2 - 10, 60], [d.bw / 2 + 10, 60]] }, d.plateBottom, 0);
  return finish(g);
}
