import { initTheme } from './theme.js';
import { startPalette } from './ui/palette.js';
import { startBackground } from './ui/background.js';
import { startBar } from './ui/bar.js';
import { PAGES } from './data/pages.js';

// Each view: mount(el, arg) once, then optional show(arg) / hide(). Names and order come from data/pages.js.
const LOAD = {
  overview: () => import('./views/overview.js'),
  dock: () => import('./views/dock.js'),
  drone: () => import('./views/drone.js'),
  cartridge: () => import('./views/cartridge.js'),
  modules: () => import('./views/modules.js'),
  swap: () => import('./views/swap.js'),
  parts: () => import('./views/parts.js'),
  print: () => import('./views/print.js'),
  cad: () => import('./views/cad.js'),
  wiring: () => import('./views/wiring.js'),
  engineering: () => import('./views/engineering.js'),
  app: () => import('./views/app.js'),
  practice: () => import('./views/practice.js'),
  safety: () => import('./views/safety.js'),
  why: () => import('./views/why.js'),
  prior: () => import('./views/prior.js'),
  limits: () => import('./views/limits.js'),
  open: () => import('./views/open.js'),
  canvas: () => import('./views/canvas.js'),
  money: () => import('./views/money.js'),
};
const VIEWS = PAGES.flatMap(([, list]) => list.map(([id, label, blurb]) => [id, label, LOAD[id], blurb]));

const main = document.getElementById('main');
const state = new Map(); // id -> { el, mod }
let current = null;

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
  const [id, label, blurb] = next ? [`#${next[0]}`, next[1], next[3]] : ['./aegis.html', 'Aegis homepage', 'One module, taken apart as you scroll'];
  el.insertAdjacentHTML('beforeend', `<a class="next-link" href="${id}"><span>${next ? 'Next' : 'Back to the start'}</span><strong>${label}</strong><small>${blurb}</small></a>`);
}

/** Slides the old page away and the new one in. Browsers without view transitions, and reduced motion, switch at once. */
async function route() {
  let hash = location.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch { /* a mangled link (bad %-escape) still opens a page */ }
  const [id, arg] = hash.split('/'), view = VIEWS.find((v) => v[0] === id) || VIEWS[0];
  if (!current || current === view[0] || still() || document.hidden || !document.startViewTransition) return open(view, arg);
  // Wait briefly for the new page so it slides in finished, but never hold the visitor for a slow load.
  const t = document.startViewTransition(() => Promise.race([open(view, arg), new Promise((r) => setTimeout(r, 350))]));
  t.ready.catch(() => {}); t.finished.catch(() => {}); // a newer click skips this one
}

async function open([vid, label, load], arg) {
  if (current && current !== vid) {
    const prev = state.get(current);
    prev.el.hidden = true;
    prev.mod?.hide?.();
  }
  let s = state.get(vid);
  if (!s) {
    const el = document.createElement('section');
    document.getElementById('first-h1')?.remove(); // each page brings its own h1
    el.className = 'view';
    el.id = `view-${vid}`;
    el.setAttribute('aria-label', label);
    el.innerHTML = '<p class="muted view-loading">Loading…</p>';
    main.append(el);
    s = { el, mod: null };
    // A module that fails to download or start must say so, not sit on "Loading…" for ever.
    s.ready = load().then((mod) => { s.mod = mod; mod.mount(el, arg); enhance(el); return mod; })
      .catch((e) => { console.error(e); el.innerHTML = '<p role="alert">This page did not load. <a href="">Reload the site</a> to try again.</p>'; });
    state.set(vid, s);
  }
  s.el.hidden = false;
  const changed = current !== null && current !== vid;
  current = vid;
  document.querySelectorAll('.bar [data-v]').forEach((a) => a.setAttribute('aria-current', a.dataset.v === vid ? 'page' : 'false'));
  document.querySelectorAll('.bar .menu').forEach((m) => m.classList.toggle('here', !!m.querySelector('[aria-current=page]')));
  document.title = `${label} · Aegis Explorer`;
  if (changed) { scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); }
  const mod = await s.ready;
  if (current === vid) mod?.show?.(arg);
  else mod?.hide?.(); // the user moved on while this page was loading
}

addEventListener('hashchange', route);
initTheme(document.getElementById('theme'));
startBar('');
startBackground();
startPalette(VIEWS, document.getElementById('search'));
route();
