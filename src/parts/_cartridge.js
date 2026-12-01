import { THREE, finish } from './_kit.js';
import * as upper from './cart-shell-upper.js';
import * as lower from './cart-shell-lower.js';
import * as label from './cart-label.js';
import * as rail from './cart-rail-block.js';
import * as catchPart from './cart-catch.js';
import * as tray from './cart-tray.js';
import * as esp from './cart-esp32.js';
import * as lipo from './cart-lipo.js';
import * as sled from './cart-battery-sled.js';
import * as charger from './cart-charger.js';
import * as sw from './cart-switch.js';
import * as nfc from './cart-nfc-tag.js';
import * as leds from './cart-leds.js';
import * as pogo from './cart-pogo-pads.js';
import * as servo from './cart-servo.js';
import * as hook from './cart-hook.js';
import * as cradle from './cart-cradle.js';
import * as pouch from './pouch.js';

// Sample module IDs (same as the Practice run). Fictional.
export const MODULES = [
  ['BLD-01', 'Bleed control', 0xd33325],
  ['NAL-02', 'Overdose response', 0x2f6fd6],
  ['COM-01', 'Communications', 0x2a9d5c],
  ['FLT-01', 'Flotation', 0xf2a516],
];
export const FIFTH = ['LGT-01', 'Light and warmth', 0xd9dde1]; // optional fifth module

const pouchMats = new Map();

/** A whole cartridge, merged per material, in cartridge coordinates (origin = housing centre). */
export function buildCartridge(P, [id, name, color] = MODULES[0], { withPouch = true } = {}) {
  const g = new THREE.Group();
  const parts = [upper, lower, rail, catchPart, tray, esp, sled, lipo, charger, sw, nfc, leds, pogo, servo, hook, cradle];
  for (const m of parts) g.add(m.build(P));
  g.add(label.build(P, [`${id}  ${name}`, 'Sample ID · fictional']));
  if (withPouch) {
    const p = pouch.build(P);
    if (!pouchMats.has(color)) { const base = p.children[0].material.clone(); base.color.setHex(color); pouchMats.set(color, base); }
    p.children[0].material = pouchMats.get(color);
    g.add(p);
  }
  return finish(g);
}
