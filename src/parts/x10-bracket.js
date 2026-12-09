import { part, finish } from './_kit.js';
import { x10 } from './_x10.js';
import { addPlate, addClamps, addLegs } from './_bracket.js';

// Proposed strap-on bracket in the dock: thin plate with the standard Aegis female rail, two straps
// around the body, and leg extenders down to the funnel slope so the hanging cartridge clears the deck.
export function build(P) {
  const d = x10(P), L = d.L;
  const g = part([0, L.adapterBottom, 0]);
  addPlate(g, P, d);
  addClamps(g, d, d.belly - L.adapterBottom, P);
  addLegs(g, d, L.adapterBottom, L.deckTop + 13);
  return finish(g);
}
