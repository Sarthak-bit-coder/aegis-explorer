import { layout } from './_dock.js';
import { dims } from './_drone.js';

// Shared numbers for the X10-class drone and its clamp bracket in the dock (dock coordinates, drone forward = +z).
export function x10(P) {
  const L = layout(P);
  const d = dims(P, L.adapterBottom + P.adapter.t + 2); // bracket plate + 2 mm rubber pad
  return { ...d, L, top: d.belly + d.bh };
}
