// Officer approval site. Reads a call, shows the AI layer's suggestion, checks the module passport, checks the NFC tag,
// then lets a person approve. Approval signs a one-time token that the cartridge verifies before it arms.
// All decisions come from ../../src/practice (same code as the dispatch practice run); this file only draws and wires.
import { CALLS, TYPES, DRONE, pickModule, signToken, verifyToken, nonce } from '../../src/practice/logic.js';
import { checkTag, tagText } from './flow.js';
import { runDock } from '../../src/practice/dock.js';
import { fetchContext, fetchReference } from './web.js';
import { assess } from './model.js';
import { askSecondOpinion } from './second-opinion.js';
import { registerModule, REFERENCE } from './registry.js';
import { appendAudit, browserStore } from './audit.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nfcOk = 'NDEFReader' in globalThis && globalThis.isSecureContext;
let S, abort, ver = 0; // S: state for the current call; ver: newest suggestion request, so a slow answer cannot overwrite a newer one
// The fictional scenes sit at real map points so live weather and map data have somewhere to look.
const SAMPLE_LOC = { 'INC-4100': [40.783, -73.965], 'INC-4101': [37.556, -121.964], 'INC-4102': [37.549, -121.989] };

function log(msg, cls = '') {
  const sec = Math.floor((Date.now() - S.t0) / 1000);
  $('log').insertAdjacentHTML('beforeend', `<li class="${cls}"><time>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</time><span>${msg}</span></li>`);
  $('log').scrollTop = 1e6;
}
const enable = (on) => { for (const id of ['scan', 'sim-ok', 'sim-bad', 'write']) $(id).disabled = !on; $('scan').disabled = !on || !nfcOk; $('write').disabled = !on || !nfcOk; };

function reset() {
  abort?.abort(); ver++;
  S = { t0: Date.now(), mod: null, tagOk: false, used: new Set(), a: null };
  $('ai').innerHTML = '<p class="muted">Pick a call, then press Get suggestion.</p>';
  $('ctx').innerHTML = '<p class="muted">Weather and map data load with the suggestion.</p>'; $('reference').innerHTML = ''; $('second-out').innerHTML = '';
  $('mod').innerHTML = '<p class="muted">Passports are checked after a suggestion.</p>';
  $('nfc').innerHTML = ''; $('tok').innerHTML = ''; $('log').innerHTML = ''; $('dock').innerHTML = '<p class="muted">Runs after approval: carousel, lift, tag, scale, token, arms, release.</p>';
  enable(false); $('approve').disabled = true; $('reject').disabled = true;
  log('Ready.');
}

