// Officer approval site. Reads a call, shows the AI layer's suggestion, checks the module passport, checks the NFC tag,
// then lets a person approve. Approval signs a one-time token that the cartridge verifies before it arms.
// All decisions come from ../../src/practice (same code as the dispatch practice run); this file only draws and wires.
import { CALLS, TYPES, DRONE, recommend, pickModule, signToken, verifyToken, nonce } from '../../src/practice/logic.js';
import { checkTag, tagText } from './flow.js';
import { runDock } from '../../src/practice/dock.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nfcOk = 'NDEFReader' in globalThis && globalThis.isSecureContext;
let S, abort; // S: state for the current call

function log(msg, cls = '') {
  const sec = Math.floor((Date.now() - S.t0) / 1000);
  $('log').insertAdjacentHTML('beforeend', `<li class="${cls}"><time>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</time><span>${msg}</span></li>`);
  $('log').scrollTop = 1e6;
}
const enable = (on) => { for (const id of ['scan', 'sim-ok', 'sim-bad', 'write']) $(id).disabled = !on; $('scan').disabled = !on || !nfcOk; $('write').disabled = !on || !nfcOk; };

function reset() {
  abort?.abort();
  S = { t0: Date.now(), mod: null, tagOk: false, used: new Set() };
  $('ai').innerHTML = '<p class="muted">Pick a call, then press Get suggestion.</p>';
  $('mod').innerHTML = '<p class="muted">Passports are checked after a suggestion.</p>';
  $('nfc').innerHTML = ''; $('tok').innerHTML = ''; $('log').innerHTML = ''; $('dock').innerHTML = '<p class="muted">Runs after approval: carousel, lift, tag, scale, token, arms, release.</p>';
  enable(false); $('approve').disabled = true; $('reject').disabled = true;
  log('Ready.');
}

