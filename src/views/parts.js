import { zipUrl } from '../models/downloads.js';
import { LINKS } from '../data/links.js';
import data from '../data/parts.json';
import prints from '../data/prints.json';
import { buyTotals, lineCost } from '../data/totals.js';
import { CAP, CONRAD_FEE } from '../data/money.js';
import { DRONES, MODULE_VERSIONS, WEIGHED, commonG, electronicsG } from '../data/fleet.js';

// A product page if the row has `url`; otherwise a search on the store it names (a search, not a checked product page).
const SEARCH = { Amazon: 'https://www.amazon.com/s?k=', 'Home Depot': 'https://www.homedepot.com/s/', Adafruit: 'https://www.adafruit.com/search?q=', DigiKey: 'https://www.digikey.com/en/products/result?keywords=' };
const linkFor = (r) => r.url || (SEARCH[r.store] ? SEARCH[r.store] + encodeURIComponent(r.name.replace(/\s*\(.*\)\s*$/, '')) : '');

const KEY = 'aegis-ordered';
const money = (n) => `$${n % 1 ? n.toFixed(2) : n.toFixed(0)}`;
const meshScene = Object.fromEntries(data.meshes.map((m) => [m.id, m.scene]));

// One row model for buy lines and printed parts.
const rows = [
  ...data.buy.map((b) => ({ ...b, kind: 'Buy', group: b.subsystem, cost: lineCost(b) })),
  ...prints.map((p) => ({
    id: p.id, name: p.name, kind: 'Print', group: `Printed · ${p.goesIn}`, store: 'Your printer', qty: p.qty,
    unitCost: null, cost: 0, tier: p.optional ? 'Optional' : 'Must-have', buyWhen: `Build step ${p.wave}`, notes: `${p.material}, ${p.grams} g each`, meshIds: p.meshIds,
  })),
];

const heavy = [...MODULE_VERSIONS].sort((a, b) => a.massG - b.massG), SLICER = 'Slicer weight of the printed parts';
const WEIGHTS = [
  ['module-shell', 'Printed module: box, lid, pouch frame and latch arm', commonG, SLICER],
  ['module-electronics', 'Electronics, screws and nuts in one module', electronicsG, 'Maker listings and estimates'],
  ['module-lightest', `Lightest module, loaded (${heavy[0].name})`, heavy[0].massG, 'Sum of the estimates'],
  ['module-heaviest', `Heaviest module, loaded (${heavy.at(-1).name})`, heavy.at(-1).massG, 'Sum of the estimates'],
  ...DRONES.map((d) => [`bracket-${d.id}`, `Drone mount with the ${d.name} saddle`, d.bracketG, 'Slicer weight plus estimated straps, pads and legs']),
];

const COLS = [
  ['ordered', 'Ordered?'], ['name', 'Item'], ['kind', 'Type'], ['group', 'Subsystem'], ['store', 'Store'],
  ['qty', 'Qty'], ['unitCost', 'Unit'], ['cost', 'Line'], ['tier', 'Tier'], ['buyWhen', 'Buy when'], ['view', '3D'],
];

let ordered = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
let sort = { key: 'group', dir: 1 };
let el;

