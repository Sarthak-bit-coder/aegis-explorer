// Behaviour for the two homepages (company and Aegis): menu, entrances, counted numbers, and the 3D stage with its chapters.
import { startBar } from './ui/bar.js';
import { LINKS } from './data/links.js';
import { aegisMenu } from './data/pages.js';
import { LINEUP } from './data/lineup.js';
import { DRONES, FAMILIES, MODULE_VERSIONS, fits, marginG } from './data/fleet.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The explorer used to live at this address. Old links such as /#dock still open the right tab.
const TABS = ['overview', 'dock', 'drone', 'cartridge', 'modules', 'swap', 'parts', 'print', 'wiring', 'engineering', 'app', 'practice', 'safety', 'why', 'prior', 'open', 'canvas', 'money', 'limits'];
if (document.body.dataset.page === 'home' && TABS.includes(location.hash.slice(1).split('/')[0])) location.replace(`./explore.html${location.hash}`);

document.documentElement.classList.add('js');

startBar();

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

// Addresses that may change live in one settings file.
$$('[data-link]').forEach((a) => { a.href = LINKS[a.dataset.link]; });

// "Go deeper" on the Aegis homepage: the same four groups as the menu.
const ways = $('[data-ways]');
if (ways) ways.innerHTML = aegisMenu('./explore.html').map(([g, list]) => `<section><h3>${g}</h3><ul>${list.map(([href, label, blurb]) => `<li><a href="${href}"><strong>${label}</strong><span>${blurb}</span></a></li>`).join('')}</ul></section>`).join('');

// The 3D stage. The picture under it is the same view, so the page is complete before the model loads or if it never does.
const show = $('[data-show]');
if (show) {
  const host = $('.show-stage', show), chapters = $$('.ch', show), subject = show.dataset.show || 'dock', row = $('.lineup', show);
  let stage = null;
  const press = (b) => { $$('button', row).forEach((x) => x.setAttribute('aria-pressed', x === b)); row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); };
  const pick = subject === 'dock' ? pickDrone() : pickEmergency();
  row.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press(b); pick(b.dataset.id); } });
  $('.turns', show).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) stage?.turn(+b.dataset.turn); });

  /** Company page: five drones on the dock. */
  function pickDrone() {
    const about = $('[data-about]', show);
    row.innerHTML = LINEUP.map((d) => `<button type="button" data-id="${d.id}" aria-pressed="${d.id === 'x10'}">${d.name}</button>`).join('');
    const tell = (id) => {
      const d = LINEUP.find((x) => x.id === id);
      about.innerHTML = `<p class="verdict ${d.ok}">${d.verdict}</p><p>${d.note}</p><dl><div><dt>Drone weight</dt><dd>${d.massG >= 10000 ? `${(d.massG / 1000).toFixed(1)} kg` : `${d.massG.toLocaleString('en-US')} g`}</dd></div><div><dt>Room for a module</dt><dd>${d.roomG === null ? 'Plenty' : `${d.count ? '' : 'About '}${d.roomG} g`}</dd></div><div><dt>Size</dt><dd>${d.size}</dd></div></dl><a class="more-link" href="${d.src}" target="_blank" rel="noopener noreferrer">Where the numbers come from</a>`;
      stage?.setDrone(id).catch(() => {});
    };
    tell('x10'); return tell;
  }
  /** Aegis page: the fuller module goes if the drone can lift it, the light one if only that fits, and otherwise the drone is refused. */
  function pickEmergency() {
    const out = $('[data-fit]', show), SCALE = 400, COLOUR = { BLD: 0xd33325, NAL: 0x2f6fd6, COM: 0x2a9d5c, FLT: 0xf2a516 };
    row.innerHTML = FAMILIES.map((f, i) => `<button type="button" data-id="${f.type}" aria-pressed="${!i}">${f.name}</button>`).join('');
    const tell = (type) => {
      const [L, S] = ['L', 'S'].map((v) => MODULE_VERSIONS.find((m) => m.type === type && m.version === v));
      out.innerHTML = DRONES.map((d) => {
        const m = fits(d, S) ? S : L, ok = fits(d, m);
        return `<article class="${ok ? 'yes' : 'no'}"><h3>${d.name}</h3><strong>${ok ? `${m.version === 'S' ? 'Standard' : 'Light'} module fits` : 'Refused'}</strong><div class="gauge" aria-hidden="true" style="--limit:${d.cartridgeMaxG / SCALE * 100}%"><i style="width:${m.massG / SCALE * 100}%"></i></div><p>${ok ? `${m.massG} g loaded. This drone's limit is ${d.cartridgeMaxG} g.` : `Even the light module is ${-marginG(d, m)} g too heavy, so the dock keeps it.`}</p></article>`;
      }).join('');
      stage?.setModule(COLOUR[type], !fits(DRONES[0], S)); // the model shows the version the first drone would take
    };
    tell(FAMILIES[0].type); return tell;
  }

  /** Which chapter is in the middle of the screen, as a number with a fraction. */
  const where = () => {
    const mid = innerHeight / 2, c = chapters.map((x) => { const r = x.getBoundingClientRect(); return (r.top + r.bottom) / 2; });
    if (mid <= c[0]) return 0;
    for (let i = 0; i < c.length - 1; i++) if (mid < c[i + 1]) return i + (mid - c[i]) / (c[i + 1] - c[i]);
    return c.length - 1;
  };
  const follow = () => { const p = where(); host.style.setProperty('--dim', Math.max(0, p - 3.25) / .75 * .84); stage?.pose(still ? Math.round(p) : p); };
  addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow); follow();
  const start = async () => {
    const t = document.createElement('canvas').getContext('webgl2'); if (!t || navigator.connection?.saveData) return;
    t.getExtension('WEBGL_lose_context')?.loseContext();
    stage = await (await import('./show/stage.js')).createStage(host, { still, subject });
    follow(); pick($('[aria-pressed=true]', row).dataset.id); // a choice made while the model was loading
    show.classList.add('has-3d'); requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('live')));
  };
  const go = () => start().catch((e) => console.warn('The 3D model did not load, so the picture stays.', e));
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
}
