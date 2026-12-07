// Fastener schedule computed from the joints in fasteners.json. Pure functions shared by the Parts tab, the CSV export and the tests.
import f from './fasteners.json' with { type: 'json' };

export const jointQty = (j) => j.at.length * (f.units[j.scene] ?? 1) * (j.copies ?? 1);

export function schedule() {
  return f.catalog.map((c) => {
    const uses = f.joints.map((j) => ({ j, n: jointQty(j) * j.hardware.filter((h) => h.item === c.id).reduce((s, h) => s + h.per, 0) })).filter((u) => u.n > 0);
    const needed = uses.reduce((s, u) => s + u.n, 0), supplied = c.pack === 0;
    const spares = supplied ? 0 : Math.ceil(needed * f.spares), total = needed + spares, packs = supplied ? 0 : Math.ceil(total / c.pack);
    return { ...c, needed, spares, total, packs, cost: packs * c.price, joints: uses.map((u) => u.j.id), perJoint: uses.map((u) => `${u.j.id} ${u.n}`) };
  }).filter((r) => r.needed > 0);
}

export function scheduleCsv() {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['item', 'needed', 'spares_10pct', 'total', 'pack_size', 'packs_to_buy', 'est_cost_usd', 'used_in_joints', 'status'];
  return [head.join(','), ...schedule().map((r) => [r.name, r.needed, r.spares, r.total, r.pack || 'n/a', r.packs, r.cost, r.joints.join(' '), r.status].map(q).join(','))].join('\n');
}
export const joints = f.joints;
export const hardwareNote = f.note;
export const hardwareCost = () => schedule().reduce((n, r) => n + r.cost, 0);
