import { THREE, part, add, rbox, cyl, finish, M } from './_kit.js';
import { layout } from './_dock.js';

/** One cup in slot-0 orientation (long side along z), with two pogo charge posts. */
export function cup(P) {
  const [cl, cw] = P.carousel.cup, wall = 4, h = 30;
  const g = new THREE.Group();
  add(g, rbox(wall, h, cl, 1.2), M.pla, [-cw / 2 + wall / 2, h / 2, 0]);                 // inner wall
  for (const z of [-44, 44]) add(g, rbox(wall, h, 44, 1.2), M.pla, [cw / 2 - wall / 2, h / 2, z]); // outer wall, gap for the carriage arm
  for (const z of [-cl / 2 + wall / 2, cl / 2 - wall / 2]) add(g, rbox(cw, h, wall, 1.2), M.pla, [0, h / 2, z]);
  for (const z of [-cl / 2 + wall + 7, cl / 2 - wall - 7]) add(g, rbox(cw - 2 * wall, 6, 14, 1), M.pla, [0, 3, z]); // ledges under the cradle ends
  for (const x of [-12, 12]) {
    add(g, cyl(3, 40, 16), M.pla, [x, 20, -22]);
    add(g, cyl(1.2, 4, 12), M.brass, [x, 42, -22]); // spring pogo tip
  }
  add(g, cyl(1.6, 1.2, 12), M.ledGreen, [cw / 2 + 0.6, h - 8, 30], [0, 0, Math.PI / 2]); // cup charge light: green when its module is full
  return g;
}

// Five cups on the disc, home = carousel centre at disc top.
export function build(P) {
  const L = layout(P);
  const g = part([L.carouselX, L.discTop, 0]);
  for (let i = 0; i < P.carousel.slots; i++) {
    const s = L.slot(i), c = cup(P);
    c.position.set(s.x - L.carouselX, 0, s.z);
    c.rotation.y = s.rotY;
    g.add(c);
  }
  return finish(g);
}
