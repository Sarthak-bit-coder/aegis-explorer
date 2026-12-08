import { THREE, part, add, rbox, cyl, tube, finish, M } from './_kit.js';
import { pogoPin } from './_detail.js';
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
    pogoPin(g, [x, 40, -22]);                       // spring pogo pin on the post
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
  chargeBus(P, g);
  return finish(g);
}

// The charge rail (w12) comes up through the turntable's centre hole as a coiled loop; from there a ring bus under the disc
// carries 5 V and ground round to each cup, with a drop to each of the cup's two pogo posts (red to -x, black to +x).
// It rides with the cups, so it turns with the carousel.
function chargeBus(P, g) {
  const n = P.carousel.slots, y = -9, ring = (r, a, yy = y) => [r * Math.cos(a), yy, r * Math.sin(a)];
  [['wireRed', 108, -12], ['wireBlack', 114, 12]].forEach(([mat, r, px], k) => {
    const pts = []; for (let d = 0; d <= 360; d += 12) pts.push(ring(r, (d * Math.PI) / 180));
    add(g, tube(pts, 1, 120), M[mat]);
    add(g, tube([[0, -30, 20], [k ? 14 : 8, -20, 14 + 6 * k], ring(r, 0)], 1, 24), M[mat]);       // spoke from the centre loop
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n, th = -a, pz = -22;
      const post = [P.carousel.slotRadius * Math.cos(a) + px * Math.cos(th) + pz * Math.sin(th), 1,
        P.carousel.slotRadius * Math.sin(a) - px * Math.sin(th) + pz * Math.cos(th)];
      const r0 = ring(r, a);
      add(g, tube([r0, [(r0[0] + post[0]) / 2, y + 5, (r0[2] + post[2]) / 2], post], 0.8, 16), M[mat]);
    }
  });
}
