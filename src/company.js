// Behaviour for the company page and the Aegis product page: menu, entrances, counted numbers, the pinned tour and the drone match.
import { DRONES, FAMILIES, MODULE_VERSIONS, fits, marginG } from './data/fleet.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The explorer used to live at this address. Old links such as /#dock still open the right tab.
const TABS = ['overview', 'dock', 'drone', 'cartridge', 'modules', 'swap', 'parts', 'print', 'wiring', 'engineering', 'app', 'practice', 'safety', 'why', 'prior', 'open', 'canvas', 'money', 'limits'];
if (document.body.dataset.page === 'home' && TABS.includes(location.hash.slice(1).split('/')[0])) location.replace(`./explore.html${location.hash}`);

document.documentElement.classList.add('js');

// Menu: the product list opens on click, closes on Escape or a click elsewhere. Phones get one button for everything.
const bar = $('.bar'), burger = $('.burger'), menu = $('.menu > button');
const setMenu = (on) => menu.setAttribute('aria-expanded', on);
const setBar = (on) => { bar.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); };
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
burger.addEventListener('click', () => setBar(!bar.classList.contains('open')));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (bar.classList.contains('open')) { setBar(false); burger.focus(); }
  if (menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); }
});
addEventListener('click', (e) => { if (!e.target.closest('.menu')) setMenu(false); if (!e.target.closest('.bar') || e.target.closest('.links a')) setBar(false); });
$('.menu').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false); });

/** Count a number up once. The real value is already in the page, so nothing is lost if this never runs. */
function count(el) {
  const to = +el.dataset.count, t0 = performance.now();
  const tick = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1100)); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target); e.target.classList.add('in');
  if (!still) $$('[data-count]', e.target).forEach(count);
}), { rootMargin: '0px 0px -10% 0px' });
$$('[data-rise]').forEach((el) => seen.observe(el));

// Pinned tour: the step nearest the middle of the screen sets how far the picture is zoomed.
const steps = $$('.tour-steps li'), pic = $('.tour-pic img');
if (steps.length) {
  const pass = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    steps.forEach((s) => s.classList.toggle('on', s === e.target));
    pic.style.setProperty('--z', e.target.dataset.z); pic.style.setProperty('--y', e.target.dataset.y);
  }), { rootMargin: '-55% 0px -44% 0px' });
  steps[0].classList.add('on');
  steps.forEach((s) => pass.observe(s));
}

// Match: the fuller version goes if it fits, the light one if only that fits, and otherwise the drone is refused.
const match = $('[data-match]');
if (match) {
  const out = $('.match', match), picks = $('.pick', match), SCALE = 400;
  picks.innerHTML = FAMILIES.map((f) => `<button type="button" data-type="${f.type}">${f.name}</button>`).join('');
  out.innerHTML = DRONES.map(() => '<article><h3></h3><strong></strong><p></p><div class="gauge" aria-hidden="true"><i></i></div><p></p></article>').join('');
  const show = (type) => {
    $$('button', picks).forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === type));
    DRONES.forEach((d, i) => {
      const [L, S] = ['L', 'S'].map((v) => MODULE_VERSIONS.find((m) => m.type === type && m.version === v));
      const m = fits(d, S) ? S : L, ok = fits(d, m), el = out.children[i], [a, b] = $$('p', el);
      el.className = ok ? 'yes' : 'no';
      $('h3', el).textContent = d.name;
      $('strong', el).textContent = ok ? `${m.version === 'S' ? 'Standard' : 'Light'} module fits` : 'Refused';
      a.textContent = ok ? `${m.contents}.` : `Even the light module is ${-marginG(d, m)} g too heavy, so the dock keeps it.`;
      $('.gauge', el).style.setProperty('--limit', `${d.cartridgeMaxG / SCALE * 100}%`);
      $('.gauge i', el).style.width = `${m.massG / SCALE * 100}%`;
      b.textContent = `${m.massG} g loaded. This drone's limit is ${d.cartridgeMaxG} g.`;
    });
  };
  picks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.type); });
  show('NAL');
}