function pickCall(i) {
  document.querySelectorAll('#samples button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
  $('call-text').value = CALLS[i].text;
  reset();
  S.incident = CALLS[i].id;
  log(`Call ${CALLS[i].id} loaded.`);
}

function analyse() {
  const text = $('call-text').value, r = recommend(text);
  S.mod = null; S.tagOk = false; enable(false); $('approve').disabled = true; $('reject').disabled = true;
  $('nfc').innerHTML = ''; $('tok').innerHTML = ''; $('mod').innerHTML = '<p class="muted">Passports are checked after a suggestion.</p>';
  S.incident ??= 'INC-FIELD';
  if (r.abstain) {
    $('ai').innerHTML = `<p><b>No recommendation.</b> ${esc(r.reason)} The AI stays silent instead of guessing. The drone can still go with its camera only.</p>`;
    return log(`AI abstained: ${esc(r.reason.toLowerCase())}`, 'bad');
  }
  let html = esc(text);
  for (const w of new Set(r.scores.flatMap((s) => s.hits))) html = html.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i'), (m) => `<mark>${m}</mark>`);
  $('ai').innerHTML = `<p><b>${TYPES[r.type]}</b></p><p class="small" style="margin:0">Call: ${html}</p>
    <p class="small">Evidence: ${r.evidence.map((h) => `<mark>${esc(h)}</mark>`).join(', ')}. Runner-up: ${r.runnerUp ? TYPES[r.runnerUp] : 'none'}.</p>
    <p class="small muted">Research: ${esc(r.research)}</p>`;
  log(`AI suggested ${TYPES[r.type]} (${r.evidence.length} details point to it).`);
  const { results, chosen } = pickModule(r.type);
  $('mod').innerHTML = results.map((x) => `<p style="margin:8px 0 2px"><b>${x.module.id}</b> <span class="pill ${x.ok ? 'ok' : 'bad'}">${x.ok ? 'Ready' : 'Blocked'}</span></p>
    <ul class="checks">${x.checks.map((c) => `<li><span class="pill ${c.ok ? 'ok' : 'bad'}">${c.ok ? 'Pass' : 'Fail'}</span>${esc(c.label)} <span class="muted">${esc(c.rule)}</span></li>`).join('')}</ul>`).join('') + '<p class="small muted">Sample passport values.</p>';
  for (const x of results) log(`Dock checked ${x.module.id}: ${x.ok ? 'ready' : 'blocked'}.`, x.ok ? '' : 'bad');
  if (!chosen) return log('No ready module of that type. Nothing to launch.', 'bad');
  S.mod = chosen;
  log(`${chosen.id} is the module to load. Scan its tag next.`);
  $('nfc-note').textContent = nfcOk ? `Hold the phone to the tag on ${chosen.id}.` : 'This browser has no Web NFC (it needs Android Chrome over HTTPS), so use the simulate buttons.';
  enable(true);
  $('reject').disabled = false;
}

function onTag(text) {
  const v = checkTag(text, S.mod.id);
  S.tagOk = v.ok;
  $('nfc').innerHTML = `<p><span class="pill ${v.ok ? 'ok' : 'bad'}">${v.ok ? 'Match' : 'Refused'}</span>Tag text <span class="mono">${esc(text)}</span> ${esc(v.reason)}.</p>`;
  log(`Tag scanned: ${esc(v.reason)}.`, v.ok ? '' : 'bad');
  $('approve').disabled = !v.ok;
}

async function scan() {
  abort?.abort(); abort = new AbortController();
  try {
    const rd = new NDEFReader();
    await rd.scan({ signal: abort.signal });
    log('Waiting for a tag...');
    rd.onreading = (e) => {
      const rec = e.message.records.find((x) => x.recordType === 'text');
      onTag(rec ? new TextDecoder(rec.encoding || 'utf-8').decode(rec.data) : '');
    };
    rd.onreadingerror = () => log('Tag found but could not be read. Try again.', 'bad');
  } catch (err) { log(`NFC unavailable: ${esc(err.message)}`, 'bad'); }
}

async function write() {
  try {
    await new NDEFReader().write({ records: [{ recordType: 'text', data: tagText(S.mod.id) }] });
    log(`Wrote tag for ${S.mod.id}.`);
  } catch (err) { log(`Tag write failed: ${esc(err.message)}`, 'bad'); }
}

async function approve() {
  const role = $('role').value, now = Math.floor((Date.now() - S.t0) / 1000);
  const body = { incident: S.incident, module: S.mod.id, drone: DRONE, expires: now + 600, nonce: nonce() };
  const tok = await signToken(body);
  log(`${esc(role)} approved launch of ${S.mod.id}. Token signed.`);
  const v = await verifyToken(tok, { module: S.mod.id, drone: DRONE, now, used: S.used });
  if (!v.ok) { log(`<b>Cartridge refused the token:</b> ${esc(v.reason)}.`, 'bad'); return; }
  S.used.add(body.nonce);
  $('approve').disabled = true; $('reject').disabled = true; enable(false);
  $('tok').innerHTML = `<p>Approved by <b>${esc(role)}</b>. One-time token for ${S.mod.id} on ${DRONE}, valid 10 minutes.</p>
    <div class="mono">${esc(tok.msg)}<br>HMAC-SHA256 ${tok.sig.slice(0, 32)}...</div>
    <p class="armed">${S.mod.id} verified the token and armed its latch. Ready for the drone pilot.</p>`;
  log(`${S.mod.id} verified the token and armed its latch.`);
  const d = await runDock({ type: S.mod.type, tag: 'right' }); // the dock reads the module's tag itself; the officer scanned the same one
  $('dock').innerHTML = (d.ok ? '' : `<p><span class="pill bad">Stopped</span>${esc(d.blockedAt)}: ${esc(d.reason)}</p>`)
    + `<ol class="checks">${d.steps.map((x) => `<li><span class="pill ok">${x.t.toFixed(0)} s</span><b>${esc(x.name)}</b> ${esc(x.detail ?? '')} ${x.wire ? `<span class="muted">wire ${esc(x.wire)}</span>` : ''}</li>`).join('')}</ol>`
    + `<p class="small muted">5 V peak ${d.rail.a5.toFixed(2)} A of ${d.rail.cap5} A, 12 V peak ${d.rail.a12.toFixed(2)} A of ${d.rail.cap12} A.</p>`
    + d.warnings.map((w) => `<p class="small"><span class="pill bad">Note</span>${esc(w)}</p>`).join('');
  log(d.ok ? `Dock sequence finished in ${d.steps.at(-1).t.toFixed(0)} s (simulated).` : `Dock stopped at ${esc(d.blockedAt)}.`, d.ok ? '' : 'bad');
}

function reject() {
  const role = $('role').value;
  $('approve').disabled = true; $('reject').disabled = true; enable(false);
  $('tok').innerHTML = `<p><b>Rejected</b> by ${esc(role)}. Nothing launches.</p>`;
  log(`${esc(role)} rejected the launch. No token issued.`, 'bad');
}

if (!globalThis.crypto?.subtle) {
  $('app').innerHTML = '<p class="card">This site signs approvals with the browser\'s Web Crypto API, which needs HTTPS or localhost.</p>';
} else {
  $('samples').innerHTML = CALLS.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(c.id)} ${esc(c.title)}</button>`).join('');
  $('samples').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pickCall(+b.dataset.i); });
  $('analyse').addEventListener('click', analyse);
  $('scan').addEventListener('click', scan);
  $('write').addEventListener('click', write);
  $('sim-ok').addEventListener('click', () => onTag(tagText(S.mod.id)));
  $('sim-bad').addEventListener('click', () => onTag(tagText(S.mod.id === 'BLD-01' ? 'FLT-01' : 'BLD-01')));
  $('approve').addEventListener('click', approve);
  $('reject').addEventListener('click', reject);
  $('restart').addEventListener('click', () => pickCall(CALLS.findIndex((c) => c.id === S.incident) < 0 ? 0 : CALLS.findIndex((c) => c.id === S.incident)));
  pickCall(0);
}
