import prints from '../data/prints.json';
import data from '../data/parts.json';
import { gramsByMaterial, packBeds } from '../data/totals.js';
import { P } from '../params.js';
import { exportPanel, printableIds, platePlan, templates, download } from '../print/ui.js';

const meshScene = Object.fromEntries(data.meshes.map((m) => [m.id, m.scene]));
const fmt = (n) => n.toLocaleString('en-US');

export function mount(root) {
  const raw = gramsByMaterial(prints);
  const withWaste = gramsByMaterial(prints, P.wasteFactor);
  const waves = [...new Set(prints.map((p) => p.wave))].sort();
  const fit = (p) => p.longest <= P.bed.warnOver;

  root.innerHTML = `
    <div class="view-head"><h1>Print</h1>
    <p class="lead">Printed parts for the ${P.bed.name} (${P.bed.x} × ${P.bed.y} × ${P.bed.z} mm). Anything longer than ${P.bed.warnOver} mm is flagged.</p></div>
    <p class="ledger"><span><b>${fmt(raw.PLA)} g</b> PLA as listed</span><span><b>${fmt(raw.PETG)} g</b> PETG as listed</span><span><b>${fmt(withWaste.PLA)} g</b> PLA with waste (×${P.wasteFactor.PLA})</span><span><b>${fmt(withWaste.PETG)} g</b> PETG with waste (×${P.wasteFactor.PETG})</span></p>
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

    <h2 class="section-title">Export for printing</h2>
    <p class="muted">Test geometry made from code, in millimetres, flat in print pose. <b>Untested</b>: nothing here has been printed. These are not editable parametric CAD; the real CAD is built later from the numbers in params.js.</p>
    <div data-exports></div>

    <h2 class="section-title" id="templates">Blank templates</h2>
    <p class="muted">Starting points for a new drone or a new module. Both keep the shared rail or pouch frame, so the result still fits an Aegis dock. <b>Untested</b>, like every part here.</p>
    <div class="two tpl"><form class="card" data-tpl="bracket"><h3>Bracket for your drone</h3><p class="small muted">Measure the flat part of the drone's belly. The straps go around the body at the distance you set.</p>
        <label>Plate width, mm <input name="width" type="number" min="84" max="160" value="${P.bracket.width}" required></label>
        <label>Plate length, mm <input name="length" type="number" min="110" max="220" value="${P.bracket.length}" required></label>
        <label>Straps from the middle, mm <input name="strapZ" type="number" min="30" max="95" value="45" required></label>
        <button class="primary">Download bracket STL</button><p class="small" role="status"></p></form>
      <form class="card" data-tpl="insert"><h3>Insert for your module</h3><p class="small muted">An open box that drops into the pouch frame. Add your own pockets or clips to it.</p>
        <label>Pouch frame <select name="version"><option value="L">Light, ${P.cartridge.cradleLightH} mm</option><option value="S">Standard, ${P.cartridge.cradle[2]} mm</option></select></label>
        <label>Wall, mm <input name="wall" type="number" min="0.8" max="3" step="0.1" value="1.2" required></label>
        <button class="primary">Download insert STL</button><p class="small" role="status"></p></form></div>

    <h2 class="section-title">Plates and zip</h2>
    <p class="muted">Real footprints of the printable parts, packed on the ${P.bed.x} × ${P.bed.y} mm bed (10 mm from the edge, 6 mm between parts), plus a Wave 0 calibration plate to print first. <b>Untested.</b> Parts without a printable model yet are listed, not packed.</p>
    <p><button type="button" data-plates>Build plates</button> <button type="button" data-zip disabled>Download all (zip)</button></p>
    <div data-plan aria-live="polite"></div>

    <h2 class="section-title">Bed layout by wave</h2>
    <p class="muted">Top-down view. Each part is drawn as a square of its longest side, a conservative guess until CAD gives real footprints. Colors: <span class="swatch" style="background:var(--muted)"></span>PLA gray, <span class="swatch" style="background:var(--ink)"></span>PETG navy.</p>
    ${waves.map((w) => {
      const items = prints.filter((p) => p.wave === w).flatMap((p) =>
        Array.from({ length: p.qty }, () => ({ size: p.longest, name: p.name, material: p.material })));
      const beds = packBeds(items, P.bed.x, P.bed.y);
      return `<h3 style="margin-top:20px">Wave ${w} · ${items.length} part${items.length === 1 ? '' : 's'} · ${beds.length} plate${beds.length > 1 ? 's' : ''}</h3>
        <div class="beds">${beds.map((b, i) => bedSvg(b, `Wave ${w}, plate ${i + 1}`)).join('')}</div>`;
    }).join('')}`;
  wirePlates(root);
  wireTemplates(root);
  const ex = root.querySelector('[data-exports]');
  for (const id of printableIds) {
    const name = data.meshes.find((m) => m.id === id)?.name || id;
    const box = document.createElement('div'); box.className = 'card'; box.innerHTML = `<h3 class="d-name">${name}</h3>`;
    box.append(exportPanel(id)); ex.append(box);
  }
}