export function mount(root) {
  el = root;
  const t = buyTotals(data.buy), over = t.must - CAP;
  const opts = (k) => [...new Set(rows.map((r) => r[k]))].sort().map((v) => `<option>${v}</option>`).join('');
  root.innerHTML = `
    <div class="view-head"><h1>Parts</h1>
    <p class="lead">Every buy line and every printed part. Prices are estimates. Tick what the team has ordered; ticks stay in this browser.</p>
      <p class="small"><a class="btn primary" href="${LINKS.orderList}" target="_blank" rel="noopener noreferrer">Open the order list</a> <a class="btn" href="#cad">See the real CAD</a> <a class="btn" href="${zipUrl}" download>Download the print and cutting files (.zip)</a> <span class="muted">${prints.length} STL files, two DXF files and the hole table. See <a href="#print">Print</a> for each one.</span></p></div>
    <p class="ledger"><span><b>${money(t.must)}</b> must-have, before tax and shipping</span><span><b>${money(t.later)}</b> cut or later</span><span><b>${money(t.optional)}</b> optional</span><span><b id="p-ordered">$0</b> ticked as ordered</span></p>
    <p class="notice-line"><b>Budget: ${money(CAP)} at most for parts.</b> ${over > 0 ? `The must-have list is ${money(over)} over that, before tax and shipping.` : `The must-have list is ${money(-over)} under that. Tax and shipping come on top and will likely take it over.`} It counts on borrowing some items, listed below. <b>Conrad fee, separate:</b> $499 for each team that reaches the Innovation Stage, with financial aid available.</p>
    <h2 class="section-title">Cut or moved to later</h2>
    <p>The must-have list is for one real flight demo: one dock with a motorised carousel and charging contacts, three identical modules and the drone mount. The drone itself is not in this budget. These lines stay in the design, but we do not buy them now.</p>
    <div class="table-wrap"><table><caption class="sr-only">Lines cut or moved to later</caption><thead><tr><th scope="col">Line</th><th scope="col" class="num">Saves</th><th scope="col">Why</th></tr></thead>
      <tbody>${data.buy.filter((b) => b.tier === 'Later').map((b) => `<tr><td>${b.name}</td><td class="num">${money(lineCost(b))}</td><td>${b.notes.match(/(?:Deferred|Cut)[^]*$/)[0]}</td></tr>`).join('')}</tbody></table></div>
    <h2 class="section-title" id="weights">Weights: measured or estimated</h2>
    <p>${Object.keys(WEIGHED).length ? `${Object.keys(WEIGHED).length} of ${WEIGHTS.length} weights have been on a scale.` : '<b>Nothing has been weighed yet.</b> Weigh every line before the first flight, and use the measured number if it differs.'} Our drone is not chosen here yet, so check its own limit first.</p>
    <div class="table-wrap"><table><caption class="sr-only">Weight status</caption><thead><tr><th scope="col">What flies</th><th scope="col" class="num">Expected</th><th scope="col">Where it comes from</th><th scope="col" class="num">Measured</th></tr></thead>
      <tbody>${WEIGHTS.map(([id, name, g, src]) => `<tr><td>${name}</td><td class="num">${Math.round(g)} g</td><td>${src}</td><td class="num">${id in WEIGHED ? `${WEIGHED[id]} g` : 'Not yet'}</td></tr>`).join('')}</tbody></table></div>
    <h2 class="section-title">Full list</h2>
    <div class="row" role="search" style="margin-bottom:12px">
      <input type="search" id="p-q" placeholder="Search parts" aria-label="Search parts">
      <select id="p-kind" aria-label="Filter by type"><option value="">Buy and print</option>${opts('kind')}</select>
      <select id="p-group" aria-label="Filter by subsystem"><option value="">All subsystems</option>${opts('group')}</select>
      <select id="p-tier" aria-label="Filter by tier"><option value="">All tiers</option>${opts('tier')}</select>
      <select id="p-when" aria-label="Filter by buy when"><option value="">Any time</option>${opts('buyWhen')}</select>
      <button type="button" id="p-csv">Export CSV</button>
    </div>
    <div class="table-wrap"><table class="parts-table">
      <caption class="sr-only">Parts list</caption>
      <thead><tr>${COLS.map(([k, l]) => `<th scope="col" data-k="${k}" ${['ordered', 'view'].includes(k) ? '' : 'aria-sort="none"'}>${['ordered', 'view'].includes(k) ? l : `<button type="button">${l}</button>`}</th>`).join('')}</tr></thead>
      <tbody id="p-body"></tbody>
      <tfoot><tr><td colspan="7">Shown lines</td><td class="num" id="p-shown"></td><td colspan="3"></td></tr></tfoot>
    </table></div>
    <p class="small muted" style="margin-top:8px">Printed parts add no cost: their filament is in the PLA and PETG lines.</p>`;

  root.querySelectorAll('#p-q, select').forEach((i) => i.addEventListener('input', render));
  root.querySelector('thead').addEventListener('click', (e) => {
    const th = e.target.closest('th[aria-sort]');
    if (!th) return;
    sort = { key: th.dataset.k, dir: sort.key === th.dataset.k ? -sort.dir : 1 };
    render();
  });
  const body = root.querySelector('#p-body');
  body.addEventListener('change', (e) => {
    if (!e.target.matches('input[type=checkbox]')) return;
    e.target.checked ? ordered.add(e.target.value) : ordered.delete(e.target.value);
    localStorage.setItem(KEY, JSON.stringify([...ordered]));
    renderOrdered();
  });
  body.addEventListener('click', (e) => {
    if (e.target.closest('input, label')) return;
    const tr = e.target.closest('tr[data-mesh]');
    if (tr) location.hash = `${meshScene[tr.dataset.mesh]}/${tr.dataset.mesh}`;
  });
  root.querySelector('#p-csv').addEventListener('click', () => exportCsv(filtered()));
  render();
}

