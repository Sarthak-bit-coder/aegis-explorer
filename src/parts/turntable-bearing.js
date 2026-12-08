import { THREE, part, add, cyl, extrude, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { D, bolt, holeDisc } from './real.js';

// 6 inch (152 mm) lazy-susan bearing: two square plates, a ball race and the bolt circle. Bolt circle is a guess (data/purchased.json).
export function build(P) {
  const L = layout(P), s = P.carousel.bearing / 2, b = D.bearing, rc = b.boltCircle / 2;
  const g = part([L.carouselX, L.discTop - 34, 0]);
  const ring = [];
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) ring.push([Math.cos(a) * 55, Math.sin(a) * 55]);
  const plate = extrude([[-s, -s], [s, -s], [s, s], [-s, s]], 2, 0.4, [ring.reverse()]);
  add(g, plate, M.alu, [0, 1, 0], [-Math.PI / 2, 0, 0]);
  add(g, plate, M.alu, [0, 7, 0], [-Math.PI / 2, 0, Math.PI / 4]);
  add(g, new THREE.TorusGeometry(64, 3, 10, 64), M.steel, [0, 4, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < b.bolts; i++) {
    const a = (i / b.bolts) * Math.PI * 2, x = Math.cos(a) * rc, z = Math.sin(a) * rc;
    holeDisc(g, [x, 2.05, z], b.boltD);                                    // lower plate bolt hole
    holeDisc(g, [x, 8.05, z], b.boltD);                                    // upper plate bolt hole
  }
  return finish(g);
}
