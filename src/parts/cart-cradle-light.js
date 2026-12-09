import { build as cradle } from './cart-cradle.js';

// The light pouch frame: the same part at P.cartridge.cradleLightH.
export const build = (P) => cradle(P, P.cartridge.cradleLightH);
