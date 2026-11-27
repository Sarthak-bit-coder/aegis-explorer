import { initTheme } from './theme.js';
import * as parts from './views/parts.js';
import * as print from './views/print.js';

const placeholder = (title, text) => ({
  mount(el) { el.innerHTML = `<h1>${title}</h1><p class="lead">${text}</p>`; },
});

// Order = tab order. Each view: mount(el, arg) once, then optional show(arg) / hide().
const VIEWS = [
  ['overview', 'Overview', placeholder('Aegis', 'Overview comes in step 7.')],
  ['dock', 'Dock', placeholder('Dock', '3D dock comes in step 4.')],
  ['cartridge', 'Cartridge', placeholder('Smart cartridge', '3D cartridge comes in step 3.')],
  ['swap', 'Swap', placeholder('Swap', 'Swap animation comes in step 5.')],
  ['parts', 'Parts', parts],
  ['print', 'Print', print],
  ['practice', 'Practice run', placeholder('Practice run', 'Comes in step 6.')],
  ['why', 'Why Aegis', placeholder('Why Aegis', 'Comes in step 7.')],
];

const main = document.getElementById('main');
const tabs = document.getElementById('tabs');
const state = new Map(); // id -> { el, mod }
let current = null;

tabs.innerHTML = VIEWS.map(([id, label]) => `<a href="#${id}" data-v="${id}">${label}</a>`).join('');

function route() {
  const [id, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
  const entry = VIEWS.find((v) => v[0] === id) || VIEWS[0];
  const [vid, label, mod] = entry;
  if (current && current !== vid) {
    const prev = state.get(current);
    prev.el.hidden = true;
    prev.mod.hide?.();
  }
  let s = state.get(vid);
  if (!s) {
    const el = document.createElement('section');
    el.className = 'view';
    el.id = `view-${vid}`;
    el.setAttribute('aria-label', label);
    main.append(el);
    s = { el, mod };
    state.set(vid, s);
    mod.mount(el, arg);
  }
  s.el.hidden = false;
  s.mod.show?.(arg);
  const changed = current !== null && current !== vid;
  current = vid;
  tabs.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', a.dataset.v === vid ? 'page' : 'false'));
  document.title = `${label} · Aegis Explorer`;
  if (changed) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

addEventListener('hashchange', route);
initTheme(document.getElementById('theme'));
route();
