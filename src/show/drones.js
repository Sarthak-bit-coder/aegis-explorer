// CAD for the five drones in the homepage switcher; the explorer's X10 and Matrice 4TD use the same shapes. In millimetres (y up, drone forward = +z, belly at y = 0).
// Every model fills its maker's published size. The shape inside that size is our own approximation: no logos, no maker's drawings.
import { THREE, add, rbox, cyl, tube } from '../parts/_kit.js';

const std = (name, color, roughness, metalness = 0, extra = {}) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }), { name });
export const S = {
  hull: std('hull', 0x2b3038, 0.42, 0.25), hullLight: std('hullLight', 0xc9ced6, 0.4, 0.15), trim: std('trim', 0x14171c, 0.5, 0.2), metal: std('metal', 0x8d959f, 0.3, 0.9),
  blade: std('blade', 0x0f1114, 0.38, 0.1), lens: std('lens', 0x05070a, 0.05, 0.6), red: std('red', 0xff3b2f, 0.3, 0, { emissive: 0xff2a1a, emissiveIntensity: 0.7 }), green: std('green', 0x37d46b, 0.3, 0, { emissive: 0x1ec95a, emissiveIntensity: 0.7 }),
};

/** Smooth body through rounded cross-sections: [z, halfWidth, yBottom, yTop, squareness]. Higher squareness = boxier. */
export function loft(sections, around = 40, along = 9) {
  const rows = [], n = sections.length - 1;
  const at = (k, t) => { const i = Math.min(n - 1, Math.floor(t)), f = t - i, p = [i - 1, i, i + 1, i + 2].map((j) => sections[Math.max(0, Math.min(n, j))][k]);
    const v = 0.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3);
    return Math.min(Math.max(p[1], p[2]), Math.max(Math.min(p[1], p[2]), v)); }; // never overshoots the published size
  for (let s = 0; s <= n * along; s++) {
    const t = s / along, [z, w, lo, hi, q] = [0, 1, 2, 3, 4].map((k) => at(k, t)), row = [];
    for (let a = 0; a < around; a++) { const th = a / around * Math.PI * 2, c = Math.cos(th), d = Math.sin(th), e = 2 / q; row.push(Math.sign(c) * Math.abs(c) ** e * w, (lo + hi) / 2 + Math.sign(d) * Math.abs(d) ** e * (hi - lo) / 2, z); }
    rows.push(row);
  }
  const pos = rows.flat(), idx = [], R = rows.length;
  for (let r = 0; r < R - 1; r++) for (let a = 0; a < around; a++) { const b = (a + 1) % around, i = r * around; idx.push(i + a, i + a + around, i + b, i + b, i + a + around, i + b + around); }
  for (const [r, flip] of [[0, 1], [R - 1, 0]]) { // closed ends
    const c = pos.length / 3, z = rows[r][2]; let y = 0; for (let a = 0; a < around; a++) y += rows[r][a * 3 + 1] / around; pos.push(0, y, z);
    for (let a = 0; a < around; a++) { const i = r * around + a, j = r * around + (a + 1) % around; idx.push(...(flip ? [c, i, j] : [c, j, i])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** One propeller blade: root to tip along +x, twisted and tapered like a real one. */
function blade(r, chord, dir) {
  const n = 14, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = r * (0.07 + 0.93 * t), c = chord * (0.45 + 1.5 * t * (1 - t) ** 0.55 + (t < 0.2 ? 0 : 0.12)) * (t > 0.9 ? 1 - (t - 0.9) * 6 : 1), tw = dir * (0.42 - 0.32 * t);
    for (const [u, h] of [[-0.35, 0], [0.1, 0.06], [0.65, 0], [0.1, -0.03]]) pos.push(x, (u * Math.sin(tw) + h * Math.cos(tw)) * c, (u * Math.cos(tw) - h * Math.sin(tw)) * c * dir);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(...(dir > 0 ? [a, b, a + 4, b, b + 4, a + 4] : [a, a + 4, b, b, a + 4, b + 4])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function rotor(g, [x, y, z], r, { hub = 1, dir = 1, chord = r * 0.15, turn = 0.6, under = false } = {}) {
  const s = under ? -1 : 1;
  add(g, cyl(15 * hub, 18 * hub, 32, 13.5 * hub), S.metal, [x, y, z]); add(g, cyl(16 * hub, 3 * hub, 32), S.trim, [x, y - 10 * hub, z]);
  const p = new THREE.Group(); p.name = 'prop'; p.position.set(x, y + s * 13 * hub, z); p.rotation.y = turn; p.userData.dir = dir;
  add(p, cyl(6 * hub, 7 * hub, 24, 4 * hub), S.trim);
  for (const a of [0, Math.PI]) add(p, blade(r, chord, dir), S.blade, [0, 0, 0], [0, a, 0]);
  g.add(p);
}
const arm = (g, from, to, r0, mat = S.hull) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), m = add(g, new THREE.CylinderGeometry(r0 * 0.62, r0, a.distanceTo(b), 24), mat, a.clone().lerp(b, 0.5).toArray()); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.scale.z = 0.7; add(g, new THREE.SphereGeometry(r0 * 1.15, 24, 16), mat, from); return m; };
/** Camera ball with lenses facing forward. */
function eye(g, [x, y, z], r, lenses) {
  add(g, rbox(r * 1.9, r * 1.55, r * 1.5, r * 0.4, 5), S.trim, [x, y, z]);
  for (const [dx, dy, lr] of lenses) { add(g, cyl(lr * 1.18, 4, 32), S.metal, [x + dx, y + dy, z + r * 0.76], [Math.PI / 2, 0, 0]); add(g, cyl(lr, 5, 32), S.lens, [x + dx, y + dy, z + r * 0.79], [Math.PI / 2, 0, 0]); }
}
const corners = (f) => { for (const x of [-1, 1]) for (const z of [-1, 1]) f(x, z); };
const lights = (g, x, y, z) => { add(g, new THREE.SphereGeometry(3.4, 12, 8), S.red, [-x, y, z]); add(g, new THREE.SphereGeometry(3.4, 12, 8), S.green, [x, y, z]); };

/** X10 body without arms. The arms are separate so the Drone page can fold them and spin the propellers. */
export function x10Body(g) {
  add(g, loft([[-158, 34, 22, 62, 3], [-140, 58, 8, 80, 4], [-60, 70, 0, 90, 4.5], [60, 70, 0, 90, 4.5], [128, 60, 6, 82, 4], [160, 40, 20, 66, 3]]), S.hull);
  add(g, loft([[-120, 44, 80, 92, 4], [-90, 52, 80, 97, 5], [40, 52, 80, 97, 5], [70, 44, 80, 92, 4]]), S.trim);       // battery lid
  eye(g, [0, 34, 178], 32, [[-15, 8, 11], [15, 8, 9], [0, -12, 7]]);
  add(g, rbox(26, 22, 34, 6), S.trim, [0, 52, 152]);
  for (const [x, z] of [[-34, 104], [34, 104], [0, -134]]) { add(g, cyl(8, 3, 24), S.trim, [x, 90, z]); add(g, cyl(5.5, 4, 24), S.lens, [x, 90.5, z]); }
  lights(g, 68, 60, 60);
}
export const X10_PIVOT = (x, z) => [x * 58, 58, z * 104];
export function x10Arm(g, x, z) {
  const r = 140, m = [x * (325 - r), z > 0 ? 70 : 92, z * (395 - r)];
  arm(g, X10_PIVOT(x, z), [m[0], m[1] - 14, m[2]], 13); rotor(g, m, r, { dir: x * z, turn: x * 0.5 + z * 0.3 });
}

export const BUILD = {
  // 790 x 650 x 145 mm with propellers: the tips touch that box
  x10() {
    const g = new THREE.Group(); x10Body(g); corners((x, z) => x10Arm(g, x, z));
    for (const [x, z] of [[-55, -110], [55, -110], [-55, 110], [55, 110]]) add(g, cyl(6, 50, 20, 8), S.trim, [x, -24, z]);
    return g;
  },
  // 377.7 x 416.2 x 212.5 mm without propellers, 498.5 mm wheelbase
  m4td() {
    const g = new THREE.Group(), rz = 341.6 / 2, rx = Math.sqrt((498.5 / 2) ** 2 - rz ** 2), r = 135;
    add(g, loft([[-150, 44, 24, 78, 4], [-132, 66, 6, 96, 5], [-50, 75, 0, 104, 6], [60, 75, 0, 104, 6], [112, 64, 10, 92, 5], [140, 46, 28, 78, 4]]), S.hullLight);
    add(g, loft([[-142, 48, 92, 112, 5], [-120, 58, 92, 124, 6], [10, 58, 92, 124, 6], [40, 46, 92, 110, 5]]), S.hull);
    add(g, cyl(27, 18, 40, 24), S.hullLight, [0, 128, -72]);                                                              // positioning antenna
    eye(g, [0, 26, 146], 39, [[-19, 10, 11], [17, 11, 13], [-18, -15, 9], [17, -15, 8]]); add(g, rbox(90, 18, 26, 7), S.hull, [0, 64, 128]);
    for (const x of [-40, 40]) add(g, cyl(8, 4, 24), S.lens, [x, 76, 128], [Math.PI / 2, 0, 0]);
    corners((x, z) => { const m = [x * rx, z > 0 ? 92 : 108, z * rz]; arm(g, [x * 62, 66, z * 84], [m[0], m[1] - 14, m[2]], 16, S.hullLight); rotor(g, m, r, { hub: 1.12, dir: x * z, turn: z * 0.7 - x * 0.2 }); add(g, cyl(5, m[1] + 44, 18, 8), S.hull, [m[0], (m[1] - 44) / 2 - 12, m[2]]); });
    lights(g, 74, 60, 40); return g;
  },
  // 307.0 x 387.5 x 149.5 mm without propellers, 438.8 mm wheelbase
  m4t() {
    const g = new THREE.Group(), rx = 387.5 / 2 - 18, rz = Math.sqrt((438.8 / 2) ** 2 - rx ** 2), r = 137;
    add(g, loft([[-128, 30, 22, 62, 3.5], [-108, 47, 6, 76, 4.5], [-30, 54, 0, 84, 5], [60, 52, 4, 82, 5], [104, 40, 20, 70, 4]]), S.hull);
    add(g, loft([[-120, 36, 70, 88, 4.5], [-96, 44, 70, 97, 5], [10, 44, 70, 95, 5], [34, 34, 70, 84, 4]]), S.trim);
    eye(g, [0, 20, 112], 33, [[-15, 9, 10], [15, 9, 11], [-14, -13, 7], [15, -13, 7]]); add(g, rbox(66, 14, 22, 6), S.hull, [0, 52, 98]);
    for (const x of [-26, 26]) add(g, cyl(6, 4, 24), S.lens, [x, 62, 99], [Math.PI / 2, 0, 0]);
    corners((x, z) => { const m = [x * rx, z > 0 ? 74 : 92, z * rz]; arm(g, [x * 44, 52, z * 72], [m[0], m[1] - 12, m[2]], 12); rotor(g, m, r, { hub: .95, dir: x * z, turn: 0.4 * z + x * 0.5 }); if (z > 0) add(g, cyl(4, 84, 18, 7), S.trim, [m[0], 22, m[2]]); });
    lights(g, 52, 48, 40); return g;
  },
  // 282 x 373 x 82 mm unfolded: a slim body with the camera held out in front
  anafi() {
    const g = new THREE.Group(), r = 88, rx = 373 / 2 - 12, rz = 92;
    add(g, loft([[-126, 16, 24, 46, 3], [-108, 25, 12, 56, 3.5], [-30, 28, 4, 62, 4], [50, 27, 6, 60, 4], [92, 19, 14, 50, 3]]), S.trim);
    add(g, loft([[-100, 20, 52, 64, 4], [-70, 23, 52, 70, 4.5], [30, 22, 52, 68, 4.5], [52, 16, 52, 60, 4]]), S.hull);
    for (const x of [-19, 19]) add(g, rbox(6, 14, 46, 3), S.hull, [x, 30, 104]);
    eye(g, [0, 28, 126], 19, [[-7, 5, 5.5], [7, 5, 5.5], [0, -7, 4.5]]);
    corners((x, z) => { const m = [x * rx, z > 0 ? 44 : 58, z * rz]; arm(g, [x * 22, 36, z * 40], [m[0], m[1] - 7, m[2]], 7.5, S.trim); rotor(g, m, r, { hub: .62, dir: x * z, turn: z * 0.9 + x * 0.4 }); add(g, cyl(3, 48, 14, 4), S.trim, [m[0], m[1] - 34, m[2]]); });
    lights(g, 27, 34, 30); return g;
  },
  // About 75 in (1,905 mm) wide unfolded, propellers included. The length and height are guesses.
  guardian() {
    const g = new THREE.Group(), W = 1905, r = 345, rx = W / 2 - r, rz = 500;
    add(g, loft([[-400, 90, 70, 190, 3.5], [-350, 150, 20, 240, 4.5], [-120, 185, 0, 270, 5], [140, 180, 0, 265, 5], [320, 140, 40, 220, 4], [390, 90, 80, 180, 3.5]], 56), S.hull);
    add(g, loft([[-330, 110, 235, 290, 5], [-290, 130, 235, 318, 6], [60, 130, 235, 312, 6], [110, 105, 235, 280, 5]], 48), S.trim);
    add(g, rbox(230, 10, 150, 5), S.hullLight, [0, 320, -120]);                                                            // satellite antenna panel
    eye(g, [0, 40, 400], 88, [[-40, 22, 27], [38, 22, 30], [-38, -32, 20], [38, -32, 18]]); add(g, rbox(180, 40, 70, 16), S.hull, [0, 130, 370]);
    for (const x of [-100, 100]) { add(g, cyl(34, 10, 40), S.hullLight, [x, 170, 366], [Math.PI / 2, 0, 0]); add(g, cyl(28, 13, 40), S.lens, [x, 170, 367], [Math.PI / 2, 0, 0]); }
    corners((x, z) => { const m = [x * rx, z > 0 ? 250 : 290, z * rz]; arm(g, [x * 150, 170, z * 240], [m[0], m[1] - 30, m[2]], 40); rotor(g, m, r, { hub: 2.5, dir: x * z, turn: 0.5 * x + z * 0.4 }); });
    for (const x of [-1, 1]) { for (const z of [-170, 170]) add(g, tube([[x * 130, 40, z], [x * 235, -90, z * 1.1], [x * 260, -190, z * 1.15]], 13, 24), S.trim); add(g, tube([[x * 260, -190, -330], [x * 260, -200, 0], [x * 260, -190, 330]], 13, 40), S.trim); }
    lights(g, 182, 150, 60); return g;
  },
};
