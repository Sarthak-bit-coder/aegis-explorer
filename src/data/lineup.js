// The five drones our research compared, for the homepage switcher. The first two are the ones Aegis is designed for (src/data/fleet.js).
// Sizes and weights are the makers' published figures, read December 2026. The shapes in the 3D models are our own approximations.
import { DRONES, LITE, MODULE_VERSIONS, fits } from './fleet.js';

const [X10, M4TD] = DRONES, lightest = Math.min(...MODULE_VERSIONS.map((m) => m.massG));
const ours = (d) => MODULE_VERSIONS.filter((m) => fits(d, m)).length;
/** Room for a module if its mount weighed the same as our Matrice 4TD one. We have not designed saddles for these drones. */
const guess = (marginG) => marginG - M4TD.bracketG;
const tooSmall = (marginG) => `Our lightest Full module is ${lightest} g. ${guess(marginG) > 0 ? `After a mount like our Matrice 4TD one, this drone would have about ${guess(marginG)} g left.` : 'A mount like our Matrice 4TD one already uses up all the weight this drone can add.'}`;

export const LINEUP = [
  { id: 'x10', name: 'Skydio X10', size: '790 × 650 × 145 mm with propellers', massG: X10.massG, roomG: X10.cartridgeMaxG, count: ours(X10), verdict: `Carries ${ours(X10)} of ${MODULE_VERSIONS.length} modules`, ok: 'yes',
    note: `The drone our demo is built around. Our mount uses ${X10.bracketG} g of what it may carry, so full flotation, the heaviest module, stays in the dock.`, src: X10.src },
  { id: 'm4td', name: 'DJI Matrice 4TD', size: '378 × 416 × 213 mm without propellers', massG: M4TD.massG, roomG: M4TD.cartridgeMaxG, count: ours(M4TD), verdict: 'Not supported yet', ok: 'no',
    note: `The mount leaves it ${M4TD.cartridgeMaxG} g, and our lightest Full module is ${lightest} g. The open Lite module would leave ${M4TD.cartridgeMaxG - LITE.emptyG} g for contents, but DJI has not confirmed the limit we worked out.`, src: M4TD.src },
  { id: 'm4t', name: 'DJI Matrice 4T', size: '307 × 388 × 150 mm without propellers', massG: 1219, roomG: Math.max(0, guess(200)), count: 0, verdict: 'No Full module is light enough yet', ok: 'no',
    note: tooSmall(200), src: 'https://enterprise.dji.com/matrice-4-series/specs' },
  { id: 'anafi', name: 'Parrot ANAFI USA', size: '282 × 373 × 82 mm unfolded', massG: 500, roomG: Math.max(0, guess(144)), count: 0, verdict: 'No Full module is light enough yet', ok: 'no',
    note: tooSmall(144), src: 'https://www.parrot.com/en/drones/anafi-usa/technical-specifications' },
  { id: 'guardian', name: 'BRINC Guardian', size: 'About 1.9 m wide, unfolded', massG: 17500, roomG: null, count: 0, verdict: 'Strong enough, but too big for this dock', ok: 'no',
    note: 'It can lift 10 lb, so weight is not the problem. It is three times as wide as our dock and already has its own station.', src: 'https://www.geekwire.com/2026/brinc-unveils-guardian-a-starlink-connected-drone-that-could-replace-the-police-helicopter/' },
];
