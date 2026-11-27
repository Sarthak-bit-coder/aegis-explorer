// All dimensions in millimeters. Placeholders to confirm in CAD.
// Coordinates: Y up, origin at the lift axis on the floor under the base.
// Ask before changing any dimension: the site and the CAD must stay in sync.

export const P = {
  base: { w: 600, d: 420, t: 20, cornerBrackets: 8, offsetX: -30 },
  deck: { w: 420, d: 420, t: 6, heightAboveBase: 360, post: 20, opening: [150, 90] },
  funnel: { outer: 380, inner: 150, height: 40 },
  arms: { length: 220, mockPlate: 300, servo: 'MG996R' },
  lift: {
    screwLength: 300, travel: 240, slotHeight: 110, seatHeight: 350, // heights above base top
    rodDia: 8, rodLength: 300, rodSpacing: 170, carriage: [140, 80],
  },
  carousel: { dia: 380, slots: 5, slotRadius: 130, cup: [140, 80], centerOffset: 130, bearing: 152.4 },
  drone: { plate: 300, plateT: 8, attachLimitG: 385, dropperRef: [160, 67], dropperRefG: 257 }, // Skydio numbers unverified
  adapter: { length: 180, width: 80, t: 8, railLength: 100 },
  cartridge: {
    l: 130, w: 70, h: 60, fillet: 6, targetMassG: 250,
    cradle: [110, 70, 40],
    lipo: [30, 25, 5],
  },
  // Placement of parts the brief did not dimension (placeholders, kept here so every number lives in one file).
  layout: { liftTowerX: 110, armPivotOffset: 38, releasePin: [-95, 40], nfcMountX: -62, tray: { x: 205, w: 90, l: 220 } },
  bed: { name: 'Anycubic Kobra 3 Max', x: 420, y: 420, z: 500, warnOver: 400 },
  // Team estimate for supports, failed and test prints. Fitted so totals match the team budget; not measured.
  wasteFactor: { PLA: 1.5695, PETG: 1.7808 },
};

export const baseTop = P.base.t;
export const deckY = baseTop + P.deck.heightAboveBase;
