// Printable cartridge parts besides the housing halves. Modelled at their cartridge positions (mm), in the kernel's Z-up
// frame (model X = cart x, model Y = -cart z, model Z = cart y). Holes are recorded in model frame; registry maps them back.
import { PRINT } from './printParams.js';
import { fromCart } from './cart.js';
import { boxMM, cylZ, union, subtract, holeX, holeY, holeZ, roundedBlock, rod, extrudeAlongX, extrudeAlongY, cone } from './csg.js';

const rec = (kind, d, depth, pCart, aCart, fastener = false) => ({ kind, d, depth, p: fromCart(pCart), a: fromCart(aCart), fastener });
/** Box between two cartridge-space corners. */
const boxC = (a, b) => { const A = fromCart(a), B = fromCart(b); return boxMM(A.map((v, i) => Math.min(v, B[i])), A.map((v, i) => Math.max(v, B[i]))); };
const c = PRINT.clearSlide, ct = PRINT.clearTight;

/** Rail block: base pad on the housing top (y 30..34), 100 mm dovetail, end stop, catch pocket, spring seat, pivot ears. */
export function railBlock(P) {
  const hh = P.cartridge.h / 2, len = P.adapter.railLength, padT = 4, domeH = 10, holes = [];
  const z0 = hh, z1 = hh + padT, z2 = z1 + domeH;       // model Z = cart y
  let m = roundedBlock(len + 10, 40, padT, 3, 1).translate([0, 0, z0]);
  m = m.add(extrudeAlongX([[-11, z1], [11, z1], [17, z2], [-17, z2]], len, 0).translate([0, 0, 0]));
  m = m.add(boxC([len / 2 - 1, z1 - 0.5, -11], [len / 2 + 5, z1 + 6, 11]));                 // end stop
  const px = -49, py = z2 + 0.8;                                                          // pivot axis (matches the catch part)
  for (const s of [1, -1]) m = m.add(boxC([px - 3, z1 - 0.5, s * 5.5], [px + 3, py + 4, s * 8.5]));  // pivot ears
  const cut = [];
  cut.push(boxC([-52, z2 - 2.8, -5.4], [-35, z2 + 1, 5.4]));                                // catch pocket
  const sx = -38;
  cut.push(cylZ(2.5, z2 - 6.1, z2 - 2.7, sx, 0));                                           // spring seat for the 4.4 mm spring
  holes.push(rec('spring seat', 5, 3.3, [sx, z2 - 2.8, 0], [0, -1, 0]));
  const pinD = 2.4 + 2 * ct;
  cut.push(holeY(pinD, -9, 9, px, py));
  for (const s of [1, -1]) holes.push(rec('pivot pin', pinD, 3, [px, py, s * 8.5], [0, 0, -s], true));
  for (const x of [-30, 30]) {                                                              // M3 flat-head screws into the housing inserts
    cut.push(cylZ(PRINT.m3.clear / 2, z0 - 1, z2 + 1, x, 0), cone(PRINT.m3.clear / 2, PRINT.m3.csD / 2, z2 - 1.5, z2 + 0.01, x, 0));
    holes.push(rec('screw clearance (rail)', PRINT.m3.clear, domeH + padT, [x, z2, 0], [0, -1, 0], true));
  }
  return { solid: subtract(m, cut), holes, frame: 'cart' };
}

/** Catch lever: 20 x 3 x 10 lever with a ramped tooth and a pivot knuckle; printed on its side so the pin hole is vertical. */
export function catchLever(P) {
  const y0 = P.cartridge.h / 2 + 14 + 0.1, holes = [];
  const lever = boxC([-50, y0, -5], [-30, y0 + 3, 5]);
  const tooth = extrudeAlongY([[-36, y0 + 2.1], [-30, y0 + 2.1], [-30, y0 + 6.3], [-32.4, y0 + 6.3]].map(([x, z]) => [x, z]), 10, 0).translate([0, 0, 0]);
  const px = -49, py = y0 + 0.7, knuckle = holeY(6.4, -5, 5, px, py);
  const pinD = 2.4 + 2 * c;
  let m = union([lever, tooth, knuckle]);
  m = m.subtract(holeY(pinD, -6, 6, px, py));
  holes.push(rec('pivot pin', pinD, 10, [px, py, 5], [0, 0, -1], true));
  return { solid: m, holes, frame: 'cart' };
}

/** Servo latch hook: plate under the servo horn plus a J of 2.8 mm rod. */
export function hookPart(P) {
  const top = -33.1, t = 5, holes = [];       // plate sits under the horn (horn bottom at -32.9) and has a pocket for the spline stub
  const plate = boxC([-46.5, top - t, -3.5], [-32, top, 3.5]);
  const pts = [[-37, 0], [-37, -4], [-35.5, -7], [-32, -8], [-29, -5.5]].map(([x, dy]) => fromCart([x, top - t + dy, 0]));
  let m = union([plate, rod(pts, 1.4)]);
  const px = -43, d = PRINT.m2pilot;
  m = m.subtract(holeZ(d, top - 3.4, top + 1, px, 0)).subtract(cylZ(2.4 + PRINT.clearSlide, -35.4, top + 1, -37, 0));
  holes.push(rec('horn screw pilot', d, 3.4, [px, top, 0], [0, -1, 0], true));
  return { solid: m, holes, frame: 'cart' };
}

