import { part, add, rbox, cyl, screw, silk, finish, M } from './_kit.js';
import { D, holeDisc, plug, wire } from './real.js';
import { layout } from './_dock.js';

export const armPivot = (P, side) => {
  const L = layout(P);
  return [side * (P.arms.mockPlate / 2 + P.layout.armPivotOffset), L.dronePlateY - 2, -P.arms.length / 2];
};

// Two DS3218 servos (standard size, same body as the MG996R) on printed towers at the deck's back corners; their horns are the arm pivots.
export function build(P) {
  const L = layout(P);
  const g = part([0, L.deckTop, 0]);
  for (const side of [-1, 1]) {
    const [x, y, z] = armPivot(P, side);
    const top = y - L.deckTop;
    add(g, rbox(40, 37, 20, 2), M.chip, [x, top - 24, z]);                    // servo body (shaft up)
    add(g, rbox(54, 2.5, 20, 0.8), M.chip, [x, top - 14, z]);                 // mounting ears
    add(g, cyl(6, 6, 24), M.white, [x - side * 10, top - 3, z]);              // output spline
    add(g, rbox(30, top - 42, 30, 3), M.petg, [x, (top - 42) / 2, z]);        // printed tower
    wire(g, [[x, top - 30, z - 10], [x, top - 30, z - 16], [x + 4, top - 28, z - 20]], 0.9, M.wireBlack, { tip: false });
    plug(g, [x + 6.5, top - 28, z - 20], 3, 2.54, M.chip);
    for (const sx of [-1, 1]) for (const dz of [-6, 6]) holeDisc(g, [x + sx * D.ds3218.earHoleSpacing / 2, top - 12.7, z + dz], D.ds3218.earHoleD);
    silk(g, 'DS3218', 22, 5, [x, top - 26, z + 10.1], { rot: [0, 0, 0] });
    for (const dz of [-6, 6]) screw(g, [x + 23, top - 12.75, z + dz]), screw(g, [x - 23, top - 12.75, z + dz]);
  }
  return finish(g);
}
