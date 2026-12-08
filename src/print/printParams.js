// Printing defaults (mm). Starting values: change them after the calibration prints (Wave 0); nothing here is measured yet.
// Kept apart from src/params.js so editing it does not make every Blender model look stale (the model hash covers params.js).
export const PRINT = {
  wall: 1.8, rib: 1.6, fillet: 2, firstLayerChamfer: 0.5,
  clearSlide: 0.3, clearTight: 0.15, clearLarge: 0.3,
  m3: { clear: 3.4, cbD: 6.0, cbDepth: 3.2, csD: 6.4, insertD: 4.0, insertDepth: 6.5, nutAF: 5.8, nutDepth: 2.6 },
  m2pilot: 1.6, // self-tapping M2 pilot hole for the servo ears (guess)
  density: { PLA: 1.24, PETG: 1.27 }, // g/cm3, typical filament values (guess)
  shellT: 1.6, // solid shell thickness used by the 30 % infill mass estimate
  minWall: 1.6, status: 'untested',
};
