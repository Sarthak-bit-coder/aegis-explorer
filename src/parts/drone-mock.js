import { THREE, part, add, rbox, cyl, extrude, screw, finish, M } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';
import { layout } from './_dock.js';

// Bench stand-in for the drone: a weighted 300 x 300 plate on four legs. Not a Skydio model.
// The X10-style attachment hole pattern is a placeholder until the real pattern is measured.
export function build(P) {
  const L = layout(P), s = P.drone.plate, t = P.drone.plateT;
  const g = part([0, L.dronePlateY, 0]);
  add(g, rbox(s, t, s, 6), M.alu, [0, t / 2, 0]);
  for (const x of [-95, 95]) for (const z of [-95, 95]) {
    for (let i = 0; i < 6; i++) add(g, cyl(12, 1.8, 28), M.steel, [x, t + 1 + i * 2.1, z]);  // washer stack
    add(g, cyl(3, 16, 12), M.steel, [x, t + 7, z]);
    add(g, cyl(5.5, 3, 6), M.steel, [x, t + 14.5, z]);                                         // nut
    // Leg down to the funnel slope
    const legH = L.dronePlateY - (L.deckTop + 22);
    add(g, cyl(6, legH, 16), M.petg, [x * 1.05, -legH / 2, z * 1.05]);
    add(g, new THREE.SphereGeometry(9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.rubber, [x * 1.05, -legH, z * 1.05], [Math.PI, 0, 0]);
  }
  for (const x of [-30, 30]) for (const z of [-75, 75]) screw(g, [x, t, z]); // adapter bolts (placeholder pattern)
  add(g, extrude([[-14, 0], [14, 0], [0, 22]], 0.6, 0), M.petgRed, [0, t + 0.4, s / 2 - 26], [-Math.PI / 2, 0, 0]); // forward arrow
  add(g, new THREE.PlaneGeometry(120, 40), labelMaterial(['X10 MOCK', 'Placeholder · weighted plate'], { w: 512, h: 170 }), [0, t + 0.2, -60], [-Math.PI / 2, 0, 0]);
  return finish(g);
}
