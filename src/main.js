import { initTheme } from './theme.js';
import { startBackground } from './ui/background.js';
import { startPalette, startSpotlight } from './ui/palette.js';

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

// Sidebar groups (wide screens show the headings; phones show one scrolling row of tabs).
const GROUPS = [['Explore', ['overview', 'dock', 'drone', 'cartridge', 'swap']], ['Build', ['parts', 'print', 'wiring']], ['Try and judge', ['practice', 'why']]];
// One line under each tab on wide screens says what you will find there (hidden in the phone tab row).
const BLURBS = {
  overview: 'The claim and a 2-minute tour', dock: 'Pull the bench dock apart', drone: 'X10-class drone and the bracket',
  cartridge: 'Inside one smart cartridge', swap: 'Eight steps from landing to ready', parts: 'Every buy line and printed part',
  print: 'Filament, beds and print waves', wiring: 'Every connection, pin by pin', practice: 'Approve a drop, try a forged token',
  why: 'How it differs, and its limits',
};
tabs.innerHTML = GROUPS.map(([g, ids]) => `<p class="tab-group" aria-hidden="true">${g}</p>${ids.map((id) => `<a href="#${id}" data-v="${id}"><span>${VIEWS.find((v) => v[0] === id)[1]}</span><small class="tab-blurb">${BLURBS[id]}</small></a>`).join('')}`).join('')
  + '<span class="tab-ind" aria-hidden="true"></span>';
const ind = tabs.querySelector('.tab-ind');
/** Slide the accent marker to the active tab (sidebar only; hidden on phones). */
function moveIndicator() {
  const a = tabs.querySelector('[aria-current=page]');
  if (a) ind.style.transform = `translateY(${a.offsetTop}px)`, ind.style.height = `${a.offsetHeight}px`;
}
addEventListener('resize', moveIndicator);

function enhance(el) {
  const i = VIEWS.findIndex((v) => `view-${v[0]}` === el.id), next = VIEWS[i + 1];
  el.insertAdjacentHTML('beforeend', next
    ? `<p class="next-link"><a href="#${next[0]}">Next: ${next[1]}</a></p>`
    : '<p class="next-link"><a href="#overview">Back to the overview</a></p>');
}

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
    s.ready = load().then((mod) => { s.mod = mod; mod.mount(el, arg); enhance(el); return mod; });
    state.set(vid, s);
  }
  s.el.hidden = false;
  const changed = current !== null && current !== vid;
  current = vid;
  tabs.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', a.dataset.v === vid ? 'page' : 'false'));
  moveIndicator();
  if (matchMedia('(max-width: 1099px)').matches) tabs.querySelector('[aria-current=page]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  document.title = `${label} · Aegis Explorer`;
  if (changed) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  const mod = await s.ready;
  if (current === vid) mod.show?.(arg);
  else mod.hide?.(); // the user moved on while this tab was loading
}

addEventListener('hashchange', route);
initTheme(document.getElementById('theme'));
startBackground();
startSpotlight();
startPalette(VIEWS, document.getElementById('search'));
route();