function pickCall(i) {
  document.querySelectorAll('#samples button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
  $('call-text').value = CALLS[i].text;
  [$('lat').value, $('lon').value] = SAMPLE_LOC[CALLS[i].id] ?? ['', ''];
  reset();
  S.incident = CALLS[i].id;
  log(`Call ${CALLS[i].id} loaded.`);
}

const pill = (ok, t) => `<span class="pill ${ok ? 'ok' : 'bad'}">${t}</span>`;
function ctxHtml(ctx, a) {
  const w = ctx?.weather, t = ctx?.terrain, f = a.flight;
  return `<p>${f.go === null ? pill(false, 'Unknown') : f.go ? pill(true, 'Go') : pill(false, 'No-go')}${f.reasons.map(esc).join('; ')}</p>`
    + (w ? `<p class="small muted">Now: ${w.tempC.toFixed(0)} C, wind ${w.windMs.toFixed(1)} m/s, gusts ${w.gustMs.toFixed(1)} m/s, rain ${w.precipMmH.toFixed(1)} mm/h (Open-Meteo, ${esc(w.time)} UTC).</p>` : '')
    + (t ? `<p class="small muted">Map: nearest water ${t.waterM === null ? `none within ${t.radiusM} m` : `${t.waterM} m`}, ${t.open} open spaces nearby (OpenStreetMap).</p>` : '')
    + (ctx?.waves != null ? `<p class="small muted">Wave height ${ctx.waves.toFixed(1)} m (Open-Meteo marine).</p>` : '')
    + (ctx?.errors ?? []).map((e) => `<p class="small">${pill(false, 'Offline')}${esc(e)}</p>`).join('');
}

async function analyse() {
  const text = $('call-text').value, my = ++ver;
  S.mod = null; S.tagOk = false; S.a = null; enable(false); $('approve').disabled = true; $('reject').disabled = true;
  $('nfc').innerHTML = ''; $('tok').innerHTML = ''; $('reference').innerHTML = ''; $('second-out').innerHTML = ''; $('mod').innerHTML = '<p class="muted">Passports are checked after a suggestion.</p>';
  S.incident ??= 'INC-FIELD';
  const web = $('use-web').checked;
  let ctx = null;
  if (web) {
    $('ctx').innerHTML = '<p class="muted">Fetching live conditions...</p>';
    ctx = await fetchContext({ lat: parseFloat($('lat').value), lon: parseFloat($('lon').value) });
    if (my !== ver) return; // a newer press took over while this one waited
  } else $('ctx').innerHTML = '<p class="muted">Live data is off, so weather is not checked. Check wind and rain by hand.</p>';
  const a = S.a = assess({ text, ctx });
  $('ctx').innerHTML = ctxHtml(ctx, a);
  for (const e of ctx?.errors ?? []) log(`Live data: ${esc(e)}`, 'bad');
  if (a.abstain) {
    $('ai').innerHTML = `<p><b>No recommendation.</b> ${esc(a.reason)} The AI stays silent instead of guessing. The drone can still go with its camera only.</p>`;
    return log(`AI abstained: ${esc(a.reason.toLowerCase())}`, 'bad');
  }
  let html = esc(text);
  for (const w of new Set(a.evidence)) html = html.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i'), (m) => `<mark>${m}</mark>`);
  $('ai').innerHTML = `<p><b>${esc(a.name)}</b> ${pill(a.confidence !== 'low', `${a.confidence} confidence`)}</p><p class="small" style="margin:0">Call: ${html}</p>
    <p class="small">Evidence: ${a.evidence.map((h) => `<mark>${esc(h)}</mark>`).join(', ')}. Runner-up: ${a.runnerUp ? TYPES[a.runnerUp] : 'none'}.</p>
    ${a.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}
    <p class="small muted">Research: ${esc(a.research)}</p>
    <button type="button" id="second">Ask for an AI second opinion</button>`;
  log(`AI suggested ${a.name} (${a.evidence.length} details point to it, ${a.confidence} confidence).`);
  if (web) fetchReference(REFERENCE[a.type]).then((ref) => {
    if (ref && my === ver) $('reference').innerHTML = `<p class="small muted">Reference (public Wikipedia text, not medical advice): ${esc(ref.text)} <a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.title)}</a></p>`;
  });
  const { results, chosen } = pickModule(a.type);
  $('mod').innerHTML = results.map((x) => `<p style="margin:8px 0 2px"><b>${x.module.id}</b> <span class="pill ${x.ok ? 'ok' : 'bad'}">${x.ok ? 'Ready' : 'Blocked'}</span></p>
    <ul class="checks">${x.checks.map((c) => `<li><span class="pill ${c.ok ? 'ok' : 'bad'}">${c.ok ? 'Pass' : 'Fail'}</span>${esc(c.label)} <span class="muted">${esc(c.rule)}</span></li>`).join('')}</ul>`).join('') + '<p class="small muted">Sample passport values.</p>';
  for (const x of results) log(`Dock checked ${x.module.id}: ${x.ok ? 'ready' : 'blocked'}.`, x.ok ? '' : 'bad');
  if (!chosen) return log('No ready module of that type. Nothing to launch.', 'bad');
  if (!a.canApprove) { // the scored model found a no-go (weather): block the launch, a person can still reject or try again later
    $('reject').disabled = false;
    return log(`Launch blocked: ${esc(a.flight.reasons.join('; '))}.`, 'bad');
  }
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
  $('approve').disabled = !(v.ok && S.a?.canApprove);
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

// Who approved: typed in for now, kept for this tab. The real sign-in comes from the agency (see firmware/PROTOCOL.md).
const officer = () => ($('officer').value.trim() || 'unsigned');
const tokenCode = (why) => (/signature/.test(why) ? 'token_forged' : /expired/.test(why) ? 'token_expired' : /already used/.test(why) ? 'token_replayed' : 'token_wrong');
const audit = (result, reasons = []) => appendAudit(browserStore(), { sub: officer(), incident: S.incident, module: S.mod.id, drone: DRONE, result, reasons })
  .catch((e) => log(`Audit log write failed: ${esc(e.message)}`, 'bad'));

async function approve() {
  const role = $('role').value, now = Math.floor((Date.now() - S.t0) / 1000);
  const body = { incident: S.incident, module: S.mod.id, drone: DRONE, expires: now + 600, nonce: nonce() };
  const tok = await signToken(body);
  log(`${esc(role)} approved launch of ${S.mod.id}. Token signed.`);
  const v = await verifyToken(tok, { module: S.mod.id, drone: DRONE, now, used: S.used });
  if (!v.ok) { log(`<b>Cartridge refused the token:</b> ${esc(v.reason)}.`, 'bad'); await audit('refused', [tokenCode(v.reason)]); return; }
  S.used.add(body.nonce);
  await audit('approved');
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
  audit('rejected');
}

async function second() {
  const a = S.a, btn = $('second');
  if (!a || a.abstain) return;
  btn.disabled = true; $('second-out').innerHTML = '<p class="muted small">Asking...</p>';
  const r = await askSecondOpinion($('call-text').value, a);
  $('second-out').innerHTML = r.ok ? `<p class="small"><b>AI second opinion (advisory only):</b> ${esc(r.text)}</p>` : `<p class="small muted">Second opinion unavailable: ${esc(r.reason)}</p>`;
  btn.disabled = false;
}

function addModule() {
  let def;
  try { def = JSON.parse($('reg-json').value); } catch { $('reg-out').innerHTML = `<p>${pill(false, 'No')}That is not valid JSON.</p>`; return; }
  const r = registerModule(def);
  $('reg-out').innerHTML = r.ok
    ? `<p>${pill(true, 'Added')}${esc(def.type)} is plugged in${def.replaces ? `, in the slot of ${esc(def.replaces)}` : ''}. Type a call that uses its keywords and press Get suggestion.</p>`
    : `<ul class="checks">${r.errors.map((e) => `<li>${pill(false, 'No')}${esc(e)}</li>`).join('')}</ul>`;
  if (r.ok) log(`Module type ${esc(def.type)} registered.`);
}

if (!globalThis.crypto?.subtle) {
  $('app').innerHTML = '<p class="card">This site signs approvals with the browser\'s Web Crypto API, which needs HTTPS or localhost.</p>';
} else {
  $('samples').innerHTML = CALLS.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(c.id)} ${esc(c.title)}</button>`).join('');
  $('samples').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pickCall(+b.dataset.i); });
  $('analyse').addEventListener('click', analyse);
  $('ai').addEventListener('click', (e) => { if (e.target.id === 'second') second(); });
  $('add-module').addEventListener('click', addModule);
  $('scan').addEventListener('click', scan);
  $('write').addEventListener('click', write);
  $('sim-ok').addEventListener('click', () => onTag(tagText(S.mod.id)));
  $('sim-bad').addEventListener('click', () => onTag(tagText(S.mod.id === 'BLD-01' ? 'FLT-01' : 'BLD-01')));
  $('officer').value = sessionStorage.getItem('aegis.officer') ?? '';
  $('officer').addEventListener('input', () => sessionStorage.setItem('aegis.officer', $('officer').value));
  $('approve').addEventListener('click', approve);
  $('reject').addEventListener('click', reject);
  $('restart').addEventListener('click', () => pickCall(CALLS.findIndex((c) => c.id === S.incident) < 0 ? 0 : CALLS.findIndex((c) => c.id === S.incident)));
  pickCall(0);
}
