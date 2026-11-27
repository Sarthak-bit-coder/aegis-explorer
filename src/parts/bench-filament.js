import { part, finish, M } from './_kit.js';
import { SPOT, spool, tag } from './_bench.js';

// Four PLA spools (white) and two PETG spools (black), stacked flat on the bench.
export function build() {
  const g = part([SPOT.pla[0], 0, 0]);
  for (let i = 0; i < 4; i++) spool(g, [0, i * 67, SPOT.pla[1]], M.pla);
  for (let i = 0; i < 2; i++) spool(g, [0, i * 67, SPOT.petg[1]], M.petg);
  tag(g, 'PLA 4 x 1 kg', [0, 0.5, SPOT.pla[1] - 118], 90);
  tag(g, 'PETG 2 x 1 kg', [0, 0.5, SPOT.petg[1] + 118], 90);
  return finish(g);
}
