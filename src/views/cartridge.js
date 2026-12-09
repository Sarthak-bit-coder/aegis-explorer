import { P } from '../params.js';
import { DRONES, MODULE_VERSIONS } from '../data/fleet.js';
import { createExplorer } from './explorer.js';
import { M, labelMaterial } from '../engine/materials.js';
import { MODULES, FIFTH } from '../parts/_cartridge.js';

const SHELL = ['cart-shell-upper', 'cart-shell-lower', 'cart-label'];
const CONTENTS = ['payload-tourniquet', 'payload-naloxone', 'payload-phone', 'payload-flotation', 'payload-light'];
const PICKS = [...MODULES, FIFTH].map(([id, name, color], i) => ({ id, name, color, content: CONTENTS[i], optional: i === 4 }));
const BUILD = ['cart-shell-lower', 'cart-nfc-tag', 'cart-pogo-pads', 'cart-servo', 'cart-tray', 'cart-esp32', 'cart-battery-sled', 'cart-lipo', 'cart-charger',
  'cart-leds', 'cart-switch', 'cart-shell-upper', 'cart-label', 'cart-rail-block', 'cart-catch', 'cart-hook', 'cart-cradle', 'pouch', 'payload-tourniquet'];

let ex, ia, panel, current = 0;
const pouchMats = new Map(), labelMats = new Map();

function pick(i) {
  if (!ia) return;
  current = i;
  const m = PICKS[i];
  for (const id of CONTENTS) ia.parts.get(id).object.visible = id === m.content;
  if (!pouchMats.has(m.color)) { const mat = M.silicone.clone(); mat.color.setHex(m.color); pouchMats.set(m.color, mat); }
  if (!labelMats.has(m.id)) labelMats.set(m.id, labelMaterial([`${m.id}  ${m.name}`, 'Sample ID · fictional']));
  const firstMesh = (id) => { let o = null; ia.parts.get(id).object.traverse((x) => { if (!o && x.isMesh) o = x; }); return o; };
  firstMesh('pouch').userData.base = pouchMats.get(m.color);
  firstMesh('cart-label').userData.base = labelMats.get(m.id);
  ia.setSeeThrough(['pouch'], true);
  ia.refresh();
  if (panel.querySelector('[data-depth=L][aria-pressed=true]')) depth('S');
  panel.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.pick === i)));
  panel.querySelector('[data-pick-note]').textContent = m.optional
    ? 'Optional fifth module. Pouch drawn see-through so you can see the contents.'
    : 'Pouch drawn see-through so you can see the contents. Sample module ID, fictional.';
}

/** Light and standard share everything but the pouch frame. The light contents are not modelled yet, so the pouch is hidden. */
function depth(v) {
  const light = v === 'L';
  ia.setGroupVisible('light', light);
  for (const id of ['cart-cradle', 'pouch']) ia.parts.get(id).object.visible = !light;
  CONTENTS.forEach((id, i) => { ia.parts.get(id).object.visible = !light && i === current; });
  panel.querySelectorAll('[data-depth]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.depth === v)));
  ia.refresh();
}

export function mount(root, arg) {
  const { l, w, h } = P.cartridge, masses = MODULE_VERSIONS.map((m) => m.massG);
  ex = createExplorer(root, {
    scene: 'cartridge',
    title: 'Smart cartridge',
    lead: `Every module uses the same ${l} × ${w} × ${h} mm cartridge. It carries its own battery, chip and latch, so the adapter on the drone can be a plain printed plate. It comes in a light and a standard version. Loaded, they weigh ${Math.min(...masses)} to ${Math.max(...masses)} g. The limit is ${DRONES.map((d) => `${d.cartridgeMaxG} g on the ${d.name}`).join(' and ')}.`,
    intro: 'Select a part to see what it does, where it goes and what it costs. Pick a module below to change what is in the pouch.',
    viewer: { size: 190, target: [0, -40, 0], floorY: -250 },
    groups: [['housing', 'Housing'], ['rail', 'Rail and catch'], ['electronics', 'Electronics'], ['latch', 'Latch'], ['payload', 'Pouch'], ['contents', 'Pouch contents'], ['light', 'Light cradle']],
    noChip: ['contents', 'light'],
    hiddenGroups: ['light'],
    build: BUILD,
    extra: [{ label: 'See-through', on: (on, x) => x.setSeeThrough(SHELL, on) }],
    dims: [
      [[-l / 2, -h / 2, w / 2 + 14], [l / 2, -h / 2, w / 2 + 14], `${l} mm`, [0, 1, 0]],
      [[l / 2 + 14, -h / 2, w / 2], [l / 2 + 14, h / 2, w / 2], `${h} mm`, [1, 0, 0]],
      [[l / 2 + 14, -h / 2, -w / 2], [l / 2 + 14, -h / 2, w / 2], `${w} mm`, [1, 0, 0]],
      [[-P.adapter.railLength / 2, h / 2 + 22, 0], [P.adapter.railLength / 2, h / 2 + 22, 0], `Rail ${P.adapter.railLength} mm`, [0, 1, 0]],
    ],
    onSelect: (id) => { const i = PICKS.findIndex((m) => m.content === id); if (i >= 0 && i !== current) pick(i); },
    onReset: () => pick(current),
    ready: (x, el) => {
      ia = x; panel = el;
      el.innerHTML = `<div class="card picker"><h2>Module loaded</h2>
        <div class="row" role="group" aria-label="Module loaded">${PICKS.map((m, i) => `<button type="button" class="pick" data-pick="${i}" aria-pressed="false"><span class="swatch" style="background:#${m.color.toString(16).padStart(6, '0')}"></span>${m.name}${m.optional ? ' (optional)' : ''}</button>`).join('')}</div>
        <p class="small muted" data-pick-note style="margin:8px 0 0"></p>
        <div class="row" role="group" aria-label="Version" style="margin-top:12px"><button type="button" class="pick" data-depth="S" aria-pressed="true">Standard, deep pouch</button><button type="button" class="pick" data-depth="L" aria-pressed="false">Light, shallow frame</button></div></div>`;
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) pick(+b.dataset.pick); const d = e.target.closest('[data-depth]'); if (d) depth(d.dataset.depth); });
      pick(0);
    },
  });
  ex.ready.then(() => arg && ex.select(arg));
}

export function show(arg) {
  ex?.viewer?.start();
  if (arg) ex?.ready.then(() => ex.select(arg));
}
export function hide() { ex?.viewer?.stop(); }
