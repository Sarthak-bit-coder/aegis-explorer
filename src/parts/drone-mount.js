import { part, add, rbox, cyl, finish, M } from './_kit.js';
import { standalone } from './_drone.js';

// Drone tab, option B: a guessed accessory-mount interface. Two hook tabs rise into slots assumed to be in
// the belly and two thumbscrews pull the plate up. Skydio does not publish its mount geometry, so the tab
// shape, spacing and screw positions are guesses to replace once a real drawing or drone is measured.
export function build(P) {
  const d = standalone(P);
  const up = d.belly - d.plateBottom;
  const g = part([0, d.plateBottom, 0]);
  for (const z of [-75, 75]) {
    add(g, rbox(50, up + 14, 10, 2), M.petg, [0, (up + 14) / 2, z]);                  // hook tab
    add(g, rbox(50, 5, 16, 1.5), M.petg, [0, up + 12, z + (z > 0 ? 4 : -4)]);           // hook lip inside the slot
    add(g, rbox(56, 1, 14, 0.5), M.chip, [0, up - 0.4, z]);                             // assumed slot in the belly
  }
  for (const z of [-30, 30]) {
    add(g, cyl(9, 8, 24), M.petgRed, [0, -14, z]);                                      // thumbscrew knob
    add(g, cyl(2.5, up + 20, 12), M.steel, [0, up / 2 - 2, z]);                         // M5 screw into an assumed insert
  }
  return finish(g);
}
