import { add, rbox, cyl, extrude, M } from './_kit.js';

// Pieces of the proposed strap-on bracket, in plate-local coordinates (y = 0 is the underside of the plate). The printable
// version is droneBracket() in src/print/dockParts.js; both read P.bracket.

/** Thin frame with the standard Aegis female rail (same lips as the adapter plate) and foam pads against the belly. */
export function addPlate(g, P) {
  const { width, length, t } = P.bracket, rail = P.adapter.railLength;
  for (const s of [-1, 1]) {
    add(g, rbox(20, t, length, 1), M.petg, [s * 22, t / 2, 0]);                          // side beams over the lips
    add(g, rbox(3, t, length - 12, 1), M.petg, [s * (width / 2 - 1.5), t / 2, 0]);        // outer edge, outside the strap slots
    const lip = [[s * 17, 0], [s * 30, 0], [s * 30, -10], [s * 11.5, -10]];
    add(g, extrude(s > 0 ? lip : lip.reverse(), rail + 6, 0.5), M.petg);
  }
  for (const z of [-length / 2 + 4, -length / 2 + 33, length / 2 - 33, length / 2 - 4]) add(g, rbox(width - 4, t, 7, 1), M.petg, [0, t / 2, z]);
  for (const x of [-22, 22]) for (const z of [-50, 50]) add(g, rbox(14, 7, 14, 1), M.rubber, [x, t + 3.5, z]);
  add(g, rbox(2, 6, 14, 0.5), M.chip, [-30.2, -5, 40]);                                 // window the cartridge catch clicks into
}

/** Two 25 mm hook-and-loop straps round the fuselage. `up` = belly height above the plate underside. */
export function addClamps(g, d, up, P) {
  const { bw, bh } = d, t = 1.6;
  for (const s of [-1, 1]) {
    const z = s * P.bracket.drones[d.X === P.m4td ? 'm4td' : 'x10'].strapZ;
    for (const x of [-1, 1]) add(g, rbox(t, bh, 25, 0.6), M.rubber, [x * (bw / 2 + 1), up + bh / 2, z]);
    add(g, rbox(bw + 2, t, 25, 0.6), M.rubber, [0, up + bh + 1, z]);
    for (const x of [-1, 1]) add(g, rbox(bw / 2 - 37, t, 25, 0.6), M.rubber, [x * (bw / 4 + 18.5), up - 1, z]);
    add(g, rbox(t + 2, 30, 27, 1), M.petgRed, [bw / 2 + 2, up + bh / 2, z]);             // overlap tab, red so it is easy to check
  }
}

/** Leg extenders: a small socket on each drone foot, a carbon tube down to `groundY`, and a rubber foot. */
export function addLegs(g, d, plateBottom, groundY) {
  const top = d.feetY - plateBottom, reach = d.feetY - groundY - 4;
  for (const [x, z] of d.legs) {
    add(g, cyl(7.5, 14, 20), M.petg, [x, top + 3, z]);
    add(g, cyl(3, reach, 16), M.chip, [x, top - reach / 2, z]);
    add(g, cyl(6, 4, 20), M.rubber, [x, top - reach - 2, z]);
  }
}
