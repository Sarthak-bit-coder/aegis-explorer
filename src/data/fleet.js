// Drones, module families and what fits what. One source for the Drone tab, the site pages, the docs and the tests.
// Every mass is either a slicer figure (src/data/prints.json) or an estimate marked as one. Nothing has been weighed or flown.
import { P } from '../params.js';
import prints from './prints.json' with { type: 'json' };
import { SPECS } from './specs.js';

const grams = (id) => { const p = prints.find((x) => x.id === id); if (!p) throw new Error(`no print line ${id}`); return p.grams; };
const { strapsG, padsG, drones: FITTINGS } = P.bracket;

/** Takeoff margin = published max takeoff weight minus the heavier published weight. The bracket comes out of it too. */
const drone = (id, name, X, print, extra) => {
  const marginG = Math.round((X.mtowKg - X.massKg.at(-1)) * 1000), bracketG = grams(print) + strapsG + padsG + FITTINGS[id].legsG;
  return { id, name, marginG, bracketG, cartridgeMaxG: Math.min(marginG - bracketG, extra.attachLimitG ?? Infinity), ...extra };
};
export const DRONES = [
  drone('x10', 'Skydio X10', P.x10, 'p-x10-plate', { attachLimitG: P.drone.attachLimitG, status: 'Published weights; attachment limit unverified' }),
  drone('m4td', 'DJI Matrice 4TD', P.m4td, 'p-m4td-plate', { status: 'Published weights (1,850 g, 2,090 g max takeoff); DJI is restricted for many US agencies' }),
];

/** Same housing, rail, catch, latch and electronics in both versions. Only the pouch frame depth and the contents change. */
const COMMON = ['p-housing', 'p-rail', 'p-catch', 'p-hook', 'p-tray', 'p-sled'];
export const electronicsG = Object.values(SPECS.cartElectronicsG).reduce((a, b) => a + b, 0);
export const commonG = COMMON.reduce((s, id) => s + grams(id), 0);
export const VERSIONS = { L: { name: 'Light', cradle: 'p-cradle-light', depthMm: P.cartridge.cradleLightH }, S: { name: 'Standard', cradle: 'p-cradle', depthMm: P.cartridge.cradle[2] } };

// Standard payload grams come from specs.js (the dock and the passports use those). Light ones are estimates of lighter bench items.
const family = (type, name, purpose, standard, light) => ({ type, name, purpose, versions: { L: light, S: { ...standard, payloadG: SPECS.payloadG[type] } } });
export const FAMILIES = [
  family('BLD', 'Bleed control', 'Stop severe bleeding', { contents: 'Windlass tourniquet' }, { contents: 'Compressed gauze (34 g, published by North American Rescue)', payloadG: 34 }),
  family('NAL', 'Overdose response', 'Reverse an opioid overdose', { contents: 'One nasal spray (printed dummy on the bench)' }, { contents: 'One nasal spray (printed dummy on the bench)', payloadG: SPECS.payloadG.NAL }),
  family('COM', 'Communications', 'Let a stranded person talk to responders', { contents: 'Old phone or radio' }, { contents: 'Small two-way radio board, speaker and microphone', payloadG: 36 }),
  family('FLT', 'Flotation', 'Keep a person in the water afloat', { contents: 'Weighted flotation dummy' }, { contents: 'Small manual-inflate float', payloadG: 110 }),
];

export const MODULE_VERSIONS = FAMILIES.flatMap((f) => Object.entries(f.versions).filter(([v]) => !(f.type === 'NAL' && v === 'S')).map(([v, c]) => ({
  id: `${f.type}-${v}`, type: f.type, version: v, name: `${f.name}, ${VERSIONS[v].name.toLowerCase()}`, family: f.name, purpose: f.purpose, ...c,
  massG: Math.round(commonG + grams(VERSIONS[v].cradle) + electronicsG + c.payloadG),
})));

/** Grams left under the drone's takeoff limit with its bracket and this module on board. Negative = it does not fit. */
export const marginG = (d, m) => d.cartridgeMaxG - m.massG;
export const fits = (d, m) => marginG(d, m) >= 0;
export const fitTable = () => MODULE_VERSIONS.map((m) => ({ ...m, fits: Object.fromEntries(DRONES.map((d) => [d.id, { ok: fits(d, m), marginG: marginG(d, m) }])) }));
