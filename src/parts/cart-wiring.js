import { part, add, tube, finish, M } from './_kit.js';
import { cartRoutes } from './_routes.js';

// Cartridge harness: pogo pads to charger, charger to ESP32, ESP32 to LEDs and the seat switch.
export function build() {
  const g = part([0, 0, 0]);
  for (const wires of Object.values(cartRoutes())) for (const w of wires) add(g, tube(w.pts, w.r, 40), M[w.mat]);
  return finish(g);
}
