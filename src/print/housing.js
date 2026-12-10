// Cartridge housing halves as printable solids. Modelled in a "half frame": X along the length, Y across the width,
// Z outward from the split plane (z = 0 at the split, z = H at the outer face). The assembly pose maps that frame into
// cartridge coordinates (see toAssembly); the print pose flips the half so its outer face lies on the bed.
import { PRINT } from './printParams.js';
import { cavity, roundedBlock, cylZ, boxMM, union, subtract, holeZ, holeX, holeY } from './csg.js';

/** Half frame to cartridge coordinates (Y up, origin at the housing centre). Upper: (x, z, -y). Lower: (x, -z, y). */
export const toAssembly = (half, [x, y, z]) => (half === 'upper' ? [x, z, -y] : [x, -z, y]);

function geom(P) {
  const { l, w, h, fillet } = P.cartridge, t = PRINT.wall;
  return { L: l, W: w, H: h / 2, r: fillet, f: PRINT.fillet, t, colX: l / 2 - 9, colY: w / 2 - 8, colR: 5 };
}

function shell(g) {
  return roundedBlock(g.L, g.W, g.H, g.r, g.f).subtract(cavity(g.L, g.W, g.H, g.r, g.t));
}

/** Corner columns, solid from the split plane to the floor, tied into both walls. */
function columns(g) {
  const out = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const cx = sx * g.colX, cy = sy * g.colY, ex = sx * (g.L / 2 - g.t + 0.5), ey = sy * (g.W / 2 - g.t + 0.5), zt = g.H - g.t + 0.5;
    out.push(cylZ(g.colR, 0, zt, cx, cy), boxMM([Math.min(cx, ex), Math.min(cy, ey), 0], [Math.max(cx, ex), Math.max(cy, ey), zt]));
  }
  return union(out);
}
export const CRADLE_BOSSES = [[51.5, 20], [-51.5, -20]]; // lower half frame: (x, width); width axis = cartridge z
export const RAIL_BOSSES = [[30, 0], [-30, 0]]; // upper half
const colCentres = (g) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => [sx * g.colX, sy * g.colY]);

/** hole record: kind, diameter, depth into the material, entry point and direction (half frame). */
const rec = (kind, d, depth, p, a, fastener = false) => ({ kind, d, depth, p, a, fastener });

export function lowerHalf(P) {
  const g = geom(P), pr = PRINT, s = P.cartridge.batterySled, zf = g.H - g.t; // zf: inner floor
  const holes = [];
  let m = shell(g).add(columns(g));
  const add = [];
  const slotY = [s.z - s.slot[0] / 2, s.z + s.slot[0] / 2], slotZ = [-s.y - s.slot[1] / 2, -s.y + s.slot[1] / 2];
  // Servo ear seats (MG90S at x = -42): a pillar under each mounting ear with a pilot hole for the ear screw.
  const sx = -42, tabZ = 7.25, earX = [[-60.5, -53.4 - PRINT.clearTight], [-30.6 + PRINT.clearTight, -23.5]];
  for (const [a, b] of earX) add.push(boxMM([a, -6.1, tabZ], [b, 6.1, zf + 0.5]));
  // Pogo pad boss inside, so the pocket for the pad board below leaves a solid floor.
  add.push(boxMM([22 - 8, -20, zf - 1.2], [22 + 8, 20, zf + 0.5]));
  // NFC tag locator ring on the inner back wall (tag disc 25 mm across).
  const wallIn = g.W / 2 - g.t;
  const ring = cylZ(13.6, 0, 1, 0, 0).rotate([90, 0, 0]).translate([-5, -wallIn + 0.2, 12]).subtract(cylZ(12.8, -1, 2, 0, 0).rotate([90, 0, 0]).translate([-5, -wallIn + 0.2, 12]));
  add.push(ring.intersect(boxMM([-40, -40, 0], [40, 40, g.H])));
  // Cradle bosses: two posts for the M3 screws that hold the cradle (screw from below through the floor, insert from the open side).
  for (const [cx, cy] of CRADLE_BOSSES) add.push(cylZ(4, 20, zf + 0.5, cx, cy));
  m = m.add(union(add));

  const cut = [];
  for (const [cx, cy] of CRADLE_BOSSES) {
    cut.push(holeZ(pr.m3.insertD, 19, 26.5, cx, cy), holeZ(pr.m3.clear, 26, g.H + 1, cx, cy));
    holes.push(rec('insert (cradle)', pr.m3.insertD, 6.5, [cx, cy, 20], [0, 0, 1], true), rec('screw clearance (cradle)', pr.m3.clear, g.H - 26.5, [cx, cy, 26.5], [0, 0, 1], true));
  }
  for (const [cx, cy] of colCentres(g)) { cut.push(holeZ(pr.m3.insertD, -1, pr.m3.insertDepth, cx, cy)); holes.push(rec('insert', pr.m3.insertD, pr.m3.insertDepth, [cx, cy, 0], [0, 0, 1], true)); }
  for (const x of [sx - 14, sx + 14]) { cut.push(holeZ(pr.m2pilot, tabZ - 0.01, tabZ + 6, x, 0)); holes.push(rec('servo pilot', pr.m2pilot, 6, [x, 0, tabZ], [0, 0, 1], true)); }
  const spline = 4.8 + 2 * pr.clearSlide;
  cut.push(holeZ(spline, zf - 1, g.H + 1, sx + 5, 0)); holes.push(rec('servo spline', spline, g.t, [sx + 5, 0, zf], [0, 0, 1]));
  for (const y of [-12, 12]) { cut.push(holeZ(2, zf - 2, g.H + 1, 22, y)); holes.push(rec('pogo lead', 2, g.t + 1.2, [22, y, zf - 1.2], [0, 0, 1])); }
  // Weight relief in the floor, only where the electronics tray covers it from inside.
  for (const [x0, x1, y0, y1] of [[-18, 11, -27, -16], [-18, 11, 16, 27], [-18, 11, -9, 9], [33, 46, -8, 12]]) cut.push(boxMM([x0, y0, zf - 1], [x1, y1, g.H + 1]));
  // Pad board pocket on the outer floor, 0.8 mm deep.
  cut.push(boxMM([22 - 7.3, -19.3, g.H - 0.8], [22 + 7.3, 19.3, g.H + 1]));
  // Label recess on the front wall, 0.2 mm deep.
  cut.push(boxMM([-6 - 42.3, g.W / 2 - 0.2, 15 - 10.8], [-6 + 42.3, g.W / 2 + 1, 15 + 10.8]));
  // Wire notches in the -x end wall at the split plane.
  for (const y of [-15, 15]) cut.push(boxMM([-g.L / 2 - 1, y - 2.5, -1], [-g.L / 2 + g.t + 0.5, y + 2.5, 3]));
  // Battery sled slot through the +x end wall.
  cut.push(boxMM([g.L / 2 - g.t - 0.5, slotY[0], slotZ[0]], [g.L / 2 + 1, slotY[1], slotZ[1]]));
  holes.push({ kind: 'slot', box: [[g.L / 2 - g.t, slotY[0], slotZ[0]], [g.L / 2, slotY[1], slotZ[1]]] });
  return { solid: subtract(m, cut), holes, half: 'lower' };
}

