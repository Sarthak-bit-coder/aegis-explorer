// Blank starting points for people who add a drone or a module: a strap-on bracket sized to their drone, and an insert that drops
// into the pouch frame. Test geometry like every other printable part here: nothing has been printed.
import { P } from '../params.js';
import { PRINT } from './printParams.js';
import { droneBracket } from './dockParts.js';
import { boxMM, subtract } from './csg.js';
import { seatOnBed, toMesh, toStl, analyse, massG } from './mesh.js';

/** What each field may be, so a typed value can never make an impossible part. [min, max, default] in mm. */
export const LIMITS = {
  bracket: { width: [84, 160, P.bracket.width], length: [P.adapter.railLength + 10, 220, P.bracket.length], strapZ: [30, 95, 45] },
  insert: { wall: [0.8, 3, 1.2] },
};
const clamp = (v, [lo, hi, def]) => (Number.isFinite(+v) && v !== '' ? Math.min(hi, Math.max(lo, +v)) : def);

function finish(solid, name, infill = PRINT.infill) {
  const mesh = toMesh(seatOnBed(solid, [0, 0, 0])), a = analyse(mesh);
  return { mesh, stats: a, grams: Math.round(massG(a.volume, a.area, PRINT.density.PETG, infill, PRINT.shellT).g), file: `aegis_template_${name}.stl`, stl: () => toStl(mesh, `Aegis template ${name} | UNTESTED until a print is confirmed`) };
}

/** Strap-on drone bracket. width and length are the plate, strapZ is how far the two straps sit from its middle. */
export function bracketTemplate(o = {}) {
  const b = LIMITS.bracket, width = clamp(o.width, b.width), length = clamp(o.length, b.length);
  const strapZ = Math.min(clamp(o.strapZ, b.strapZ), length / 2 - P.bracket.strap[0] / 2 - 4); // the slot must stay inside the plate
  const custom = { ...P, bracket: { ...P.bracket, width, length, drones: { custom: { strapZ } } } };
  return { ...finish(droneBracket(custom, 'custom').solid.rotate([180, 0, 0]), 'bracket'), width, length, strapZ };
}

/** Open box that drops into the light or standard pouch frame. Cut it up, add pockets, or replace it. */
export function insertTemplate({ version = 'L', wall } = {}) {
  const [cl, cw, ch] = P.cartridge.cradle, [bar, barH] = P.cartridge.cradleBar, t = clamp(wall, LIMITS.insert.wall), c = PRINT.clearSlide;
  const l = cl - 2 * bar - 2 * c, w = cw - 2 * bar - 2 * c, h = (version === 'S' ? ch : P.cartridge.cradleLightH) - barH - 1; // rests on the frame's bottom bars
  const solid = subtract(boxMM([-l / 2, -w / 2, 0], [l / 2, w / 2, h]), [boxMM([-l / 2 + t, -w / 2 + t, t], [l / 2 - t, w / 2 - t, h + 1])]);
  return { ...finish(solid, `insert_${version === 'S' ? 'standard' : 'light'}`), inside: [l - 2 * t, w - 2 * t, h - t].map((x) => Math.round(x * 10) / 10) };
}
