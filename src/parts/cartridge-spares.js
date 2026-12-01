import { part } from './_kit.js';
import { layout } from './_dock.js';
import { buildCartridge, MODULES, loadCartridgeModels } from './_cartridge.js';

// Three charging cartridges in carousel slots 1-3. Slot 0 (under the lift) and slot 4 stay empty.
export function build(P) {
  const L = layout(P);
  const g = part([L.carouselX, L.slotY + L.below, 0]);
  for (const i of [1, 2, 3]) {
    const s = L.slot(i), c = buildCartridge(P, MODULES[i]);
    c.position.set(s.x - L.carouselX, 0, s.z);
    c.rotation.y = Math.PI / 2 + s.rotY;
    g.add(c);
  }
  return g;
}

// The loader waits for this before building, so cartridges here use the Blender models too.
export const prepare = loadCartridgeModels;
