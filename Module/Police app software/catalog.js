// The fleet's data: drones, kits (a light and a standard version of each purpose) and the cartridges in each dock.
// Chat B's CAD and budget read the kit masses from here. Every figure says where it came from; none has been measured by the team.
import { MODULES } from '../../src/practice/logic.js';
import { SPECS as S } from '../../src/data/specs.js';
import { shellG, elecG } from '../../src/practice/mass.js';

/**
 * attachG: heaviest cartridge the maker's attachment figure allows. allUpG: everything hung on the drone, bracket included.
 * speedMs: with obstacle sensing on, because a dock launch flies itself. hoverMin: maker's lab figure with nothing attached.
 */
export const DRONES = [
  { id: 'X10-1', name: 'Skydio X10', dock: 'dock-01', attachG: 385, allUpG: 590, bracketG: 30, massG: 2160, speedMs: 16, hoverMin: 35, maxWindMs: 12.8,
    src: 'published by Skydio, unverified by us', url: 'https://www.skydio.com/x10/technical-specs', at: { lat: 37.5503, lon: -121.9700 } },
  { id: 'M4TD-1', name: 'DJI Matrice 4TD', dock: 'dock-02', attachG: 240, allUpG: 240, bracketG: 30, massG: 1850, speedMs: 15, hoverMin: 47, maxWindMs: 12,
    src: 'takeoff limit minus aircraft mass, published by DJI', url: 'https://enterprise.dji.com/dock-3/specs', at: { lat: 37.5440, lon: -121.9885 } },
].map((d) => ({ ...d, limitG: Math.min(d.attachG, d.allUpG - d.bracketG) })); // what is left for the cartridge itself

// Payload masses marked "estimate" are guesses to design against. Weigh the real items before trusting a verdict that is close.
export const KITS = {
  BLD: { light: { payloadG: 50, has: 'packing gauze and a pressure bandage', lacks: 'no tourniquet', src: 'estimate' },
    standard: { payloadG: S.payloadG.BLD, has: 'a tourniquet', lacks: '', src: 'trainer tourniquet, about 2.7 oz' } },
  NAL: { light: { payloadG: S.payloadG.NAL, has: 'one naloxone spray', lacks: 'no second dose', src: 'printed trainer spray' },
    standard: { payloadG: 42, has: 'two naloxone sprays, gloves and a face shield', lacks: '', src: 'estimate' } },
  COM: { light: { payloadG: 45, has: 'a small two-way radio', lacks: 'no screen', src: 'estimate' },
    standard: { payloadG: S.payloadG.COM, has: 'a phone', lacks: '', src: 'estimate' } },
  FLT: { light: { payloadG: 50, has: 'a throw line with a small float', lacks: 'will not hold an adult up by itself', src: 'estimate' },
    standard: { payloadG: S.payloadG.FLT, has: 'a full flotation aid', lacks: '', src: 'ballast estimate' } },
};

export const kitMassG = (type, kit) => Math.round(shellG + elecG + KITS[type][kit].payloadG);
/** A label worked out from the grams, never a check: a typed label must not be able to overrule the scale. */
export const weightClass = (grams, drones = DRONES) => (grams < Math.min(...drones.map((d) => d.limitG)) ? 'light' : 'standard');

// Made-up passports, except the masses. Dock 1 is the practice run's carousel (logic.js). Dock 2 serves the 4TD.
const EXTRA = { 'BLD-01': 'standard', 'NAL-01': 'light', 'NAL-02': 'light', 'COM-01': 'standard', 'FLT-01': 'standard' };
const DOCK2 = [
  { id: 'BLD-11', type: 'BLD', kit: 'light', expires: '2028-08', charge: 94 },
  { id: 'NAL-11', type: 'NAL', kit: 'standard', expires: '2027-11', charge: 97 },
  { id: 'NAL-12', type: 'NAL', kit: 'light', expires: '2027-03', charge: 89 },
  { id: 'COM-11', type: 'COM', kit: 'light', expires: '2030-06', charge: 91 },
  { id: 'FLT-11', type: 'FLT', kit: 'light', expires: '2029-10', charge: 96 },
];
const stamp = (m) => ({ lot: `DEMO-${m.id}`, agency: 'Example PD (made up)', ...m });

/** Every cartridge in the fleet now. A function, because a plugged-in module changes dock 1's list. */
export const stock = () => [
  ...MODULES.map((m) => stamp({ ...m, dock: 'dock-01', kit: m.kit ?? EXTRA[m.id] ?? 'standard' })),
  ...DOCK2.map((m) => stamp({ ...m, dock: 'dock-02', seated: true, grams: kitMassG(m.type, m.kit) })),
];
