// Printable models for the nine parts that only had a picture before: carousel disc, slot cups, funnel ring, centering arms,
// controller tray, cable clip, Matrice 4TD plate and the two payload dummies. Modelled at their scene positions (mm, Y up).
// Same builder shape as dockParts.js: { solid, holes, frame: 'cart' }. Hole records feed the fastener checks.
// Where the picture and the print differ (bigger hub on the arm, thicker tray floor, no pogo posts) the comment beside the code says so.
import { PRINT } from './printParams.js';
import { layout } from '../parts/_dock.js';
import { roundedBlock, cavity, union, subtract, cylZ, cone, extrudeZ, extrudeAlongY, boxMM } from './csg.js';
import { rec, boxC, cylY, holeAxisX, vHole } from './kit.js';
import purchased from '../data/purchased.json' with { type: 'json' };

const m3 = PRINT.m3, WOOD = { d: 3.8, head: { d: 7.0, depth: 3.0 } }, SEG = 96, CB = { d: m3.cbD, depth: m3.cbDepth };
const HEX = () => m3.nutAF * 1.155 + 0.3;
const out = (solid, holes) => ({ solid, holes, frame: 'cart' });
const up = (solid, y) => solid.translate([0, 0, y]);                                   // kernel Z is scene Y
const lift = (h, y) => ({ ...h, p: [h.p[0], h.p[1], h.p[2] + y] });

/** Carousel disc: 382 mm, 6 mm. One keyhole per slot (the cup's inside plus a 44 mm neck to the rim for the carriage arm),
 *  8 bearing bolt holes (bolt circle is a guess, see purchased.json), a 60 mm centre bore, and 4 nut pockets under each cup. */
export function carouselDisc(P) {
  const L = layout(P), R = P.carousel.dia / 2, r = P.carousel.slotRadius, n = P.carousel.slots, [cl, cw] = P.carousel.cup;
  const wall = 4, hl = cl / 2 - wall - 1, hw = cw / 2 - wall - 1, neck = 22, t = 6, y0 = L.discTop - t, cx = L.carouselX, holes = [];
  const at = (a, rr, tt) => [rr * Math.cos(a) - tt * Math.sin(a), rr * Math.sin(a) + tt * Math.cos(a)];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, d = Math.asin(neck / R), next = ((i + 1) * 2 * Math.PI) / n;
    pts.push(at(a, R, -neck), at(a, r + hw, -neck), at(a, r + hw, -hl), at(a, r - hw, -hl), at(a, r - hw, hl), at(a, r + hw, hl), at(a, r + hw, neck));
    for (let s = a + d; s < next - d; s += 0.03) pts.push([R * Math.cos(s), R * Math.sin(s)]);
  }
  const body = extrudeZ(pts.map(([x, z]) => [x + cx, -z]), y0, y0 + t), cut = [cylZ(30, y0 - 1, y0 + t + 1, cx, 0, SEG)];
  const b = purchased.bearing;
  for (let k = 0; k < b.bolts; k++) {
    const a = (k * 2 * Math.PI) / b.bolts, x = cx + (b.boltCircle / 2) * Math.cos(a), z = (b.boltCircle / 2) * Math.sin(a);
    cut.push(cylY((b.boltD + 0.4) / 2, y0 - 1, y0 + t + 1, x, z));
    holes.push(rec('bearing bolt (guessed circle)', b.boltD + 0.4, t, [x, y0 + t, z], [0, -1, 0], true));
  }
  for (let i = 0; i < n; i++) {                                                        // under each cup: 4 M3 holes, a nut pocket from below
    const a = (i * 2 * Math.PI) / n;
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const [dx, dz] = at(a, r + sx * 45.5, sz * 44), x = cx + dx;
      cut.push(cylY(m3.clear / 2, y0 - 1, y0 + t + 1, x, dz), cylZ(HEX() / 2, y0 - 1, y0 + m3.nutDepth + 0.2, x, -dz, 6));
      holes.push(rec('cup screw (nut pocket below)', m3.clear, t, [x, y0 + t, dz], [0, -1, 0], true));
    }
  }
  return out(subtract(body, cut), holes);
}

/** One slot cup (slot 0). Walls 4 mm, 30 mm tall, two ledges under the cradle ends, a gap in the outer wall for the carriage arm,
 *  four 6 mm lugs with M3 holes. The pogo posts of the picture are NOT here: at z = -22 they sit in the path of the 60 x 120 carriage. */
