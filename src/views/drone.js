import { P } from '../params.js';
import { reducedMotion } from '../engine/stage.js';
import { DRONES as FLEET, VERSIONS, MODULE_VERSIONS, marginG } from '../data/fleet.js';
import { MODULES } from '../parts/_cartridge.js';
import { createExplorer } from './explorer.js';

let ex;

const TYPES = MODULES.map(([id]) => id.slice(0, 3)); // BLD, NAL, COM, FLT
const SLIDE = -(P.adapter.railLength + 60); // mm the cartridge travels back along the rail when released
const FOLD = 1.15;                          // radians each arm swings in when folded (approximate)
// The two drones on this tab. Each has its own bracket; the cartridge and its rail are the same.
const DRONES = {
  x10: { X: P.x10, name: 'Skydio X10-class', groups: ['drone', 'bracket'] },
  m4td: { X: P.m4td, name: 'DJI Matrice 4TD-class', groups: ['m4td', 'm4td-bracket'] },
};

function controls(ia, el, v) {
  let drone = 'x10';
  const cur = { slide: 0, fold: 0 }, goal = { ...cur };
  let mount = 'clamp', module = 0, version = 'S', spin = false, spinA = 0;

  el.innerHTML = `<div class="card mech"><h2>Bracket and module</h2>
    <div class="mech-grid one">
      <div class="row" role="group" aria-label="Drone"><span>Drone</span>${Object.entries(DRONES).map(([k, d]) => `<button type="button" data-drone="${k}" aria-pressed="${k === 'x10'}">${d.name}</button>`).join('')}</div>
      <div class="row" role="group" aria-label="How the bracket holds the drone"><span>Holds on by</span>
        <button type="button" data-mount="clamp" aria-pressed="true">Straps</button>
        <button type="button" data-mount="mount" aria-pressed="false">Accessory mount (guessed)</button></div>
      <div class="row" role="group" aria-label="Module"><span>Module</span>${MODULES.map(([, name, col], i) => `<button type="button" class="pick" data-mod="${i}" aria-pressed="${i === 0}"><span class="swatch" style="background:#${col.toString(16).padStart(6, '0')}"></span>${name}</button>`).join('')}</div>
      <div class="row" role="group" aria-label="Module version"><span>Version</span>${Object.entries(VERSIONS).map(([k, v]) => `<button type="button" data-ver="${k}" aria-pressed="${k === 'S'}">${v.name}</button>`).join('')}</div>
      <div class="row"><span>Latch</span><button type="button" data-latch class="primary">Release module</button><output data-latch-out>Latched: catch in the rail window</output></div>
      <div class="row"><span>Arms</span><button type="button" data-fold aria-pressed="false">Fold arms</button><button type="button" data-spin aria-pressed="false">Spin propellers</button></div>
    </div></div>
    <div class="card mech"><h2>Weight check</h2><div data-weight></div></div>`;

  const weight = () => {
    const d = FLEET.find((f) => f.id === drone), { name } = DRONES[drone], m = MODULE_VERSIONS.find((v) => v.type === TYPES[module] && v.version === version);
    const cap = d.cartridgeMaxG + d.bracketG, load = goal.slide === 0 ? m.massG : 0, used = d.bracketG + load, left = cap - used, over = left < 0;
    const scale = Math.max(used, cap) * 1.04, at = (g) => `${((g / scale) * 100).toFixed(1)}%`; // the limit is a marker, so "over" is measured
    const others = MODULE_VERSIONS.filter((v) => marginG(d, v) >= 0);
    el.querySelector('[data-weight]').innerHTML = `
      <table class="small"><tbody>
        <tr><td>Bracket, straps, pads and leg extenders (slicer weight plus estimates)</td><td class="num">${d.bracketG} g</td></tr>
        <tr><td>${load ? `${m.name} module` : 'No module latched'}</td><td class="num">${load} g</td></tr>
        <tr><th>Total, against the ${cap} g set by ${d.binds}</th><th class="num">${used} g</th></tr>
      </tbody></table>
      <div class="meter" role="img" aria-label="${over ? `${-left} g over` : `${left} g under`} the ${cap} g allowed on the ${name}">
        <span class="fill" style="width:${at(Math.min(used, cap))}"></span>
        ${over ? `<span class="excess" style="left:${at(cap)};width:${at(-left)}"></span>` : ''}
        <i class="limit" style="left:${at(cap)}"></i>
      </div>
      <div class="finding">
        <p><b>${over ? `${-left} g over. The dock refuses this pair.` : `${left} g to spare.`}</b> A cartridge may weigh up to ${d.cartridgeMaxG} g on this drone.
          It can carry ${others.length} of the ${MODULE_VERSIONS.length} versions${others.length < 3 ? `: ${others.map((v) => v.name.toLowerCase()).join(', ')}` : ''}. <a href="#modules">See all of them</a></p>
        <p class="small muted">${d.status}. Nothing has been weighed or flown.</p>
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
    weight();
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
    if (t.dataset.ver) { version = t.dataset.ver; press('[data-ver]', (b) => b.dataset.ver === version); weight(); }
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
    lead: 'Two police DFR drones, each with its own printed bracket: one sized to the Skydio X10\'s published envelope (790 × 650 × 145 mm, 2.16 kg at its heaviest) and one to DJI\'s Matrice 4TD (377.7 × 416.2 × 212.5 mm without propellers, 1.85 kg). Each bracket carries the same rail as the dock, so any Aegis module latches on. The weight check below says which ones each drone can carry. Shapes are approximate, and no bracket has been printed or flown.',
    intro: 'Select a part to see what it does. Switch how the bracket holds the drone, pick a module, latch and release it, and check the weight below.',
    viewer: { size: 600, target: [0, 140, 0], floorY: 0 },
    groups: [['drone', 'Drone'], ['bracket', 'Bracket'], ['clamp', 'Straps'], ['mount', 'Accessory mount'], ['module', 'Module'], ['m4td', 'Matrice 4TD'], ['m4td-bracket', '4TD bracket']],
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
