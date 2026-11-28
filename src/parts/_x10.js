import { layout } from './_dock.js';

// Shared numbers for the X10-class drone and its clamp bracket (dock coordinates, drone forward = +z).
export function x10(P) {
  const L = layout(P), X = P.x10;
  const [bw, bh, bl] = X.body;
  const belly = L.adapterBottom + P.adapter.t + 2;            // bracket plate + 2 mm rubber pad
  const r = X.rotorR;
  const rotor = { x: X.width / 2 - r, z: X.length / 2 - r };   // rotor tips touch the published envelope
  const feetY = belly - X.legH;
  const legs = [[-bw / 2 + 15, -bl / 2 + 40], [bw / 2 - 15, -bl / 2 + 40], [-bw / 2 + 15, bl / 2 - 40], [bw / 2 - 15, bl / 2 - 40]];
  return { L, X, bw, bh, bl, belly, r, rotor, feetY, legs, top: belly + bh };
}
