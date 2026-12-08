// Assembly fit checks on the printable solids and the dock numbers. Each check says pass, fail or could-not-check, with the
// numbers behind it. Call initCsg() first. Test geometry: bought parts are boxes at the positions in their part files, not CAD.
import { P } from '../params.js';
import prints from '../data/prints.json' with { type: 'json' };
import { SPECS } from '../data/specs.js';
import { layout } from '../parts/_dock.js';
import { PRINT } from './printParams.js';
import { BUILDERS, build, exportPart } from './registry.js';
import { boxC, cylY } from './kit.js';
import { cylZ } from './csg.js';
import { waveParts } from './plates.js';
import { fromCart } from './cart.js';

const OVERLAP_MM3 = 0.5;        // anything smaller is face contact and rounding
const r1 = (n) => Math.round(n * 10) / 10;
const res = (id, group, title, status, detail, data = {}) => ({ id, group, title, status, detail, ...data });

const CART_IDS = ['cart-shell-upper', 'cart-shell-lower', 'cart-rail-block', 'cart-catch', 'cart-hook', 'cart-tray', 'cart-battery-sled', 'cart-cradle'];

/** A part's solid in the kernel frame of the cartridge assembly (housing halves are moved out of their half frame). */
const inAssembly = (id) => { const p = build(id); return p.half === 'lower' ? p.solid.rotate([180, 0, 0]) : p.solid; };
const overlap = (a, b) => a.intersect(b).volume();
/** Where two solids overlap, in cartridge coordinates (x, y up, z). */
const where = (a, b) => { const i = a.intersect(b).boundingBox(), n = (v) => Math.round(v * 10) / 10;
  return `x ${n(i.min[0])} to ${n(i.max[0])}, y ${n(i.min[2])} to ${n(i.max[2])}, z ${n(-i.max[1])} to ${n(-i.min[1])}`; };

/** Bought parts as boxes at the positions their part files use (cartridge coordinates). Not CAD. */
function proxies() {
  const C = P.cartridge, s = C.batterySled, [ll, ld, lt] = C.lipo;
  return [
    ['MG90S body', boxC([-53.4, -22.25, -6.1], [-30.6, 0.25, 6.1])],
    ['MG90S ears', boxC([-53.25, -7.25, -6.1], [-20.75, -4.75, 6.1])],
    ['MG90S gear tower', cylY(6, -26, -22, -37, 0)],
    ['MG90S spline', cylY(2.4, -35, -26, -37, 0)],
    ['LiPo cell', boxC([s.innerX + 4, s.y - lt / 2, s.z - ld / 2], [s.innerX + 4 + ll, s.y + lt / 2, s.z + ld / 2])],
    ['ESP32-C3 board', boxC([-20.25, -21.8, -19], [2.25, -20.6, -1])],
    ['ESP32-C3 USB-C', boxC([-22.9, -23.4, -14.5], [-15.5, -20.2, -5.5])],
  ];
}

/** First angle (1 degree steps up to maxDeg) at which the part overlaps any obstacle, in one direction. Null = free the whole way. */
function freeSwing(solid, pivot, axis, obstacles, sign, maxDeg = 90) {
  for (let a = 1; a <= maxDeg; a++) {
    const rot = [0, 0, 0]; rot[axis] = sign * a;
    const moved = solid.translate(pivot.map((v) => -v)).rotate(rot).translate(pivot);
    for (const [name, o] of obstacles) if (overlap(moved, o) > OVERLAP_MM3) return { deg: a - 1, hits: name };
  }
  return null;
}

