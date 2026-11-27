import { P } from '../params.js';
import { layout } from '../parts/_dock.js';
import { createExplorer } from './explorer.js';

let ex;

const LABELS = new Set(['deck', 'funnel', 'centering-arms', 'lift-carriage', 'lead-screw', 'carousel-disc', 'slot-cups', 'release-pin',
  'nfc-reader', 'load-cell', 'controller', 'psu', 'drone-mock', 'adapter-plate', 'cartridge-unit', 'cartridge-spares']);

export function mount(root, arg) {
  const L = layout(P), h = P.deck.w / 2;
  ex = createExplorer(root, {
    scene: 'dock',
    title: 'Dock',
    lead: 'The full bench dock with the drone mock landed. Pull it apart, drag any part out, or pick one from the list to see what it does, what it costs and where it mounts. Dimensions are placeholders until CAD.',
    intro: 'Select a part to see what it does, where it goes and what it costs. Try the explode slider, or drag a part out of the model.',
    viewer: { size: 620, target: [-40, 260, 0], floorY: 0 },
    groups: [['frame', 'Frame'], ['carousel', 'Carousel'], ['lift', 'Lift'], ['arms', 'Arms'], ['sensors', 'Sensors'], ['electronics', 'Electronics'],
      ['drone', 'Drone mock'], ['adapter', 'Adapter'], ['cartridges', 'Cartridges']],
    labelIds: LABELS,
    dims: [
      [[P.base.offsetX - P.base.w / 2, 0, P.base.d / 2 + 40], [P.base.offsetX + P.base.w / 2, 0, P.base.d / 2 + 40], `Base ${P.base.w} mm`, [0, 0, 1]],
      [[h + 40, L.baseTop, h], [h + 40, L.deckBottom, h], `Deck ${P.deck.heightAboveBase} mm above base`, [1, 0, 0]],
      [[-h, L.deckTop + 70, h + 30], [h, L.deckTop + 70, h + 30], `Deck ${P.deck.w} mm`, [0, 1, 0]],
      [[L.towerX + 60, L.slotY, 0], [L.towerX + 60, L.seatY, 0], `Lift travel ${P.lift.travel} mm`, [1, 0, 0]],
      [[L.carouselX - P.carousel.dia / 2, L.discTop + 4, -h - 30], [L.carouselX + P.carousel.dia / 2, L.discTop + 4, -h - 30], `Carousel ⌀${P.carousel.dia} mm`, [0, 0, 1]],
    ],
  });
  ex.ready.then(() => arg && ex.select(arg));
}

export function show(arg) {
  ex?.viewer?.start();
  if (arg) ex?.ready.then(() => ex.select(arg));
}
export function hide() { ex?.viewer?.stop(); }
