import { P } from '../params.js';
import { createExplorer } from './explorer.js';

const SHELL = ['cart-shell-upper', 'cart-shell-lower', 'cart-label'];
let ex;

export function mount(root, arg) {
  const { l, w, h } = P.cartridge;
  ex = createExplorer(root, {
    scene: 'cartridge',
    title: 'Smart cartridge',
    lead: `Every module uses the same ${l} × ${w} × ${h} mm cartridge. It carries its own battery, chip and latch, so the adapter on the drone can be a plain printed plate. Target loaded mass: ${P.cartridge.targetMassG} g or less, under the X10's ${P.drone.attachLimitG} g attachment limit (unverified).`,
    intro: 'Select a part to see what it does, where it goes and what it costs. Turn on See-through to look inside.',
    viewer: { size: 190, target: [0, -40, 0], floorY: -250 },
    groups: [['housing', 'Housing'], ['rail', 'Rail and catch'], ['electronics', 'Electronics'], ['latch', 'Latch'], ['payload', 'Payload']],
    extra: [{ label: 'See-through', on: (on, ia) => ia.setSeeThrough(SHELL, on) }],
    dims: [
      [[-l / 2, -h / 2, w / 2 + 14], [l / 2, -h / 2, w / 2 + 14], `${l} mm`, [0, 1, 0]],
      [[l / 2 + 14, -h / 2, w / 2], [l / 2 + 14, h / 2, w / 2], `${h} mm`, [1, 0, 0]],
      [[l / 2 + 14, -h / 2, -w / 2], [l / 2 + 14, -h / 2, w / 2], `${w} mm`, [1, 0, 0]],
      [[-P.adapter.railLength / 2, h / 2 + 22, 0], [P.adapter.railLength / 2, h / 2 + 22, 0], `Rail ${P.adapter.railLength} mm`, [0, 1, 0]],
    ],
  });
  ex.ready.then(() => arg && ex.select(arg));
}

export function show(arg) {
  ex?.viewer?.start();
  if (arg) ex?.ready.then(() => ex.select(arg));
}
export function hide() { ex?.viewer?.stop(); }
