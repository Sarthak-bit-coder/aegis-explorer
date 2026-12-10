// Runs in the browser (served by Vite): assembles the homepage models from the site's own CAD and exports them. Used by scripts/show-models.mjs.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { P } from '/src/params.js';
import { M } from '/src/engine/materials.js';
import { buildPart } from '/src/models/loader.js';
import { layout } from '/src/parts/_dock.js';
import { enclosure } from '/src/parts/_enclosure.js';
import { MODULES } from '/src/parts/_cartridge.js';
import { buildArm, ARM_OPEN } from '/src/parts/centering-arms.js';
import { add, rbox, cyl, finish } from '/src/parts/_kit.js';
import { addPlate, addClamps, addLegs } from '/src/parts/_bracket.js';
import { dims } from '/src/parts/_drone.js';
import { build as buildPouch } from '/src/parts/pouch.js';
import { BUILD, S } from '/src/show/drones.js';

// Display finish. Same parts and sizes as the bench build; plywood becomes dark metal and the panels become clear acrylic.
const std = (name, color, roughness, metalness = 0) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness }), { name });
const F = { frame: std('frame', 0x242932, .46, .55), snow: std('snow', 0xeceff3, .42), edge: std('metal', 0xaab2bc, .28, .95), accent: std('accent', 0xff6b2c, .42), glass: std('acrylic', 0xdff1ff, .04), glassEdge: std('acrylicEdge', 0xbfe6ff, .2) };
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
async function cart(i, light = false) {
  const g = new THREE.Group();
  // Outside parts only: nothing inside the closed housing can be seen here.
  for (const id of ['cart-shell-upper', 'cart-shell-lower', 'cart-rail-block', 'cart-catch', 'cart-hook', 'cart-switch', 'cart-leds', 'cart-pogo-pads', light ? 'cart-cradle-light' : 'cart-cradle']) g.add(await buildPart(id, P));
  const p = buildPouch(P), k = light ? P.cartridge.cradleLightH / P.cartridge.cradle[2] : 1; p.scale.y = k; p.position.y = -P.cartridge.h / 2 - 24 * k; g.add(p);
  g.traverse((o) => { if (o.isMesh && o.material === M.silicone) o.material = std('pouch', MODULES[i][2], .62); });
  return named(bake(g), `module-${MODULES[i][0].slice(0, 3)}`);
}

