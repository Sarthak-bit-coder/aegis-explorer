// "Build a module" page: checks a definition against the registry's real rules and shows which drones could carry it.
import { checkAll, checkShared, shareUrl } from './community.js';
import { DRONES } from './catalog.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shared = Object.entries(import.meta.glob(['../../modules/*.json', '!../../modules/index.json'], { eager: true, import: 'default' })).map(([path, def]) => ({ file: path.split('/').pop(), def }));
const { index } = checkAll(shared);

function check() {
  let def;
  try { def = JSON.parse($('def').value); } catch { $('out').innerHTML = '<p><span class="pill bad">No</span>That is not valid JSON.</p>'; return; }
  const r = checkShared(def);
  $('out').innerHTML = r.ok
    ? `<p><span class="pill ok">Passes</span>It would weigh about ${r.grams} g loaded.</p><ul class="checks">${DRONES.map((d) => `<li><span class="pill ${r.grams < d.limitG ? 'ok' : 'bad'}">${r.grams < d.limitG ? 'Fits' : 'Too heavy'}</span>${esc(d.name)}, room for ${d.limitG} g</li>`).join('')}</ul><p><a href="${esc(shareUrl(def))}" target="_blank" rel="noopener noreferrer">Share on GitHub</a> <span class="muted small">Needs a GitHub account. What you share is public and free for anyone to build.</span></p>`
    : `<ul class="checks">${r.errors.map((e) => `<li><span class="pill bad">Fix</span>${esc(e)}</li>`).join('')}</ul>`;
}
$('def').value = JSON.stringify(shared[0]?.def ?? {}, null, 2);
$('shared').innerHTML = index.map((m) => `<li><button type="button" data-file="${esc(m.file)}">Open</button> <b>${esc(m.name)}</b> (${esc(m.type)}) by ${esc(m.author)}, ${m.grams} g, fits ${m.drones.map((id) => esc(DRONES.find((d) => d.id === id).name)).join(' and ')}</li>`).join('') || '<li>None yet.</li>';
$('shared').addEventListener('click', (e) => {
  const s = shared.find((x) => x.file === e.target.dataset?.file);
  if (s) { $('def').value = JSON.stringify(s.def, null, 2); check(); $('def').focus(); }
});
$('check').addEventListener('click', check);
$('def').addEventListener('input', check);
check();
