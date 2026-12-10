// Browser side of the exporter: a panel for one selected part (facts and an Export STL button), and the file download.
// The solid kernel (WebAssembly) loads on first use, so the rest of the site pays nothing for it.
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import poses from '../data/printpose.json';
import { PRINT } from './printParams.js';

let ready = null;
const load = () => (ready ||= import('./csg.js').then((c) => c.initCsg(wasmUrl)).then(() => import('./registry.js')));
export const printableIds = Object.keys(poses);
const printable = (id) => id in poses;
export const isPrintable = printable;
export async function exportInfo(id) { return (await load()).exportPart(id); }

let planned = null;
/** Plates for every wave, built on first use (loads the solid kernel). Returns {plan, bundle}. */
export async function platePlan() {
  if (!planned) planned = load().then(() => import('./bundle.js')).then((bundle) => ({ plan: bundle.buildPlan(), bundle }));
  return planned;
}

/** Blank bracket and insert, built on first use. */
export const templates = () => load().then(() => import('./templates.js'));

export function download(name, bytes, type = 'model/stl') {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([bytes], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const f1 = (n) => (+n).toFixed(1);
/** Panel element for a selected part. Printed parts get facts and Export STL; others say so. */
export function exportPanel(id) {
  const el = document.createElement('section');
  el.className = 'export-panel';
  el.setAttribute('aria-live', 'polite');
  if (!printable(id)) { el.innerHTML = '<p class="muted small"><b>Not a printed part</b> (or its printable model is not built yet).</p>'; return el; }
  el.innerHTML = '<p class="muted small">Preparing the printable model…</p>';
  exportInfo(id).then((e) => {
    const s = e.stats;
    el.innerHTML = `<h3 class="d-sub">Export for printing</h3>
      <dl class="facts">
        <div><dt>Volume</dt><dd>${f1(s.volume / 1000)} cm³</dd></div>
        <div><dt>Mass, solid / ${PRINT.infill * 100} % infill</dt><dd>${f1(e.mass.g100)} g / ${f1(e.mass.g30)} g (estimate)</dd></div>
        <div><dt>Size, print pose</dt><dd>${s.size.map(f1).join(' × ')} mm</dd></div>
        <div><dt>Bed (420 × 420 × 500)</dt><dd>${e.bedFit ? 'Fits' : 'Does not fit'}</dd></div>
        <div><dt>Material</dt><dd>${e.material}</dd></div>
      </dl>
      <p class="small">${e.note || ''}</p>
      <button type="button" data-export>Export STL</button>
      <p class="small notice">${PRINT.status.toUpperCase()}: never printed. Test geometry from code, not editable CAD. Dimensions of bought parts are unconfirmed.</p>`;
    el.querySelector('[data-export]').addEventListener('click', () => download(e.file, e.stl()));
  }).catch((err) => { el.innerHTML = `<p class="small notice">Could not build the printable model: ${String(err.message || err)}</p>`; });
  return el;
}
