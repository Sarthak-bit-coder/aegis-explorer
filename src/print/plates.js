// Print-bed plates: which printable parts go on which plate for each wave, and the shelf packer that lays them out.
// Pure data and arithmetic (no DOM, no WebAssembly) so Node tests and the browser share it. Millimetres, Z up.
import { P } from '../params.js';
import prints from '../data/prints.json' with { type: 'json' };

export const LAYOUT = { x: P.bed.x, y: P.bed.y, margin: 10, gap: 6 };

/** Print-list mesh ids that are named differently from the printable models, and how many copies of each one the list means. */
const ALIAS = {
  'corner-brackets': [['corner-bracket', 1]],                              // qty 8 = 8 brackets
  'rod-holders': [['rod-clamp-bottom', 0.5], ['rod-clamp-top', 0.5]],      // qty 2 = one bottom clamp and one top clamp
};

/** Every printable part with its wave and copy count, from the print list. `have` = ids that have a printable model. */
export function waveParts(have, list = prints) {
  const out = [], missing = [];
  for (const p of list) {
    for (const mid of p.meshIds) {
      const targets = ALIAS[mid] || [[mid, 1]];
      for (const [id, f] of targets) {
        if (have.has(id)) out.push({ id, wave: p.wave, copies: Math.max(1, Math.round(p.qty * f)), item: p.id, material: p.material });
        else missing.push({ id: mid, wave: p.wave, qty: p.qty, item: p.id, name: p.name });
      }
    }
  }
  return { parts: out, missing };
}

/** Shelf packer. items: {key, w, d} (footprint in the print pose). Each is turned so w >= d, then shelves fill the usable
 *  area. Deterministic: same input, same layout. Returns {plates: [[{...item, x, y, w, d, turned}]], tooBig: [item]}. */
export function packPlates(items, { x = LAYOUT.x, y = LAYOUT.y, margin = LAYOUT.margin, gap = LAYOUT.gap } = {}) {
  const U = { w: x - 2 * margin, d: y - 2 * margin };
  const list = items.map((it) => (it.w >= it.d ? { ...it, turned: false } : { ...it, w: it.d, d: it.w, turned: true }));
  const tooBig = list.filter((it) => it.w > U.w || it.d > U.d);
  const fit = list.filter((it) => !tooBig.includes(it)).sort((a, b) => b.d - a.d || b.w - a.w || (a.key < b.key ? -1 : 1));
  const plates = [];
  let plate = null, shelfY = 0, shelfD = 0, cursor = 0;
  const fresh = () => { plate = []; plates.push(plate); shelfY = 0; shelfD = 0; cursor = 0; };
  for (const it of fit) {
    if (!plate) fresh();
    if (cursor && cursor + gap + it.w > U.w) { shelfY += shelfD + gap; shelfD = 0; cursor = 0; }   // new shelf
    if (shelfY + it.d > U.d) { fresh(); }                                                            // new plate
    const px = cursor ? cursor + gap : 0;
    plate.push({ ...it, x: margin + px, y: margin + shelfY });
    cursor = px + it.w; shelfD = Math.max(shelfD, it.d);
  }
  return { plates, tooBig };
}

/** Pairs of placed items closer than `gap`, or outside the margins. Empty list = the layout is valid. */
export function layoutProblems(plate, { x = LAYOUT.x, y = LAYOUT.y, margin = LAYOUT.margin, gap = LAYOUT.gap } = {}) {
  const bad = [], e = 1e-6;
  plate.forEach((a, i) => {
    if (a.x < margin - e || a.y < margin - e || a.x + a.w > x - margin + e || a.y + a.d > y - margin + e) bad.push(`${a.key} is outside the ${margin} mm margin`);
    for (const b of plate.slice(i + 1)) {
      const sepX = b.x - (a.x + a.w) >= gap - e || a.x - (b.x + b.w) >= gap - e, sepY = b.y - (a.y + a.d) >= gap - e || a.y - (b.y + b.d) >= gap - e;
      if (!sepX && !sepY) bad.push(`${a.key} and ${b.key} are closer than ${gap} mm`);
    }
  });
  return bad;
}

/** Merge posed part meshes onto one plate mesh. meshOf(key) = {pos, tri} centred on x/y = 0 with its base on z = 0.
 *  Placements turn about Z by 90 degrees when `turned`. Plate origin is the bed corner. */
export function plateMesh(plate, meshOf) {
  let nv = 0, nt = 0;
  const ms = plate.map((it) => meshOf(it.key));
  ms.forEach((m) => { nv += m.pos.length; nt += m.tri.length; });
  const pos = new Float32Array(nv), tri = new Uint32Array(nt);
  let vo = 0, to = 0;
  plate.forEach((it, i) => {
    const m = ms[i], base = vo / 3, cx = it.x + it.w / 2, cy = it.y + it.d / 2;
    for (let v = 0; v < m.pos.length; v += 3) {
      const px = m.pos[v], py = m.pos[v + 1];
      pos[vo + v] = (it.turned ? -py : px) + cx; pos[vo + v + 1] = (it.turned ? px : py) + cy; pos[vo + v + 2] = m.pos[v + 2];
    }
    for (let t = 0; t < m.tri.length; t++) tri[to + t] = m.tri[t] + base;
    vo += m.pos.length; to += m.tri.length;
  });
  return { pos, tri };
}
