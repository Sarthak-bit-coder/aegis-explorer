// Pure sums shared by the UI and the tests.

export const lineCost = (b) => b.qty * b.unitCost;

export function buyTotals(buy) {
  const t = { must: 0, later: 0, optional: 0, all: 0 }; // later = in the full design, but not bought for the flight demo
  for (const b of buy) {
    if (b.supersededBy) continue; // replaced by the computed hardware lines
    const c = lineCost(b);
    t.all += c;
    if (b.tier === 'Must-have') t.must += c; else if (b.tier === 'Later') t.later += c; else t.optional += c;
  }
  return t;
}

export function gramsByMaterial(prints, waste = null) {
  const g = {};
  for (const p of prints) g[p.material] = (g[p.material] || 0) + p.qty * p.grams;
  if (waste) for (const m in g) g[m] = Math.round(g[m] * (waste[m] ?? 1));
  return g;
}

// Shelf-pack square footprints (side = longest, a conservative guess) onto beds.
// shortcut: real footprints are unknown until CAD; replace `longest` squares with CAD bounding boxes then.
export function packBeds(items, bedX, bedY, gap = 10) {
  const sorted = [...items].sort((a, b) => b.size - a.size);
  const beds = [];
  let bed = null, x = 0, y = 0, rowH = 0;
  const newBed = () => { bed = []; beds.push(bed); x = gap; y = gap; rowH = 0; };
  newBed();
  for (const it of sorted) {
    const s = it.size;
    if (x + s + gap > bedX) { x = gap; y += rowH + gap; rowH = 0; }
    if (y + s + gap > bedY) { newBed(); }
    bed.push({ ...it, x, y });
    x += s + gap;
    rowH = Math.max(rowH, s);
  }
  return beds;
}
