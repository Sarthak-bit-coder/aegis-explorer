// Module masses computed from the print list and the spec numbers, so passports follow the parts instead of being typed in.
// logic.js (passports) and dock.js (load-cell check) read this; tests/sim.test.js computes the same sum on its own.
import prints from '../data/prints.json' with { type: 'json' };
import { SPECS as S } from '../data/specs.js';

const SHELL = ['p-housing', 'p-rail', 'p-catch', 'p-hook', 'p-tray', 'p-sled', 'p-cradle'];
const grams = (id) => prints.find((p) => p.id === id).grams;

export const shellG = SHELL.reduce((s, id) => s + grams(id), 0);
export const elecG = Object.values(S.cartElectronicsG).reduce((a, b) => a + b, 0);
export const moduleMassG = (type) => Math.round(shellG + elecG + S.payloadG[type]);
