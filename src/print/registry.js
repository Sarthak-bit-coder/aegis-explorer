// Printable parts: id -> builder, material and print pose. Print pose = rotation (degrees about X, Y, Z) applied to the
// part as modelled, then the part is dropped flat onto the bed. Pose data lives in src/data/printpose.json.
import { P } from '../params.js';
import poses from '../data/printpose.json' with { type: 'json' };
import prints from '../data/prints.json' with { type: 'json' };
import { PRINT } from './printParams.js';
import { upperHalf, lowerHalf } from './housing.js';
import { seatOnBed, toMesh, toStl, analyse, massG, minWall } from './mesh.js';

export const BUILDERS = { 'cart-shell-upper': upperHalf, 'cart-shell-lower': lowerHalf };
export const printable = (id) => id in BUILDERS;
const cache = new Map();

/** Solid in its modelling frame (not yet posed), plus hole records. */
export function build(id) {
  if (!cache.has(id)) cache.set(id, BUILDERS[id](P));
  return cache.get(id);
}

/** Print-pose mesh and numbers for one part. */
export function exportPart(id) {
  const part = build(id), meta = poses[id], pr = prints.find((p) => p.meshIds.includes(id));
  const material = meta.material || pr?.material || 'PETG';
  const solid = seatOnBed(part.solid.simplify(0.005), meta.printPose.rotate);
  const mesh = toMesh(solid), a = analyse(mesh);
  const m30 = massG(a.volume, a.area, PRINT.density[material], 0.3, PRINT.shellT);
  const bed = P.bed;
  return {
    id, material, mesh, stats: a, mass: { g100: m30.g100, g30: m30.g },
    longest: Math.max(...a.size), bedFit: a.size[0] <= bed.x && a.size[1] <= bed.y && a.size[2] <= bed.z && Math.max(...a.size) <= bed.warnOver + 20,
    note: meta.note, file: `aegis_${id}_${material.toLowerCase()}.stl`,
    stl: () => toStl(mesh, `Aegis Explorer ${id} ${material} | UNTESTED until a print is confirmed`),
  };
}
export { minWall };
