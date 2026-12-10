// Runs in the browser (served by Vite): assembles the homepage models from the site's own CAD and exports them. Used by scripts/show-models.mjs.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { P } from '/src/params.js';
import data from '/src/data/parts.json';
import { M } from '/src/engine/materials.js';
import { buildPart } from '/src/models/loader.js';
import { layout } from '/src/parts/_dock.js';
import { MODULES } from '/src/parts/_cartridge.js';
import { add, cyl } from '/src/parts/_kit.js';
import { dims, addStraps } from '/src/parts/_drone.js';
import { BUILD } from '/src/show/drones.js';

// Display finish. Same parts and sizes as the bench build; plywood becomes dark metal and the window becomes clear acrylic.
const std = (name, color, roughness, metalness = 0) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness }), { name });
const F = { frame: std('frame', 0x242932, .46, .55), snow: std('snow', 0xeceff3, .42), edge: std('metal', 0xaab2bc, .28, .95), accent: std('accent', 0xff6b2c, .42), glass: std('acrylic', 0xdff1ff, .04) };
const swap = new Map([[M.ply, F.frame], [M.pla, F.snow], [M.plaGray, F.frame], [M.alu, F.edge], [M.petgRed, F.accent], [M.acrylic, F.glass]]);
const names = new Map(Object.entries(M).map(([k, m]) => [m, k]));
const named = (o, n) => Object.assign(o, { name: n });

/** One mesh per material and label, so each part group costs a handful of draw calls. `keep` groups stay separate because they move. */
function bake(root, keep = []) {
  root.updateMatrixWorld(true);
  const out = named(new THREE.Group(), root.name), inv = root.matrixWorld.clone().invert(), by = new Map();
  (function walk(o) {
    if (keep.includes(o.name) && o !== root) { const k = bake(o, keep); new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld).decompose(k.position, k.quaternion, k.scale); k.userData = { dir: o.userData.dir }; out.add(k); return; }
    if (o.isMesh && o.visible && !o.isSprite) {
      const label = o.material.map && o.material !== M.ply, mat = label ? null : swap.get(o.material) || o.material;
      let geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (!label) for (const k of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(k)) geo.deleteAttribute(k);
      if (!label) { if (!geo.index) geo = mergeVertices(geo, .01); const key = mat; if (!by.has(key)) by.set(key, []); by.get(key).push(geo); }
    }
    o.children.forEach(walk);
  })(root);
  for (const [mat, geos] of by) { const g = mergeVertices(mergeGeometries(geos.map((x) => x.index ? x : mergeVertices(x, .01))), .01); const m = new THREE.Mesh(g, mat); if (!mat.name) mat.name = names.get(mat) || 'other'; out.add(m); }
  return out;
}
/** Positions as 16-bit and normals as 8-bit numbers: about a third of the size, with errors under 0.02 mm on the dock. */
function squeeze(root) {
  const seen = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let q = seen.get(o.geometry);
    if (!q) {
      const g = o.geometry; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), z = g.boundingBox.getSize(new THREE.Vector3()), s = Math.max(z.x, z.y, z.z) / 2 || 1, p = g.attributes.position, n = g.attributes.normal, a = new Int16Array(p.count * 3), b = new Int8Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { [p.getX(i) - c.x, p.getY(i) - c.y, p.getZ(i) - c.z].forEach((v, k) => { a[i * 3 + k] = Math.round(v / s * 32767); }); [n.getX(i), n.getY(i), n.getZ(i)].forEach((v, k) => { b[i * 3 + k] = Math.round(v * 127); }); }
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(a, 3, true)); e.setAttribute('normal', new THREE.BufferAttribute(b, 3, true)); e.setIndex(g.index); seen.set(g, q = { e, c, s });
    }
    o.geometry = q.e; o.position.copy(q.c); o.scale.setScalar(q.s);
  });
}

const L = layout(P);
const parts = async (g, ids) => { for (const id of ids) g.add(await buildPart(id, P)); return g; };
const tint = (g, i) => g.traverse((o) => { if (o.isMesh && o.material === M.silicone) o.material = std('pouch', MODULES[i][2], .62); });