export function runFit() {
  const out = [];
  const solids = new Map(CART_IDS.map((id) => [id, inAssembly(id)]));

  // 1. Printed cartridge parts against each other.
  const clashes = [];
  for (let i = 0; i < CART_IDS.length; i++) for (let j = i + 1; j < CART_IDS.length; j++) {
    const v = overlap(solids.get(CART_IDS[i]), solids.get(CART_IDS[j]));
    if (v > OVERLAP_MM3) clashes.push({ pair: `${CART_IDS[i]} / ${CART_IDS[j]}`, mm3: r1(v), at: where(solids.get(CART_IDS[i]), solids.get(CART_IDS[j])) });
  }
  out.push(res('pair-printed', 'Cartridge', 'Printed cartridge parts do not overlap each other', clashes.length ? 'fail' : 'pass',
    clashes.length ? clashes.map((c) => `${c.pair}: ${c.mm3} mm³ at ${c.at}`).join('; ') : `${CART_IDS.length * (CART_IDS.length - 1) / 2} pairs checked, none overlap by more than ${OVERLAP_MM3} mm³.`));

  // 2. Bought parts (as boxes) against every printed cartridge part.
  const pc = [];
  for (const [name, box] of proxies()) for (const id of CART_IDS) {
    const v = overlap(box, solids.get(id));
    if (v > OVERLAP_MM3) pc.push(`${name} inside ${id}: ${r1(v)} mm³ at ${where(box, solids.get(id))}`);
  }
  out.push(res('pair-bought', 'Cartridge', 'Servo, LiPo and ESP32 (as boxes) clear every printed part', pc.length ? 'fail' : 'pass',
    pc.length ? pc.join('; ') : 'No overlap. Positions come from the part files; the servo ears sit on the pillars and the spline passes through its hole.'));

  // 3. Moving parts.
  const obstacles = (skip) => [...CART_IDS.filter((i) => i !== skip).map((i) => [i, solids.get(i)]), ...proxies()];
  const cp = [-49, 0, P.cartridge.h / 2 + 14.1 + 0.7];                       // catch pivot (kernel frame: x, -z, y)
  const catchObs = obstacles('cart-catch').filter(([n]) => n !== 'cart-rail-block' || true);
  const up = freeSwing(solids.get('cart-catch'), cp, 1, catchObs, 1), down = freeSwing(solids.get('cart-catch'), cp, 1, catchObs, -1);
  const a = up ? up.deg : 90, b = down ? down.deg : 90;
  out.push(res('swing-catch', 'Cartridge', 'Catch lever can swing at least 5 degrees in its release direction (assumed minimum)', Math.max(a, b) >= 5 ? 'pass' : 'fail',
    `Free swing ${a} degrees one way${up ? ` (then hits ${up.hits})` : ''}, ${b} degrees the other${down ? ` (then hits ${down.hits})` : ''}. One side is normally blocked: the spring holds the lever against the pocket. The 5 degree minimum is an assumption: the design gives no lever travel.`, { a, b }));
  const hp = [-37, 0, 0];
  const hobs = obstacles('cart-hook').filter(([n]) => n !== 'MG90S spline');   // the hook is fixed to the spline
  const h1 = freeSwing(solids.get('cart-hook'), hp, 2, hobs, 1), h2 = freeSwing(solids.get('cart-hook'), hp, 2, hobs, -1);
  const ha = h1 ? h1.deg : 90, hb = h2 ? h2.deg : 90;
  out.push(res('swing-hook', 'Cartridge', 'Servo latch hook swings freely at least 60 degrees each way (assumed minimum)', ha >= 60 && hb >= 60 ? 'pass' : 'fail',
    `Free swing ${ha} degrees one way${h1 ? ` (then hits ${h1.hits})` : ''}, ${hb} degrees the other${h2 ? ` (then hits ${h2.hits})` : ''}. The 60 degree minimum is an assumption: the horn travel is not specified.`, { ha, hb }));

  // 4. Cartridge mass against the cap.
  const mass = Object.fromEntries(CART_IDS.map((id) => [id, exportPart(id).mass.g30]));
  const printed = Object.values(mass).reduce((s, v) => s + v, 0);
  const elec = Object.values(SPECS.cartElectronicsG).reduce((s, v) => s + v, 0);
  const cap = P.cartridge.targetMassG;
  const loads = Object.entries(SPECS.payloadG).map(([t, g]) => ({ type: t, total: printed + elec + g }));
  out.push(res('mass-empty', 'Mass', `Empty cartridge (printed parts + electronics) is ${cap} g or less`, printed + elec <= cap + 0.05 ? 'pass' : 'fail',
    `${r1(printed + elec)} g empty, so ${r1(cap - printed - elec)} g is left for the payload.`));
  out.push(res('mass-cartridge', 'Mass', `Loaded cartridge is ${cap} g or less (printed parts at 30 % infill)`, loads.every((l) => l.total <= cap + 0.05) ? 'pass' : 'fail',
    `Printed parts ${r1(printed)} g + electronics ${r1(elec)} g = ${r1(printed + elec)} g empty. With payload: ${loads.map((l) => `${l.type} ${r1(l.total)} g`).join(', ')}.`, { printed, elec, loads, mass }));

  // 5. Printable mass against the Print tab.
  const have = new Set(Object.keys(BUILDERS)), { parts } = waveParts(have);
  const cmp = [];
  for (const p of prints) {
    const ids = [...new Set(parts.filter((q) => q.item === p.id).map((q) => q.id))];
    if (!ids.length) continue;
    const modelled = ids.reduce((s, id) => s + (mass[id] ?? exportPart(id).mass.g30), 0);
    cmp.push({ item: p.id, name: p.name, tab: p.grams, model: r1(modelled), ratio: r1(modelled / p.grams), partial: ids.length < p.meshIds.length });
  }
  const off = cmp.filter((c) => c.ratio > 1.25 || c.ratio < 0.8);
  out.push(res('mass-print-tab', 'Mass', 'Printable-model mass agrees with the Print tab within 25 %', off.length ? 'fail' : 'pass',
    off.length ? `${off.length} of ${cmp.length} items differ by more than 25 %: ${off.map((c) => `${c.item} ${c.model} g vs ${c.tab} g`).join('; ')}.` : 'All items agree.', { cmp }));

  // 6. Dock: lift travel against the rods and screw.
  const L = layout(P), liftMax = L.seatY - L.discTop, bearingBottom = -18, bearingTop = 6, nutTop = -26.5 + 3;
  const rodTop = L.baseTop + P.lift.rodLength, screwTop = L.baseTop + P.lift.screwLength;
  const bearingAtTop = L.seatY + bearingBottom;
  const need = Math.ceil((L.seatY + bearingBottom + 15 - L.baseTop) / 10) * 10;
  out.push(res('lift-rods', 'Dock', 'At full lift the carriage bearings still ride on the rods', bearingAtTop < rodTop ? 'pass' : 'fail',
    `Full lift is ${liftMax} mm (parameter travel ${P.lift.travel} mm). The bearings then start ${r1(bearingAtTop - L.baseTop)} mm above the base; the ${P.lift.rodLength} mm rods end ${P.lift.rodLength} mm above it. ` +
    `Keeping 15 mm of bearing on the rod needs a rod about ${need} mm long. Smallest fix: lift.rodLength ${P.lift.rodLength} to ${need}.`, { liftMax, need }));
  out.push(res('lift-screw', 'Dock', 'At full lift the lead nut is still on the screw', L.seatY - 26.5 < screwTop ? 'pass' : 'fail',
    `The nut flange sits about 26 mm below the carriage reference, ${r1(L.seatY - 26.5 - L.baseTop)} mm above the base at full lift; the ${P.lift.screwLength} mm screw ends ${P.lift.screwLength} mm above it. Needs a screw of about ${need} mm (lift.screwLength).`));

  // 7. Carriage against the cup opening (params note: known clash).
  const [cx, cz] = P.lift.carriage, [cupL, cupW] = P.carousel.cup, open = [cupL - 8, cupW - 8];   // length, width (same way round as the cup)
  out.push(res('carriage-cup', 'Dock', 'Lift carriage fits through the cup opening', cx <= open[0] && cz <= open[1] ? 'pass' : 'fail',
    `Carriage ${cx} x ${cz} mm; cup opening ${open[0]} x ${open[1]} mm (cup ${cupL} x ${cupW} minus 4 mm walls, from the note in params.js). Smallest fix: lift.carriage ${cx} x ${cz} to 120 x 60 (the size params.js suggests), or open the cup floor.`));

  // 8. Carousel: neighbouring cups do not touch, and the 288 degree sweep.
  const rect = (i) => { const a = (i * 2 * Math.PI) / P.carousel.slots, c = [P.carousel.slotRadius * Math.cos(a), P.carousel.slotRadius * Math.sin(a)];
    const t = [-Math.sin(a), Math.cos(a)], n = [Math.cos(a), Math.sin(a)], pts = [];
    for (const [u, v] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) pts.push([c[0] + t[0] * u * cupL / 2 + n[0] * v * cupW / 2, c[1] + t[1] * u * cupL / 2 + n[1] * v * cupW / 2]);
    return { pts, axes: [t, n] }; };
  const sep = (A, B) => { for (const ax of [...A.axes, ...B.axes]) { const pr = (R) => R.pts.map((p) => p[0] * ax[0] + p[1] * ax[1]); const a1 = pr(A), b1 = pr(B);
    if (Math.max(...a1) < Math.min(...b1) || Math.max(...b1) < Math.min(...a1)) return true; } return false; };
  const bad = []; for (let i = 0; i < P.carousel.slots; i++) for (let j = i + 1; j < P.carousel.slots; j++) if (!sep(rect(i), rect(j))) bad.push(`${i}/${j}`);
  const clear = (R) => { const old = P.carousel.slotRadius; P.carousel.slotRadius = R; const ok = (() => { for (let i = 0; i < P.carousel.slots; i++) for (let j = i + 1; j < P.carousel.slots; j++) if (!sep(rect(i), rect(j))) return false; return true; })(); P.carousel.slotRadius = old; return ok; };
  let needR = P.carousel.slotRadius; while (!clear(needR) && needR < 400) needR += 1;
  const oldR = P.carousel.slotRadius; P.carousel.slotRadius = needR; const needDisc = Math.ceil(Math.max(...rect(0).pts.map((p) => Math.hypot(p[0], p[1])))); P.carousel.slotRadius = oldR;
  out.push(res('carousel-cups', 'Dock', 'Neighbouring carousel cups do not touch', bad.length ? 'fail' : 'pass', bad.length ? `Cups overlap at the corners: ${bad.join(', ')}. Smallest fix: carousel.slotRadius ${P.carousel.slotRadius} to ${needR}, which also needs a disc radius of about ${needDisc} mm (carousel.dia ${P.carousel.dia} to ${2 * needDisc}); or shorten the cups.` : `${P.carousel.slots} cups of ${cupL} x ${cupW} mm on a ${P.carousel.slotRadius} mm radius do not overlap.`));
  const cupExt = Math.max(...rect(0).pts.map((p) => Math.hypot(p[0], p[1])));
  out.push(res('carousel-disc', 'Dock', 'Cups fit inside the disc', cupExt <= P.carousel.dia / 2 ? 'pass' : 'fail', `Farthest cup corner ${r1(cupExt)} mm from the centre; disc radius ${P.carousel.dia / 2} mm.`));
  const step = 360 / P.carousel.slots;
  out.push(res('carousel-sweep', 'Dock', 'Every slot is reached within 288 degrees of the home position', (P.carousel.slots - 1) * step <= 288 ? 'pass' : 'fail', `${P.carousel.slots} slots, ${step} degrees apart: the farthest slot is ${(P.carousel.slots - 1) * step} degrees from home, so the charge loop never winds more than 288 degrees.`));
  out.push(res('carousel-tower', 'Dock', 'Disc clears the lift tower', true && (P.layout.liftTowerX + P.carousel.centerOffset) > P.carousel.dia / 2 + 20 ? 'pass' : 'fail', `Disc centre to lift tower ${P.layout.liftTowerX + P.carousel.centerOffset} mm; disc radius ${P.carousel.dia / 2} mm plus 20 mm for the carriage arm.`));

  // 9. Could not check.
  for (const [id, title, why] of [
    ['x-arms', 'Centering arms close on the drone legs without hitting the funnel', 'No printable model of the arms or funnel yet; only the old viewer boxes exist (scripts/fit-check.mjs).'],
    ['x-disc', 'Cartridge clears the carousel disc and cups while the lift raises it', 'The disc and cups have no printable model yet, so there is no solid to test against.'],
    ['x-fasteners', 'Screw thread engagement and head clearance', 'Screws are not modelled as solids. Hole positions and axes are checked by tests/fasteners.test.js.'],
    ['x-bought', 'Real sizes of the servo, LiPo, ESP32 and bearing', 'The part files use typical or guessed numbers (Parts tab, "where the numbers come from"). Measure the real parts.'],
  ]) out.push(res(id, 'Not checked', title, 'could-not-check', why));
  return out;
}

