// Printable parts: id -> builder, material and print pose. Print pose = rotation (degrees about X, Y, Z) applied to the
// part as modelled, then the part is dropped flat onto the bed. Pose data lives in src/data/printpose.json.
import { P } from '../params.js';
import poses from '../data/printpose.json' with { type: 'json' };
import prints from '../data/prints.json' with { type: 'json' };
import { PRINT } from './printParams.js';
import { upperHalf, lowerHalf } from './housing.js';
import { railBlock, catchLever, hookPart, trayPart, sledPart, cradlePart } from './cartParts.js';
import * as dock from './dockParts.js';
import { toAssembly } from './housing.js';
import { toCart } from './cart.js';
import { seatOnBed, toMesh, toStl, analyse, massG, minWall } from './mesh.js';

export const BUILDERS = {
  'cart-shell-upper': upperHalf, 'cart-shell-lower': lowerHalf, 'cart-rail-block': railBlock, 'cart-catch': catchLever,
  'cart-hook': hookPart, 'cart-tray': trayPart, 'cart-battery-sled': sledPart, 'cart-cradle': cradlePart, 'cart-cradle-light': (p) => cradlePart(p, p.cartridge.cradleLightH),
  'drone-plate': (p) => dock.droneBracket(p, 'x10'), 'm4td-plate': (p) => dock.droneBracket(p, 'm4td'),
  'adapter-plate': dock.adapterPlate, 'lift-carriage': dock.liftCarriage, 'rod-clamp-bottom': dock.rodClampBottom, 'rod-clamp-top': dock.rodClampTop,
  'lift-motor-bracket': dock.liftMotorBracket, 'carousel-motor-bracket': dock.carouselMotorBracket, 'release-pin-holder': dock.releasePinHolder,
  'nfc-mount': dock.nfcMount, 'load-cell-mount': dock.loadCellMount, 'corner-bracket': dock.cornerBracket,
};
export const printable = (id) => id in BUILDERS;
const cache = new Map();

/** Solid in its modelling frame (not yet posed), plus hole records. */
export function build(id) {
  if (!cache.has(id)) cache.set(id, BUILDERS[id](P));
  return cache.get(id);
}

/** Hole records mapped into cartridge coordinates (point and axis), for the fastener checks. */
export function cartHoles(id) {
  const part = build(id), map = part.half ? (v) => toAssembly(part.half, v) : toCart;
  return part.holes.filter((h) => h.p).map((h) => ({ ...h, pc: map(h.p), ac: map(h.a) }));
}

/** Print-pose mesh and numbers for one part. */
export function exportPart(id) {
  const part = build(id), meta = poses[id], pr = prints.find((p) => p.meshIds.includes(id));
  const material = meta.material || pr?.material || 'PETG';
  const solid = seatOnBed(part.solid.simplify(0.02), meta.printPose.rotate);
  const mesh = toMesh(solid), a = analyse(mesh);
  const m30 = massG(a.volume, a.area, PRINT.density[material], PRINT.infill, PRINT.shellT);
  const bed = P.bed;
  return {
    id, material, mesh, stats: a, mass: { g100: m30.g100, g30: m30.g },
    longest: Math.max(...a.size), bedFit: a.size[0] <= bed.x && a.size[1] <= bed.y && a.size[2] <= bed.z && Math.max(...a.size) <= bed.warnOver + 20,
    note: meta.note, file: `aegis_${id}_${material.toLowerCase()}.stl`,
    stl: () => toStl(mesh, `Aegis Explorer ${id} ${material} | UNTESTED until a print is confirmed`),
  };
}
export { minWall };
