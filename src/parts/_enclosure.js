import { layout } from './_dock.js';

// Shared numbers for the enclosure (dock coordinates). The panels wrap the plywood base up to the deck; the front (+z) is a
// side-hinged clear acrylic door. The door's hinge axis is its left outer edge; door parts use that axis as their origin so
// they can swing together.
export function enclosure(P) {
  const L = layout(P), { w, d, offsetX } = P.base, E = P.enclosure;
  const h = L.deckBottom - L.baseTop;              // panel height, base top to deck underside
  const W = w + 2 * E.panelT;                      // outside width of the box
  const hinge = { x: offsetX - W / 2, y: L.baseTop, z: d / 2 + E.doorGap + E.doorT / 2 };
  return { L, h, W, E, offsetX, w, d, hinge, doorW: W - 2 * E.doorGap, doorH: h - 2 * E.doorGap };
}
