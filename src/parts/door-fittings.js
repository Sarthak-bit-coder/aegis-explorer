import { part, add, rbox, cyl, screw, finish, M } from './_kit.js';
import { enclosure } from './_enclosure.js';

// Printed fittings that ride on the door: the door-side hinge knuckles and a vertical bar handle on the free edge.
export function build(P) {
  const { hinge, h, doorW, E } = enclosure(P), grip = E.handle;
  const g = part([hinge.x, hinge.y, hinge.z]);
  for (const y of [h * 0.2, h * 0.8]) {
    add(g, cyl(4.5, 34, 24), M.petg, [2, y + 36, 0]);                                              // door knuckle, stacked above the fixed one
    add(g, rbox(24, 34, 5, 1.5), M.petg, [E.doorGap + 12, y + 36, E.doorT / 2 + 2.5]);            // leaf on the door's outer face
    screw(g, [E.doorGap + 12, y + 36, E.doorT / 2 + 5], [-Math.PI / 2, 0, 0]);
  }
  const x = E.doorGap + doorW - 22, z = E.doorT / 2 + grip.standoff;
  add(g, rbox(grip.w, grip.len, 12, 4, 4), M.petg, [x, h / 2, z]);                                  // bar
  for (const dy of [-grip.len / 2 + 12, grip.len / 2 - 12]) {
    add(g, cyl(4, grip.standoff, 20), M.petg, [x, h / 2 + dy, E.doorT / 2 + grip.standoff / 2], [Math.PI / 2, 0, 0]);
    screw(g, [x, h / 2 + dy, E.doorT / 2], [-Math.PI / 2, 0, 0]);
  }
  return finish(g);
}
