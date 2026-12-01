import { part } from './_kit.js';
import { standalone } from './_drone.js';
import { buildCartridge, MODULES, loadCartridgeModels } from './_cartridge.js';

// Drone tab: one cartridge per sample module; the view shows the picked one and slides it along the rail.
export function build(P) {
  const g = part([0, standalone(P).cartY, 0]);
  MODULES.forEach((m, i) => {
    const c = buildCartridge(P, m);
    c.rotation.y = Math.PI / 2;
    c.visible = i === 0;
    g.add(c);
  });
  return g;
}

// The loader waits for this before building, so cartridges here use the Blender models too.
export const prepare = loadCartridgeModels;
