// All dimensions in millimeters. Placeholders to confirm in CAD.
// Coordinates: Y up, origin at the lift axis on the floor under the base.
// Ask before changing any dimension: the site and the CAD must stay in sync.

export const P = {
  base: { w: 600, d: 420, t: 20, cornerBrackets: 8, offsetX: -30 },
  deck: { w: 420, d: 420, t: 6, heightAboveBase: 360, post: 20, opening: [150, 90] },
  funnel: { outer: 380, inner: 150, height: 40 },
  arms: { length: 220, mockPlate: 300, servo: 'DS3218' },
  lift: {
    screwLength: 350, travel: 240, slotHeight: 110, seatHeight: 350, // heights above base top
    // Team decision (2026-11-27): keep rod spacing 170 (rods either side of the screw, outside the 140 mm carriage).
    // Carriage kept at 140 x 80 for now. Known clash: it is larger than the cup opening (132 x 72), so the CAD
    // must either shrink it (about 120 x 60) or open the cup floor. Resolve in CAD.
    rodDia: 8, rodLength: 350, rodSpacing: 170, carriage: [120, 60],
  },
  carousel: { dia: 382, slots: 5, slotRadius: 137, cup: [140, 80], centerOffset: 130, bearing: 152.4 },
  drone: { plate: 300, plateT: 8, attachLimitG: 385, dropperRef: [160, 67], dropperRefG: 257 }, // Skydio numbers unverified
  // Skydio X10 published envelope (skydio.com/x10/technical-specs, read 2026-11-27): unfolded with propellers
  // 790 x 650 x 145 mm; 2.11 to 2.16 kg with battery; max takeoff 2.75 kg (skydio.com/x10/technical-specs, read 2026-12-09). The shape inside the envelope is a guess.
  x10: { length: 790, width: 650, height: 145, massKg: [2.11, 2.16], mtowKg: 2.75, body: [140, 90, 300], rotorR: 140, legH: 50 },
  // DJI Matrice 4TD (Dock 3 aircraft), enterprise.dji.com/dock-3/specs read 2026-11-30: 377.7 x 416.2 x 212.5 mm without
  // propellers; 1,850 g; max takeoff 2,090 g; wheelbase 498.5 mm diagonal, 341.6 mm front to rear. Shape, propeller
  // radius and where a bracket could attach are guesses. DJI drones are restricted for many US agencies.
  m4td: { length: 377.7, width: 416.2, height: 212.5, massKg: [1.85, 1.85], mtowKg: 2.09, wheelbase: 498.5, frontRear: 341.6,
    body: [150, 95, 280], rotorR: 135, legH: 70 },
  // Strap-on drone bracket. A new drone = a new `drones` entry: strapZ is the strap position fore and aft of centre.
  bracket: { width: 88, length: 124, t: 2.4, strap: [26, 3.4], drones: { x10: { strapZ: 45, legsG: 22 }, m4td: { strapZ: 45, legsG: 18 } }, // 4TD legs are shorter: it only carries light pouches
    strapsG: 14, padsG: 4 }, // two 25 mm hook-and-loop straps, foam pads; legsG = four carbon-tube leg extenders. Estimates
  // Enclosure around the base (mm): 6 mm plywood side and back panels, a 3 mm clear acrylic front door on a left-edge hinge.
  enclosure: { panelT: 6, doorT: 3, doorGap: 1.5, handle: { len: 90, w: 14, standoff: 14 }, openMax: 1.75 }, // openMax: door swing in radians (100 degrees)
  adapter: { length: 180, width: 80, t: 8, railLength: 100 },
  cartridge: {
    l: 130, w: 70, h: 60, fillet: 6, targetMassG: 250,
    cradle: [110, 70, 40],   // standard pouch: length, width, depth
    cradleLightH: 22,        // light pouch depth; housing, rail, catch and latch are identical
    cradleBar: [4, 3],       // frame bar width, height
    lipo: [37, 27, 5], // SparkFun PRT-13851 400 mAh cell: 36.9 x 26.5 x 5 mm (DigiKey listing, 2026-11-30); was a 30 x 25 placeholder
    // Slide-out battery sled: inner stop x, cell centre height y and z, and the end-wall slot [width z, height y].
    batterySled: { innerX: 20, y: -21.5, z: -6, slot: [33, 9] },
  },
  // Placement of parts the brief did not dimension (placeholders, kept here so every number lives in one file).
  layout: { liftTowerX: 110, armPivotOffset: 38, releasePin: [-95, 40], nfcMountX: -62, tray: { x: 205, w: 90, l: 220 } },
  bed: { name: 'Anycubic Kobra 3 Max', x: 420, y: 420, z: 500, warnOver: 400 },
  // Team estimate for supports, failed and test prints. Fitted so totals match the team budget; not measured.
  wasteFactor: { PLA: 1.5695, PETG: 1.7808 },
};

export const baseTop = P.base.t;
export const deckY = baseTop + P.deck.heightAboveBase;
