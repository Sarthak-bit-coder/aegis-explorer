import { part, add, cyl, finish, M } from './_kit.js';
import { SPOT, organiser } from './_bench.js';

// M3 screw and nut kit in a compartment box: socket screws, nuts and washers.
export function build() {
  const g = part([SPOT.m3[0], 0, SPOT.m3[1]]);
  organiser(g, [120, 30, 160], 3, 4, (gg, [x, y, z], kind) => {
    if (kind === 0) { add(gg, cyl(2.75, 3, 12), M.steel, [x, y + 1, z]); add(gg, cyl(1.5, 10, 8), M.steel, [x, y - 4, z]); }
    else if (kind === 1) add(gg, cyl(3.2, 2.4, 6), M.steel, [x, y, z]); // hex nut
    else add(gg, cyl(3.5, 0.6, 16), M.steel, [x, y, z]);               // washer
  });
  return finish(g);
}