/** Electronics tray: plate resting on the housing floor, ESP32 posts, two sled rails, wire slots, relief notches round the cradle bosses. */
export function trayPart(P) {
  const floor = -28, t = 2.4, holes = [];
  let m = roundedBlock(80, 62, t, 2, 1).translate([10, -1.5 * 1, floor]);
  m = m.translate([0, 0, 0]);
  const posts = [[-24, -14], [-24, -4], [-12, -14], [-12, -4]].map(([x, z]) => { const p = fromCart([10 + x, 0, z]); return cylZ(1.8, floor + t - 0.2, floor + t + 3, p[0], p[1]); });
  const sz = P.cartridge.batterySled.z;   // guide rails flank the battery sled floor (15.5 mm half-width)
  const rails = [sz - 17.5, sz + 17.5].map((z) => boxC([15.5, floor + t - 0.2, z - 1], [50, floor + t + 3, z + 1]));
  m = m.add(union(posts)).add(union(rails));
  const cut = [];
  for (const [x, z] of [[51.5, 20]]) { const p = fromCart([x, 0, z]); cut.push(cylZ(5.2, floor - 1, floor + 10, p[0], p[1])); }
  for (const x of [-12, 8]) cut.push(boxC([x - 7, floor - 1, -24], [x + 7, floor + 4, -18]));  // wire slots
  cut.push(boxC([-31, floor - 1, -6.4], [-23.2, floor + t + 4, 6.4]));                          // servo ear pillars rise from the floor here
  cut.push(boxC([13.7, floor - 1, -20.3], [30.3, floor + t + 4, 20.3]));                        // window over the pogo pad boss
  for (const x of [-9, 41]) cut.push(boxC([x - 7, floor - 1, x < 0 ? 9 : -20], [x + 7, floor + 4, x < 0 ? 22 : 8]));  // weight relief
  return { solid: subtract(m, cut), holes, frame: 'cart' };
}

/** Battery sled: floor, side walls, inner stop, end cap that plugs the slot, pull tab, two strap slots. */
export function sledPart(P) {
  const { l } = P.cartridge, [cl, cw, cth] = P.cartridge.lipo, s = P.cartridge.batterySled;
  const x0 = s.innerX, x1 = l / 2, y = s.y, z = s.z, holes = [];
  const fl = 1.6, base = y - cth / 2 - fl;                 // floor bottom
  let m = boxC([x0, base, z - (cw + 4) / 2], [x1 - 2.4, base + fl, z + (cw + 4) / 2]);
  for (const sgn of [-1, 1]) m = m.add(boxC([x0 + 3, base, z + sgn * (cw + 2) / 2 - 1], [x1 - 2.4, y + cth / 2 + 0.5, z + sgn * (cw + 2) / 2 + 1]));
  m = m.add(boxC([x0, base, z - (cw + 4) / 2], [x0 + 2, y + cth / 2 + 0.5, z + (cw + 4) / 2]));
  const [sw, sh] = P.cartridge.batterySled.slot;
  m = m.add(boxC([x1 - 2.4, y + 0.2 - (sh - 2 * c) / 2, z - (sw - 2 * c) / 2], [x1, y + 0.2 + (sh - 2 * c) / 2, z + (sw - 2 * c) / 2]));
  m = m.add(boxC([x1, y - 1.5, z - 5], [x1 + 4, y + 1.5 + 0.2, z + 5]));
  const cut = [boxC([x0 + 6, base - 1, z - 1.8], [x0 + 7.2, base + fl + 1, z + 1.8]), boxC([x1 - 12, base - 1, z - 1.8], [x1 - 10.8, base + fl + 1, z + 1.8])];
  return { solid: subtract(m, cut), holes, frame: 'cart' };
}

/** Cradle: open frame under the housing, two screw ears at the end bars. */
export function cradlePart(P, h = P.cartridge.cradle[2]) {
  const [l, w] = P.cartridge.cradle, [bar, bh] = P.cartridge.cradleBar, b2 = bh / 2, yc = -P.cartridge.h / 2 - h / 2, holes = [];
  const yT = yc + h / 2 - b2, yB = yc - h / 2 + b2;       // ring centres
  const parts = [];
  for (const yy of [yT, yB]) {
    for (const z of [-w / 2 + bar / 2, w / 2 - bar / 2]) parts.push(boxC([-l / 2, yy - b2, z - bar / 2], [l / 2, yy + b2, z + bar / 2]));
    for (const x of [-l / 2 + bar / 2, l / 2 - bar / 2]) parts.push(boxC([x - bar / 2, yy - b2, -w / 2], [x + bar / 2, yy + b2, w / 2]));
  }
  for (const x of [-l / 2 + bar / 2, l / 2 - bar / 2]) for (const z of [-w / 2 + bar / 2, w / 2 - bar / 2]) parts.push(boxC([x - bar / 2, yB - b2, z - bar / 2], [x + bar / 2, yT + b2, z + bar / 2]));
  for (const x of [-20, 20]) parts.push(boxC([x - bar / 2, yB - b2, -w / 2], [x + bar / 2, yB + b2, w / 2]));
  const ears = [[51.5, 20], [-51.5, -20]];
  for (const [x, z] of ears) { const p = fromCart([x, 0, z]); parts.push(cylZ(4.5, yT - b2, yT + b2, p[0], p[1])); }
  const cut = ears.map(([x, z]) => { const p = fromCart([x, 0, z]); return holeZ(PRINT.m3.clear, yT - 3, yT + 3, p[0], p[1]); });
  for (const [x, z] of ears) holes.push(rec('screw clearance (cradle)', PRINT.m3.clear, bh, [x, yT + b2, z], [0, -1, 0], true));
  return { solid: subtract(union(parts), cut), holes, frame: 'cart' };
}
