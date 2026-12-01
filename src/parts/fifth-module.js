import { part } from './_kit.js';
import { layout } from './_dock.js';
import { buildCartridge, FIFTH, loadCartridgeModels } from './_cartridge.js';

// Optional fifth cartridge (light and warmth) charging in carousel slot 4.
export function build(P) {
  const L = layout(P);
  const g = part([L.carouselX, L.slotY + L.below, 0]);
  const s = L.slot(4), c = buildCartridge(P, FIFTH);
  c.position.set(s.x - L.carouselX, 0, s.z);
  c.rotation.y = Math.PI / 2 + s.rotY;
  g.add(c);
  return g;
}

// The loader waits for this before building, so cartridges here use the Blender models too.
export const prepare = loadCartridgeModels;
