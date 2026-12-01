import { P } from '../params.js';
import { reducedMotion } from '../engine/stage.js';
import { M } from '../engine/materials.js';
import { MODULES } from '../parts/_cartridge.js';
import { createExplorer } from './explorer.js';

let ex;

const SLIDE = -(P.adapter.railLength + 60); // mm the cartridge travels back along the rail when released
const FOLD = 1.15;                          // radians each arm swings in when folded (approximate)
const PETG = 1.27;                          // g/cm³, typical datasheet value
const FILL = 0.45;                          // printed part as a share of solid (walls + infill): estimate

/** Grams of PETG in a part from its mesh volume (solid x FILL). An estimate until the part is weighed. */
function petgGrams(obj) {
  let mm3 = 0;
  const a = { x: 0, y: 0, z: 0 }, b = { ...a }, c = { ...a };
  obj.traverse((m) => {
    if (!m.isMesh || ![M.petg, M.petgRed].includes(m.userData.base || m.material)) return;
    const p = m.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) {
      [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z] = p.subarray(i, i + 9);
      mm3 += (a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x)) / 6;
    }
  });
  return (Math.abs(mm3) / 1000) * PETG * FILL;
}

// The two drones on this tab. Each has its own bracket; the cartridge and its rail are the same.
const DRONES = {
  x10: { X: P.x10, name: 'Skydio X10-class', groups: ['drone', 'bracket'] },
  m4td: { X: P.m4td, name: 'DJI Matrice 4TD-class', groups: ['m4td', 'm4td-bracket'] },
};

