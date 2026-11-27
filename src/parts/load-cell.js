import { part, add, rbox, tube, silk, finish, M } from './_kit.js';
import { layout } from './_dock.js';

// 1 kg bar load cell under the carriage platform, with its HX711 board on the carriage arm.
export function build(P) {
  const L = layout(P);
  const g = part([0, L.discTop - 14.35, 0]);
  add(g, rbox(12.7, 12.7, 80, 1), M.alu);
  add(g, rbox(0.4, 8, 12, 0.1), M.white, [6.5, 0, 0]);             // strain gauge cover
  add(g, rbox(21, 1.2, 34, 0.4), M.pcb, [58, 6, 0]);              // HX711
  add(g, rbox(7, 1.6, 7, 0.3), M.chip, [58, 7.2, 4]);
  silk(g, 'HX711', 12, 3, [58, 6.65, -8]);
  silk(g, '1 kg', 8, 3, [0, 6.4, 25], { color: '#16181b' });
  [M.wireRed, M.wireBlack, M.white, M.wireYellow].forEach((m, i) =>
    add(g, tube([[6.5, 2, 38 - i * 1.2], [30, 4, 34 - i * 1.2], [48, 6.5, 10 - i * 1.2]], 0.45, 20), m));
  return finish(g);
}
