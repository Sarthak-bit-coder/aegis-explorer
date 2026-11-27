import { part, add, rbox, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed drop bracket under the deck that holds the NFC reader beside the lift path.
export function build(P) {
  const L = layout(P);
  const g = part([P.layout.nfcMountX, L.deckBottom, 0]);
  add(g, rbox(40, 4, 70, 1.5), M.pla, [0, -2, 0]);
  add(g, rbox(8, 76, 50, 2), M.pla, [0, -40, 0]);
  for (const z of [-28, 28]) screw(g, [-12, -4, z], [Math.PI, 0, 0]);
  return finish(g);
}
