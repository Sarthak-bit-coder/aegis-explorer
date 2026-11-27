// Dock layout derived from params. Origin: lift axis on the floor. Drone forward = +z, so the
// cartridge's long axis runs along z under the drone and tangentially in the carousel.
export function layout(P) {
  const baseTop = P.base.t;
  const deckBottom = baseTop + P.deck.heightAboveBase;
  const deckTop = deckBottom + P.deck.t;
  const C = P.cartridge;
  const below = C.h / 2 + C.cradle[2];       // housing centre to cradle bottom (70)
  const above = C.h / 2 + 14;                // housing centre to dovetail top (44)
  const seatY = baseTop + P.lift.seatHeight; // cartridge bottom when loaded
  const slotY = baseTop + P.lift.slotHeight; // cartridge bottom in a carousel cup
  const loadedY = seatY + below;             // housing centre when loaded
  const adapterBottom = loadedY + above;     // dovetail top meets the adapter
  const dronePlateY = adapterBottom + P.adapter.t; // underside of the drone mock plate
  const carouselX = -P.carousel.centerOffset;
  const discTop = slotY - 6;                 // cup ledge is 6 mm tall
  const towerX = 110;                        // lift screw and rods: outside the carousel disc (placeholder)
  const slot = (i, turn = 0) => {
    const a = (i * 2 * Math.PI) / P.carousel.slots + turn;
    return { x: carouselX + P.carousel.slotRadius * Math.cos(a), z: P.carousel.slotRadius * Math.sin(a), rotY: -a };
  };
  return { baseTop, deckBottom, deckTop, seatY, slotY, loadedY, adapterBottom, dronePlateY, carouselX, discTop, towerX, slot, below, above };
}
