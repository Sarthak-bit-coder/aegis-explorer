// The top bar. The company page lists the company's links; the Aegis homepage and the explorer list the Aegis pages.
// A mouse opens a menu by pointing, a tap or the keyboard by pressing. Escape or leaving closes it.
import { COMPANY_MENU, aegisMenu } from '../data/pages.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const CHEV = '<svg viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1 1.5 5 5 5-5"/></svg>';

const out = (href) => (href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '');

/** `base` is what goes before "#page": empty inside the explorer, its address on the Aegis homepage. */
export function startBar(base = './explore.html') {
  const bar = $('.bar'), burger = $('.burger', bar), slot = $('[data-pages]', bar);
  slot.outerHTML = (slot.dataset.pages === 'company' ? COMPANY_MENU : aegisMenu(base)).map(([g, to], i) => (typeof to === 'string' ? `<a href="${to}">${g}</a>`
    : `<div class="menu"><button type="button" aria-expanded="false" aria-controls="drop-${i}">${g} ${CHEV}</button><div class="drop" id="drop-${i}">${to.map(([href, label, blurb, id]) => `<a href="${href}"${out(href)}${id ? ` data-v="${id}"` : ''}>${label}<small>${blurb}</small></a>`).join('')}</div></div>`)).join('');
  const menus = $$('.menu', bar), btn = (m) => $('button', m), isOpen = (m) => btn(m).getAttribute('aria-expanded') === 'true';
  const open = (m) => menus.forEach((x) => btn(x).setAttribute('aria-expanded', x === m));
  const setBar = (on) => { bar.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); if (!on) open(null); };
  for (const m of menus) {
    let t = 0; const small = () => bar.classList.contains('open');
    m.addEventListener('pointerenter', (e) => { clearTimeout(t); if (e.pointerType === 'mouse' && !small()) open(m); });
    m.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !small()) t = setTimeout(() => isOpen(m) && open(null), 140); });
    // Pointing already opened it, so a mouse click must not shut it again.
    btn(m).addEventListener('click', (e) => { if (e.pointerType === 'mouse' && !small()) open(m); else open(isOpen(m) ? null : m); });
    m.addEventListener('focusout', (e) => { if (!small() && e.relatedTarget && !m.contains(e.relatedTarget)) open(null); });
  }
  burger.addEventListener('click', () => setBar(!bar.classList.contains('open')));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const m = menus.find(isOpen);
    if (m) { open(null); btn(m).focus(); } else if (bar.classList.contains('open')) { setBar(false); burger.focus(); }
  });
  addEventListener('click', (e) => { if (e.target.closest('.links a')) { e.target.closest('a').blur(); setBar(false); } else if (!e.target.closest('.bar')) setBar(false); });
}
