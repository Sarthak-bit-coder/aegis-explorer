import { part, add, rbox, extrude, screw, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Printed PETG adapter plate for the X10 placeholder. Bolts under the drone and carries the female
// Aegis dovetail rail (100 mm). No wires: the cartridge powers itself.
export function build(P) {
  const L = layout(P), { length, width, t, railLength } = P.adapter;
  const g = part([0, L.adapterBottom, 0]);
  add(g, rbox(width, t, length, 3), M.petg, [0, t / 2, 0]);
  // Lips that hug the cartridge dovetail (34 wide at the top, 22 at the neck, 10 tall).
  for (const side of [-1, 1]) {
    const lip = [[side * 17, 0], [side * 30, 0], [side * 30, -10], [side * 11.5, -10]];
    add(g, extrude(side > 0 ? lip : lip.reverse(), railLength + 6, 0.5), M.petg);
  }
  add(g, rbox(2, 6, 14, 0.5), M.chip, [-30.2, -5, 40]);  // release pin window, in line with the catch
  for (const x of [-30, 30]) for (const z of [-75, 75]) screw(g, [x, 0, z], [Math.PI, 0, 0]);
  return finish(g);
}
