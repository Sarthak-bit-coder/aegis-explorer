// Helpers for printable parts modelled in scene coordinates (Y up, mm) inside the Z-up kernel.
import { fromCart } from './cart.js';
import { boxMM, cylZ, holeX, holeY } from './csg.js';

/** Hole record in the kernel's frame from a scene-space entry point and direction into the material. */
export const rec = (kind, d, depth, p, a, fastener = false) => ({ kind, d, depth, p: fromCart(p), a: fromCart(a), fastener });
export const boxC = (a, b) => { const A = fromCart(a), B = fromCart(b); return boxMM(A.map((v, i) => Math.min(v, B[i])), A.map((v, i) => Math.max(v, B[i]))); };
/** Cylinders / holes along each scene axis. */
export const cylY = (r, y0, y1, x, z) => cylZ(r, y0, y1, x, -z);
export const holeAxisX = (d, x0, x1, y, z) => holeX(d, x0, x1, -z, y);
export const holeAxisZ = (d, z0, z1, x, y) => holeY(d, -z1, -z0, x, y);
/** Vertical screw hole from entry point p (x, y, z) going `dir` (+1 up, -1 down) for `len`, with an optional counterbore of depth cbDepth at the entry. */
export function vHole(d, p, dir, len, cb = null) {
  const y0 = dir > 0 ? p[1] - 0.01 : p[1] - len, y1 = dir > 0 ? p[1] + len : p[1] + 0.01;
  const out = [cylY(d / 2, y0, y1, p[0], p[2])];
  if (cb) out.push(cylY(cb.d / 2, dir > 0 ? p[1] - 1 : p[1] - cb.depth, dir > 0 ? p[1] + cb.depth : p[1] + 1, p[0], p[2]));
  return out;
}