function controls(ia, el, v) {
  const cart = P.cartridge.targetMassG;
  let drone = 'x10';
  const g = Object.fromEntries(['drone-plate', 'drone-legs', 'drone-clamps', 'drone-mount', 'm4td-plate'].map((id) => [id, petgGrams(ia.parts.get(id).object)]));
  const cur = { slide: 0, fold: 0 }, goal = { ...cur };
  let mount = 'clamp', module = 0, spin = false, spinA = 0;

  el.innerHTML = `<div class="card mech"><h2>Bracket and module</h2>
    <div class="mech-grid one">
      <div class="row" role="group" aria-label="Drone"><span>Drone</span>${Object.entries(DRONES).map(([k, d]) => `<button type="button" data-drone="${k}" aria-pressed="${k === 'x10'}">${d.name}</button>`).join('')}</div>
      <div class="row" role="group" aria-label="How the bracket holds the drone"><span>Holds on by</span>
        <button type="button" data-mount="clamp" aria-pressed="true">Clamp bands</button>
        <button type="button" data-mount="mount" aria-pressed="false">Accessory mount (guessed)</button></div>
      <div class="row" role="group" aria-label="Module"><span>Module</span>${MODULES.map(([, name, col], i) => `<button type="button" class="pick" data-mod="${i}" aria-pressed="${i === 0}"><span class="swatch" style="background:#${col.toString(16).padStart(6, '0')}"></span>${name}</button>`).join('')}</div>
      <div class="row"><span>Latch</span><button type="button" data-latch class="primary">Release module</button><output data-latch-out>Latched: catch in the rail window</output></div>
      <div class="row"><span>Arms</span><button type="button" data-fold aria-pressed="false">Fold arms</button><button type="button" data-spin aria-pressed="false">Spin propellers</button></div>
    </div></div>
    <div class="card mech"><h2>Weight check</h2><div data-weight></div></div>`;

  const weight = () => {
    const { X, name } = DRONES[drone], [, droneKg] = X.massKg, mtow = X.mtowKg * 1000;
    const bracket = drone === 'm4td' ? g['m4td-plate'] : g['drone-plate'] + g['drone-legs'] + g[mount === 'clamp' ? 'drone-clamps' : 'drone-mount'];
    const attached = goal.slide === 0 ? cart : 0;
    const droneG = droneKg * 1000, total = droneG + bracket + attached, margin = mtow - total;
    const budget = mtow - droneG, emptyMargin = mtow - droneG - bracket;   // grams left for bracket + cartridge, and with no cartridge
    const scale = Math.max(total, mtow) * 1.04;                          // bar shows the limit as a marker, so "over" is measured
    const at = (gr) => `${((gr / scale) * 100).toFixed(1)}%`;
    const over = margin < 0;
    el.querySelector('[data-weight]').innerHTML = `
      <table class="small"><tbody>
        <tr><td>${name} with battery (${drone === 'x10' ? 'Skydio published, upper value' : 'DJI published'})</td><td class="num">${(droneKg * 1000).toFixed(0)} g</td></tr>
        <tr><td>Bracket: plate, leg extenders and ${drone === 'm4td' || mount === 'clamp' ? 'clamp bands' : 'mount interface'} (estimate)</td><td class="num">${bracket.toFixed(0)} g</td></tr>
        <tr><td>Loaded cartridge (team target)</td><td class="num">${attached} g</td></tr>
        <tr><th>Total vs max takeoff ${mtow} g (${drone === 'x10' ? 'Skydio' : 'DJI'} published)</th><th class="num">${total.toFixed(0)} g</th></tr>
      </tbody></table>
      <div class="meter" role="img" aria-label="${over ? `${(-margin).toFixed(0)} g over` : `${margin.toFixed(0)} g under`} the ${mtow} g max takeoff weight">
        <span class="fill" style="width:${at(Math.min(total, mtow))}"></span>
        ${over ? `<span class="excess" style="left:${at(mtow)};width:${at(-margin)}"></span>` : ''}
        <i class="limit" style="left:${at(mtow)}"></i>
      </div>
      <div class="finding">
        <p><b>${over ? `Finding: ${(-margin).toFixed(0)} g over the published max takeoff weight.` : `${margin.toFixed(0)} g under the published max takeoff weight.`}</b>
          The ${name} leaves about ${budget} g for the bracket and a loaded cartridge together. This setup uses ${(bracket + attached).toFixed(0)} g.
          With no cartridge latched the margin is ${emptyMargin.toFixed(0)} g.</p>
        ${over && drone === 'm4td' ? `<p>The 4TD is a lighter aircraft, so this is a real limit, not a bracket problem: with this bracket no module fits. Only the lightest module (overdose response, about 140 g) could, and only with a bracket under about ${budget - 140} g. "One cartridge, any drone" holds for the rail, not for every payload on every drone.</p>` : ''}
        ${over && drone === 'x10' ? `<p>Next step: slim the belly plate (the heaviest piece, about ${g['drone-plate'].toFixed(0)} g) with pockets and a thinner section, so the bracket plus a ${cart} g cartridge fits the budget.</p>` : ''}
        <p class="small muted">Bracket grams come from the 3D volume × PETG ${PETG} g/cm³ × ${FILL * 100}% printed fill, an estimate until it is printed and weighed. Bench design, not flown.</p>
      </div>`;
  };

  const press = (sel, on) => el.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(on(b))));
  const setDrone = (k) => {
    drone = k;
    for (const [key, d] of Object.entries(DRONES)) for (const grp of d.groups) ia.setGroupVisible(grp, key === k);
    ia.setGroupVisible('clamp', k === 'x10' && mount === 'clamp');
    ia.setGroupVisible('mount', k === 'x10' && mount === 'mount');
    press('[data-drone]', (b) => b.dataset.drone === k);
    el.querySelectorAll('[data-mount], [data-fold], [data-spin]').forEach((b) => { b.disabled = k !== 'x10'; });
    if (k !== 'x10') { setFold(false); spin = false; press('[data-spin]', () => false); }
    weight();
  };
  const setMount = (m) => {
    mount = m;
    ia.setGroupVisible('clamp', drone === 'x10' && m === 'clamp');
    ia.setGroupVisible('mount', drone === 'x10' && m === 'mount');
    press('[data-mount]', (b) => b.dataset.mount === m);
    weight();
  };
  const setModule = (i) => {
    module = i;
    ia.parts.get('drone-module').object.children.forEach((c, k) => (c.visible = k === i));
    press('[data-mod]', (b) => +b.dataset.mod === i);
  };
  const setLatched = (on) => {
    goal.slide = on ? 0 : SLIDE;
    el.querySelector('[data-latch]').textContent = on ? 'Release module' : 'Latch module';
    el.querySelector('[data-latch-out]').textContent = on ? 'Latched: catch in the rail window' : 'Released: catch pressed, module slid out of the rail';
    weight();
  };
  const setFold = (on) => {
    goal.fold = on ? 1 : 0;
    if (on) { spin = false; press('[data-spin]', () => false); }
    press('[data-fold]', () => on);
    el.querySelector('[data-fold]').textContent = on ? 'Unfold arms' : 'Fold arms';
  };

  el.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.drone) setDrone(t.dataset.drone);
    if (t.dataset.mount) setMount(t.dataset.mount);
    if (t.dataset.mod) setModule(+t.dataset.mod);
    if (t.hasAttribute('data-latch')) setLatched(goal.slide !== 0);
    if (t.hasAttribute('data-fold')) setFold(goal.fold === 0);
    if (t.hasAttribute('data-spin') && goal.fold === 0) { spin = !spin; press('[data-spin]', () => spin); }
  });

  const arms = ia.parts.get('drone-arms').object.children, mod = ia.parts.get('drone-module');
  v.onFrame((dt) => {
    const k = reducedMotion() ? 1 : 1 - Math.pow(0.003, dt);
    for (const key in cur) cur[key] += (goal[key] - cur[key]) * k;
    mod.offset.z = cur.slide;
    mod.offset.y = -Math.max(0, cur.slide / SLIDE - 0.75) * 160; // drops once clear of the rail
    if (spin && !reducedMotion()) spinA += dt * 40;
    for (const a of arms) {
      const { sx, sz, prop } = a.userData;
      a.rotation.y = sx * sz * FOLD * cur.fold;
      prop.rotation.y = spinA * sx * sz;
    }
  });

  setMount('clamp'); setModule(0); setLatched(true); setDrone('x10');
  return () => { setDrone('x10'); setMount('clamp'); setModule(0); setLatched(true); setFold(false); spin = false; press('[data-spin]', () => false); };
}

