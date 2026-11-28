import { add, rbox, cyl, extrude, screw, M } from './_kit.js';

// Pieces of the proposed X10 bracket, in plate-local coordinates (y = 0 is the underside of the plate).

/** Belly plate with the standard Aegis female rail (same lips as the adapter plate) and the release-pin window. */
export function addPlate(g, P, d) {
  const t = P.adapter.t, rail = P.adapter.railLength;
  add(g, rbox(d.bw - 20, t, 200, 3), M.petg, [0, t / 2, 0]);
  add(g, rbox(d.bw - 24, 2, 196, 1), M.rubber, [0, t + 1, 0]);                          // pad against the belly
  for (const side of [-1, 1]) {
    const lip = [[side * 17, 0], [side * 30, 0], [side * 30, -10], [side * 11.5, -10]];
    add(g, extrude(side > 0 ? lip : lip.reverse(), rail + 6, 0.5), M.petg);
  }
  add(g, rbox(2, 6, 14, 0.5), M.chip, [-30.2, -5, 40]);                                 // window the cartridge catch clicks into
  for (const x of [-35, 35]) for (const z of [-90, 90]) screw(g, [x, 0, z], [Math.PI, 0, 0]);
}

/** Two padded bands around the fuselage with cam buckles. `up` = belly height above the plate underside. */
export function addClamps(g, d, up) {
  const { bw, bh } = d;
  for (const z of [-70, 70]) {
    for (const s of [-1, 1]) {
      add(g, rbox(6, bh + 6, 28, 2), M.petg, [s * (bw / 2 + 4), up + bh / 2, z]);
      add(g, rbox(2, bh, 26, 1), M.rubber, [s * (bw / 2 + 0.5), up + bh / 2, z]);
    }
    add(g, rbox(bw + 14, 6, 28, 2), M.petg, [0, up + bh + 3, z]);
    add(g, rbox(18, 8, 18, 2), M.petgRed, [bw / 2 + 8, up + bh - 6, z]);               // cam buckle
    screw(g, [bw / 2 + 7, up + bh + 6, z]);
  }
}

/** Leg extenders: a socket on each drone foot, a tube down to `groundY`, and a rubber foot. */
export function addLegs(g, d, plateBottom, groundY) {
  const top = d.feetY - plateBottom, reach = d.feetY - groundY - 5;
  for (const [x, z] of d.legs) {
    add(g, cyl(8, 16, 20), M.petg, [x, top + 4, z]);
    add(g, cyl(6, reach, 16), M.petg, [x, top - reach / 2, z]);
    add(g, cyl(10, 5, 20), M.rubber, [x, top - reach - 2, z]);
  }
}
