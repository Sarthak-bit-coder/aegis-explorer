// Printing defaults (mm). Starting values: change them after the calibration prints (Wave 0); nothing here is measured yet.
// Kept apart from src/params.js so editing it does not make every Blender model look stale (the model hash covers params.js).
export const PRINT = {
  wall: 1.2, rib: 1.2, fillet: 1.2, // 1.2 mm = three 0.4 mm lines. fillet equals wall so the bottom edge never gets thinner than the wall
  firstLayerChamfer: 0.5,
  clearSlide: 0.3, clearTight: 0.15, clearLarge: 0.3,
  m3: { clear: 3.4, cbD: 6.0, cbDepth: 3.2, csD: 6.4, insertD: 4.0, insertDepth: 6.5, nutAF: 5.8, nutDepth: 2.6 },
  m2pilot: 1.6, // self-tapping M2 pilot hole for the servo ears (guess)
  density: { PLA: 1.24, PETG: 1.27 }, // g/cm3, typical filament values (guess)
  infill: 0.15, shellT: 0.9, // mass estimate matches the slicer's 0.20 mm Standard profile: 15 % infill, 2 walls + top/bottom ≈ 0.9 mm solid shell
  minWall: 1.6, housingMinWall: 1.0, // the housing is 1.2 mm, 1.0 mm behind the 0.2 mm label recess; everything else keeps 1.6 mm
  status: 'untested',
};
