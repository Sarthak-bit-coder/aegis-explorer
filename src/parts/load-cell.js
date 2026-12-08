import { part, add, rbox, silk, finish, M } from './_kit.js';
import { layout } from './_dock.js';
import { D, holeDisc, wire, plug } from './real.js';

// 1 kg bar load cell under the carriage platform, with its HX711 board on the carriage arm. Sizes: data/purchased.json (loadCell, hx711).
export function build(P) {
  const L = layout(P), c = D.loadCell, [hw, hl] = D.hx711.size;
  const g = part([0, L.discTop - 14.35, 0]);
  add(g, rbox(c.w, c.h, c.len, 1), M.alu);
  add(g, rbox(0.4, 8, 12, 0.1), M.white, [c.w / 2 + 0.15, 0, 0]);             // strain gauge cover
  holeDisc(g, [0, c.h / 2 + 0.05, c.len / 2 - c.holeInset], c.endHoleD); // end hole, loaded end
  holeDisc(g, [0, c.h / 2 + 0.05, -c.len / 2 + c.holeInset], c.endHoleD);     // end hole, fixed end
  holeDisc(g, [0, c.h / 2 + 0.05, -c.len / 2 + c.holeInset + c.endHoleSpacing], c.endHoleD);
  add(g, rbox(hw, 1.2, hl, 0.4), M.pcb, [58, 6, 0]);                          // HX711
  add(g, rbox(7, 1.6, 7, 0.3), M.chip, [58, 7.2, 4]);
  silk(g, 'HX711', 12, 3, [58, 6.65, -8]);
  silk(g, '1 kg', 8, 3, [0, 6.4, 25], { color: '#16181b' });
  [M.wireRed, M.wireBlack, M.white, M.wireYellow].forEach((m, i) =>
    wire(g, [[6.5, 2, 38 - i * 1.2], [30, 4, 34 - i * 1.2], [48, 6.5, 10 - i * 1.2]], 0.45, m));
  return finish(g);
}
