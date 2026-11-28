import { part } from './_kit.js';
import { standalone, arm } from './_drone.js';

// Drone tab: four folding arms with motors; each propeller spins on its own (children kept separate).
export function build(P) {
  const d = standalone(P);
  const g = part([0, d.belly, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(arm(d, sx, sz));
  return g;
}
