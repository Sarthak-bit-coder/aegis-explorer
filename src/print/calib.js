// Wave 0 calibration plate: small coupons that show whether this printer, filament and these clearances work before the
// real parts are printed. Every coupon is built in its print pose (flat on z = 0). Code-made test geometry, untested.
import { PRINT } from './printParams.js';
import { boxMM, holeZ, union, subtract, extrudeAlongX } from './csg.js';

const DOVE = { lo: 11, hi: 17, h: 10, len: 30 };   // same dovetail as cartParts.railBlock: half-width 11 at the base, 17 at the tip, 10 tall

/** Dovetail tongue (printed base down, flares upward at 31 degrees from vertical: no supports). */
const tongue = () => extrudeAlongX([[-DOVE.lo, 0], [DOVE.lo, 0], [DOVE.hi, DOVE.h], [-DOVE.hi, DOVE.h]], DOVE.len, 0);

/** Socket block with the matching channel, opening face up, widened by clearance c on each side. */
function socket(c) {
  const w = 2 * DOVE.hi + 14, block = boxMM([-DOVE.len / 2, -w / 2, 0], [DOVE.len / 2, w / 2, DOVE.h + 3]);
  const chan = extrudeAlongX([[-DOVE.lo - c, DOVE.h + 3.01], [DOVE.lo + c, DOVE.h + 3.01], [DOVE.hi + c, 3], [-DOVE.hi - c, 3]], DOVE.len + 2, 0);
  return subtract(block, [chan]);
}

/** Row of through holes d = 3.2..3.6: which one lets an M3 screw pass without play. */
function holeGauge() {
  const ds = [3.2, 3.3, 3.4, 3.5, 3.6], pitch = 9;
  let m = boxMM([0, 0, 0], [ds.length * pitch + 4, 14, 6]);
  return subtract(m, ds.map((d, i) => holeZ(d, -1, 7, 2 + pitch / 2 + i * pitch, 7)));
}

/** Row of blind holes d = 3.8..4.4 for the M3 heat-set inserts (6.5 mm deep). */
function insertGauge() {
  const ds = [3.8, 4.0, 4.2, 4.4], pitch = 10, depth = PRINT.m3.insertDepth;
  let m = boxMM([0, 0, 0], [ds.length * pitch + 4, 14, depth + 3]);
  return subtract(m, ds.map((d, i) => holeZ(d, 3, depth + 4, 2 + pitch / 2 + i * pitch, 7)));
}

/** Walls 0.8..2.4 mm thick on a base, and three overhangs (30, 45, 60 degrees from vertical). */
function wallAndOverhang() {
  const ts = [0.8, 1.2, 1.6, 2.0, 2.4], parts = [boxMM([0, 0, 0], [70, 54, 2])];
  let x = 4;
  for (const t of ts) { parts.push(boxMM([x, 4, 2], [x + t, 24, 17])); x += t + 4; }
  [30, 45, 60].forEach((deg, i) => {                                       // post 5 mm thick, 10 mm tall, arm growing out of its side
    const o = 10 * Math.tan((deg * Math.PI) / 180);
    parts.push(extrudeAlongX([[0, 0], [5, 0], [5 + o, 10], [0, 10]], 14, 0).translate([12 + i * 22, 28, 2]));
  });
  return union(parts);
}

/** The coupons, each {key, name, note, solid} with the solid in print pose (not yet centred). */
export function calibrationCoupons() {
  const out = [{ key: 'cal-tongue', name: 'Rail fit: dovetail tongue', note: 'Print one. Slide it into each socket; the one that slides by hand with no wobble sets the rail clearance.', solid: tongue() }];
  for (const c of [0.2, 0.3, 0.4]) out.push({ key: `cal-socket-${c}`, name: `Rail fit: socket, clearance ${c} mm`, note: `Clearance ${c} mm per side. The design uses ${PRINT.clearSlide} mm.`, solid: socket(c) });
  out.push({ key: 'cal-holes', name: 'Hole gauge 3.2 to 3.6 mm', note: `Which hole passes an M3 screw with no play? The design uses ${PRINT.m3.clear} mm.`, solid: holeGauge() });
  out.push({ key: 'cal-inserts', name: 'Insert gauge 3.8 to 4.4 mm', note: `Which hole holds a heat-set M3 insert tightly? The design uses ${PRINT.m3.insertD} mm.`, solid: insertGauge() });
  out.push({ key: 'cal-walls', name: 'Wall and overhang test', note: 'Walls 0.8 to 2.4 mm, overhangs 30, 45, 60 degrees from vertical. Minimum wall in the design is 1.6 mm.', solid: wallAndOverhang() });
  return out;
}