function wireTemplates(root) {
  root.querySelectorAll('[data-tpl]').forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const say = form.querySelector('[role=status]'), btn = form.querySelector('button'); btn.disabled = true; say.textContent = 'Building the part…';
    try {
      const t = await templates(), o = Object.fromEntries(new FormData(form)), r = form.dataset.tpl === 'bracket' ? t.bracketTemplate(o) : t.insertTemplate(o);
      download(r.file, r.stl());
      say.textContent = `${r.file}: ${r.stats.size.map((x) => x.toFixed(0)).join(' × ')} mm, about ${r.grams} g before slicing${r.inside ? `, ${r.inside.join(' × ')} mm inside` : `, straps ${r.strapZ} mm from the middle`}.`;
    } catch (err) { say.textContent = `Could not build the part: ${err.message || err}`; }
    btn.disabled = false;
  }));
}

function bedSvg(bed, label) {
  const rects = bed.map((it) => `<rect x="${it.x}" y="${it.y}" width="${it.size}" height="${it.size}" rx="4"
      fill="${it.material === 'PETG' ? 'var(--ink)' : 'var(--muted)'}" fill-opacity=".28" stroke="${it.material === 'PETG' ? 'var(--ink)' : 'var(--muted)'}" stroke-width="1.5"><title>${it.name} (${it.material}, ${it.size} mm)</title></rect>`).join('');
  return `<figure class="bed" style="margin:0"><svg viewBox="0 0 ${P.bed.x} ${P.bed.y}" role="img" aria-label="${label}: ${bed.length} parts">
      <rect x="0" y="0" width="${P.bed.x}" height="${P.bed.y}" fill="none" stroke="var(--line)" stroke-width="2"/>${rects}</svg>
    <figcaption>${label} · ${bed.length} part${bed.length === 1 ? '' : 's'}</figcaption></figure>`;
}

function wirePlates(root) {
  const out = root.querySelector('[data-plan]'), build = root.querySelector('[data-plates]'), zipBtn = root.querySelector('[data-zip]');
  build.addEventListener('click', async () => {
    build.disabled = true; out.innerHTML = '<p class="muted small">Building every part and packing the plates…</p>';
    try {
      const { plan, bundle } = await platePlan();
      const bad = plan.plates.reduce((n, p) => n + p.problems.length, 0);
      const fig = (pl) => `<figure class="bed" style="margin:0"><svg viewBox="0 0 ${plan.bed.x} ${plan.bed.y}" role="img" aria-label="${pl.file}: ${pl.items.length} parts">
        <rect x="0" y="0" width="${plan.bed.x}" height="${plan.bed.y}" fill="none" stroke="var(--line)" stroke-width="2"/>
        ${pl.items.map((it) => `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.d}" rx="3" fill="${it.material === 'PETG' ? 'var(--ink)' : 'var(--muted)'}" fill-opacity=".28" stroke="${it.material === 'PETG' ? 'var(--ink)' : 'var(--muted)'}" stroke-width="1.5"><title>${it.name} (${it.material}, ${it.w.toFixed(0)} × ${it.d.toFixed(0)} mm)</title></rect>`).join('')}</svg>
        <figcaption class="small"><b>${pl.wave === 0 ? 'Wave 0 calibration' : 'Wave ' + pl.wave} ${pl.material}, plate ${pl.index}</b> · ${pl.items.length} parts · <button type="button" class="link-btn" data-plate="${pl.file}">Download STL</button></figcaption></figure>`;
      out.innerHTML = `<p class="small">${plan.plates.length} plates. Overlap and margin check: <span class="pill ${bad ? 'bad' : 'ok'}">${bad ? bad + ' problems' : 'passed'}</span>${plan.tooBig.length ? ` <span class="pill bad">${plan.tooBig.length} too big for the bed</span>` : ''}</p>
        <div class="beds">${plan.plates.map(fig).join('')}</div>
        ${plan.missing.length ? `<p class="small muted">No printable model yet, so not on a plate: ${[...new Set(plan.missing.map((m) => m.name))].join('; ')}.</p>` : ''}`;
      out.querySelectorAll('[data-plate]').forEach((b) => b.addEventListener('click', () => {
        const pl = plan.plates.find((p) => p.file === b.dataset.plate);
        download(pl.file.replace('plates/', 'aegis_'), bundle.plateStl(plan, pl));
      }));
      zipBtn.disabled = false;
      zipBtn.onclick = () => download('aegis_print_files.zip', bundle.buildZip(plan), 'application/zip');
    } catch (err) { out.innerHTML = `<p class="small notice">Could not build the plates: ${String(err.message || err)}</p>`; }
    build.disabled = false;
  });
}
