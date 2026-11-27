import { part, add, rbox, tube, silk, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// PN532 reader board facing the lift path, so it reads each cartridge's tag as it rises.
export function build(P) {
  const L = layout(P);
  const g = part([P.layout.nfcMountX + 5.5, L.deckBottom - 50, 0]);
  add(g, rbox(1.6, 40, 43, 0.5), M.petgRed);
  const loop = [[1, -15, -16], [1, -15, 16], [1, 15, 16], [1, 15, -16], [1, -15, -16]];
  add(g, tube(loop, 0.5, 40), M.copper);
  add(g, rbox(1.2, 7, 7, 0.3), M.chip, [-1.4, 4, 8]);
  for (let i = 0; i < 4; i++) add(g, rbox(2.5, 2.5, 2.5, 0.2), M.chip, [-2, -17, -4 + i * 2.54]);
  silk(g, 'PN532 NFC', 22, 5, [0.85, 10, 0], { rot: [0, Math.PI / 2, 0] });
  return finish(g);
}
