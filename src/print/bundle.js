// Everything the "Download all" button needs: every printable part as STL, plates per print wave packed on the bed,
// the Wave 0 calibration plate, a manifest and a README, zipped. Call initCsg() before using this.
import { zipSync, strToU8 } from 'fflate';
import { P } from '../params.js';
import { PRINT } from './printParams.js';
import poses from '../data/printpose.json' with { type: 'json' };
import { BUILDERS, exportPart } from './registry.js';
import { toMesh, toStl, analyse, seatOnBed } from './mesh.js';
import { waveParts, packPlates, layoutProblems, plateMesh, LAYOUT } from './plates.js';
import { calibrationCoupons } from './calib.js';

const HEADER = 'Aegis Explorer | UNTESTED until a print is confirmed';
const r1 = (n) => Math.round(n * 10) / 10;

/** Layout of every plate, wave 0 (calibration) first. Builds each printable model once. */
export function buildPlan() {
  const have = new Set(Object.keys(BUILDERS));
  const exports = new Map([...have].map((id) => [id, exportPart(id)]));
  const { parts, missing } = waveParts(have);
  const meshes = new Map();                                  // key -> {pos, tri, id, name, material}
  const byWave = new Map();                                  // 'wave|material' -> items: one plate never mixes filaments
  const put = (wave, key, mesh, size, meta) => {
    meshes.set(key, { ...mesh, ...meta });
    const k = `${wave}|${meta.material}`;
    if (!byWave.has(k)) byWave.set(k, []);
    byWave.get(k).push({ key, w: size[0], d: size[1], ...meta });
  };
  for (const c of calibrationCoupons()) {
    const solid = seatOnBed(c.solid, [0, 0, 0]), mesh = toMesh(solid), a = analyse(mesh);
    put(0, c.key, mesh, a.size, { id: c.key, name: c.name, material: 'PETG', note: c.note, coupon: true, stl: () => toStl(mesh, HEADER) });
  }
  for (const id of ['cart-shell-lower', 'cart-rail-block']) {
    const e = exports.get(id);
    put(0, `cal-${id}`, e.mesh, e.stats.size, { id, name: `${id} (test fit with the rail)`, material: e.material, note: 'One real housing half and rail block to test the rail fit and the screw holes.' });
  }
  for (const p of parts) {
    const e = exports.get(p.id);
    for (let n = 1; n <= p.copies; n++) put(p.wave, `${p.id}#${p.item}#${n}`, e.mesh, e.stats.size, { id: p.id, name: p.id, material: e.material });
  }
  const plates = [];
  const tooBig = [];
  for (const k of [...byWave.keys()].sort()) {
    const [wave, material] = [Number(k.split('|')[0]), k.split('|')[1]];
    const res = packPlates(byWave.get(k));
    tooBig.push(...res.tooBig.map((t) => ({ ...t, wave })));
    res.plates.forEach((items, i) => plates.push({ wave, material, index: i + 1, items, problems: layoutProblems(items), file: `plates/wave${wave}_${material.toLowerCase()}_plate${i + 1}.stl` }));
  }
  return { exports, plates, meshes, missing, tooBig, bed: LAYOUT };
}

/** STL bytes of one plate. */
export const plateStl = (plan, plate) => toStl(plateMesh(plate.items, (k) => plan.meshes.get(k)), `Aegis Explorer wave ${plate.wave} ${plate.material} plate ${plate.index} | UNTESTED`);

const csv = (rows) => rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');

function manifestCsv(plan) {
  const rows = [['File', 'Kind', 'Wave', 'Material', 'Copies on plates', 'Size in print pose mm', 'Mass g (30% infill, estimate)', 'Fits bed', 'Note']];
  const copies = new Map();
  for (const pl of plan.plates) for (const it of pl.items) copies.set(it.id, (copies.get(it.id) || 0) + 1);
  for (const [id, e] of plan.exports) rows.push([`parts/${e.file}`, 'part', '', e.material, copies.get(id) || 0, e.stats.size.map(r1).join(' x '), r1(e.mass.g30), e.bedFit ? 'yes' : 'NO', e.note || '']);
  for (const pl of plan.plates) rows.push([pl.file, pl.wave === 0 ? 'calibration plate' : 'plate', pl.wave, '', pl.items.length, '', '', pl.problems.length ? 'LAYOUT PROBLEM' : 'yes', pl.problems.join('; ')]);
  for (const m of plan.missing) rows.push(['', 'not modelled yet', m.wave, '', m.qty, '', '', '', `${m.name} (${m.id}): no printable model yet, so it is not in any plate`]);
  return csv(rows);
}

function readme(plan) {
  const waves = [...new Set(plan.plates.map((p) => p.wave))];
  return `AEGIS EXPLORER - PRINT FILES (UNTESTED)
=====================================

STATUS: nothing in this folder has been printed. These are test models made from code,
not editable CAD. Dimensions of bought parts (screws, servos, bearing, load cell) are
typical or guessed values, not measured. Print Wave 0 first and fix the numbers.

Printer: ${P.bed.name}, bed ${P.bed.x} x ${P.bed.y} x ${P.bed.z} mm. Plates keep ${LAYOUT.margin} mm from the edge and ${LAYOUT.gap} mm between parts.

Order
${waves.map((w) => `  Wave ${w}${w === 0 ? ' (calibration, do this first)' : ''}: ${plan.plates.filter((p) => p.wave === w).map((p) => p.file.replace('plates/', '')).join(', ')}`).join('\n')}

Suggested starting settings (typical values for this kind of printer, not tested here)
  0.4 mm nozzle, 0.2 mm layers, 3 to 4 walls, 30 % infill (gyroid or grid), 5 top and bottom layers
  PETG: nozzle about 240 C, bed about 75 C, part fan 30 to 50 %
  PLA:  nozzle about 210 C, bed about 60 C, part fan 100 %
  Supports off unless the part note says otherwise. Every part is already in its print pose.
  Heat-set inserts: M3, hole 4.0 mm, soldering iron at about 220 C for PETG.

What the Wave 0 plate tells you
  Rail fit: the tongue slides in the socket that suits your printer. Design clearance is ${PRINT.clearSlide} mm per side.
  Hole gauge: pick the hole where an M3 screw passes freely. Design hole is ${PRINT.m3.clear} mm.
  Insert gauge: pick the hole that grips an M3 insert. Design hole is ${PRINT.m3.insertD} mm.
  Wall and overhang test: shows the thinnest wall that prints cleanly and the steepest overhang that holds.
  If a number differs, change it in src/print/printParams.js and export again.

Not in these files yet: ${plan.missing.length ? [...new Set(plan.missing.map((m) => m.name))].join('; ') : 'nothing'}.
${plan.tooBig.length ? `Too big for the bed: ${plan.tooBig.map((t) => t.key).join(', ')}.\n` : ''}
Part notes
${[...plan.exports.entries()].map(([id, e]) => `  ${id}: ${poses[id]?.note || ''}`).join('\n')}
`;
}

/** The zip: parts/*.stl, plates/*.stl, manifest.csv, README.txt. Returns Uint8Array. */
export function buildZip(plan) {
  const files = {};
  for (const [, e] of plan.exports) files[`parts/${e.file}`] = e.stl();
  for (const pl of plan.plates) files[pl.file] = plateStl(plan, pl);
  files['manifest.csv'] = strToU8(manifestCsv(plan));
  files['README.txt'] = strToU8(readme(plan));
  return zipSync(files, { level: 6 });
}
export { manifestCsv, readme };
