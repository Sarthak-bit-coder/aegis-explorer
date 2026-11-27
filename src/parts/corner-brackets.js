import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Eight printed corner brackets: four square the posts to the base, four to the deck.
export function build(P) {
  const L = layout(P), s = P.deck.post, c = P.deck.w / 2 - s / 2;
  const g = part([0, L.baseTop, 0]);
  const bracket = (x, z, y, up) => {
    const dx = -Math.sign(x), dz = -Math.sign(z), k = up ? 1 : -1; // inward, and away from the plywood
    add(g, rbox(4, 30, 26, 1), M.pla, [x + dx * (s / 2 + 2), y + k * 15, z + dz * 3]);
    add(g, rbox(26, 30, 4, 1), M.pla, [x + dx * 3, y + k * 15, z + dz * (s / 2 + 2)]);
    add(g, rbox(30, 4, 30, 1), M.pla, [x + dx * (s / 2 + 15), y + k * 2, z + dz * (s / 2 + 15)]);
    screw(g, [x + dx * (s / 2 + 18), y + k * 4, z + dz * (s / 2 + 18)], up ? [0, 0, 0] : [Math.PI, 0, 0]);
  };
  const top = L.deckBottom - L.baseTop;
  for (const x of [-c, c]) for (const z of [-c, c]) { bracket(x, z, 0, true); bracket(x, z, top, false); }
  return finish(g);
}
