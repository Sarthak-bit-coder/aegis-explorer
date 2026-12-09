// Fleet readiness page: draws the grid, alerts, drone recommender, agency rules and the approval log.
// All decisions come from fleet.js and audit.js; this file only draws and wires.
import { MODULES, TYPES } from '../../src/practice/logic.js';
import { DRONES, DEFAULT_POLICY, checkPolicy, scorecard, matchFleet, alerts } from './fleet.js';
import { verifyAudit, toCsv, browserStore } from './audit.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PILL = { go: ['ok', 'GO'], warn: ['warn', 'WARN'], blocked: ['bad', 'BLOCKED'] };
const pill = (v) => `<span class="pill ${PILL[v][0]}">${PILL[v][1]}</span>`;

// "Today" is the real date. ?today=2026-12-08 sets another day for a demo or a test.
const asked = new URLSearchParams(location.search).get('today');
const today = /^\d{4}-\d{2}-\d{2}$/.test(asked ?? '') ? asked : new Date().toISOString().slice(0, 10);

const loadPolicy = () => {
  try { const p = JSON.parse(localStorage.getItem('aegis.policy.v1') ?? 'null'); if (p && checkPolicy(p).ok) return p; } catch { /* fall through */ }
  return { ...DEFAULT_POLICY };
};
let policy = loadPolicy();