export function slotCup(P) {
  const L = layout(P), X = L.slot(0).x, [cl, cw] = P.carousel.cup, wall = 4, h = 30, y0 = L.discTop, holes = [], cut = [];
  const parts = [
    boxC([X - cw / 2, y0, -cl / 2], [X - cw / 2 + wall, y0 + h, cl / 2]),
    boxC([X + cw / 2 - wall, y0, 22], [X + cw / 2, y0 + h, cl / 2]), boxC([X + cw / 2 - wall, y0, -cl / 2], [X + cw / 2, y0 + h, -22]),
    boxC([X - cw / 2, y0, cl / 2 - wall], [X + cw / 2, y0 + h, cl / 2]), boxC([X - cw / 2, y0, -cl / 2], [X + cw / 2, y0 + h, -cl / 2 + wall]),
    boxC([X - cw / 2 + wall, y0, cl / 2 - wall - 14], [X + cw / 2 - wall, y0 + 6, cl / 2 - wall]),
    boxC([X - cw / 2 + wall, y0, -cl / 2 + wall], [X + cw / 2 - wall, y0 + 6, -cl / 2 + wall + 14]),
  ];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x = X + sx * 45.5, z = sz * 44;
    parts.push(boxC([X + sx * 40, y0, z - 7], [X + sx * 51, y0 + 6, z + 7]));
    cut.push(...vHole(m3.clear, [x, y0 + 6, z], -1, 7, CB));
    holes.push(rec('cup screw', m3.clear, 6 - CB.depth, [x, y0 + 6 - CB.depth, z], [0, -1, 0], true));
  }
  return out(subtract(union(parts), cut), holes);
}

/** Landing funnel ring, 380 mm, 40 mm tall, sloped inside. Eight 6 mm lugs on the outside bolt it to the deck (M3 through the 6 mm deck). */
export function funnelRing(P) {
  const L = layout(P), R = P.funnel.outer / 2, H = P.funnel.height, [oz, ox] = P.deck.opening, r0 = Math.hypot(oz / 2, ox / 2) + 6, y0 = L.deckTop;
  const solid = union([cylZ(R, 0, H - 4, 0, 0, SEG), cone(R, R - 4, H - 4, H, 0, 0, SEG)]);
  const hollow = union([cylZ(r0, -1, 3.001, 0, 0, SEG), cone(r0, R - 14, 3, H - 2, 0, 0, SEG), cone(R - 14, R - 8, H - 2, H + 1, 0, 0, SEG)]);
  const lugs = [], cut = [], holes = [];
  for (let k = 0; k < 8; k++) {
    const deg = 22.5 + k * 45, a = (deg * Math.PI) / 180, rr = R + 5.5, x = rr * Math.cos(a), z = -rr * Math.sin(a);   // scene z = -kernel y
    lugs.push(boxMM([R - 8, -7, 0], [R + 11, 7, 6]).rotate([0, 0, deg]));
    cut.push(...vHole(m3.clear, [x, 6, z], -1, 7, CB));
    holes.push(rec('deck screw', m3.clear, 6 - CB.depth, [x, 6 - CB.depth, z], [0, -1, 0], true));
  }
  return out(up(subtract(union([solid, ...lugs]), [hollow, ...cut]), y0), holes.map((h) => lift(h, y0)));
}

/** One centering arm (the +x one; the other is its mirror image). 220 mm bar 16 x 10, hub widened to 24 mm so the DS3218 horn fits,
 *  four 2.4 mm pilots for the horn screws (hole pattern is a guess), a 3.4 mm hole for the horn's centre screw. The rubber pad is stuck on the inner face. */
export function centeringArm(P) {
  const L = layout(P), len = P.arms.length, px = P.arms.mockPlate / 2 + P.layout.armPivotOffset - 10, py = L.dronePlateY - 2, pz = -len / 2, holes = [];
  const parts = [cylY(12, py - 1, py + 9, px, pz), boxC([px - 17, py - 1, pz], [px - 1, py + 9, pz + len])];
  const cut = [cylY(1.7, py - 2, py + 10, px, pz)];
  for (const [dx, dz] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) {
    cut.push(cylY(1.2, py - 2, py + 6, px + dx, pz + dz));
    holes.push(rec('horn screw pilot (guessed pattern)', 2.4, 7, [px + dx, py - 1, pz + dz], [0, 1, 0], true));
  }
  return out(subtract(union(parts), cut), holes);
}

