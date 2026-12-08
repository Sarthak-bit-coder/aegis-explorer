import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { enclosure } from './_enclosure.js';

// Clear acrylic front door, 3 mm. Its origin is the hinge axis (left outer edge) so the whole door swings about it;
// two neodymium magnets on the free edge meet the steel catches on the right panel.
export function build(P) {
  const { hinge, doorW, doorH, E } = enclosure(P);
  const g = part([hinge.x, hinge.y, hinge.z]);
  add(g, rbox(doorW, doorH, E.doorT, 1), M.acrylic, [E.doorGap + doorW / 2, E.doorGap + doorH / 2, 0]);
  for (const y of [doorH * 0.25, doorH * 0.75]) add(g, cyl(5, 3, 24), M.steel, [E.doorGap + doorW - 5, y + E.doorGap, -E.doorT / 2 - 1], [Math.PI / 2, 0, 0]);
  return finish(g);
}
