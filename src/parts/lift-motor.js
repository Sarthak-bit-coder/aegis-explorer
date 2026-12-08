import { part, finish } from './_kit.js';
import { layout } from './_dock.js';
import { nema17Real as nema17 } from './real.js';

// Lift NEMA 17 on the base at the lift tower (placeholder position beside the carousel).
export function build(P) {
  const L = layout(P);
  const g = part([L.towerX, L.baseTop, 0]);
  nema17(g, [0, 0, 0], { shaft: 22 });
  return finish(g);
}
