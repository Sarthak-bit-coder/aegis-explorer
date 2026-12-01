import { part } from './_kit.js';
import { layout } from './_dock.js';
import { buildCartridge, MODULES, loadCartridgeModels } from './_cartridge.js';

// The loaded cartridge, hanging in the adapter rail. Long axis along z (drone forward).
export function build(P) {
  const g = part([0, layout(P).loadedY, 0]);
  const c = buildCartridge(P, MODULES[0]);
  c.rotation.y = Math.PI / 2;
  g.add(c);
  return g;
}

// The loader waits for this before building, so cartridges here use the Blender models too.
export const prepare = loadCartridgeModels;
