// "Build a module" page: checks a definition against the registry's real rules and shows which drones could carry it.
import { checkModuleDef } from './registry.js';
import { DRONES } from './catalog.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shared = Object.values(import.meta.glob('../../modules/*.json', { eager: true, import: 'default' }));

function check() {
  let def;
  try { def = JSON.parse($('def').value); } catch { $('out').innerHTML = '<p><span class="pill bad">No</span>That is not valid JSON.</p>'; return; }
  const r = checkModuleDef(def);
  $('out').innerHTML = r.ok
    ? `<p><span class="pill ok">Passes</span>It would weigh about ${r.grams} g loaded.</p><ul class="checks">${DRONES.map((d) => `<li><span class="pill ${r.grams < d.limitG ? 'ok' : 'bad'}">${r.grams < d.limitG ? 'Fits' : 'Too heavy'}</span>${esc(d.name)}, room for ${d.limitG} g</li>`).join('')}</ul>`
    : `<ul class="checks">${r.errors.map((e) => `<li><span class="pill bad">Fix</span>${esc(e)}</li>`).join('')}</ul>`;
}
$('def').value = JSON.stringify(shared[0] ?? {}, null, 2);
$('shared').innerHTML = shared.map((d) => `<li><b>${esc(d.name)}</b> (${esc(d.type)}), payload ${esc(d.payloadG)} g</li>`).join('') || '<li>None yet.</li>';
$('check').addEventListener('click', check);
$('def').addEventListener('input', check);
check();
