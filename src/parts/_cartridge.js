import { THREE, finish } from './_kit.js';
import { M } from '../engine/materials.js';
import * as label from './cart-label.js';

// Sample module IDs (same as the Practice run). Fictional.
export const MODULES = [
  ['BLD-01', 'Bleed control', 0xd33325],
  ['NAL-02', 'Overdose response', 0x2f6fd6],
  ['COM-01', 'Communications', 0x2a9d5c],
  ['FLT-01', 'Flotation', 0xf2a516],
];
export const FIFTH = ['LGT-01', 'Light and warmth', 0xd9dde1]; // optional fifth module

const pouchMats = new Map();

// The CAD parts in a whole module. cart-wiring is left out: it is inside the closed tub.
const PARTS = ['cart-shell-upper', 'cart-shell-lower', 'cart-esp32', 'cart-lipo', 'cart-charger', 'cart-switch', 'cart-nfc-tag', 'cart-leds', 'cart-pogo-pads', 'cart-servo', 'cart-hook', 'cart-cradle'];
const models = new Map();
let loading = null;
/** Load each module part once through the model loader; later modules reuse them. Call it before buildCartridge. */
export function loadCartridgeModels(P) {
  return (loading ||= import('../models/loader.js').then(({ buildPart }) =>
    Promise.all([...PARTS, 'pouch'].map(async (id) => models.set(id, await buildPart(id, P))))));
}

/** A whole module, merged per material, in module coordinates (origin 30 mm above the tub's floor, long side along x). */
export function buildCartridge(P, [id, name, color] = MODULES[0], { withPouch = true } = {}) {
  const g = new THREE.Group();
  for (const p of PARTS) g.add(models.get(p).clone());
  g.add(label.build(P, [`${id}  ${name}`, 'Sample ID · fictional']));
  if (withPouch) {
    const p = models.get('pouch').clone();
    if (!pouchMats.has(color)) { const mat = M.silicone.clone(); mat.color.setHex(color); pouchMats.set(color, mat); }
    p.traverse((o) => { if (o.isMesh && o.material === M.silicone) o.material = pouchMats.get(color); });
    g.add(p);
  }
  return finish(g);
}