export function upperHalf(P) {
  const g = geom(P), pr = PRINT, zf = g.H - g.t;
  const holes = [];
  const bosses = RAIL_BOSSES.map(([cx, cy]) => cylZ(4.5, 20, zf + 0.5, cx, cy));
  const m = shell(g).add(columns(g)).add(union(bosses));
  const cut = [];
  for (const [cx, cy] of RAIL_BOSSES) {
    cut.push(holeZ(pr.m3.insertD, 19, 26.5, cx, cy), holeZ(pr.m3.clear, 26, g.H + 1, cx, cy));
    holes.push(rec('insert (rail)', pr.m3.insertD, 6.5, [cx, cy, 20], [0, 0, 1], true), rec('screw clearance (rail)', pr.m3.clear, g.H - 26.5, [cx, cy, 26.5], [0, 0, 1], true));
  }
  for (const [cx, cy] of colCentres(g)) {
    cut.push(holeZ(pr.m3.clear, -1, g.H + 1, cx, cy), holeZ(pr.m3.cbD, g.H - pr.m3.cbDepth, g.H + 1, cx, cy));
    holes.push(rec('screw clearance', pr.m3.clear, g.H - pr.m3.cbDepth, [cx, cy, g.H - pr.m3.cbDepth], [0, 0, -1], true), rec('counterbore', pr.m3.cbD, pr.m3.cbDepth, [cx, cy, g.H], [0, 0, -1]));
  }
  // Weight relief: the top panel where the rail pad covers it, and the long walls (covered by clear label film, 1 g).
  for (const [x0, x1] of [[-22, 22], [37, 49], [-49, -37]]) cut.push(boxMM([x0, -15, zf - 1], [x1, 15, g.H + 1]));
  for (const x of [-40, -20, 0, 20, 40]) for (const s of [1, -1]) cut.push(boxMM([x - 7, Math.min(s * (g.W / 2 + 1), s * (g.W / 2 - g.t - 0.5)), 7], [x + 7, Math.max(s * (g.W / 2 + 1), s * (g.W / 2 - g.t - 0.5)), 23]));
  // Light pipe holes in the +x end wall: armed, ready, charging.
  for (const cartZ of [16, 8, 0]) { const y = -cartZ; cut.push(holeX(3.2, g.L / 2 - g.t - 1, g.L / 2 + 1, y, 6)); holes.push(rec('light pipe', 3.2, g.t, [g.L / 2 - g.t, y, 6], [1, 0, 0])); }
  return { solid: subtract(m, cut), holes, half: 'upper' };
}
