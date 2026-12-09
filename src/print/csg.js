// Solid modelling core for the printable parts: manifold-3d (WebAssembly), millimetres, Z up inside this module.
// Works in the browser (pass the .wasm url) and in Node (no argument). Chosen over three-bvh-csg because every result
// is a guaranteed closed, manifold solid, which is exactly what a slicer needs.
import Module from 'manifold-3d';

let api = null;
export async function initCsg(wasmUrl) {
  if (api) return api;
  const wasm = await Module(wasmUrl ? { locateFile: () => wasmUrl } : undefined);
  wasm.setup();
  api = wasm;
  return api;
}
const lib = () => { if (!api) throw new Error('call initCsg() first'); return api; };

const SEG = 48;
export const box = (x, y, z, c = [0, 0, 0]) => lib().Manifold.cube([x, y, z], true).translate(c);
/** Box from min corner to max corner. */
export const boxMM = (a, b) => lib().Manifold.cube([b[0] - a[0], b[1] - a[1], b[2] - a[2]], false).translate(a);
/** Cylinder along Z from z0 to z1 at (x, y). */
export const cylZ = (r, z0, z1, x = 0, y = 0, seg = SEG) => lib().Manifold.cylinder(z1 - z0, r, r, seg, false).translate([x, y, z0]);
export const union = (list) => lib().Manifold.union(list);
export const hull = (list) => lib().Manifold.hull(list);
export const subtract = (a, list) => list.reduce((m, t) => m.subtract(t), a);

/** Solid footprint [-L/2..L/2] x [-W/2..W/2] with vertical edge radius r, from z=0 to z=H, outside top edge filleted by f. */
export function roundedBlock(L, W, H, r, f) {
  const { CrossSection, Manifold } = lib();
  const prof = [[0, 0], [r, 0], [r, H - f]];
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push([r - f + f * Math.cos(a), H - f + f * Math.sin(a)]); }
  prof.push([0, H]);
  const post = Manifold.revolve(new CrossSection([prof]), SEG);
  const posts = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => post.translate([sx * (L / 2 - r), sy * (W / 2 - r), 0]));
  return hull(posts);
}

/** Inner cavity: same footprint inset by wall t, from z=-1 (below the open face) to z=H-t, floor corners softened by r-t. */
export function cavity(L, W, H, r, t) {
  const c = roundedBlock(L - 2 * t, W - 2 * t, H - t + 1, Math.max(0.5, r - t), 0.01);
  return c.translate([0, 0, -1]);
}

/** Hole of diameter d along Z from z0 to z1. */
export const holeZ = (d, z0, z1, x, y, seg = 32) => cylZ(d / 2, z0, z1, x, y, seg);
/** Hole along X (through an end wall). */
export const holeX = (d, x0, x1, y, z, seg = 32) => lib().Manifold.cylinder(x1 - x0, d / 2, d / 2, seg, false).rotate([0, 90, 0]).translate([x0, y, z]);
/** Hole along Y. */
export const holeY = (d, y0, y1, x, z, seg = 32) => lib().Manifold.cylinder(y1 - y0, d / 2, d / 2, seg, false).rotate([-90, 0, 0]).translate([x, y0, z]);

export const sphere = (r, x, y, z, seg = 24) => lib().Manifold.sphere(r, seg).translate([x, y, z]);
/** Rod of radius r through model-frame points (hull of spheres per segment). */
export function rod(pts, r) { const out = []; for (let i = 0; i < pts.length - 1; i++) out.push(hull([sphere(r, ...pts[i]), sphere(r, ...pts[i + 1])])); return union(out); }
/** Extrude a polygon [[a,b],...] by len and map it so the profile lies in the Y-Z plane and the length runs along X (centred on x0). */
const ccw = (poly) => { let a = 0; poly.forEach(([x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; a += x * v - u * y; }); return a < 0 ? [...poly].reverse() : poly; };
export function extrudeAlongX(poly, len, x0 = 0) {
  const { CrossSection, Manifold } = lib();
  poly = ccw(poly);
  return Manifold.extrude(new CrossSection([poly]), len).rotate([90, 0, 90]).translate([x0 - len / 2, 0, 0]);
}
/** Extrude a polygon given in the X-Z plane by thickness t along Y, centred on y0. */
export function extrudeAlongY(polyXZ, t, y0 = 0) {
  const { CrossSection, Manifold } = lib();
  polyXZ = ccw(polyXZ);
  return Manifold.extrude(new CrossSection([polyXZ]), t).rotate([90, 0, 0]).translate([0, y0 + t / 2, 0]);
}
export const cone = (rLow, rHigh, z0, z1, x, y, seg = 32) => lib().Manifold.cylinder(z1 - z0, rLow, rHigh, seg, false).translate([x, y, z0]);

/** Extrude a polygon given in the kernel X-Y plane along Z from z0 to z1. */
export function extrudeZ(poly, z0, z1) {
  const { CrossSection, Manifold } = lib();
  return Manifold.extrude(new CrossSection([ccw(poly)]), z1 - z0).translate([0, 0, z0]);
}
