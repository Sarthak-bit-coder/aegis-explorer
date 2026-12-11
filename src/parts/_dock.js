// Dock layout derived from params. Origin: lift axis on the floor. Drone forward = +z, so a module's long side
// runs along z under the drone and round the carousel in the cups.
export function layout(P) {
  const baseTop = P.base.t;
  const deckBottom = baseTop + P.deck.heightAboveBase;
  const deckTop = deckBottom + P.deck.t;         // the mount's feet stand here
  const below = P.cartridge.h / 2 + P.cartridge.cradle[2]; // module centre to the bottom of its pouch frame (70)
  const seatY = baseTop + P.lift.seatHeight;     // bottom of the pouch frame when latched
  const slotY = baseTop + P.lift.slotHeight;     // bottom of the pouch frame in a cup
  const restY = baseTop + P.lift.platformRest;   // top of the lift platform when it is down
  const loadedY = seatY + below;                 // module centre when latched
  const belly = deckTop + P.mount.height;        // underside of any drone
  const carouselX = -P.carousel.centerOffset;
  const discTop = slotY - 6;
  const towerX = P.layout.liftTowerX;            // lift screw and rods sit outside the carousel disc
  const slot = (i, turn = 0) => {
    const a = (i * 2 * Math.PI) / P.carousel.slots + turn;
    return { x: carouselX + P.carousel.slotRadius * Math.cos(a), z: P.carousel.slotRadius * Math.sin(a), rotY: -a };
  };
  return { baseTop, deckBottom, deckTop, seatY, slotY, restY, loadedY, belly, carouselX, discTop, towerX, slot, below };
}
