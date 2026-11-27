// Small helpers shared by every procedural part. Units: mm.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M } from '../engine/materials.js';

export { THREE, M };
const V = (a) => new THREE.Vector3(...a);

/** New part group placed at its home position (CAD origin). */
export function part(home = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...home);
  return g;
}

export function add(g, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  g.add(m);
  return m;
}

/** Rounded box: w (x) x h (y) x d (z), edge radius r. */
export const rbox = (w, h, d, r = 1, seg = 3) =>
  new RoundedBoxGeometry(w, h, d, seg, Math.max(0.05, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)));

/** Cylinder along Y. */
export const cyl = (r, h, seg = 28, rTop = r) => new THREE.CylinderGeometry(rTop, r, h, seg);

/** Chamfered/sloped ring (lathe) from [radius, y] profile points. */
export const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** Extrude a 2D outline [[x,y],...] by depth along Z, centred on Z. */
export function extrude(outline, depth, bevel = 0.6, holes = []) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const geo = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 16,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Wire or cable as a tube through points. */
export const tube = (pts, r = 0.7, seg = 40) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), seg, r, 8);

/** Coil spring along Y. */
export function spring(r, h, turns, wire = 0.4) {
  const pts = [];
  for (let i = 0; i <= turns * 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    pts.push([Math.cos(a) * r, (i / (turns * 16)) * h - h / 2, Math.sin(a) * r]);
  }
  return tube(pts, wire, turns * 16);
}

/** M3 socket head cap screw head, axis +Y by default. */
export function screw(g, pos, rot = [0, 0, 0]) {
  const s = new THREE.Group();
  s.position.set(...pos);
  s.rotation.set(...rot);
  add(s, cyl(2.75, 3, 20), M.steel, [0, 1.5, 0]);
  add(s, cyl(1.25, 0.6, 6), M.chip, [0, 2.8, 0]);
  g.add(s);
}

/** Washer, axis +Y. */
export const washer = (g, pos, r = 3.5) => add(g, new THREE.TorusGeometry(r - 0.9, 0.5, 6, 24), M.steel, pos, [Math.PI / 2, 0, 0]);

/** Brass heat-set insert, axis +Y. */
export const insert = (g, pos) => add(g, cyl(2.3, 5, 14), M.brass, pos);

const silkMats = new Map();
/** Board silkscreen / sticker text lying flat (+Y up) at pos; w x d in mm. */
export function silk(g, text, w, d, pos, { color = '#f4f4f2', rot = [-Math.PI / 2, 0, 0] } = {}) {
  const key = text + color + w + d;
  if (!silkMats.has(key)) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = Math.max(32, Math.round((512 * d) / w));
    const x = c.getContext('2d');
    x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.font = `700 ${Math.round(c.height * 0.62)}px Inter, sans-serif`;
    x.fillText(text, 256, c.height / 2, 500);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    silkMats.set(key, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false }));
  }
  add(g, new THREE.PlaneGeometry(w, d), silkMats.get(key), pos, rot);
}

/** Merge every mesh in the group into one mesh per material (fewer draw calls). */
export function finish(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const byMat = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo);
  });
  g.clear();
  for (const [mat, geos] of byMat) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}