const SCENES = {
  async dock() {
    const root = named(new THREE.Group(), 'dock');
    const FRAME = ['base', 'deck', 'deck-posts', 'funnel', 'lift-motor', 'lift-motor-bracket', 'smooth-rods', 'rod-holders', 'carousel-motor', 'carousel-motor-bracket', 'turntable-bearing', 'controller-tray', 'driver-boards', 'psu', 'buck', 'arm-servos', 'nfc-mount', 'nfc-reader'];
    const fixed = named(new THREE.Group(), 'fixed');
    for (const id of FRAME) fixed.add(await buildPart(id, P));
    add(fixed, cyl(4, P.lift.screwLength, 24), F.edge, [L.towerX, L.baseTop + P.lift.screwLength / 2, 0]); // the screw without its thread, to keep the file small
    for (const side of [-1, 1]) { const a = buildArm(P, side); a.rotation.y = side * ARM_OPEN; fixed.add(a); }
    const lift = named(new THREE.Group(), 'lift'); for (const id of ['lift-carriage', 'load-cell', 'load-cell-mount']) lift.add(await buildPart(id, P));
    const car = named(new THREE.Group(), 'carousel'); car.position.set(L.carouselX, 0, 0);
    for (const id of ['carousel-disc', 'slot-cups']) { const o = await buildPart(id, P); o.position.x -= L.carouselX; car.add(o); }
    // Acrylic on all four sides, held in metal corner posts. The front is the same left-hinged door as the bench build.
    const { h, w, d, offsetX, hinge, doorW, doorH, E } = enclosure(P), t = 4;
    const pane = (g, W, H, pos, rot) => { const p = new THREE.Group(); p.position.set(...pos); p.rotation.set(...rot); add(p, rbox(W, H, t, 1.2, 2), F.glass); for (const s of [-1, 1]) { add(p, rbox(W, 1.2, t + .3, .3, 1), F.glassEdge, [0, s * H / 2, 0]); add(p, rbox(1.2, H, t + .3, .3, 1), F.glassEdge, [s * W / 2, 0, 0]); } for (const x of [-1, 1]) for (const y of [-1, 1]) add(p, cyl(6, t + 5, 28), F.edge, [x * (W / 2 - 18), y * (H / 2 - 18), 0], [Math.PI / 2, 0, 0]); g.add(p); };
    const panels = named(new THREE.Group(), 'panels'), y = L.baseTop + h / 2;
    for (const s of [-1, 1]) pane(panels, d - 24, h - 8, [offsetX + s * (w / 2 + 2), y, 0], [0, Math.PI / 2, 0]);
    pane(panels, w - 24, h - 8, [offsetX, y, -d / 2 - 2], [0, 0, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) add(panels, rbox(12, h, 12, 2.5), F.edge, [offsetX + x * (w / 2 - 1), y, z * (d / 2 - 1)]);
    for (const z of [-1, 1]) add(panels, rbox(w, 10, 10, 2), F.edge, [offsetX, L.deckBottom - 5, z * (d / 2 - 1)]);
    for (const x of [-1, 1]) add(panels, rbox(10, 10, d, 2), F.edge, [offsetX + x * (w / 2 - 1), L.deckBottom - 5, 0]);
    const door = named(new THREE.Group(), 'door'); door.position.set(hinge.x, hinge.y, hinge.z + 8);
    pane(door, doorW, doorH - 4, [doorW / 2, doorH / 2, 0], [0, 0, 0]); add(door, rbox(12, 90, 10, 4), F.accent, [doorW - 34, doorH / 2, 10]);
    root.add(fixed, lift, car, panels, door);
    const out = bake(root, ['fixed', 'lift', 'carousel', 'panels', 'door']), slots = [1, 2, 3].map((i) => { const q = L.slot(i); return [q.x - L.carouselX, q.z, Math.PI / 2 + q.rotY]; });
    out.userData = { slotY: L.slotY + L.below, loadedY: L.loadedY, liftMax: L.seatY - L.discTop, top: L.deckTop, adapterY: L.adapterBottom, bellyY: L.adapterBottom + P.adapter.t + 2, offsetX, slots };
    return out;
  },
  // One module in loose groups, so the Aegis page can pull it apart. `lift` is how far each group moves when it opens (mm).
  async 'module-open'() {
    const root = named(new THREE.Group(), 'module'), GROUPS = {
      rail: [150, ['cart-rail-block', 'cart-catch']], upper: [76, ['cart-shell-upper']],
      inner: [0, ['cart-tray', 'cart-esp32', 'cart-battery-sled', 'cart-lipo', 'cart-charger', 'cart-nfc-tag', 'cart-leds', 'cart-switch', 'cart-wiring', 'cart-servo', 'cart-hook']],
      lower: [-66, ['cart-shell-lower', 'cart-pogo-pads']], frameS: [-122, ['cart-cradle']], frameL: [-122, ['cart-cradle-light']],
    };
    const lift = {};
    for (const [n, [mm, ids]] of Object.entries(GROUPS)) { const g = named(new THREE.Group(), n); for (const id of ids) g.add(await buildPart(id, P)); root.add(g); lift[n] = mm; }
    const p = named(new THREE.Group(), 'pouch'); { const q = buildPouch(P); q.position.set(0, 0, 0); p.add(q); p.position.y = -P.cartridge.h / 2 - 24; } p.traverse((o) => { if (o.isMesh && o.material === M.silicone) o.material = std('pouch', MODULES[0][2], .62); }); root.add(p); lift.pouch = -196;
    const out = bake(root, Object.keys(lift)), light = P.cartridge.cradleLightH / P.cartridge.cradle[2];
    out.userData = { lift, light, pouchY: -P.cartridge.h / 2 - 24, pouchLightY: -P.cartridge.h / 2 - 24 * light };
    return out;
  },
  async 'module-std'() { return cart(0); },
  async 'module-light'() { return cart(1, true); },
};
for (const id of Object.keys(BUILD)) SCENES[id] = async () => {
  const root = named(new THREE.Group(), id), body = BUILD[id](); body.name = 'body'; root.add(body);
  if (id === 'x10' || id === 'm4td') { // our bracket, at its real place under the belly
    const d = dims(P, L.adapterBottom + P.adapter.t + 2, P[id]), g = named(new THREE.Group(), 'bracket'), b = named(new THREE.Group(), 'bracket'); g.position.y = L.adapterBottom - d.belly;
    addPlate(g, P, d); addClamps(g, d, d.belly - L.adapterBottom, P); if (id === 'x10') addLegs(g, d, L.adapterBottom, L.deckTop + 13); b.add(g); root.add(b);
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
