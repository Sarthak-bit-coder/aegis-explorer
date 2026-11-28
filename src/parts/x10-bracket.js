import { part, add, rbox, cyl, extrude, screw, finish, M } from './_kit.js';
import { x10 } from './_x10.js';

// Proposed clamp-on bracket: belly plate with the standard Aegis female rail, two padded bands
// around the body, and leg extenders so the hanging cartridge clears the deck and the ground.
export function build(P) {
  const { L, bw, bh, belly, feetY, legs } = x10(P);
  const t = P.adapter.t, rail = P.adapter.railLength;
  const g = part([0, L.adapterBottom, 0]);
  add(g, rbox(bw - 20, t, 200, 3), M.petg, [0, t / 2, 0]);                          // belly plate
  add(g, rbox(bw - 24, 2, 196, 1), M.rubber, [0, t + 1, 0]);                         // pad
  for (const side of [-1, 1]) {                                                       // female dovetail lips (same as the adapter plate)
    const lip = [[side * 17, 0], [side * 30, 0], [side * 30, -10], [side * 11.5, -10]];
    add(g, extrude(side > 0 ? lip : lip.reverse(), rail + 6, 0.5), M.petg);
  }
  add(g, rbox(2, 6, 14, 0.5), M.chip, [-30.2, -5, 40]);                              // release pin window
  const up = belly - L.adapterBottom;
  for (const z of [-70, 70]) {                                                        // two clamp bands around the fuselage
    for (const s of [-1, 1]) {
      add(g, rbox(6, bh + 6, 28, 2), M.petg, [s * (bw / 2 + 4), up + bh / 2, z]);
      add(g, rbox(2, bh, 26, 1), M.rubber, [s * (bw / 2 + 0.5), up + bh / 2, z]);
    }
    add(g, rbox(bw + 14, 6, 28, 2), M.petg, [0, up + bh + 3, z]);
    add(g, rbox(18, 8, 18, 2), M.petgRed, [bw / 2 + 8, up + bh - 6, z]);             // cam buckle
    screw(g, [bw / 2 + 7, up + bh + 6, z]);
  }
  const reach = feetY - (L.deckTop + 18);                                             // down to the funnel slope
  for (const [x, z] of legs) {
    add(g, cyl(8, 16, 20), M.petg, [x, feetY - L.adapterBottom + 4, z]);             // socket on the drone's foot
    add(g, cyl(6, reach, 16), M.petg, [x, feetY - L.adapterBottom - reach / 2, z]);
    add(g, cyl(10, 5, 20), M.rubber, [x, feetY - L.adapterBottom - reach - 2, z]);   // foot pad
  }
  for (const x of [-35, 35]) for (const z of [-90, 90]) screw(g, [x, 0, z], [Math.PI, 0, 0]);
  return finish(g);
}
