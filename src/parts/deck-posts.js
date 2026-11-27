import { part, add, rbox, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Four 20 x 20 posts at the deck corners.
export function build(P) {
  const L = layout(P), s = P.deck.post, h = L.deckBottom - L.baseTop, c = P.deck.w / 2 - s / 2 - 0;
  const g = part([0, L.baseTop, 0]);
  for (const x of [-c, c]) for (const z of [-c, c]) add(g, rbox(s, h, s, 1.5), M.ply, [x, h / 2, z]);
  return finish(g);
}
