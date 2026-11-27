import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

import { P as PARAMS } from '../params.js';
export const PIN_SPOT = PARAMS.layout.releasePin; // x, z beside the swap opening, in line with the cartridge's catch

// Printed post on the funnel that holds the release servo level with the mount catch.
export function build(P) {
  const L = layout(P), top = L.adapterBottom + 2 - L.deckTop - 10;
  const g = part([PIN_SPOT[0], L.deckTop, PIN_SPOT[1]]);
  add(g, rbox(22, top - 6, 22, 3), M.petg, [0, (top - 6) / 2 + 4, 0]);
  add(g, rbox(34, 8, 30, 2), M.petg, [0, top, 0]);
  add(g, rbox(40, 4, 34, 1.5), M.petg, [0, 6, 0]);
  for (const x of [-15, 15]) screw(g, [x, 8, 0]);
  return finish(g);
}