function filtered() {
  const v = (id) => el.querySelector(id).value;
  const q = v('#p-q').trim().toLowerCase();
  const out = rows.filter((r) =>
    (!q || `${r.name} ${r.group} ${r.store} ${r.notes}`.toLowerCase().includes(q)) &&
    (!v('#p-kind') || r.kind === v('#p-kind')) && (!v('#p-group') || r.group === v('#p-group')) &&
    (!v('#p-tier') || r.tier === v('#p-tier')) && (!v('#p-when') || r.buyWhen === v('#p-when')));
  const k = sort.key;
  const val = (r) => (k === 'ordered' ? ordered.has(r.id) : r[k] ?? -1);
  return out.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
}

function render() {
  const list = filtered();
  el.querySelectorAll('th[aria-sort]').forEach((th) =>
    th.setAttribute('aria-sort', th.dataset.k === sort.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'));
  el.querySelector('#p-body').innerHTML = list.map((r) => {
    const mesh = r.meshIds.find((m) => meshScene[m]);
    return `<tr ${mesh ? `class="linked" data-mesh="${mesh}"` : ''}>
      <td><input type="checkbox" value="${r.id}" ${ordered.has(r.id) ? 'checked' : ''} aria-label="Ordered: ${r.name}"></td>
      <td>${r.name}${r.notes ? `<div class="small muted">${r.notes}</div>` : ''}</td>
      <td>${r.kind}</td><td>${r.group}</td><td>${linkFor(r) ? `<a href="${linkFor(r)}" target="_blank" rel="noopener noreferrer" title="${r.url ? 'Product page' : 'Search on ' + r.store + ' (not a checked product page)'}">${r.store}${r.url ? '' : ' search'}</a>` : r.store}</td>
      <td class="num">${r.qty}</td>
      <td class="num">${r.unitCost == null ? '–' : money(r.unitCost)}</td>
      <td class="num">${r.kind === 'Print' ? 'filament' : money(r.cost)}</td>
      <td><span class="pill ${r.tier === 'Must-have' ? 'must' : ''}">${r.tier}</span></td>
      <td>${r.buyWhen}</td>
      <td>${mesh ? `<a class="link-btn" href="#${meshScene[mesh]}/${mesh}">View</a>` : ''}</td></tr>`;
  }).join('');
  el.querySelector('#p-shown').textContent = money(list.reduce((s, r) => s + r.cost, 0));
  renderOrdered();
}

function renderOrdered() {
  el.querySelector('#p-ordered').textContent = money(rows.filter((r) => ordered.has(r.id)).reduce((s, r) => s + r.cost, 0));
}

function exportCsv(list) {
  const head = ['Item', 'Type', 'Subsystem', 'Store', 'Link', 'Qty', 'Unit $', 'Line $', 'Tier', 'Buy when', 'Notes', 'Ordered'];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = list.map((r) => [r.name, r.kind, r.group, r.store, linkFor(r), r.qty, r.unitCost ?? '', r.cost, r.tier, r.buyWhen, r.notes, ordered.has(r.id) ? 'yes' : 'no'].map(cell).join(','));
  const url = URL.createObjectURL(new Blob([[head.map(cell).join(','), ...lines].join('\r\n')], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'aegis-parts.csv' }).click();
  URL.revokeObjectURL(url);
}
