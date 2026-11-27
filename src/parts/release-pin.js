import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { PIN_SPOT } from './release-pin-holder.js';

export const PIN_TRAVEL = 12; // mm the pin moves in to press the catch

// MG90S on the holder with a steel push pin aimed at the cartridge's mount catch.
export function build(P) {
  const L = layout(P);
  const g = part([PIN_SPOT[0], L.adapterBottom + 2, PIN_SPOT[1]]);
  add(g, rbox(22.8, 12.2, 22.5, 0.8), M.servoBlue, [0, -2, 0]);
  add(g, rbox(32.5, 2.5, 22.5, 0.5), M.servoBlue, [0, -5, 0]);
  add(g, cyl(2.2, 5, 16), M.white, [6, 5.5, 0]);
  add(g, cyl(1.5, 64, 16), M.steel, [42, 0, 0], [0, 0, Math.PI / 2]);
  add(g, rbox(8, 8, 8, 1.5), M.petg, [14, 0, 0]); // pin guide
  return finish(g);
}