function drawGrid() {
  const rows = scorecard(MODULES, DRONES, policy, today), drones = DRONES.filter((d) => !d.cadOnly);
  $('today').textContent = `as of ${today}`;
  $('grid').innerHTML = `<caption class="muted small">Module passports against each drone's cartridge limit</caption>
    <thead><tr><th scope="col">Module</th><th scope="col">Expiry</th><th scope="col">Charge</th>${drones.map((d) => `<th scope="col">${esc(d.name)}<br><span class="muted small">limit ${d.limitG} g, ${esc(d.src)}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.module.id)}<br><span class="muted small">${esc(TYPES[r.module.type] ?? r.module.type)}, ${r.module.grams} g</span></th>
      <td>${esc(r.module.expires)}<br><span class="muted small">${r.days >= 0 ? `${r.days} days left` : `expired ${-r.days} days ago`}</span></td>
      <td>${r.module.charge} %<br><span class="muted small">${r.rechargeMin ? `full in ${r.rechargeMin} min` : 'full'}</span></td>
      ${r.cells.map((c) => `<td>${pill(c.verdict)}${c.checks.filter((k) => !k.ok).map((k) => `<br><span class="small">${esc(k.code)}: ${esc(k.detail)}</span>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody>`;
}

function drawAlerts() {
  const a = alerts(MODULES, policy, today);
  $('alerts').innerHTML = a.length
    ? a.map((x) => `<li><span class="pill ${x.level === 'bad' ? 'bad' : 'warn'}">${x.level === 'bad' ? 'ACT' : 'WATCH'}</span>${esc(x.text)}</li>`).join('')
    : '<li><span class="pill ok">OK</span>Nothing needs attention.</li>';
}

function recommend() {
  const at = { lat: parseFloat($('pair-lat').value), lon: parseFloat($('pair-lon').value) };
  const place = Number.isFinite(at.lat) && Number.isFinite(at.lon) && Math.abs(at.lat) <= 90 && Math.abs(at.lon) <= 180 ? at : null;
  const m = matchFleet({ type: $('pair-type').value, at: place }, MODULES, DRONES, policy, today);
  const name = (id) => DRONES.find((d) => d.id === id)?.name ?? id;
  const line = (p) => `${pill(p.verdict)}<b>${esc(name(p.drone))}</b> with <b>${esc(p.module)}</b>${place ? `, drone ${p.km.toFixed(1)} km away` : ''}, ${p.days} days to expiry${p.reasons.length ? `. Warning: ${esc(p.reasons.join(', '))}` : ''}`;
  $('pair-out').innerHTML = (m.best ? `<p>${line(m.best)}</p>` : '<p><span class="pill bad">NONE</span>No drone and module of this type can launch right now.</p>')
    + (m.alternatives.length ? `<p class="muted small">Other options</p><ul class="checks">${m.alternatives.map((p) => `<li>${line(p)}</li>`).join('')}</ul>` : '')
    + (m.refused.length ? `<p class="muted small">Refused</p><ul class="checks">${m.refused.map((r) => `<li>${pill('blocked')}${esc(name(r.drone))} with ${esc(r.module)}: ${esc(r.reasons.join(', '))}</li>`).join('')}</ul>` : '');
}

function drawPolicy() {
  $('pol-expiry').value = policy.expiry; $('pol-charge').value = policy.charge;
  $('pol-min').value = policy.minCharge; $('pol-warn').value = policy.warnCharge;
}

function savePolicy() {
  const p = { expiry: $('pol-expiry').value, charge: $('pol-charge').value, minCharge: Number($('pol-min').value), warnCharge: Number($('pol-warn').value) };
  const v = checkPolicy(p);
  if (!v.ok) { $('pol-out').innerHTML = `<ul class="checks">${v.errors.map((e) => `<li><span class="pill bad">No</span>${esc(e)}</li>`).join('')}</ul>`; return; }
  policy = p; localStorage.setItem('aegis.policy.v1', JSON.stringify(p));
  $('pol-out').innerHTML = '<p><span class="pill ok">Saved</span>The grid and the recommender use these rules now.</p>';
  drawGrid(); drawAlerts(); recommend();
}

function drawAudit() {
  const rows = browserStore().get();
  $('audit').innerHTML = `<caption class="muted small">Newest first. Kept in this browser only.</caption>
    <thead><tr><th scope="col">Time</th><th scope="col">Officer</th><th scope="col">Incident</th><th scope="col">Module</th><th scope="col">Drone</th><th scope="col">Result</th><th scope="col">Reasons</th></tr></thead>
    <tbody>${rows.length ? rows.slice().reverse().map((e) => `<tr><td>${esc(e.at.replace('T', ' ').slice(0, 19))}</td><td>${esc(e.sub)}</td><td>${esc(e.incident)}</td><td>${esc(e.module)}</td><td>${esc(e.drone)}</td>
      <td><span class="pill ${e.result === 'approved' ? 'ok' : 'bad'}">${esc(e.result.toUpperCase())}</span></td><td>${esc([...e.reasons, ...e.warns.map((w) => `${w} (warned)`)].join(', '))}</td></tr>`).join('')
      : '<tr><td colspan="7" class="muted">No approvals yet. Approve or reject a launch on the other page and it shows up here.</td></tr>'}</tbody>`;
}

async function verify() {
  const r = await verifyAudit(browserStore().get());
  $('audit-out').innerHTML = r.ok ? '<p><span class="pill ok">Unchanged</span>Every entry links to the one before it.</p>'
    : `<p><span class="pill bad">Changed</span>Entry ${r.brokenAt + 1} does not match its link. The log was edited or an entry was removed.</p>`;
}

function download() {
  const url = URL.createObjectURL(new Blob([toCsv(browserStore().get())], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'aegis-approval-log.csv' }).click();
  URL.revokeObjectURL(url);
}

if (!globalThis.crypto?.subtle) {
  $('app').innerHTML = '<p class="card">This page checks the log with the browser\'s Web Crypto API, which needs HTTPS or localhost.</p>';
} else {
  $('pair-type').innerHTML = Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${esc(v)} (${k})</option>`).join('');
  $('officer').value = sessionStorage.getItem('aegis.officer') ?? '';
  $('officer').addEventListener('input', () => sessionStorage.setItem('aegis.officer', $('officer').value));
  $('pair-go').addEventListener('click', recommend);
  $('pol-save').addEventListener('click', savePolicy);
  $('audit-verify').addEventListener('click', verify);
  $('audit-csv').addEventListener('click', download);
  drawPolicy(); drawGrid(); drawAlerts(); recommend(); drawAudit();
}
