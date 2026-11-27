import { part, add, lathe, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed landing funnel ring: sloped sides that guide the drone toward the swap opening.
export function build(P) {
  const L = layout(P), R = P.funnel.outer / 2, H = P.funnel.height;
  const [oz, ox] = P.deck.opening;
  const r0 = Math.hypot(oz / 2, ox / 2) + 6; // inner edge clears the opening corners
  const g = part([0, L.deckTop, 0]);
  add(g, lathe([[r0, 0], [r0, 3], [R - 14, H - 2], [R - 10, H], [R - 4, H], [R, H - 4], [R, 0], [r0, 0]].reverse(), 96), M.pla);
  return finish(g);
}