/** Controller tray, 90 x 220 mm. Floor 5 mm (the picture has 4: a 3 mm wood-screw head needs the extra), side rails 3 mm, two header rails, four wood screws into the base. */
export function controllerTray(P) {
  const L = layout(P), { x, w, l } = P.layout.tray, y0 = L.baseTop, holes = [], cut = [];
  const parts = [boxC([x - w / 2, y0, -l / 2], [x + w / 2, y0 + 5, l / 2])];
  for (const s of [1, -1]) parts.push(boxC([x + s * (w / 2 - 3), y0, -l / 2], [x + s * w / 2, y0 + 10, l / 2]));
  for (const s of [-12.7, 12.7]) parts.push(boxC([x + s - 2.5, y0, -81], [x + s + 2.5, y0 + 10, -29]));
  for (const sx of [-30, 30]) for (const sz of [-l / 2 + 10, l / 2 - 10]) {
    cut.push(...vHole(WOOD.d, [x + sx, y0 + 5, sz], -1, 6, WOOD.head));
    holes.push(rec('wood screw (base)', WOOD.d, 5 - WOOD.head.depth, [x + sx, y0 + 5 - WOOD.head.depth, sz], [0, -1, 0], true));
  }
  return out(subtract(union(parts), cut), holes);
}

/** Cable clip: 12 x 10 x 8 block with a 3.4 mm channel along its length and a 1.8 mm snap slit on top. Twenty of them, stuck on with foam tape. Modelled at the origin. */
export function cableClip() {
  return out(subtract(boxC([-6, 0, -5], [6, 8, 5]), [holeAxisX(3.4, -7, 7, 3.8, 0), boxC([-7, 3.8, -0.9], [7, 9, 0.9])]), []);
}

/** Matrice 4TD belly plate: same Aegis rail as the adapter plate, 130 x 200 x 8 for the 150 mm body, four M3 slots, release-pin window.
 *  The two clamp bands, cam buckles and four leg extenders of the picture have no print model yet. */
export function m4tdPlate(P) {
  const bw = P.m4td.body[0], y0 = 68 + 25 + P.cartridge.h / 2 + 14, t = P.adapter.t, c = PRINT.clearSlide, holes = [];
  const lips = [1, -1].map((s) => extrudeAlongY([[s * (17 + c), 0], [s * 30, 0], [s * 30, -10], [s * (11 + c), -10]], P.adapter.railLength + 6, 0));
  const body = union([roundedBlock(bw - 20, 200, t, 3, 0.8), ...lips]), cut = [boxC([-31, -8, 33], [-20, -2, 47])];
  for (const x of [-35, 35]) for (const z of [-90, 90]) {
    cut.push(boxC([x - 4, -1, z - m3.clear / 2], [x + 4, t + 1, z + m3.clear / 2]), boxC([x - 5.5, -1, z - m3.cbD / 2], [x + 5.5, m3.cbDepth, z + m3.cbD / 2]));
    holes.push(rec('screw clearance (drone)', m3.clear, t - m3.cbDepth, [x, m3.cbDepth, z], [0, 1, 0], true));
  }
  return out(up(subtract(body, cut), y0), holes.map((h) => lift(h, y0)));
}

/** Dummy nasal spray: body 22 mm with a 16 mm bore open at the back (printed standing on its rim), nozzle, finger flange. The foam insert is not printed. */
export function naloxoneDummy(P) {
  const y = -P.cartridge.h / 2 - 24 + 4;
  const parts = [holeAxisX(22, -28, 16, y, 0), holeAxisX(8, 16, 32, y, 0), boxC([11, y - 13, -15], [17, y + 13, 15])];
  return out(subtract(union(parts), [holeAxisX(16, -29, 8, y, 0)]), []);
}

/** Flotation dummy: 94 x 54 x 24 shell with 1.8 mm walls, open underneath. Lid, grab-line eyelet and the steel ballast plug are not modelled. */
export function flotationDummy(P) {
  const shell = subtract(roundedBlock(94, 54, 24, 10, 4), [cavity(94, 54, 24, 10, 1.8)]);
  return out(up(shell, -P.cartridge.h / 2 - 24 - 12), []);
}