const mark = { pass: 'PASS', fail: 'FAIL', 'could-not-check': 'COULD NOT CHECK' };
export function fitMarkdown(results, date = new Date().toISOString().slice(0, 10)) {
  const n = (s) => results.filter((r) => r.status === s).length;
  const mass = results.find((r) => r.id === 'mass-cartridge'), cmp = results.find((r) => r.id === 'mass-print-tab');
  return `# Fit report

Generated ${date} by \`node scripts/fit-report.mjs\`. **Untested**: nothing here has been printed or assembled. The checks run on code-made test solids, not editable CAD.
Bought parts are boxes at the positions in their part files, using typical or guessed sizes. A PASS means "no problem found with these numbers", not "it works".

**${n('pass')} passed, ${n('fail')} failed, ${n('could-not-check')} could not be checked.**

| Result | Area | Check | Detail |
|---|---|---|---|
${results.map((r) => `| ${mark[r.status]} | ${r.group} | ${r.title} | ${r.detail.replace(/\|/g, '/')} |`).join('\n')}

## Loaded cartridge mass

Printed parts are estimated at 30 % infill with a ${PRINT.shellT} mm shell (solid-or-sparse model, estimate). Electronics and payload grams come from \`src/data/specs.js\`.

| Part | g (model) |
|---|---|
${Object.entries(mass.mass).map(([id, g]) => `| ${id} | ${r1(g)} |`).join('\n')}
| **Printed total** | **${r1(mass.printed)}** |
| Electronics | ${r1(mass.elec)} |
${mass.loads.map((l) => `| With ${l.type} payload | ${r1(l.total)} (${l.total <= P.cartridge.targetMassG + 0.05 ? 'within' : 'over'} the ${P.cartridge.targetMassG} g cap) |`).join('\n')}

## Model mass against the Print tab ("g each")

| Print item | Print tab g | Model g | Model / tab | Note |
|---|---|---|---|---|
${cmp.cmp.map((c) => `| ${c.name} | ${c.tab} | ${c.model} | ${c.ratio} | ${c.partial ? 'only some of its parts are modelled' : ''} |`).join('\n')}

The Print tab numbers feed the budget totals, which tests pin, so they were **not** changed. Decide which is right (the printable model with real walls, or the old estimate) and change one of them.

## Smallest changes the failures point to (not applied)

${results.filter((r) => r.status === 'fail' && /Smallest fix|Needs a screw/.test(r.detail)).map((r) => `- ${r.title}: ${r.detail.match(/(Smallest fix:.*|Needs a screw.*)$/)[1]}`).join('\n') || '- none'}

\`params.js\` is part of every model's hash, so changing it makes all built models stale until \`npm run models\`. These are proposals; ask before applying.
`;
}
