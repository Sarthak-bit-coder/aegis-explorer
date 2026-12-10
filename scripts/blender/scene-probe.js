// Runs in the browser (served by Vite): puts whole scenes together from the site's own parts and exports each as one .glb,
// so the rendered pictures show exactly the design the site shows. Used by scripts/render.mjs.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { P } from '/src/params.js';
import { M } from '/src/engine/materials.js';
import { buildPart } from '/src/models/loader.js';
import { buildCartridge, loadCartridgeModels, MODULES } from '/src/parts/_cartridge.js';
import { buildDockScene } from '/src/views/dockScene.js';

const names = new Map(Object.entries(M).map(([k, m]) => [m, k]));
// How far each part moves in the exploded view (mm up from its real place).
const LIFT = { 'cart-shell-upper': 118, 'cart-leds': 62, 'cart-esp32': 62, 'cart-charger': 62, 'cart-lipo': 62, 'cart-nfc-tag': 62, 'cart-switch': 62, 'cart-servo': 62, 'cart-wiring': 62,
  'cart-shell-lower': 0, 'cart-label': 0, 'cart-pogo-pads': 0, 'cart-hook': -14, 'cart-cradle': -50, pouch: -105, 'payload-tourniquet': -105 };

async function cart(exploded) {
  const g = new THREE.Group();
  for (const id of Object.keys(LIFT)) { const o = await buildPart(id, P); if (exploded) o.position.y += LIFT[id]; g.add(o); }
  return g;
}
const SCENES = {
  async dock() {
    const content = new THREE.Group();
    const D = await buildDockScene({ content, loaded() {} });
    D.apply({ lift: 0, pin: 0, turn: -D.step, used: 0, next: 'mount' });
    return content;
  },
  cartridge: () => cart(false),
  exploded: () => cart(true),
  async versions() {
    await loadCartridgeModels(P);
    const g = new THREE.Group();
    MODULES.forEach((m, i) => { const c = buildCartridge(P, m); c.position.set((i - 1.5) * 150, 0, 0); g.add(c); });
    return g;
  },
};

export async function exportScene(name) {
  const g = await SCENES[name]();
  const root = new THREE.Scene(); root.add(g); root.updateMatrixWorld(true);
  const drop = [];
  root.traverse((o) => {
    if (o.isLine || o.isPoints || o.isSprite || (o.isMesh && !o.visible)) { drop.push(o); return; }
    if (!o.isMesh) return;
    const key = names.get(o.material);
    o.material = o.material.clone(); o.material.name = key || o.material.name || 'other';
  });
  drop.forEach((o) => o.removeFromParent());
  const b = new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true }));
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
