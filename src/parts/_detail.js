import { THREE, add, rbox, cyl, tube, spring, M } from './_kit.js';

// Hero-detail small components, drawn once and reused. Each helper adds a finished sub-group to `g` at `pos`/`rot`.
// Local frame for the connectors: the mating direction is +x, the long side is z, the thin side is y. Units: mm.
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function place(g, pos, rot) { const s = new THREE.Group(); s.position.set(...pos); s.rotation.set(...rot); g.add(s); return s; }

/** JST-PH 2-pin plug (battery lead): housing with a polarizing key, latch ramps, two brass terminals and two crimped wires. */
export function jstPlug(g, pos, rot = [0, 0, 0], wireLen = 6) {
  const s = place(g, pos, rot);
  add(s, rbox(8, 4.5, 6, 0.4), M.white, [4, 0, 0]);                                   // housing
  add(s, rbox(5.5, 0.8, 1.4, 0.2), M.white, [4.6, 2.6, 0]);                           // polarizing key
  for (const z of [-3.1, 3.1]) add(s, rbox(2.4, 3, 0.5, 0.2), M.white, [5.2, 0, z]);  // latch ramps
  add(s, box(1, 3.4, 4.8), M.chip, [8, 0, 0]);                                        // mating face recess
  for (const z of [-1, 1]) add(s, box(1.4, 2.2, 0.6), M.brass, [7.8, 0, z]);          // terminals
  for (const [z, mat] of [[-1, M.wireBlack], [1, M.wireRed]]) {
    add(s, tube([[1, 0, z], [-wireLen / 2, 0.3, z * 1.4], [-wireLen, 0.6, z * 1.8]], 0.55, 14), mat);
    add(s, cyl(0.85, 1.6, 12), M.brass, [0.4, 0, z], [0, 0, Math.PI / 2]);            // crimp barrel
  }
  return s;
}

/** USB-C receptacle: steel shell with a rolled rim, a stadium cavity, a black tongue and 12 gold contacts a side. */
export function usbC(g, pos, rot = [0, 0, 0]) {
  const s = place(g, pos, rot);
  add(s, rbox(7.4, 3.2, 9, 1.2), M.steel, [3.7, 0, 0]);                               // shell
  add(s, rbox(0.8, 2.0, 7.6, 0.9), M.chip, [7.35, 0, 0]);                             // cavity opening
  add(s, box(4.8, 0.7, 6.6), M.pcbBlack, [5, 0, 0]);                                  // tongue
  for (let i = 0; i < 12; i++) for (const y of [0.42, -0.42]) add(s, box(1.8, 0.08, 0.34), M.brass, [6.2, y, -3.3 + i * 0.6]);
  for (const z of [-4.2, 4.2]) add(s, box(2.2, 2, 0.5), M.steel, [1.2, 0, z]);        // solder legs
  return s;
}

/** Spring-loaded pogo pin standing on +y: flange, steel barrel, spring collar rings, plunger and domed crown. */
export function pogoPin(g, pos, rot = [0, 0, 0]) {
  const s = place(g, pos, rot);
  add(s, cyl(2.2, 1, 20), M.brass, [0, 0.5, 0]);                                       // base flange
  add(s, cyl(1.7, 10, 20), M.steel, [0, 6, 0]);                                        // barrel
  for (const y of [3, 5, 7, 9]) add(s, new THREE.TorusGeometry(1.7, 0.18, 6, 20), M.steel, [0, y + 1, 0], [Math.PI / 2, 0, 0]); // crimp rings
  add(s, cyl(0.95, 4.5, 16), M.brass, [0, 12.2, 0]);                                   // plunger
  add(s, new THREE.SphereGeometry(1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.brass, [0, 14.4, 0]); // crown
  return s;
}

/** 3-pin servo plug (0.1 in housing, three pins, brown/red/yellow wires). Mating direction +x. */
export function servoPlug(g, pos, rot = [0, 0, 0], wireLen = 8) {
  const s = place(g, pos, rot);
  add(s, rbox(8, 2.8, 8, 0.3), M.chip, [4, 0, 0]);
  add(s, box(1.2, 1.4, 7.4), M.chip, [8.3, 0, 0]);                                     // shroud lip
  for (const z of [-2.54, 0, 2.54]) add(s, box(2.2, 0.64, 0.64), M.brass, [8.2, 0, z]);
  for (const [z, mat] of [[-2.54, M.wireBlack], [0, M.wireRed], [2.54, M.wireYellow]]) add(s, tube([[0.5, 0, z], [-wireLen / 2, 0.2, z * 1.2], [-wireLen, 0.5, z * 1.5]], 0.5, 12), mat);
  return s;
}
