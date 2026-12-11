// Pure sums shared by the UI and the tests.

export const lineCost = (b) => b.qty * b.unitCost;

export function buyTotals(buy) {
  const t = { must: 0, later: 0, optional: 0, all: 0 }; // later = in the full design, but not bought for the flight demo
  for (const b of buy) {
    const c = lineCost(b);
    t.all += c;
    if (b.tier === 'Must-have') t.must += c; else if (b.tier === 'Later') t.later += c; else t.optional += c;
  }
  return t;
}

export function gramsByMaterial(prints) {
  const g = {};
  for (const p of prints) g[p.material] = (g[p.material] || 0) + p.qty * p.grams;
  for (const m in g) g[m] = Math.round(g[m]);
  return g;
}
