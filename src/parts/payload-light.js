import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { POUCH_CENTRE } from './_payload.js';

// Optional fifth module contents: a small torch and a folded foil warming blanket.
export function build(P) {
  const g = part(POUCH_CENTRE(P));
  add(g, rbox(70, 12, 46, 3), M.brass, [-10, -4, 0]);                       // foil blanket (gold side out)
  add(g, cyl(9, 56, 24), M.aluDark, [8, 8, 0], [0, 0, Math.PI / 2]);        // torch body
  add(g, cyl(11, 10, 24), M.alu, [38, 8, 0], [0, 0, Math.PI / 2]);         // head
  add(g, cyl(9, 0.6, 24), M.ledGreen, [43.4, 8, 0], [0, 0, Math.PI / 2]);   // lens
  return finish(g);
}
