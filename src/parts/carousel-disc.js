import { part, add, extrude, cyl, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// 380 mm printed disc. Each slot has a keyhole cut open to the rim so the lift carriage
// and its arm can pass up through the disc at slot 0. Home = carousel centre, disc bottom.
export function build(P) {
  const L = layout(P), R = P.carousel.dia / 2, r = P.carousel.slotRadius, n = P.carousel.slots;
  const [cl, cw] = P.carousel.cup;      // 140 along the tangent, 80 radial
  const hl = cl / 2 + 2, hw = cw / 2 + 2, neck = 22;
  const pts = [];
  const at = (a, rr, t) => [rr * Math.cos(a) - t * Math.sin(a), rr * Math.sin(a) + t * Math.cos(a)];
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, d = Math.asin(neck / R), next = ((i + 1) * 2 * Math.PI) / n;
    pts.push(at(a, R, -neck).slice(), at(a, r + hw, -neck), at(a, r + hw, -hl), at(a, r - hw, -hl), at(a, r - hw, hl), at(a, r + hw, hl), at(a, r + hw, neck));
    for (let s = a + d; s < next - d; s += 0.05) pts.push([R * Math.cos(s), R * Math.sin(s)]);
  }
  // Shape is in x/z; extrude along y by rotating -90° about x, so flip z.
  const g = part([L.carouselX, L.discTop - 6, 0]);
  add(g, extrude(pts.map(([x, z]) => [x, -z]), 6, 0.8), M.pla, [0, 3, 0], [-Math.PI / 2, 0, 0]);
  add(g, cyl(40, 20, 48), M.pla, [0, -10, 0]); // hub
  return finish(g);
}
