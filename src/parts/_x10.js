import { layout } from './_dock.js';
import { dims } from './_drone.js';

// Shared numbers for the X10-class drone and its straps in the dock (dock coordinates, drone forward = +z).
export function x10(P) {
  const L = layout(P);
  const d = dims(P, L.belly);
  return { ...d, L, top: d.belly + d.bh };
}
