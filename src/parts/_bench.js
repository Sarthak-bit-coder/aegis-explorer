// Workbench beside the dock (+x side, on the floor). Spots are x, z in mm.
import { THREE, add, rbox, cyl, M } from './_kit.js';
import { labelMaterial } from '../engine/materials.js';

export const SPOT = {
  pla: [520, -110], petg: [520, 110],
  m3: [700, -120], calipers: [700, 20], breadboard: [700, 140],
  inserts: [860, -165], springs: [860, -85], scale: [860, 25], solder: [860, 150],
  esp: [1010, -130], servos: [1010, -10], tag: [1010, 120],
};

const tagMats = new Map();
/** Small printed tag lying on the floor in front of a bench item. */
export function tag(g, text, pos, w = 70) {
  if (!tagMats.has(text)) tagMats.set(text, labelMaterial([text], { w: 512, h: 128 }));
  add(g, new THREE.PlaneGeometry(w, w / 4), tagMats.get(text), pos, [-Math.PI / 2, 0, 0]);
}

/** Parts organiser box with a clear lid and compartments of small items. */
export function organiser(g, [w, h, d], cols, rows, item) {
  add(g, rbox(w, 4, d, 2), M.plaGray, [0, 2, 0]);
  for (const s of [-1, 1]) { add(g, rbox(w, h, 3, 1), M.plaGray, [0, h / 2, s * (d / 2 - 1.5)]); add(g, rbox(3, h, d, 1), M.plaGray, [s * (w / 2 - 1.5), h / 2, 0]); }
  for (let c = 1; c < cols; c++) add(g, rbox(2, h - 6, d - 6, 0.5), M.plaGray, [-w / 2 + (c * w) / cols, (h - 6) / 2 + 4, 0]);
  for (let r = 1; r < rows; r++) add(g, rbox(w - 6, h - 6, 2, 0.5), M.plaGray, [0, (h - 6) / 2 + 4, -d / 2 + (r * d) / rows]);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const cx = -w / 2 + ((c + 0.5) * w) / cols, cz = -d / 2 + ((r + 0.5) * d) / rows;
    for (let k = 0; k < 5; k++) item(g, [cx + ((k * 7) % 15) - 7, 6 + (k % 2) * 3, cz + ((k * 11) % 13) - 6], (c + r + k) % 3);
  }
  add(g, rbox(w, 2, d, 2), M.acrylic, [0, h + 1, 0]); // clear lid
}

/** 1 kg filament spool lying flat: flanges, wound filament and hub. */
export function spool(g, pos, filament) {
  const [x, y, z] = pos;
  add(g, cyl(100, 4, 64), M.plaGray, [x, y + 2, z]);
  add(g, cyl(92, 57, 64), filament, [x, y + 32.5, z]);
  add(g, cyl(100, 4, 64), M.plaGray, [x, y + 63, z]);
  add(g, cyl(28, 66, 32), M.chip, [x, y + 33, z]);
}
