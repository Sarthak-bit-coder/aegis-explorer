// Officer approval site. Reads a call, shows the AI layer's suggestion, checks the module passport, checks the NFC tag,
// then lets a person approve. Approval signs a one-time token that the cartridge verifies before it arms.
// All decisions come from ../../src/practice (same code as the dispatch practice run); this file only draws and wires.
import { CALLS, TYPES, DEMO_KEY } from '../../src/practice/logic.js';
import { checkTag, tagText } from './flow.js';
import { WARNINGS } from '../../src/practice/dock.js';
import { DRONES, stock, matchFleet } from './fleet.js';
import { today, loadPolicy } from './settings.js';
import { signApproval } from './approval.js';
import { SimDock } from './dock-sim.js';
import * as relay from './relay.js';
import reasonList from '../../firmware/reason-codes.json';
import { fetchContext, fetchReference, validLoc } from './web.js';
import { assess } from './model.js';
import { askSecondOpinion } from './second-opinion.js';
import { registerModule, REFERENCE } from './registry.js';
import { appendAudit, browserStore } from './audit.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const because = (codes) => codes.map((c) => reasonList.codes[c]?.text ?? c).join('. ');
const droneName = (id) => DRONES.find((d) => d.id === id)?.name ?? id;
const nfcOk = 'NDEFReader' in globalThis && globalThis.isSecureContext;
let S, abort, ver = 0; // S: state for the current call; ver: newest suggestion request, so a slow answer cannot overwrite a newer one
// The fictional scenes sit at real map points so live weather and map data have somewhere to look.
const SAMPLE_LOC = { 'INC-4100': [37.5485, -121.9665], 'INC-4101': [37.556, -121.964], 'INC-4102': [37.549, -121.989] };

function log(msg, cls = '') {
  const sec = Math.floor((Date.now() - S.t0) / 1000);
  $('log').insertAdjacentHTML('beforeend', `<li class="${cls}"><time>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</time><span>${msg}</span></li>`);
  $('log').scrollTop = 1e6;
}
const enable = (on) => { for (const id of ['scan', 'sim-ok', 'sim-bad', 'write']) $(id).disabled = !on; $('scan').disabled = !on || !nfcOk; $('write').disabled = !on || !nfcOk; };