export function mount(root, arg) {
  let reset = () => {};
  ex = createExplorer(root, {
    scene: 'drone',
    title: 'Drone and bracket',
    lead: 'Two police DFR drones, each with its own printed bracket: one sized to the Skydio X10\'s published envelope (790 × 650 × 145 mm, 2.14 kg) and one to DJI\'s Matrice 4TD (377.7 × 416.2 × 212.5 mm without propellers, 1.85 kg). Each bracket carries the same rail as the dock, so any Aegis module latches on. Shapes are approximate, and no bracket has been printed or flown.',
    intro: 'Select a part to see what it does. Switch how the bracket holds the drone, pick a module, latch and release it, and check the weight below.',
    viewer: { size: 600, target: [0, 140, 0], floorY: 0 },
    groups: [['drone', 'Drone'], ['bracket', 'Bracket'], ['clamp', 'Clamp bands'], ['mount', 'Accessory mount'], ['module', 'Module'], ['m4td', 'Matrice 4TD'], ['m4td-bracket', '4TD bracket']],
    hiddenGroups: ['mount', 'm4td', 'm4td-bracket'],
    noChip: ['clamp', 'mount', 'm4td', 'm4td-bracket'],
    dims: [
      [[-P.x10.width / 2, 0, P.x10.length / 2 + 30], [P.x10.width / 2, 0, P.x10.length / 2 + 30], `${P.x10.width} mm (published)`, [0, 0, 1]],
      [[P.x10.width / 2 + 30, 0, -P.x10.length / 2], [P.x10.width / 2 + 30, 0, P.x10.length / 2], `${P.x10.length} mm (published)`, [1, 0, 0]],
    ],
    ready: (ia, el, v) => { reset = controls(ia, el, v); },
    onReset: () => reset(),
  });
  ex.ready.then(() => arg && ex.select(arg));
}

export function show(arg) {
  ex?.viewer?.start();
  if (arg) ex?.ready.then(() => ex.select(arg));
}
export function hide() { ex?.viewer?.stop(); }
