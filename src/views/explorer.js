// Shared 3D explorer used by the Dock and Cartridge tabs: stage, toolbar, part list and detail panel.
import data from '../data/parts.json';
import prints from '../data/prints.json';
import { P } from '../params.js';
import { createViewer, hasWebGL, PRESET_NAMES } from '../engine/stage.js';
import { createInteraction } from '../engine/interact.js';
import { icon } from '../ui/icons.js';
import { createOverlays } from '../engine/overlays.js';
import { buildPart } from '../models/loader.js';
import { stlFor, renderFor } from '../models/downloads.js';
import * as THREE from 'three';

const money = (n) => `$${n % 1 ? n.toFixed(2) : n.toFixed(0)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function sources(id) {
  const buy = data.buy.filter((b) => b.meshIds.includes(id));
  const pr = prints.filter((p) => p.meshIds.includes(id));
  return { buy, pr };
}

export function detailHtml(m) {
  const { buy, pr } = sources(m.id);
  const stlUrl = stlFor(m.id), img = renderFor(m.id);
  const rows = [
    ...buy.map((b) => `<li><span><b>Buy</b> · ${esc(b.name)}<br><span class="muted small">${esc(b.store)} · ${b.qty} × ${money(b.unitCost)} · ${b.tier} · ${b.buyWhen}</span></span><b class="num">${money(b.qty * b.unitCost)}</b></li>`),
    ...pr.map((p) => `<li><span><b>Print</b> · ${esc(p.name)}<br><span class="muted small">${p.material} · ${p.qty} × ${p.grams} g · longest ${p.longest} mm · wave ${p.wave}</span></span><b class="num">filament</b></li>`),
  ];
  return `<h2 class="d-name">${esc(m.name)}</h2>
    ${img ? `<img class="d-render" src="${img}" alt="Blender render of ${esc(m.name)}" loading="lazy" width="512" height="384">` : ''}
    <p>${esc(m.does)}</p>
    <dl class="facts">
      <div><dt>Goes in</dt><dd>${esc(m.goesIn)}</dd></div>
      <div><dt>Mounts to</dt><dd>${esc(m.mountsTo)}</dd></div>
      <div><dt>Subsystem</dt><dd>${esc(m.group[0].toUpperCase() + m.group.slice(1))}</dd></div>
    </dl>
    ${stlUrl ? `<p class="d-dl"><a class="btn" href="${stlUrl}" download>Download STL</a> <span class="muted small">millimetres, in the part's own coordinates</span></p>` : ''}
    ${m.sourceNote ? `<p class="small notice">${esc(m.sourceNote)}</p>` : ''}${rows.length ? `<ul class="src">${rows.join('')}</ul>` : m.sourceNote ? '' : '<p class="muted small">Covered by shared hardware (screws, inserts, filament).</p>'}`;
}

/**
 * opts: { scene, title, lead, viewer: {size, target, floorY}, groups: [[id,label]], extra: [{label, on(bool)}],
 *         dims: [[a,b,text,tick]], labelIds: Set|null, intro }
 */
export function createExplorer(root, opts) {
  const meshes = data.meshes.filter((m) => m.scene === opts.scene);
  const groups = opts.groups.filter(([g]) => meshes.some((m) => m.group === g));
  root.innerHTML = `
    <div class="view-head"><h1>${opts.title}</h1><p class="lead">${opts.lead}</p></div>
    <div class="explorer">
      <div class="stage-col">
        <div class="stage" data-stage>
          <div class="presets" role="group" aria-label="Camera">${PRESET_NAMES.map((n) => `<button type="button" data-preset="${n}">${n}</button>`).join('')}</div>
          <p class="hint">Drag to turn · drag a part to pull it out · click to select</p>
          <div class="nogl" hidden><p><b>3D needs WebGL, which this browser has turned off.</b><br>The part list, the <a href="#parts">Parts</a> and <a href="#print">Print</a> tables still work.</p></div>
        </div>
        <div class="toolbar">
          <label class="slider">Explode <input type="range" min="0" max="100" value="0" data-explode aria-label="Explode amount"><output data-explode-out>0%</output></label>
          <button type="button" data-reset>Reset all</button>
          ${opts.build ? '<button type="button" aria-pressed="false" data-build-toggle>Build it</button>' : ''}
          ${(opts.extra || []).map((x, i) => `<button type="button" aria-pressed="false" data-x="${i}">${x.label}</button>`).join('')}
          <button type="button" class="view-btn" aria-expanded="false" aria-controls="${opts.scene}-viewbar" data-viewbtn>View options</button>
        </div>
        <div class="toolbar subbar" id="${opts.scene}-viewbar" data-viewbar hidden>
          <button type="button" aria-pressed="false" data-t="xray">X-ray</button>
          <button type="button" aria-pressed="false" data-t="edges">Edges</button>
          <button type="button" aria-pressed="false" data-t="labels">Labels</button>
          <button type="button" aria-pressed="false" data-t="dims">Measure</button>
          <button type="button" aria-pressed="false" data-section-toggle>Section</button>
        </div>
        <div class="toolbar subbar" data-section hidden>
          <label class="small">Cut along <select data-axis aria-label="Section axis"><option value="z">front to back</option><option value="x">left to right</option><option value="y">top to bottom</option></select></label>
          <label class="slider">Position <input type="range" min="0" max="100" value="50" data-cut aria-label="Section position"></label>
        </div>
        <div class="toolbar subbar" data-buildbar hidden>
          <button type="button" data-bprev aria-label="Previous build step">${icon('chevron-left')}</button>
          <button type="button" data-bnext class="primary" aria-label="Next build step">Next part${icon('chevron-right')}</button>
          <span class="small" data-bcap aria-live="polite"></span>
        </div>
        <div data-panel></div>
        <details class="groups-d"><summary>Show or hide part groups</summary>
        <div class="toolbar groups" role="group" aria-label="Show or hide groups">
          ${groups.filter(([g]) => !(opts.noChip || []).includes(g)).map(([g, l]) => `<button type="button" class="chip" aria-pressed="${(opts.hiddenGroups || []).includes(g) ? 'false' : 'true'}" data-g="${g}">${l}</button>`).join('')}
        </div></details>
      </div>
      <aside class="side" data-side>
        <button type="button" class="sheet-handle" data-sheet aria-expanded="true">Parts</button>
        <div class="detail card" aria-live="polite" data-detail><p class="muted">${opts.intro || 'Select a part in the model or the list.'}</p></div>
        <div class="row list-tools">
          <input type="search" placeholder="Search ${meshes.length} parts" aria-label="Search parts" data-q>
          <select aria-label="Filter by subsystem" data-f><option value="">All subsystems</option>${groups.map(([g, l]) => `<option value="${g}">${l}</option>`).join('')}</select>
        </div>
        <ul class="plist" data-list aria-label="Parts">${meshes.map((m) => `<li><button type="button" data-id="${m.id}" aria-pressed="false"><span>${esc(m.name)}</span><span class="muted small">${groups.find(([g]) => g === m.group)?.[1] || m.group}</span></button></li>`).join('')}</ul>
      </aside>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const list = $('[data-list]'), detail = $('[data-detail]');
  const api = { ready: null, viewer: null, ia: null, select: () => {} };

  function showDetail(id) {
    const m = meshes.find((x) => x.id === id);
    opts.onSelect?.(id);
    if (m && matchMedia('(max-width: 960px)').matches) setSheet(true);
    detail.innerHTML = m ? detailHtml(m) : `<p class="muted">${opts.intro || 'Select a part in the model or the list.'}</p>`;
    list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    const btn = (id && list.querySelector(`[data-id="${CSS.escape(id)}"]`));
    if (btn) { // keep the row visible without scrolling the page
      const top = btn.offsetTop - list.offsetTop, bottom = top + btn.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    }
  }
  let pending = null; // a part picked from the list before the 3D model finished loading
  api.select = (id) => { if (api.ia) api.ia.select(id); else { pending = id; showDetail(id); } };

  // List: click, arrows, filter
  list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) api.select(b.dataset.id); });
  list.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const btns = [...list.querySelectorAll('li:not([hidden]) button')];
    const i = btns.indexOf(document.activeElement);
    const next = btns[Math.max(0, Math.min(btns.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    next?.focus();
    if (next) api.select(next.dataset.id);
  });
  const filter = () => {
    const q = $('[data-q]').value.trim().toLowerCase(), f = $('[data-f]').value;
    list.querySelectorAll('li').forEach((li) => {
      const m = meshes.find((x) => x.id === li.firstElementChild.dataset.id);
      li.hidden = !((!q || `${m.name} ${m.does}`.toLowerCase().includes(q)) && (!f || m.group === f));
    });
  };
  $('[data-q]').addEventListener('input', filter);
  $('[data-f]').addEventListener('input', filter);
  $('[data-viewbtn]').addEventListener('click', (e) => {
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    e.currentTarget.setAttribute('aria-expanded', String(open));
    $('[data-viewbar]').hidden = !open;
  });
  $('[data-sheet]').addEventListener('click', (e) => {
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    e.currentTarget.setAttribute('aria-expanded', String(open));
    $('[data-side]').classList.toggle('collapsed', !open);
  });

  // Phones: the sheet starts collapsed so the model is visible; selecting a part opens it.
  const sheetBtn = $('[data-sheet]'), side = $('[data-side]');
  const setSheet = (open) => { sheetBtn.setAttribute('aria-expanded', String(open)); side.classList.toggle('collapsed', !open); };
  if (matchMedia('(max-width: 960px)').matches) setSheet(false);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || root.hidden) return;
    if (api.ia?.selected) { api.select(null); api.viewer.preset('3D'); } else if (!api.ia && pending) api.select(null);
  });

  if (!hasWebGL()) {
    $('.nogl').hidden = false;
    root.querySelectorAll('.toolbar button, .toolbar input, .presets button').forEach((b) => (b.disabled = true));
    api.ready = Promise.resolve(api);
    return api;
  }

  const stage = $('[data-stage]');
  const v = createViewer(stage, { ...opts.viewer, label: `${opts.title} 3D model. Use the part list to explore it with a keyboard.` });
  api.viewer = v;
  api.ready = (async () => {
    const defs = await Promise.all(meshes.map(async (m) => ({
      ...m, object: await buildPart(m.id, P), label: !opts.labelIds || opts.labelIds.has(m.id),
    })));
    const ia = createInteraction(v, defs, { onSelect: showDetail, draggable: opts.draggable !== false });
    api.ia = ia;
    if (pending) ia.select(pending);
    v.loaded();
    const ov = createOverlays(v, ia);
    for (const d of opts.dims || []) ov.addDim(...d);
    const ex = $('[data-explode]'), out = $('[data-explode-out]');
    ex.addEventListener('input', () => { ia.setExplode(ex.value / 100); out.textContent = `${ex.value}%`; });
    ex.addEventListener('change', () => { if (!ia.selected) v.fit(1 + 0.8 * (ex.value / 100)); });
    const hideDefaults = () => (opts.hiddenGroups || []).forEach((g) => ia.setGroupVisible(g, false));
    hideDefaults();
    $('[data-reset]').addEventListener('click', () => {
      ia.resetAll(); ex.value = 0; out.textContent = '0%';
      root.querySelectorAll('[data-g]').forEach((b) => b.setAttribute('aria-pressed', String(!(opts.hiddenGroups || []).includes(b.dataset.g))));
      hideDefaults();
      if (building) toggleBuild(false);
      if (cutOn) toggleCut(false);
      opts.onReset?.(ia);
      v.preset('3D');
    });

    // Section cut
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
    const box = new THREE.Box3();
    let cutOn = false;
    const placeCut = () => {
      box.setFromObject(v.content);
      const ax = $('[data-axis]').value, t = $('[data-cut]').value / 100;
      const lo = box.min[ax], hi = box.max[ax], at = lo + (hi - lo) * t;
      plane.normal.set(ax === 'x' ? -1 : 0, ax === 'y' ? -1 : 0, ax === 'z' ? -1 : 0);
      plane.constant = at;
    };
    const toggleCut = (on) => {
      cutOn = on;
      $('[data-section-toggle]').setAttribute('aria-pressed', String(on));
      $('[data-section]').hidden = !on;
      if (on) placeCut();
      ia.setClip(on ? plane : null);
    };
    $('[data-section-toggle]').addEventListener('click', () => toggleCut(!cutOn));
    $('[data-cut]').addEventListener('input', placeCut);
    $('[data-axis]').addEventListener('input', placeCut);

    // Build mode: parts arrive one at a time in assembly order
    let building = false, step = 0;
    const order = (opts.build || []).filter((id) => ia.parts.has(id));
    const showStep = () => {
      ia.setBuild(order, step);
      const m = meshes.find((x) => x.id === order[step]);
      $('[data-bcap]').innerHTML = `<b>Step ${step + 1} of ${order.length}:</b> ${esc(m.name)}, mounts to ${esc(m.mountsTo)}`;
      $('[data-bprev]').disabled = step === 0;
      $('[data-bnext]').disabled = step === order.length - 1;
    };
    const toggleBuild = (on) => {
      building = on;
      const b = $('[data-build-toggle]');
      if (b) b.setAttribute('aria-pressed', String(on));
      $('[data-buildbar]').hidden = !on;
      if (on) { ex.value = 0; out.textContent = '0%'; ia.setExplode(0); step = 0; showStep(); }
      else { ia.setBuild(null); hideDefaults(); opts.onReset?.(ia); root.querySelectorAll('[data-g]').forEach((g) => { if (g.getAttribute('aria-pressed') === 'false') ia.setGroupVisible(g.dataset.g, false); }); }
    };
    $('[data-build-toggle]')?.addEventListener('click', () => toggleBuild(!building));
    $('[data-bnext]').addEventListener('click', () => { step = Math.min(order.length - 1, step + 1); showStep(); });
    $('[data-bprev]').addEventListener('click', () => { step = Math.max(0, step - 1); showStep(); });
    opts.ready?.(ia, $('[data-panel]'), v);
    const toggles = { xray: ia.setXray, edges: ia.setEdges, labels: ov.setLabels, dims: ov.setDims };
    root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      toggles[b.dataset.t](on);
    }));
    root.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      opts.extra[b.dataset.x].on(on, ia);
    }));
    root.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      ia.setGroupVisible(b.dataset.g, on);
    }));
    root.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => v.preset(b.dataset.preset)));
    const edgeColor = () => ia.setEdgeColor(getComputedStyle(document.documentElement).colorScheme.includes('dark') ? 0xffffff : 0x000000);
    addEventListener('themechange', edgeColor);
    edgeColor();
    return api;
  })();
  return api;
}