function reset() {
  abort?.abort(); ver++;
  S = { t0: Date.now(), mod: null, tagOk: false, a: null, pick: null };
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

/** The first n stay in view; the rest sit behind a line the officer can open. */
const fold = (items, n) => items.slice(0, n).join('') + (items.length > n ? `<details><summary>${items.length - n} other option${items.length - n > 1 ? 's' : ''} checked</summary>${items.slice(n).join('')}</details>` : '');

/** A person can always choose the module, whether the AI spoke or not. */
const chooser = (now) => `<div class="row" role="group" aria-label="Choose the module yourself"><span class="muted small">${now ? 'Not right? Choose yourself:' : 'Choose a module:'}</span>${Object.entries(TYPES).filter(([t]) => t !== now).map(([t, n]) => `<button type="button" data-type="${esc(t)}">${esc(n)}</button>`).join('')}</div>`;

async function analyse(picked) {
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
  const loc = { lat: parseFloat($('lat').value), lon: parseFloat($('lon').value) }, at = validLoc(loc) ? loc : null;
  const a = S.a = assess({ text, ctx, chosen: picked, ready: (type) => (S.pick = matchFleet({ type, at }, stock(), DRONES, loadPolicy(), today)).best && { id: S.pick.best.module } });
  $('ctx').innerHTML = ctxHtml(ctx, a);
  for (const e of ctx?.errors ?? []) log(`Live data: ${esc(e)}`, 'bad');
  if (a.abstain) {
    $('ai').innerHTML = `<p><b>No recommendation.</b> ${esc(a.reason)} This call is yours to decide: choose a module below, or send the drone with its camera only. Every check still runs.</p>${chooser()}`;
    return log(`No AI suggestion: ${esc(a.reason.toLowerCase())} The officer chooses.`);
  }
  let html = esc(text);
  for (const w of new Set(a.evidence)) html = html.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i'), (m) => `<mark>${m}</mark>`);
  $('ai').innerHTML = `<p><b>${esc(a.name)}</b> ${a.byPerson ? '<span class="pill ok">your choice</span>' : pill(a.confidence !== 'low', `${a.confidence} confidence`)}</p><p class="small" style="margin:0">Call: ${html}</p>
    ${a.byPerson ? `<p class="small">You chose this. The AI ${a.suggested === a.type ? 'agrees' : a.suggested ? `suggested ${esc(TYPES[a.suggested])}` : 'had no suggestion'}.</p>`
      : `<p class="small">Evidence: ${a.evidence.map((h) => `<mark>${esc(h)}</mark>`).join(', ')}. Runner-up: ${a.runnerUp ? esc(TYPES[a.runnerUp]) : 'none'}.</p>`}
    ${a.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}
    <p class="small muted">Research: ${esc(a.research)}</p>
    <button type="button" id="second">Ask for an AI second opinion</button>${chooser(a.type)}`;
  log(a.byPerson ? `A person chose ${esc(a.name)}. The AI ${a.suggested ? `suggested ${esc(TYPES[a.suggested])}` : 'had no suggestion'}.` : `AI suggested ${a.name} (${a.evidence.length} details point to it, ${a.confidence} confidence).`);
  if (web) fetchReference(REFERENCE[a.type]).then((ref) => {
    if (ref && my === ver) $('reference').innerHTML = `<p class="small muted">Reference (public Wikipedia text, not medical advice): ${esc(ref.text)} <a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(ref.title)}</a></p>`;
  });
  const { best, alternatives, refused, why } = S.pick, shown = [...(best ? [best] : []), ...alternatives, ...refused];
  const WORD = { go: ['ok', 'Ready'], warn: ['warn', 'Warning'], blocked: ['bad', 'Blocked'] };
  $('mod').innerHTML = (best ? `<p class="lead">Send the <b>${esc(droneName(best.drone))}</b> with <b>${esc(best.module)}</b></p><p>${esc(why)}</p>` : '')
    + fold(shown.map((x) => `<p class="pair"><b>${esc(x.module)}</b> on ${esc(droneName(x.drone))} <span class="pill ${WORD[x.verdict][0]}">${WORD[x.verdict][1]}</span></p>
    <ul class="checks">${x.checks.map((c) => `<li><span class="pill ${c.ok ? 'ok' : c.severity === 'warn' ? 'warn' : 'bad'}">${c.ok ? 'Pass' : c.severity === 'warn' ? 'Warn' : 'Fail'}</span>${esc(c.detail)}</li>`).join('')}${x.reasons.includes('range') ? '<li><span class="pill bad">Fail</span>too far to fly there, stay 10 minutes and return</li>' : ''}</ul>`), best ? 1 : shown.length) + `<p class="small muted">Sample passports, checked as of ${esc(today)} under the rules saved on the fleet page.</p>`;
  for (const x of shown) log(`Dock checked ${esc(x.module)} for ${esc(droneName(x.drone))}: ${x.verdict === 'go' ? 'ready' : x.verdict}.`, x.verdict === 'go' ? '' : 'bad');
  if (!best) return log('No ready module of that type. Nothing to launch.', 'bad');
  const chosen = stock().find((m) => m.id === best.module);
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

// Who approved: the relay's sign-in when connected. Without a relay it is typed in, and the page signs with a public demo key.
const officer = () => relay.relay()?.sub ?? $('officer').value.trim();
const entry = () => ({ sub: officer(), incident: S.incident, module: S.mod.id, drone: S.pick.best.drone, lot: S.mod.lot, agency: S.mod.agency });

/** One simulated dock per drone, kept between calls so a used approval stays used. */
const docks = new Map();
function demoDock(id) {
  const drone = DRONES.find((d) => d.id === id);
  if (!docks.has(id)) docks.set(id, new SimDock({ id: drone.dock, drone, modules: [], key: DEMO_KEY, bootEpoch: 0 }));
  const d = docks.get(id);
  d.policy = loadPolicy(); d.today = () => today; d.load(stock().filter((m) => m.dock === drone.dock));
  return d;
}
async function demoApprove(e) {
  const dock = demoDock(e.drone), tok = await signApproval({ ...e, now: Math.floor(Date.now() / 1000) }, DEMO_KEY);
  await appendAudit(browserStore(), { ...e, result: 'requested' }); // written first: no record, no release
  const [r] = await dock.handle({ v: 1, type: 'approval', dock: dock.id, seq: 0, ...tok });
  await appendAudit(browserStore(), { ...e, result: r.ok ? 'approved' : 'refused', reasons: r.reasons ?? [r.code], warns: r.warns ?? [] });
  return { r, tok };
}

async function approve() {
  const role = $('role').value, e = entry(), my = ver;
  if (!e.sub) { $('tok').innerHTML = `<p>${pill(false, 'Who?')}Enter your officer id first. Every approval is logged with a name.</p>`; $('officer').focus(); return; }
  $('approve').disabled = true; $('reject').disabled = true; enable(false); // one press, one approval
  log(`${esc(role)} approved launch of ${esc(e.module)} on the ${esc(droneName(e.drone))}.`);
  let r, tok;
  try {
    if (relay.relay()) r = await relay.approve({ incident: e.incident, module: e.module, drone: e.drone });
    else ({ r, tok } = await demoApprove(e));
  } catch (err) {
    if (my !== ver) return;
    $('tok').innerHTML = `<p>${pill(false, 'Not confirmed')}${esc(err.message)}. Look at the dock before you try again.</p>`;
    log(`Approval not confirmed: ${esc(err.message)}.`, 'bad'); $('reject').disabled = false; $('approve').disabled = false; return;
  }
  if (my !== ver) return; // the officer moved on to another call; the log has the result
  const reasons = r.reasons ?? [r.code];
  if (r.ok) {
    $('tok').innerHTML = `<p>Approved by <b>${esc(e.sub)}</b> (${esc(role)}). One-time approval for ${esc(e.module)} on the ${esc(droneName(e.drone))}, valid 10 minutes. Once armed, the cartridge closes by itself after 2 minutes.</p>
      ${tok ? `<div class="mono">${esc(tok.msg)}<br>HMAC-SHA256 ${tok.sig.slice(0, 32)}...</div><p class="small muted">Demo signing: this page holds a public demo key, so this proves the steps, not the security. Connect the relay to sign for real.</p>` : '<p class="small muted">Signed and logged by the relay. This page never held the key.</p>'}
      <p class="armed">${esc(e.module)} verified the approval and armed its latch. Ready for the drone pilot.</p>`;
    log(`${esc(e.module)} verified the approval and armed its latch.`);
  } else {
    $('tok').innerHTML = `<p>${pill(false, 'Refused')}${esc(because(reasons))}.</p>`;
    log(`<b>The dock refused:</b> ${esc(because(reasons))}.`, 'bad');
  }
  const steps = r.steps ?? [];
  $('dock').innerHTML = (r.ok ? '' : `<p><span class="pill bad">Stopped</span>${esc(r.blockedAt ?? 'before any movement')}: ${esc(because(reasons))}</p>`)
    + `<ol class="checks steps">${steps.map((x, i) => `<li style="--i:${i}"><span class="pill ok">${(x.tMs / 1000).toFixed(0)} s</span><b>${esc(x.name)}</b> ${esc(x.detail ?? '')} ${x.wire ? `<span class="muted">wire ${esc(x.wire)}</span>` : ''}</li>`).join('')}</ol>`
    + (r.rail?.a5 ? `<p class="small muted">5 V peak ${r.rail.a5.toFixed(2)} A of ${r.rail.cap5} A, 12 V peak ${r.rail.a12.toFixed(2)} A of ${r.rail.cap12} A.</p>` : '')
    + WARNINGS.map((w) => `<p class="small"><span class="pill bad">Note</span>${esc(w)}</p>`).join('');
  log(r.ok ? `Dock sequence finished in ${(steps.at(-1).tMs / 1000).toFixed(0)} s (simulated).` : `Dock stopped at ${esc(r.blockedAt ?? 'the approval')}.`, r.ok ? '' : 'bad');
}

async function reject() {
  const role = $('role').value, e = S.mod ? entry() : { sub: officer(), incident: S.incident, module: S.pick.best.module, drone: S.pick.best.drone };
  if (!e.sub) { $('tok').innerHTML = `<p>${pill(false, 'Who?')}Enter your officer id first. Rejections are logged too.</p>`; $('officer').focus(); return; }
  $('approve').disabled = true; $('reject').disabled = true; enable(false);
  $('tok').innerHTML = `<p><b>Rejected</b> by ${esc(e.sub)} (${esc(role)}). Nothing launches.</p>`;
  log(`${esc(role)} rejected the launch. No approval issued.`, 'bad');
  try { if (relay.relay()) await relay.reject({ incident: e.incident, module: e.module, drone: e.drone }); else await appendAudit(browserStore(), { ...e, result: 'rejected' }); }
  catch (err) { log(`The rejection could not be logged: ${esc(err.message)}.`, 'bad'); }
}

async function connectRelay() {
  const out = $('relay-out'), btn = $('relay-go');
  if (relay.relay()) { relay.disconnect(); $('relay-code').value = ''; btn.textContent = 'Connect'; $('officer').disabled = false; out.innerHTML = '<p>Disconnected. Back to demo signing.</p>'; return; }
  btn.disabled = true;
  try {
    const s = await relay.connect($('relay-url').value, $('relay-code').value);
    $('officer').value = s.sub; $('officer').disabled = true; btn.textContent = 'Disconnect';
    out.innerHTML = `<p>${pill(true, 'Connected')}Signed in as ${esc(s.sub)}. The relay holds the key and the log, and speaks for ${s.docks.length} docks.</p>`;
    log(`Relay connected as ${esc(s.sub)}.`);
  } catch (err) { out.innerHTML = `<p>${pill(false, 'No link')}${esc(err.message)}.</p>`; }
  btn.disabled = false;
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

// Every definition in modules/ is offered here, so a merged pull request shows up in the app by itself.
const shared = Object.values(import.meta.glob('../../modules/*.json', { eager: true, import: 'default' }));

if (!globalThis.crypto?.subtle) {
  $('app').innerHTML = '<p class="card">This site signs approvals with the browser\'s Web Crypto API, which needs HTTPS or localhost.</p>';
} else {
  $('samples').innerHTML = CALLS.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(c.id)} ${esc(c.title)}</button>`).join('');
  $('samples').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pickCall(+b.dataset.i); });
  $('analyse').addEventListener('click', () => analyse());
  $('ai').addEventListener('click', (e) => { if (e.target.id === 'second') second(); else if (e.target.dataset.type) analyse(e.target.dataset.type); });
  $('add-module').addEventListener('click', addModule);
  $('shared').innerHTML = shared.map((d, i) => `<option value="${i}">${esc(d.name)} (${esc(d.type)})</option>`).join('');
  const show = () => { $('reg-json').value = JSON.stringify(shared[+$('shared').value], null, 2); };
  $('shared').addEventListener('change', show); if (shared.length) show();
  $('relay-go').addEventListener('click', connectRelay);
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
