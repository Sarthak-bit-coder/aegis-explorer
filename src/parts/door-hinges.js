import { part, add, rbox, cyl, screw, finish, M } from './_kit.js';
import { enclosure } from './_enclosure.js';

// Two printed barrel hinges on the left panel's front edge (the fixed halves and the steel pin); the door-side halves are in door-fittings.
export function build(P) {
  const { hinge, h, E } = enclosure(P);
  const g = part([hinge.x, hinge.y, hinge.z]);
  for (const y of [h * 0.2, h * 0.8]) {
    add(g, rbox(24, 34, 5, 1.5), M.petg, [E.panelT + 12, y, -E.doorT / 2 - 2.5 - 1]);           // leaf screwed to the panel face
    add(g, cyl(4.5, 34, 24), M.petg, [2, y, 0]);                                                   // fixed knuckle
    add(g, cyl(1.5, 44, 12), M.steel, [2, y, 0]);                                                  // pin
    screw(g, [E.panelT + 12, y, -E.doorT / 2 - 5.5], [Math.PI / 2, 0, 0]);
  }
  return finish(g);
}
