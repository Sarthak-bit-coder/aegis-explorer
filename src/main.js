import { initTheme } from './theme.js';
import { startPalette } from './ui/palette.js';
import { startBackground } from './ui/background.js';
import { icon } from './ui/icons.js';

// Order = tab order. Each view: mount(el, arg) once, then optional show(arg) / hide().
const VIEWS = [
  ['overview', 'Overview', () => import('./views/overview.js')],
  ['dock', 'Dock', () => import('./views/dock.js')],
  ['drone', 'Drone', () => import('./views/drone.js')],
  ['cartridge', 'Cartridge', () => import('./views/cartridge.js')],
  ['modules', 'Modules', () => import('./views/modules.js')],
  ['swap', 'Swap', () => import('./views/swap.js')],
  ['parts', 'Parts', () => import('./views/parts.js')],
  ['print', 'Print', () => import('./views/print.js')],
  ['wiring', 'Wiring', () => import('./views/wiring.js')],
  ['engineering', 'Engineering', () => import('./views/engineering.js')],
  ['app', 'Officer app', () => import('./views/app.js')],
  ['practice', 'Practice run', () => import('./views/practice.js')],
  ['safety', 'Safety', () => import('./views/safety.js')],
  ['why', 'Why Aegis', () => import('./views/why.js')],
  ['prior', 'What exists', () => import('./views/prior.js')],
  ['limits', 'Limits and roadmap', () => import('./views/limits.js')],
  ['open', 'Open source', () => import('./views/open.js')],
  ['canvas', 'Lean canvas', () => import('./views/canvas.js')],
  ['money', 'Money', () => import('./views/money.js')],
];

const main = document.getElementById('main');
const tabs = document.getElementById('tabs');
const state = new Map(); // id -> { el, mod }
let current = null;

// Sidebar groups (wide screens show the headings; phones show one scrolling row of tabs).
const GROUPS = [['Explore', ['overview', 'dock', 'drone', 'cartridge', 'modules', 'swap']], ['Build', ['parts', 'print', 'wiring', 'engineering']],
  ['Use', ['app', 'practice', 'safety']], ['The case', ['why', 'prior', 'limits', 'open', 'canvas', 'money']]];
// One line under each tab on wide screens says what you will find there (hidden in the phone tab row).
const BLURBS = {
  overview: 'What it is, in 2 minutes', dock: 'Pull the bench dock apart', drone: 'Two drones and their brackets',
  cartridge: 'Inside one smart cartridge', modules: 'Light and standard, and what fits', swap: 'Eight steps from landing to ready', parts: 'Every buy line and printed part',
  print: 'Filament, beds and print waves', wiring: 'Every connection, pin by pin',
  engineering: 'Weight, balance and drop tests', app: 'Suggest, check, approve', safety: 'What fails, and what stops it',
  prior: 'Next to BRINC and Motorola', money: 'Costs and a sample city', limits: 'Not proven yet, and next steps', open: 'Module Spec, version 1', canvas: 'The business on one page', practice: 'Approve a drop, try a forged token',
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
document.fonts?.ready.then(moveIndicator); // tab heights change once the web fonts load

/** Cards slide up once as they scroll into view; build numbers count up once. Off under reduced motion. */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target);
  e.target.classList.add('in');
  e.target.querySelectorAll('[data-count]').forEach(countUp);
}), { rootMargin: '0px 0px -8% 0px' });
function countUp(b) {
  const text = b.textContent, m = text.match(/\d[\d,]*/);
  if (!m) return;
  const end = +m[0].replace(/,/g, ''), t0 = performance.now();
  // Screen readers read the real value at once; only the hidden-from-them copy counts up.
  b.innerHTML = `<span aria-hidden="true"></span><span class="sr-only">${text}</span>`;
  const shown = b.firstChild;
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / 600);
    shown.textContent = text.replace(m[0], Math.round(end * (1 - (1 - k) ** 3)).toLocaleString('en-US'));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function reveal(el) {
  if (still()) return;
  el.querySelectorAll('.door li, .card, .why-item, .beds, .wiring-svg, .table-wrap, .chart-wrap, .flow li, .budget, .app-link, .split > .render').forEach((n, i) => {
    n.setAttribute('data-reveal', ''); n.style.setProperty('--i', i % 4); seen.observe(n);
  });
}

function enhance(el) {
  reveal(el);
  const i = VIEWS.findIndex((v) => `view-${v[0]}` === el.id), next = VIEWS[i + 1];
  el.insertAdjacentHTML('beforeend', next
    ? `<p class="next-link"><a href="#${next[0]}">Next: ${next[1]}</a></p>`
    : '<p class="next-link"><a href="#overview">Back to the overview</a></p>');
}

async function route() {
  let hash = location.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch { /* a mangled link (bad %-escape) still opens a tab */ }
  const [id, arg] = hash.split('/');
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

/** Sidebar collapse (wide screens only): the page takes the full width. The choice is remembered; the [ key toggles it. */
function initNav() {
  const KEY = 'aegis-nav', root = document.documentElement, header = document.querySelector('.top');
  const wide = matchMedia('(min-width: 1100px)'), buttons = [...document.querySelectorAll('[data-nav-toggle]')];
  buttons.forEach((b) => { b.innerHTML = icon('panel-left'); });
  const apply = (collapsed, focus = false) => {
    root.dataset.nav = collapsed ? 'collapsed' : 'open';
    buttons.forEach((b) => b.setAttribute('aria-expanded', String(!collapsed)));
    header.inert = collapsed && wide.matches; // a hidden sidebar must not take Tab focus
    try { localStorage.setItem(KEY, collapsed ? 'collapsed' : 'open'); } catch { /* private mode: still works this visit */ }
    if (focus) document.querySelector(collapsed ? '.nav-open' : '.nav-close').focus();
    setTimeout(moveIndicator, 320);
  };
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* ignore */ }
  apply(saved === 'collapsed');
  buttons.forEach((b) => b.addEventListener('click', () => apply(root.dataset.nav !== 'collapsed', true)));
  wide.addEventListener('change', () => apply(root.dataset.nav === 'collapsed'));
  addEventListener('keydown', (e) => {
    if (e.key !== '[' || e.ctrlKey || e.metaKey || e.altKey || !wide.matches) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return; // typing a bracket is not a shortcut
    apply(root.dataset.nav !== 'collapsed', true);
  });
}

addEventListener('hashchange', route);
initTheme(document.getElementById('theme'));
initNav();
startBackground();
startPalette(VIEWS, document.getElementById('search'));
route();
