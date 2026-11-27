import { part, add, cyl, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// Two 8 mm x 300 mm guide rods either side of the lead screw.
export function build(P) {
  const L = layout(P), { rodDia, rodLength, rodSpacing } = P.lift;
  const g = part([L.towerX, L.baseTop + 20, 0]);
  for (const z of [-rodSpacing / 2, rodSpacing / 2]) add(g, cyl(rodDia / 2, rodLength, 24), M.steel, [0, rodLength / 2, z]);
  return finish(g);
}
