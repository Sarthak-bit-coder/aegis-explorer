import prints from '../data/prints.json';
import data from '../data/parts.json';
import { gramsByMaterial, packBeds } from '../data/totals.js';
import { P } from '../params.js';

const meshScene = Object.fromEntries(data.meshes.map((m) => [m.id, m.scene]));
const fmt = (n) => n.toLocaleString('en-US');

export function mount(root) {
  const raw = gramsByMaterial(prints);
  const withWaste = gramsByMaterial(prints, P.wasteFactor);
  const waves = [...new Set(prints.map((p) => p.wave))].sort();
  const fit = (p) => p.longest <= P.bed.warnOver;

  root.innerHTML = `
    <h1>Print</h1>
    <p class="lead">Printed parts for the ${P.bed.name} (${P.bed.x} × ${P.bed.y} × ${P.bed.z} mm). Anything longer than ${P.bed.warnOver} mm is flagged.</p>
    <div class="stats">
      <div class="stat"><b>${fmt(raw.PLA)} g</b><span>PLA, parts as listed</span></div>
      <div class="stat"><b>${fmt(raw.PETG)} g</b><span>PETG, parts as listed</span></div>
      <div class="stat accent"><b>${fmt(withWaste.PLA)} g</b><span>PLA with waste (×${P.wasteFactor.PLA})</span></div>
      <div class="stat accent"><b>${fmt(withWaste.PETG)} g</b><span>PETG with waste (×${P.wasteFactor.PETG})</span></div>
    </div>
    <p class="small muted">Waste factors are a team estimate for supports, failed prints and test prints, not a measured value.</p>
    <div class="table-wrap"><table>
      <caption class="sr-only">Printed parts</caption>
      <thead><tr><th scope="col">Part</th><th scope="col">Goes in</th><th scope="col" class="num">Qty</th><th scope="col">Material</th>
        <th scope="col" class="num">g each</th><th scope="col" class="num">g total</th><th scope="col" class="num">Longest mm</th><th scope="col" class="num">Wave</th><th scope="col">Bed fit</th><th scope="col">3D</th></tr></thead>
      <tbody>${prints.map((p) => {
        const mesh = p.meshIds.find((m) => meshScene[m]);
        return `<tr><td>${p.name}</td><td>${p.goesIn}</td><td class="num">${p.qty}</td><td>${p.material}</td>
          <td class="num">${p.grams}</td><td class="num">${p.qty * p.grams}</td><td class="num">${p.longest}</td><td class="num">${p.wave}</td>
          <td>${fit(p) ? '<span class="pill ok">Fits</span>' : `<span class="pill bad">Over ${P.bed.warnOver} mm</span>`}</td>
          <td>${mesh ? `<a class="link-btn" href="#${meshScene[mesh]}/${mesh}">View</a>` : ''}</td></tr>`;
      }).join('')}</tbody>
      <tfoot><tr><td colspan="5">Total, parts as listed</td><td class="num">${fmt(raw.PLA + raw.PETG)}</td><td colspan="4"></td></tr></tfoot>
    </table></div>

    <h2 style="margin-top:32px">Bed layout by wave</h2>
    <p class="muted">Top-down view. Each part is drawn as a square of its longest side, a conservative guess until CAD gives real footprints. Colors: <span class="pill">PLA</span> gray, <span class="pill must">PETG</span> red.</p>
    ${waves.map((w) => {
      const items = prints.filter((p) => p.wave === w).flatMap((p) =>
        Array.from({ length: p.qty }, () => ({ size: p.longest, name: p.name, material: p.material })));
      const beds = packBeds(items, P.bed.x, P.bed.y);
      return `<h3 style="margin-top:20px">Wave ${w} · ${items.length} parts · ${beds.length} plate${beds.length > 1 ? 's' : ''}</h3>
        <div class="beds">${beds.map((b, i) => bedSvg(b, `Wave ${w}, plate ${i + 1}`)).join('')}</div>`;
    }).join('')}`;
}

function bedSvg(bed, label) {
  const rects = bed.map((it) => `<rect x="${it.x}" y="${it.y}" width="${it.size}" height="${it.size}" rx="4"
      fill="${it.material === 'PETG' ? 'var(--accent)' : 'var(--muted)'}" fill-opacity=".28" stroke="${it.material === 'PETG' ? 'var(--accent)' : 'var(--muted)'}" stroke-width="1.5"><title>${it.name} (${it.material}, ${it.size} mm)</title></rect>`).join('');
  return `<figure class="bed" style="margin:0"><svg viewBox="0 0 ${P.bed.x} ${P.bed.y}" role="img" aria-label="${label}: ${bed.length} parts">
      <rect x="0" y="0" width="${P.bed.x}" height="${P.bed.y}" fill="none" stroke="var(--line)" stroke-width="2"/>${rects}</svg>
    <figcaption>${label} · ${bed.length} parts</figcaption></figure>`;
}
