import { initTheme } from './theme.js';

// Order = tab order. Each view: mount(el, arg) once, then optional show(arg) / hide().
const VIEWS = [
  ['overview', 'Overview', () => import('./views/overview.js')],
  ['dock', 'Dock', () => import('./views/dock.js')],
  ['drone', 'Drone', () => import('./views/drone.js')],
  ['cartridge', 'Cartridge', () => import('./views/cartridge.js')],
  ['swap', 'Swap', () => import('./views/swap.js')],
  ['parts', 'Parts', () => import('./views/parts.js')],
  ['print', 'Print', () => import('./views/print.js')],
  ['wiring', 'Wiring', () => import('./views/wiring.js')],
  ['practice', 'Practice run', () => import('./views/practice.js')],
  ['why', 'Why Aegis', () => import('./views/why.js')],
];

const main = document.getElementById('main');
const tabs = document.getElementById('tabs');
const state = new Map(); // id -> { el, mod }
let current = null;

tabs.innerHTML = VIEWS.map(([id, label]) => `<a href="#${id}" data-v="${id}">${label}</a>`).join('');

async function route() {
  const [id, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
  const [vid, label, load] = VIEWS.find((v) => v[0] === id) || VIEWS[0];
  if (current && current !== vid) {
    const prev = state.get(current);
    prev.el.hidden = true;
    prev.mod?.hide?.();
  }
  let s = state.get(vid);
  if (!s) {
    const el = document.createElement('section');
    el.className = 'view';
    el.id = `view-${vid}`;
    el.setAttribute('aria-label', label);
    el.innerHTML = '<p class="muted view-loading">Loading…</p>';
    main.append(el);
    s = { el, mod: null };
    s.ready = load().then((mod) => { s.mod = mod; mod.mount(el, arg); return mod; });
    state.set(vid, s);
  }
  s.el.hidden = false;
  const changed = current !== null && current !== vid;
  current = vid;
  tabs.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', a.dataset.v === vid ? 'page' : 'false'));
  document.title = `${label} · Aegis Explorer`;
  if (changed) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  const mod = await s.ready;
  if (current === vid) mod.show?.(arg);
  else mod.hide?.(); // the user moved on while this tab was loading
}

addEventListener('hashchange', route);
initTheme(document.getElementById('theme'));
route();
