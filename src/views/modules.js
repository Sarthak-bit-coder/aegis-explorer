import { DRONES, FAMILIES, MODULE_VERSIONS, VERSIONS, fits, marginG, fitTable } from '../data/fleet.js';
import { MODULES } from '../parts/_cartridge.js';
import { head, section, table, picture } from '../ui/page.js';

const color = (type) => `#${(MODULES.find((m) => m[0].startsWith(type))?.[2] ?? 0x566072).toString(16).padStart(6, '0')}`;
const version = (type, v) => MODULE_VERSIONS.find((m) => m.type === type && m.version === v);
/** The fullest version this drone can carry: standard first, then light. */
const bestFor = (d, type) => ['S', 'L'].map((v) => version(type, v)).find((m) => fits(d, m));

function card(d, type) {
  const m = bestFor(d, type), light = version(type, 'L'), other = DRONES.find((x) => x !== d);
  const facts = `<p class="small muted">${d.speedMs} m/s with obstacle sensing on, ${d.hoverMin} min hover with nothing attached. Maker's figures.</p>`;
  if (!m) {
    return `<article class="way none"><h3>${d.name}</h3><p class="way-pick">Cannot take this call</p>
      <p>The light version weighs ${light.massG} g. This drone has room for ${d.cartridgeMaxG} g, so it is ${-marginG(d, light)} g over. The dock refuses the pair${bestFor(other, type) ? ` and the ${other.name} goes instead` : ''}.</p>${facts}</article>`;
  }
  return `<article class="way"><h3>${d.name}</h3><p class="way-pick">${VERSIONS[m.version].name} version, ${m.massG} g</p>
    <p>${m.contents}. ${marginG(d, m)} g to spare under its ${d.cartridgeMaxG} g limit${m.version === 'L' ? `. The standard version is ${-marginG(d, version(type, 'S'))} g too heavy here` : ''}.</p>${facts}</article>`;
}

/** Horizontal bars on one gram scale, with each drone's limit as a line. The table below carries the same numbers. */
function chart() {
  const W = 760, x0 = 190, x1 = 720, top = 34, rh = 34, x = (g) => x0 + (g / 400) * (x1 - x0), H = top + rh * MODULE_VERSIONS.length + 30;
  const bars = MODULE_VERSIONS.map((m, i) => {
    const y = top + i * rh + 7;
    return `<g class="bar"><title>${m.name}: ${m.massG} g</title><rect x="${x0}" y="${y - 7}" width="${x1 - x0}" height="${rh}" fill="transparent"/>
      <text x="${x0 - 12}" y="${y + 14}" text-anchor="end">${m.name}</text>
      <path class="mark" style="--i:${i}" d="M${x0} ${y}H${x(m.massG) - 4}q4 0 4 4v12q0 4-4 4H${x0}z"/><text x="${x0 + 10}" y="${y + 14}" class="in">${m.massG} g</text></g>`;
  }).join('');
  const lines = DRONES.map((d) => `<line class="lim" x1="${x(d.cartridgeMaxG)}" x2="${x(d.cartridgeMaxG)}" y1="${top - 6}" y2="${H - 26}"/><text class="lim-t" x="${x(d.cartridgeMaxG)}" y="${top - 14}" text-anchor="middle">${d.name.replace('DJI ', '')}: ${d.cartridgeMaxG} g</text>`).join('');
  const ticks = [0, 100, 200, 300, 400].map((g) => `<text class="tick" x="${x(g)}" y="${H - 8}" text-anchor="middle">${g}</text>`).join('');
  return `<div class="chart-wrap"><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Loaded mass of each module version in grams against the limit of each drone. The same numbers are in the table below.">${bars}${lines}${ticks}</svg></div>`;
}

export function mount(root) {
  const m4 = DRONES[1];
  root.innerHTML = `${head('Eight modules, two weights, one shell', 'Each of the four jobs comes in a light and a standard version. Both use the same housing, rail, catch, latch and electronics. Only the pouch depth and the contents change, so a lighter drone can still help.')}
    <div class="split">${picture('versions', 'Two Aegis cartridges side by side: the light one has a shallow pouch frame, the standard one a deeper frame with a pouch', 1800, 1100)}
      <div><h2>One call, two ways</h2><p>Pick the job. The page works out which version each drone can carry.</p>
        <div class="row" role="group" aria-label="Job">${FAMILIES.map((f) => `<button type="button" class="pick" data-type="${f.type}" aria-pressed="false"><span class="swatch" style="background:${color(f.type)}"></span>${f.name}</button>`).join('')}</div></div></div>
    <div class="ways" data-ways aria-live="polite"></div>
    ${section('Every version against every drone', chart() + table(['Version', 'Contents', 'Loaded', ...DRONES.map((d) => d.name)],
    fitTable().map((m) => [m.name, m.contents, `${m.massG} g`, ...DRONES.map((d) => { const f = m.fits[d.id]; return f.ok ? `<span class="yes">Fits, ${f.marginG} g spare</span>` : `<span class="no">No, ${-f.marginG} g over</span>`; })]), 'Module versions and the drones that can carry them')
      + '<p class="small muted">Printed parts are slicer weights. Electronics and most contents are estimates. Nothing has been weighed. Medical items on the bench are dummies or trainers.</p>')}
    ${section('What this table tells us', `<div class="prose"><p>The Matrice 4TD can carry only the light overdose module today. Light bleed control misses by ${-marginG(m4, version('BLD', 'L'))} g and light communications by ${-marginG(m4, version('COM', 'L'))} g. A lighter battery or a thinner housing might close that gap. Both need a real print on a real scale first.</p>
      <p>The standard flotation module fits neither drone. It stays on the bench, where it shows the dock refusing a load that is too heavy.</p></div>`)}`;
  const out = root.querySelector('[data-ways]');
  const pick = (type) => {
    out.innerHTML = DRONES.map((d) => card(d, type)).join('');
    root.querySelectorAll('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === type)));
  };
  root.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.type)));
  pick('BLD');
}
