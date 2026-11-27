import { THREE, part, add, rbox, finish, M } from './_kit.js';
import { routes } from './_routes.js';

// Twenty printed clips spread along the longest cable runs.
export function build(P) {
  const g = part([0, 0, 0]);
  const runs = Object.values(routes(P)).map((w) => w[0]).filter((w) => w.pts.length > 4);
  const n = 20, per = Math.ceil(n / runs.length);
  let made = 0;
  for (const r of runs) {
    const curve = new THREE.CatmullRomCurve3(r.pts.map((p) => new THREE.Vector3(...p)));
    for (let i = 1; i <= per && made < n; i++, made++) {
      const t = i / (per + 1), p = curve.getPointAt(t), d = curve.getTangentAt(t);
      const clip = add(g, rbox(12, 7, 7, 1.5), M.pla, [p.x, p.y, p.z]);
      clip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    }
  }
  return finish(g);
}
