import { part, finish } from './_kit.js';
import { layout } from './_dock.js';
import { nema17Real as nema17 } from './real.js';

// Carousel NEMA 17 inside its bracket, shaft up into the disc hub.
export function build(P) {
  const L = layout(P);
  const g = part([L.carouselX, L.baseTop + 22, 0]);
  nema17(g, [0, 0, 0], { shaft: 24 });
  return finish(g);
}
