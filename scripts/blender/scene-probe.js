// Runs in the browser (served by Vite): puts whole scenes together from the site's own parts and exports each as one .glb,
// so the rendered pictures show exactly the design the site shows. Used by scripts/render.mjs.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { P } from '/src/params.js';
import { M } from '/src/engine/materials.js';
import { buildPart } from '/src/models/loader.js';
import { buildDockScene } from '/src/views/dockScene.js';

const names = new Map(Object.entries(M).map(([k, m]) => [m, k]));
const CART = ['cart-shell-lower', 'cart-nfc-tag', 'cart-pogo-pads', 'cart-servo', 'cart-tray', 'cart-esp32', 'cart-battery-sled', 'cart-lipo', 'cart-charger',
  'cart-leds', 'cart-switch', 'cart-wiring', 'cart-shell-upper', 'cart-label', 'cart-rail-block', 'cart-catch', 'cart-hook'];
// How far each part lifts away in the exploded view (mm up from its real place).
const LIFT = { 'cart-rail-block': 150, 'cart-catch': 150, 'cart-shell-upper': 105, 'cart-label': 105, 'cart-leds': 105, 'cart-switch': 60, 'cart-tray': 48, 'cart-esp32': 60, 'cart-charger': 60,
  'cart-battery-sled': 30, 'cart-lipo': 36, 'cart-wiring': 48, 'cart-servo': 18, 'cart-hook': -22, 'cart-cradle': -62, 'cart-cradle-light': -62, pouch: -40, 'payload-tourniquet': -40 };

async function cart(cradle, exploded) {
  const g = new THREE.Group();
  for (const id of [...CART, cradle, ...(cradle === 'cart-cradle' ? ['pouch', 'payload-tourniquet'] : [])]) {
    const o = await buildPart(id, P);
    if (exploded) o.position.y += (LIFT[id] || 0);
    g.add(o);
  }
  return g;
}
const SCENES = {
  async dock() {
    const content = new THREE.Group();
    const D = await buildDockScene({ content, loaded() {} });
    D.apply({ arms: 1, lift: 0, pin: 0, turn: -D.step, used: 0, next: 'adapter' });
    return content;
  },
  cartridge: () => cart('cart-cradle', false),
  exploded: () => cart('cart-cradle', true),
  async versions() {
    const g = new THREE.Group(), s = await cart('cart-cradle', false), l = await cart('cart-cradle-light', false);
    s.position.x = 85; l.position.x = -85; g.add(s, l);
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
