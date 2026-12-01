import data from '../data/parts.json';
import { NETS, DOCK, CARTRIDGE, NOTES, POWER_PATH } from '../data/wiring.js';

const mesh = Object.fromEntries(data.meshes.map((m) => [m.id, m]));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const W = 180, H = 50;

// Block positions (x, y, optional height, short label) for the two diagrams.
const DOCK_NODES = {
  psu: [40, 30, H, '12 V 5 A supply'], buck: [40, 150, H, '5 V buck converter'], 'slot-cups': [40, 270, H, 'Cup pogo pins'],
  controller: [330, 120, 220, 'ESP32 DevKitC'],
  'driver-boards': [620, 30, H, 'TMC2209 drivers'], 'lift-motor': [840, 0, H, 'Lift stepper'], 'carousel-motor': [840, 70, H, 'Carousel stepper'],
  'arm-servos': [620, 150, H, 'Arm servos x2'], 'release-pin': [620, 220, H, 'Release pin servo'], 'opt-display': [620, 290, H, 'Display (optional)'],
  'load-cell': [40, 400, H, 'Load cell + HX711'], 'nfc-reader': [330, 400, H, 'PN532 NFC reader'], 'limit-switches': [620, 400, H, 'Limit switches x2'],
  'cart-esp32': [620, 510, H, 'Cartridge ESP32'], 'cart-nfc-tag': [330, 510, H, 'Cartridge NFC tag'],
};
const CART_NODES = {
  'cart-pogo-pads': [40, 110, H, 'Pogo pads'], 'cart-charger': [280, 110, H, 'TP4056 charger'], 'cart-lipo': [280, 220, H, '1S LiPo 400 mAh'],
  'cart-esp32': [520, 110, H, 'ESP32-C3'], 'cart-servo': [790, 20, H, 'MG90S latch servo'], 'cart-leds': [790, 110, H, 'Red + green LEDs'], 'cart-switch': [790, 200, H, 'Seat switch'],
};

function edge(a, b) {
  const [ax, ay, ah] = a, [bx, by, bh] = b;
  const acy = ay + ah / 2, bcy = by + bh / 2;
  if (Math.abs(ax - bx) < 10) { // same column: vertical
    const [y1, y2] = ay < by ? [ay + ah, by] : [ay, by + bh];
    return `M${ax + W / 2} ${y1} V${y2}`;
  }
  const right = bx > ax, x1 = right ? ax + W : ax, x2 = right ? bx : bx + W;
  const y1 = Math.max(ay + 12, Math.min(ay + ah - 12, bcy)), mid = (x1 + x2) / 2;
  return `M${x1} ${y1} H${mid} V${bcy} H${x2}`;
}

function diagram(nodes, links, h, label) {
  const lines = links.filter((l) => nodes[l.from] && nodes[l.to]).map((l) => {
    const n = NETS[l.net];
    const dash = l.wireless || l.optional ? ' stroke-dasharray="6 5"' : '';
    return `<path d="${edge(nodes[l.from], nodes[l.to])}" fill="none" stroke="${n.color}" stroke-width="2.5"${dash} data-link="${l.id}"><title>${esc(l.what)}</title></path>`;
  }).join('');
  const boxes = Object.entries(nodes).map(([id, [x, y, hh, t]]) => {
    const m = mesh[id], opt = m?.optional || id === 'opt-display';
    return `<a href="#${m.scene}/${id}" class="node${opt ? ' opt' : ''}" aria-label="${esc(t)}: open in 3D">
      <rect x="${x}" y="${y}" width="${W}" height="${hh}" rx="10"/><text x="${x + W / 2}" y="${y + hh / 2 + 5}" text-anchor="middle">${esc(t)}</text></a>`;
  }).join('');
  return `<svg viewBox="0 0 1040 ${h}" role="img" aria-label="${label}" class="wiring-svg">${lines}${boxes}</svg>`;
}

function table(links) {
  return `<div class="table-wrap"><table><thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Signal</th><th scope="col">What it carries</th><th scope="col">Proposed pins</th></tr></thead><tbody>
    ${links.map((l) => `<tr data-row="${l.id}"><td><a class="link-btn" href="#${mesh[l.from].scene}/${l.from}">${esc(mesh[l.from].name)}</a></td>
      <td><a class="link-btn" href="#${mesh[l.to].scene}/${l.to}">${esc(mesh[l.to].name)}</a></td>
      <td><span class="net"><i style="background:${NETS[l.net].color}"></i>${NETS[l.net].label}</span></td>
      <td>${esc(l.what)}${l.optional ? ' <span class="pill">optional</span>' : ''}</td><td class="small">${esc(l.pins)}</td></tr>`).join('')}</tbody></table></div>`;
}

export function mount(root) {
  const used = new Set([...DOCK, ...CARTRIDGE].map((l) => l.net).filter((n) => n !== 'RF'));
  root.innerHTML = `
    <div class="view-head"><h1>Wiring</h1>
      <p class="lead">How the electronics connect, in the dock and inside every cartridge. The same list drives the coloured harness in the 3D models. Click any block or name to see that part in 3D.</p>
      <p class="notice"><b>Proposed pin map.</b> Pin numbers are a starting plan, not a tested build. Confirm every pin on the bench before soldering.</p></div>
    <h2 class="section-title">How a module gets charged</h2>
    <ol class="power-path">${POWER_PATH.map(([id, h, p]) => `<li><a href="#${mesh[id].scene}/${id}"><strong>${esc(h)}</strong><span>${esc(p)}</span><small>${esc(mesh[id].name)} in 3D</small></a></li>`).join('')}</ol>
    <div class="legend">${[...used].map((k) => `<span class="net"><i style="background:${NETS[k].color}"></i>${NETS[k].label}</span>`).join('')}<span class="net"><i class="dash"></i>Wireless or optional</span></div>
    <h2 class="section-title">Dock</h2>
    ${diagram(DOCK_NODES, DOCK, 580, 'Dock wiring diagram')}
    ${table(DOCK)}
    <h2 class="section-title">Smart cartridge</h2>
    ${diagram(CART_NODES, CARTRIDGE, 290, 'Cartridge wiring diagram')}
    ${table(CARTRIDGE)}
    <h2 class="section-title">Notes</h2>
    <ul class="notes">${NOTES.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`;
  // Hovering a table row highlights its wire in the diagram.
  root.addEventListener('mouseover', (e) => {
    const r = e.target.closest('[data-row]');
    root.querySelectorAll('[data-link]').forEach((p) => p.classList.toggle('hot', !!r && p.dataset.link === r.dataset.row));
  });
}
