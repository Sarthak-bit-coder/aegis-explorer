import { part, add, rbox, screw, finish, M } from './_kit.js';

// Upper housing half: y 0..h/2 in cartridge coordinates (origin = housing centre).
export function build(P) {
  const { l, w, h, fillet } = P.cartridge;
  const g = part([0, h / 4, 0]);
  add(g, rbox(l, h / 2, w, fillet, 4), M.petg);
  for (const x of [-l / 2 + 9, l / 2 - 9]) for (const z of [-w / 2 + 8, w / 2 - 8]) screw(g, [x, h / 4, z]);
  // Light pipe windows: armed (red), ready (green) and charging (the TP4056's charge LED, piped to the end wall)
  for (const z of [16, 8, 0]) add(g, rbox(0.8, 3, 3, 0.4), M.chip, [l / 2 + 0.1, -h / 4 + 6, z]);
  return finish(g);
}
