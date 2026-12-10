// Printable adapter and dock parts, modelled at their scene positions (mm, Y up). See kit.js for the helpers.
// Fixings: wood screws into the 20 mm plywood base, M3 bolts and nuts through the 6 mm deck, M3 into NEMA 17 faces and heat-set inserts.
// Every builder returns { solid, holes, frame: 'cart' } like the cartridge parts ('cart' = Y-up scene frame).
import { PRINT } from './printParams.js';
import { layout } from '../parts/_dock.js';
import { roundedBlock, union, subtract, extrudeAlongY } from './csg.js';
import { rec, boxC, cylY, holeAxisX, holeAxisZ, vHole } from './kit.js';

const m3 = PRINT.m3, WOOD = { d: 3.8, head: { d: 7.0, depth: 3.0 } }, MH = { d: m3.cbD, depth: m3.cbDepth };
const NEMA = { pitch: 31, pilot: 22.6 };
const HEX = () => m3.nutAF * 1.155 + 0.3;
const out = (solid, holes) => ({ solid, holes, frame: 'cart' });
const lift = (h, y) => ({ ...h, p: [h.p[0], h.p[1], h.p[2] + y] });  // holes built relative to a base height, moved to scene height

/** Adapter plate: 80 x 180 x 8 plate under the drone, two lips that hug the cartridge dovetail, bolt slots, relief pockets. */
export function adapterPlate(P) {
  const L = layout(P), { length, width, t, railLength } = P.adapter, y0 = L.adapterBottom, c = PRINT.clearSlide, holes = [];
  const lips = [1, -1].map((s) => extrudeAlongY([[s * (17 + c), 0], [s * 30, 0], [s * 30, -10], [s * (11 + c), -10]], railLength + 6, 0));
  const body = union([roundedBlock(width, length, t, 3, 0.8), ...lips]);
  const cut = [];
  for (const x of [-30, 30]) for (const z of [-75, 75]) {                       // four 3.4 mm slots, 8 mm long across the plate, head recessed from below
    cut.push(boxC([x - 4, -1, z - m3.clear / 2], [x + 4, t + 1, z + m3.clear / 2]), boxC([x - 5.5, -1, z - m3.cbD / 2], [x + 5.5, m3.cbDepth, z + m3.cbD / 2]));
    holes.push(rec('screw clearance (drone)', m3.clear, t - m3.cbDepth, [x, m3.cbDepth, z], [0, 1, 0], true));
  }
  for (const z of [-34, 34]) cut.push(boxC([-10, -1, z - 18], [10, t + 1, z + 18]));        // weight-relief windows through the plate (vertical walls, no bridges)
  cut.push(boxC([-31, -8, 33], [-20, -2, 47]));                                           // release pin window in the left lip
  return out(subtract(body, cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** Strap-on drone bracket: thin plate with the standard female rail and two pairs of strap slots. Nothing is bolted to the
 *  aircraft. A new drone needs only its own entry in P.bracket.drones (and, if the rail must sit elsewhere, its own plate). */
export function droneBracket(P, drone) {
  const { width, length, t, strap: [sl, sw], drones } = P.bracket, { strapZ } = drones[drone], c = PRINT.clearSlide, rail = P.adapter.railLength;
  const lips = [1, -1].map((s) => extrudeAlongY([[s * (17 + c), 0.2], [s * 30, 0.2], [s * 30, -10], [s * (11 + c), -10]], rail + 6, 0));
  const cut = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) cut.push(boxC([sx * 37.5 - sw / 2, -1, sz * strapZ - sl / 2], [sx * 37.5 + sw / 2, t + 1, sz * strapZ + sl / 2]));
  for (const z of [-34, 0, 34]) cut.push(boxC([-11, -1, z - 13], [11, t + 1, z + 13]));      // weight relief over the rail slot
  for (const s of [1, -1]) cut.push(boxC([s * 38 - 4, -1, -24], [s * 38 + 4, t + 1, 24]));    // and between the straps
  cut.push(boxC([-31, -8, 33], [-20, -2, 47]));                                            // release pin window, same place as the dock adapter
  return out(subtract(union([roundedBlock(width, length, t, 6, 0.6), ...lips]), cut), []);
}

/** Lift carriage: 80 x 140 platform, arm to the tower, bearing bar with two LM8UU blocks, lead nut boss. Home = platform top at the disc top. */
export function liftCarriage(P) {
  const L = layout(P), y0 = L.discTop, tx = L.towerX, z0 = P.lift.rodSpacing / 2, [cz, cx] = P.lift.carriage, holes = [];
  const parts = [boxC([-cx / 2, -8, -cz / 2], [cx / 2, 0, cz / 2]), boxC([cx / 2 - 10, -19, -20], [tx + 3, 0, 20]), boxC([tx - 10, -18, -z0 - 13], [tx + 10, -6, z0 + 13]),
    cylY(14, -30, -18, tx, 0)];
  for (const z of [-z0, z0]) parts.push(boxC([tx - 13, -30, z - 13], [tx + 13, 6, z + 13]));
  const cut = [];
  for (const z of [-z0, z0]) cut.push(cylY((15 + PRINT.clearLarge * 2) / 2, -18, 7, tx, z), cylY((8 + 0.6) / 2, -31, -17, tx, z));   // LM8UU pocket (15 mm x 24) over a rod bore
  cut.push(cylY(5.2, -31, -5, tx, 0), cylY(11.3, -31, -26.5, tx, 0));                 // 10 mm lead nut body, 22 mm flange recess
  const r = 8, pilot = 2.4;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {                                // T8 nut flange: four M3 self-tapping screws on a 16 mm circle
    const x = tx + sx * r * Math.SQRT1_2, z = sz * r * Math.SQRT1_2;
    cut.push(cylY(pilot / 2, -26.51, -19.5, x, z));
    holes.push(rec('flange pilot', pilot, 7, [x, -26.5, z], [0, 1, 0], true));
  }
  for (const z of [-8, 8]) {                                                            // load cell mount: two M3 heat-set inserts in the arm end face
    cut.push(holeAxisX(m3.insertD, cx / 2 - 10 - 1, cx / 2 - 10 + 6.5, -14, z));
    holes.push(rec('insert (load cell mount)', m3.insertD, 6.5, [cx / 2 - 10, -14, z], [1, 0, 0], true));
  }
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** Bottom rod clamp: 30 x 20 x 30 block with a blind 8 mm rod bore, a pinch screw across a slit, and a 50 x 5 foot with two wood screws. */
export function rodClampBottom(P) {
  const L = layout(P), y0 = L.baseTop, tx = L.towerX, z0 = P.lift.rodSpacing / 2, holes = [];
  const z = z0, blk = boxC([tx - 15, 0, z - 15], [tx + 15, 20, z + 15]), foot = boxC([tx - 25, 0, z - 15], [tx + 25, 5, z + 15]);
  const cut = [cylY(4.2, 4, 21, tx, z), boxC([tx, 4, z - 0.6], [tx + 16, 21, z + 0.6])];
  cut.push(holeAxisZ(m3.clear, z - 16, z + 16, tx + 9, 12), holeAxisZ(HEX(), z - 16, z - 16 + m3.nutDepth + 0.2, tx + 9, 12));
  holes.push(rec('pinch screw', m3.clear, 32, [tx + 9, 12, z + 16], [0, 0, -1], true));
  for (const x of [-18, 18]) { cut.push(...vHole(WOOD.d, [tx + x, 5, z - 9], -1, 6, WOOD.head)); holes.push(rec('wood screw (base)', WOOD.d, 5 - WOOD.head.depth, [tx + x, 5 - WOOD.head.depth, z - 9], [0, -1, 0], true)); }
  return out(subtract(union([blk, foot]), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}
/** Top rod clamp: block hung from the deck underside by a 20 x 20 post, blind rod bore, pinch screw, and one bolt up through the deck. */
export function rodClampTop(P) {
  const L = layout(P), tx = L.towerX, z = P.lift.rodSpacing / 2, holes = [];
  const y0 = L.baseTop + P.lift.rodLength - 12, deck = L.deckBottom - y0;   // rod ends 12 mm up the 16 mm blind bore
  const blk = boxC([tx - 15, 0, z - 15], [tx + 15, 20, z + 15]), post = boxC([tx - 10, 20, z - 10], [tx + 10, deck, z + 10]);
  const cut = [cylY(4.2, -1, 16, tx, z), boxC([tx, -1, z - 0.6], [tx + 16, 17, z + 0.6])];
  cut.push(holeAxisZ(m3.clear, z - 16, z + 16, tx + 9, 8), holeAxisZ(HEX(), z - 16, z - 16 + m3.nutDepth + 0.2, tx + 9, 8));
  holes.push(rec('pinch screw', m3.clear, 32, [tx + 9, 8, z + 16], [0, 0, -1], true));
  cut.push(cylY(1.3, deck - 12, deck + 0.01, tx, z));                                    // pilot for a wood screw through the 6 mm deck
  holes.push(rec('deck screw pilot', 2.6, 12, [tx, deck, z], [0, -1, 0], true));
  return out(subtract(union([blk, post]), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** NEMA 17 U bracket: 70 x 5 x 56 top plate with the 31 mm pattern and a 22 mm pilot, two side walls, two 6 mm feet with wood screws. */
export function liftMotorBracket(P) {
  const L = layout(P), y0 = L.baseTop, tx = L.towerX, holes = [];
  const parts = [boxC([tx - 35, 40, -28], [tx + 35, 45, 28])];
  for (const s of [1, -1]) { parts.push(boxC([tx + s * 32.5 - 2.5, 0, -28], [tx + s * 32.5 + 2.5, 45, 28])); parts.push(boxC([tx + (s > 0 ? 30 : -48.5), 0, -28], [tx + (s > 0 ? 48.5 : -30), 6, 28])); }
  const cut = [cylY(NEMA.pilot / 2, 39, 46, tx, 0)];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x = tx + sx * NEMA.pitch / 2, z = sz * NEMA.pitch / 2;
    cut.push(...vHole(m3.clear, [x, 45, z], -1, 6, MH)); holes.push(rec('screw clearance (motor)', m3.clear, 5 - MH.depth, [x, 45 - MH.depth, z], [0, -1, 0], true));
  }
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x = tx + sx * 42, z = sz * 18;
    cut.push(...vHole(WOOD.d, [x, 6, z], -1, 7, WOOD.head)); holes.push(rec('wood screw (base)', WOOD.d, 6 - WOOD.head.depth, [x, 6 - WOOD.head.depth, z], [0, -1, 0], true));
  }
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** Carousel motor cage: 70 mm top and bottom plates joined by four posts. Top plate: NEMA 17 pattern, 22 mm pilot, bearing holes (guess). */
export function carouselMotorBracket(P) {
  const L = layout(P), y0 = L.baseTop, cx = L.carouselX, h = L.discTop - 34 - L.baseTop, holes = [];
  const parts = [boxC([cx - 35, h - 5, -35], [cx + 35, h, 35]), boxC([cx - 35, 0, -35], [cx + 35, 5, 35])];
  for (const sx of [1, -1]) for (const sz of [1, -1]) parts.push(boxC([cx + sx * 30 - 5, 0, sz * 30 - 5], [cx + sx * 30 + 5, h, sz * 30 + 5]));
  const cut = [cylY(NEMA.pilot / 2, h - 6, h + 1, cx, 0)];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const x = cx + sx * NEMA.pitch / 2, z = sz * NEMA.pitch / 2;
    cut.push(...vHole(m3.clear, [x, h - 5, z], 1, 6, MH)); holes.push(rec('screw clearance (motor)', m3.clear, 5 - MH.depth, [x, h - 5 + MH.depth, z], [0, 1, 0], true));
    const bx = cx + sx * 30, bz = sz * 30;                                                // bearing screws, head under the plate, into the bearing's threaded holes
    cut.push(...vHole(m3.clear, [bx, h - 5, bz], 1, 6, MH)); holes.push(rec('screw clearance (bearing)', m3.clear, 5 - MH.depth, [bx, h - 5 + MH.depth, bz], [0, 1, 0], true));
  }
  for (const sx of [1, -1]) for (const sz of [1, -1]) {                                    // base fixings between the posts
    const x = cx + sx * 13, z = sz * 28;
    cut.push(...vHole(WOOD.d, [x, 5, z], -1, 6, WOOD.head)); holes.push(rec('wood screw (base)', WOOD.d, 5 - WOOD.head.depth, [x, 5 - WOOD.head.depth, z], [0, -1, 0], true));
  }
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** Release servo post: 44 x 34 x 6 foot bolted through the deck, 22 mm post, 34 x 30 x 8 servo plate with two M2 pilot holes (servo ears 28 mm apart). */
export function releasePinHolder(P) {
  const L = layout(P), y0 = L.deckTop, [px, pz] = P.layout.releasePin, top = L.adapterBottom + 2 - L.deckTop - 10, holes = [];
  const parts = [boxC([px - 22, 0, pz - 17], [px + 22, 6, pz + 17]), boxC([px - 11, 6, pz - 11], [px + 11, top - 4, pz + 11]), boxC([px - 17, top - 4, pz - 15], [px + 17, top + 4, pz + 15])];
  const cut = [];
  for (const x of [-15, 15]) {                                                       // M3 bolt down through the foot and the deck, nut below
    cut.push(...vHole(m3.clear, [px + x, 6, pz], -1, 7, MH)); holes.push(rec('screw clearance (deck)', m3.clear, 6 - MH.depth, [px + x, 6 - MH.depth, pz], [0, -1, 0], true));
  }
  for (const x of [-14, 14]) { cut.push(cylY(PRINT.m2pilot / 2, top + 4 - 5, top + 4.01, px + x, pz)); holes.push(rec('servo pilot', PRINT.m2pilot, 5, [px + x, top + 4, pz], [0, -1, 0], true)); }
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** NFC reader bracket: 40 x 6 x 70 plate under the deck, 9 mm wall carrying the PN532 on four inserts (hole pattern is a guess). */
export function nfcMount(P) {
  const L = layout(P), y0 = L.deckBottom, x0 = P.layout.nfcMountX, holes = [];
  const parts = [boxC([x0 - 20, -6, -35], [x0 + 20, 0, 35]), boxC([x0 - 4.5, -82, -25], [x0 + 4.5, -2, 25])];
  const cut = [];
  for (const z of [-28, 28]) {                                                       // M3 bolt up through the deck from above, nut trapped in the plate underside
    const x = x0 - 12;
    cut.push(...vHole(m3.clear, [x, 0, z], -1, 7), cylY(Math.max(3.4, (m3.nutAF + 0.3) * 0.6), -6.01, -6 + m3.nutDepth + 0.2, x, z));
    holes.push(rec('screw clearance (deck)', m3.clear, 6, [x, 0, z], [0, -1, 0], true));
  }
  for (const dz of [-17, 17]) for (const y of [-55, -25]) {                           // PN532 board, four M3 inserts in the +x face
    cut.push(holeAxisX(m3.insertD, x0 + 4.5 - 6.5, x0 + 4.5 + 1, y, dz)); holes.push(rec('insert (PN532)', m3.insertD, 6.5, [x0 + 4.5, y, dz], [-1, 0, 0], true));
  }
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** Load cell cradle: 30 x 6 x 90 plate with two screws up into the cell, a 16 mm pad, and a block that bolts to the carriage arm. */
export function loadCellMount(P) {
  const L = layout(P), cx = P.lift.carriage[1], y0 = L.discTop - 24, holes = [];
  const parts = [boxC([-15, -6, -45], [15, 0, 45]), boxC([-8, 0, -24], [8, 3.3, -8]), boxC([10, -6, -15], [cx / 2 - 10, 14, 15])];
  const cut = [];
  for (const z of [-38, 38]) { cut.push(...vHole(m3.clear, [0, -6, z], 1, 7, MH)); holes.push(rec('screw clearance (load cell)', m3.clear, 6 - MH.depth, [0, -6 + MH.depth, z], [0, 1, 0], true)); }
  for (const z of [-8, 8]) {                                                         // bolts along +x through the block into the carriage arm inserts
    cut.push(holeAxisX(m3.clear, 9, cx / 2 - 10 + 0.01, 10, z));
    holes.push(rec('screw clearance (carriage arm)', m3.clear, cx / 2 - 10 - 10, [10, 10, z], [1, 0, 0], true));
  }
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}

/** One corner bracket (eight are printed: four on the base, four flipped under the deck). Shown here at the base, back left corner. */
export function cornerBracket(P) {
  const L = layout(P), s = P.deck.post, c = P.deck.w / 2 - s / 2, y0 = L.baseTop, holes = [];
  const x = -c, z = -c, t = 5;
  const parts = [boxC([x + s / 2, 0, z - s / 2], [x + s / 2 + t, 30, z + s / 2 + 14]), boxC([x - s / 2, 0, z + s / 2], [x + s / 2 + 14, 30, z + s / 2 + t]),
    boxC([x + s / 2, 0, z + s / 2], [x + s / 2 + 30, t, z + s / 2 + 30])];
  const cut = [];
  cut.push(holeAxisX(WOOD.d, x + s / 2 - 1, x + s / 2 + t + 1, 18, z), holeAxisZ(WOOD.d, z + s / 2 - 1, z + s / 2 + t + 1, x, 18));
  holes.push(rec('wood screw (post)', WOOD.d, t, [x + s / 2 + t, 18, z], [-1, 0, 0], true), rec('wood screw (post)', WOOD.d, t, [x, 18, z + s / 2 + t], [0, 0, -1], true));
  const bx = x + s / 2 + 18, bz = z + s / 2 + 18;
  cut.push(...vHole(WOOD.d, [bx, t, bz], -1, t + 1, WOOD.head)); holes.push(rec('wood screw (base)', WOOD.d, t - WOOD.head.depth, [bx, t - WOOD.head.depth, bz], [0, -1, 0], true));
  return out(subtract(union(parts), cut).translate([0, 0, y0]), holes.map((h) => lift(h, y0)));
}