const SCENES = {
  async dock() {
    const root = named(new THREE.Group(), 'dock'), LIFT = ['lift-carriage', 'load-cell', 'load-cell-mount'], SPIN = ['carousel-disc', 'slot-cups'];
    // Everything in the bench dock that can be seen, without the drone, its mount, the modules, the wires and the workbench tools.
    const OUT = new Set([...LIFT, ...SPIN, 'lift-motor', 'psu', 'wiring', 'x10-approx', 'x10-straps']);
    const fixed = await parts(named(new THREE.Group(), 'fixed'), data.meshes.filter((m) => m.scene === 'dock' && !OUT.has(m.id) && !['bench', 'optional', 'adapter', 'cartridges'].includes(m.group)).map((m) => m.id));
    const motor = await buildPart('lift-motor', P); motor.traverse((o) => { if (o.isMesh && new THREE.Box3().setFromObject(o).max.y > 150) o.visible = false; }); fixed.add(motor);
    add(fixed, cyl(4, P.lift.screwLength, 24), F.edge, [L.towerX, L.baseTop + 40 + P.lift.screwLength / 2, 0]); // the screw without its thread, to keep the file small
    const lift = await parts(named(new THREE.Group(), 'lift'), LIFT);
    const car = named(new THREE.Group(), 'carousel'); car.position.set(L.carouselX, 0, 0);
    for (const id of SPIN) { const o = await buildPart(id, P); o.position.x -= L.carouselX; car.add(o); }
    root.add(fixed, lift, car);
    const out = bake(root, ['fixed', 'lift', 'carousel']), slots = [1, 2, 3].map((i) => { const q = L.slot(i); return [q.x - L.carouselX, q.z, Math.PI / 2 + q.rotY]; });
    out.userData = { slotY: L.slotY + L.below, restY: L.restY + L.below, loadedY: L.loadedY, liftMax: L.seatY - L.restY, bellyY: L.belly, offsetX: P.base.offsetX, slots };
    return out;
  },
  // One module in loose groups, so the Aegis page can pull it apart. `lift` is how far each group moves when it opens (mm).
  async 'module-open'() {
    const root = named(new THREE.Group(), 'module'), GROUPS = {
      lid: [128, ['cart-shell-upper']],
      inner: [66, ['cart-esp32', 'cart-lipo', 'cart-charger', 'cart-nfc-tag', 'cart-leds', 'cart-switch', 'cart-wiring', 'cart-servo']],
      tub: [0, ['cart-shell-lower', 'cart-pogo-pads', 'cart-hook']], frame: [-52, ['cart-cradle']], pouch: [-118, ['pouch']],
    };
    for (const [n, [, ids]] of Object.entries(GROUPS)) root.add(await parts(named(new THREE.Group(), n), ids));
    tint(root, 0);
    const out = bake(root, Object.keys(GROUPS));
    out.userData = { lift: Object.fromEntries(Object.entries(GROUPS).map(([n, [mm]]) => [n, mm])) };
    return out;
  },
  // Outside parts only: nothing inside the closed box can be seen on the dock.
  async 'module-std'() {
    const g = await parts(new THREE.Group(), ['cart-shell-upper', 'cart-shell-lower', 'cart-hook', 'cart-switch', 'cart-leds', 'cart-pogo-pads', 'cart-cradle', 'pouch']);
    tint(g, 0); return named(bake(g), 'module');
  },
};
for (const id of Object.keys(BUILD)) SCENES[id] = async () => {
  const root = named(new THREE.Group(), id), body = BUILD[id](); body.name = 'body'; root.add(body);
  if (P.mount.drones[id]) { // the Aegis mount at its real place: latch core with legs, slide, and the saddle for this drone
    const g = await parts(named(new THREE.Group(), 'mount'), ['adapter-plate', 'latch-slide']), saddle = await buildPart(id === 'x10' ? 'x10-saddle' : 'm4td-saddle', P), core = await buildPart('drone-plate', P);
    saddle.position.y += g.children[0].position.y - core.position.y; g.add(saddle); // the saddles are stored standing on the floor, under the mount on the Drone page
    const straps = new THREE.Group(); straps.position.y = L.belly; addStraps(straps, dims(P, L.belly, P[id]), P.mount.drones[id].strapZ, P);
    g.add(straps); g.position.y = -L.belly; root.add(g);
  }
  const size = new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3()).toArray().map((n) => Math.round(n));
  const out = bake(root, ['prop']); out.userData = { size }; return out;
};
export const ids = Object.keys(SCENES);
export async function run(id) {
  const g = await SCENES[id](); let tris = 0; const size = g.userData.size;
  squeeze(g); g.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  const b = new Uint8Array(await new GLTFExporter().parseAsync(g, { binary: true, onlyVisible: true })); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return { b64: btoa(s), tris, size };
}
