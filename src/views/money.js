import { head, section, table, ext } from '../ui/page.js';
import { ASSUME, benchTotal, dockParts, moduleParts, model } from '../data/money.js';

const usd = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const FIELDS = [['docks', 'Docks', 1, 20], ['modules', 'Modules for each dock', 1, 20], ['dockPrice', 'Dock price ($)', 0, 100000], ['modulePrice', 'Module price, empty ($)', 0, 5000],
  ['plan', 'Yearly plan for each dock ($)', 0, 50000], ['fills', 'Refills for each module a year', 0, 50], ['fillCost', 'Cost of one refill ($)', 0, 1000]];

export function mount(root) {
  root.innerHTML = `${head('Money', 'What Aegis costs to build, what a city might pay, and how the team could keep going. Parts costs come from our list. The prices are guesses until agencies answer.')}
    ${section('What it costs us to make', table(['Item', 'Parts', 'With assembly time'], [
    ['One dock', usd(dockParts()), `${usd(model().dockCost)} (${ASSUME.dockHours} hours at $${ASSUME.wage})`],
    ['One module, empty', usd(moduleParts()), `${usd(model().moduleCost)} (${ASSUME.moduleHours} hour at $${ASSUME.wage})`],
    ['The flight demo set: one dock with a carousel turned by hand, two modules, the second without electronics', usd(benchTotal()), 'Our own time'],
  ], 'Build cost') + '<p class="small muted">Parts are hobby prices for a bench design, before tax and shipping. A product a city could buy needs weatherproofing, safety testing, insurance and certification. Those would cost far more than the parts, and we have not priced them.</p>')}
    ${section('A sample city', `<p>Change any number. Nothing is saved or sent.</p><form class="money-in" data-in>${FIELDS.map(([k, t, lo, hi]) => `<label>${t}<input type="number" inputmode="numeric" name="${k}" min="${lo}" max="${hi}" value="${ASSUME[k]}"></label>`).join('')}</form><div data-out aria-live="polite"></div>`)}
    <div class="two">
      ${section('Is that a lot?', `<div class="prose"><p>It goes on top of a drone program the city already has. Foley, Alabama pays just over $200,000 a year for ${ext('https://www.fox10tv.com/2026/10/21/foley-approves-drones-police-fire-first-response/', 'two drones and their service contract')}. Victorville, California pays about $277,000 a year for ${ext('https://dronexl.co/2026/04/27/brinc-drones-victorville-832k/', 'its BRINC program')}. One reseller lists a DJI Dock 3 with a Matrice 4TD at ${ext('https://globaldronehq.com/collections/drone-docks/products/dji-dock-3', '$26,412')}.</p><p>Those prices buy finished, supported products. Aegis is a bench design, so this is a sense of scale and not a like-for-like comparison.</p></div>`)}
      ${section('Why a yearly plan', '<div class="prose"><p>Medicine expires and batteries wear out. A refill plan keeps modules ready and pays for checking them. The passport already knows every expiry date, so the dock can say what to send before it runs out.</p><p>The Module Spec stays free. Anyone may make modules without paying us.</p></div>')}
    </div>
    ${section('What we still need to ask', '<ul class="plain"><li>Would an agency buy a dock, or rather pay by the year?</li><li>Who refills medical kits today, and what does that cost?</li><li>How often would a module really be used or expire?</li><li>What insurance and testing would the city need to see first?</li></ul>')}`;
  const form = root.querySelector('[data-in]'), out = root.querySelector('[data-out]');
  const draw = () => {
    const a = { ...ASSUME };
    for (const [k, , lo, hi] of FIELDS) { const v = form.elements[k].valueAsNumber; a[k] = Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo)); }
    const m = model(a);
    out.innerHTML = table(['Line', 'First year', 'Each year after'], [
      [`${a.docks} docks and ${m.n} empty modules`, usd(m.kit), usd(0)], ['First fill of every module', usd(m.stock), usd(0)],
      ['Yearly plan: checks, repairs, software', usd(m.plan), usd(m.plan)], [`Refills at cost plus ${ASSUME.fillMarkup * 100}%`, usd(m.refills), usd(m.refills)],
      ['<b>The city pays</b>', `<b>${usd(m.first)}</b>`, `<b>${usd(m.yearly)}</b>`],
    ], 'Sample city budget') + `<p>Over three years the city pays <b>${usd(m.threeYears)}</b>. In the first year <b>${usd(m.left)}</b> is left after parts, assembly and refill stock. That has to cover testing, insurance, certification and everyone's pay.</p>`;
  };
  form.addEventListener('input', draw); form.addEventListener('submit', (e) => e.preventDefault()); draw();
}
