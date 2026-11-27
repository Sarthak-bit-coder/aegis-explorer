import { part, add, extrude, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// 420 x 420 landing deck with the swap opening (90 across x, 150 along z) over the lift axis.
export function build(P) {
  const L = layout(P), h = P.deck.w / 2, [oz, ox] = P.deck.opening;
  const g = part([0, L.deckBottom, 0]);
  const outline = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const hole = [[-ox / 2, -oz / 2], [-ox / 2, oz / 2], [ox / 2, oz / 2], [ox / 2, -oz / 2]];
  add(g, extrude(outline, P.deck.t, 0.8, [hole]), M.ply, [0, P.deck.t / 2, 0], [-Math.PI / 2, 0, 0]);
  return finish(g);
}
