import { THREE, part, add, rbox, finish, M } from './_kit.js';
import { routes } from './_routes.js';

// Twenty printed clips spread along the long cable runs.
export function build(P) {
  const g = part([0, 0, 0]);
  const runs = routes(P).filter((r) => r.pts.length > 3);
  const n = 20, per = Math.ceil(n / runs.length);
  let made = 0;
  for (const r of runs) {
    const curve = new THREE.CatmullRomCurve3(r.pts.map((p) => new THREE.Vector3(...p)));
    for (let i = 1; i <= per && made < n; i++, made++) {
      const t = i / (per + 1), p = curve.getPointAt(t), d = curve.getTangentAt(t);
      const clip = add(g, rbox(10, 6, 7, 1.5), M.pla, [p.x, p.y, p.z]);
      clip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    }
  }
  return finish(g);
}
