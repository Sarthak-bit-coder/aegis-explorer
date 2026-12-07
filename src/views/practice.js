import { CALLS, TYPES, DRONE, recommend, pickModule, signToken, verifyToken, nonce } from '../practice/logic.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let el, R;

const $ = (s) => el.querySelector(s);
const clock = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

function log(msg, dt = 2, cls = '') {
  R.t += dt;
  $('[data-log]').insertAdjacentHTML('beforeend', `<li class="${cls}"><time>${clock(R.t)}</time><span>${msg}</span></li>`);
  $('[data-log]').scrollTop = 1e6;
}
function live(...ids) {
  el.querySelectorAll('[data-act]').forEach((b) => { if (!['release', 'forge'].includes(b.dataset.act)) b.disabled = !ids.includes(b.dataset.act); });
}
const dim = (card, on) => $(`[data-card="${card}"]`).classList.toggle('dim', on);
function armed(on) {
  R.armed = on;
  $('[data-arm]').classList.toggle('on', on);
  $('[data-arm-txt]').textContent = on ? 'Armed' : 'Not armed';
}

function start(i) {
  R = { i, t: -2, type: null, mod: null, tok: null, used: new Set(), armed: false, flown: false };
  document.querySelector('#view-practice [data-act=release]')?.classList.remove('accent');
  const c = CALLS[i];
  el.querySelectorAll('[data-call]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.call === i)));
  $('[data-card="call"]').innerHTML = `<h2>${esc(c.title)} <small>${c.id} · ${esc(c.place)}</small></h2><p data-text style="margin:0">${esc(c.text)}</p>`;
  $('[data-ai]').innerHTML = '<p class="muted small">Reads the call and suggests a module the drone can carry.</p>';
  $('[data-dock]').innerHTML = '<p class="muted small">Checks each matching module\'s passport (its stored record: type, expiry, charge and mass) against the X10 profile.</p>';
  $('[data-tok]').innerHTML = '';
  $('[data-drone]').innerHTML = '';
  $('[data-log]').innerHTML = '';
  ['ai', 'dock', 'approve', 'drone'].forEach((k) => dim(k, k !== 'ai'));
  armed(false);
  live('ai');
  log(`Call ${c.id} entered by dispatcher.`);
}

const actions = {
  ai() {
    const c = CALLS[R.i], r = recommend(c.text);
    const words = [...new Set(r.scores.flatMap((s) => s.hits))];
    let html = esc(c.text);
    for (const w of words) html = html.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), (m) => `<mark>${m}</mark>`);
    $('[data-text]').innerHTML = html;
    if (r.abstain) {
      $('[data-ai]').innerHTML = `<p><b>No recommendation.</b> ${r.reason} The AI abstains instead of guessing. The dispatcher can still send the drone with its camera only.</p>`;
      log(`AI abstained: ${r.reason.toLowerCase()}`, 3);
      return live();
    }
    R.type = r.type;
    $('[data-ai]').innerHTML = `<p><b>${TYPES[r.type]}</b></p><p class="small" style="margin:0">Evidence: ${r.evidence.map((h) => `<mark>${h}</mark>`).join(', ')}. Runner-up: ${r.runnerUp ? TYPES[r.runnerUp] : 'none'}.</p><p class="small muted" style="margin:6px 0 0">Research: ${esc(r.research)}</p>`;
    log(`AI suggested ${TYPES[r.type]} (${r.evidence.length} details in the call point to it).`, 4);
    dim('dock', false);
    live('dock');
  },
  dock() {
    const { results, chosen } = pickModule(R.type);
    $('[data-dock]').innerHTML = results.map((r) => `<p style="margin:8px 0 2px"><b>${r.module.id}</b> ${r.ok ? '<span class="pill ok">Ready</span>' : '<span class="pill bad">Blocked</span>'}</p>
      <ul class="checks">${r.checks.map((c) => `<li><span class="pill ${c.ok ? 'ok' : 'bad'}">${c.ok ? 'Pass' : 'Fail'}</span><span>${c.label} <span class="muted">${c.rule}</span></span></li>`).join('')}</ul>`).join('')
      + '<p class="small muted" style="margin-top:6px">Sample passport values.</p>';
    for (const r of results) log(`Dock checked ${r.module.id}: ${r.ok ? 'ready' : `blocked (${r.checks.filter((c) => !c.ok).map((c) => c.label.toLowerCase()).join(', ')})`}.`, 2, r.ok ? '' : 'bad');
    if (!chosen) { log('No ready module of that type. Nothing to launch.', 1, 'bad'); return live(); }
    R.mod = chosen;
    log(`${chosen.id} loaded on ${DRONE}. Waiting for human approval.`, 9);
    dim('approve', false);
    live('approve', 'reject');
  },
  async approve() {
    const role = $('[data-role]').value;
    const body = { incident: CALLS[R.i].id, module: R.mod.id, drone: DRONE, expires: R.t + 600, nonce: nonce() };
    R.tok = await signToken(body);
    $('[data-tok]').innerHTML = `<p style="margin:10px 0 4px">Approved by <b>${role}</b>. One-time token for ${R.mod.id} on ${DRONE}, valid 10 minutes:</p>
      <p class="small muted" style="margin:8px 0 4px">A one-time approval code. The cartridge checks the signature and refuses anything changed or reused.</p>
      <div class="mono">${esc(R.tok.msg)}<br>HMAC-SHA256 ${R.tok.sig.slice(0, 32)}…</div>`;
    log(`${role} approved launch of ${R.mod.id}. Token signed.`, 12);
    dim('drone', false);
    live('send');
  },
  reject() {
    const role = $('[data-role]').value;
    $('[data-tok]').innerHTML = `<p style="margin:10px 0 0"><b>Rejected</b> by ${role}. Nothing launches.</p>`;
    log(`${role} rejected the launch. No token issued.`, 10);
    live();
  },
  async send() {
    const v = await verifyToken(R.tok, { module: R.mod.id, drone: DRONE, now: R.t, used: R.used });
    if (!v.ok) { log(`<b>Cartridge refused the token:</b> ${v.reason}.`, 1, 'bad'); return; }
    R.used.add(R.tok.body.nonce);
    armed(true);
    $('[data-drone]').innerHTML = `<p style="margin:10px 0 0">${R.mod.id} checked the token: ${v.reason}. Latch armed.</p>`;
    log(`${R.mod.id} verified the token and armed its latch.`, 2);
    live('launch');
  },
  launch() {
    R.flown = true;
    log(`${DRONE} launched toward the scene (simulated).`, 3);
    log('Over the scene. Pilot confirms the drop spot on camera.', 75);
    $('[data-drone]').innerHTML = '<p style="margin:10px 0 0">On scene (simulated). Release is live.</p>';
    $('[data-act=release]').classList.add('accent'); // red only once a release would really happen
    live();
  },
  release() {
    if (!R) return;
    if (R.armed && R.flown) {
      armed(false);
      log(`Latch opened: ${TYPES[R.mod.type].toLowerCase()} pouch released (simulated). Cartridge disarmed.`, 4);
      log(`${DRONE} returning; the dock will swap the cartridge.`, 60);
      $('[data-drone]').innerHTML = '<p style="margin:10px 0 0"><b>Delivered (simulated).</b> The cartridge disarmed itself. Every step is in the log.</p>';
    } else if (R.armed) log('Release pressed on the pad. Blocked until the drone is airborne.', 1, 'bad');
    else log('<b>Release ignored:</b> cartridge not armed.', 1, 'bad');
  },
  async forge() {
    if (!R.mod) return log('<b>Forged token rejected:</b> no module is loaded.', 1, 'bad');
    const body = { incident: 'INC-0000', module: R.mod.id, drone: DRONE, expires: R.t + 600, nonce: nonce() };
    const fake = { body, msg: JSON.stringify(body), sig: nonce().repeat(4) };
    const v = await verifyToken(fake, { module: R.mod.id, drone: DRONE, now: R.t, used: R.used });
    log(v.ok ? 'Forged token accepted (this should never happen).' : `<b>Forged token rejected:</b> ${v.reason}. Latch stays shut.`, 1, 'bad');
  },
};

export function mount(root) {
  el = root;
  const subtle = !!globalThis.crypto?.subtle;
  root.innerHTML = `
    <div class="view-head"><h1>Practice run</h1>
      <p class="lead">A mock of the Aegis dispatch app. Pick a call and work down the cards. Try Release before approving, or a forged token, to see the cartridge refuse.</p>
      <p class="notice"><b>Everything here is fictional.</b> The calls, places, modules and passports are made up, nothing flies, and no real dispatch system is connected.</p></div>
    <div class="app">
      <div class="appbar"><b>Aegis Dispatch</b><span>Demo · fictional calls · drone ${DRONE} at Station 4</span></div>
      <div class="appgrid">
        <div class="queue" role="group" aria-label="Incident queue">${CALLS.map((c, i) => `<button type="button" data-call="${i}" aria-pressed="false">${esc(c.title)}<small>${c.id} · ${esc(c.place)}</small></button>`).join('')}</div>
        <div class="work">
          <section class="card" data-card="call"></section>
          <section class="card" data-card="ai"><h2>AI recommendation <small>advisory only</small></h2><div data-ai></div><button type="button" class="primary" data-act="ai">Run AI</button></section>
          <section class="card" data-card="dock"><h2>Dock readiness <small>Station 4 carousel</small></h2><div data-dock></div><button type="button" data-act="dock">Check and load</button></section>
          <section class="card" data-card="approve"><h2>Approval <small>a human decides</small></h2>
            <div class="row"><label class="small muted" for="pr-role">Approver</label><select id="pr-role" data-role><option>Dispatcher</option><option>Drone pilot</option><option>On-scene officer</option></select>
            <button type="button" class="primary" data-act="approve">Approve launch</button><button type="button" data-act="reject">Reject</button></div><div data-tok></div></section>
          <section class="card" data-card="drone"><h2>Drone ${DRONE} <span class="armed"><span class="dot" data-arm></span><span data-arm-txt>Not armed</span></span></h2>
            <div class="row"><button type="button" data-act="send">Send token to cartridge</button><button type="button" data-act="launch">Launch</button>
            <button type="button" class="release" data-act="release">Release</button><button type="button" data-act="forge">Try a forged token</button></div><div data-drone></div></section>
        </div>
        <div class="logcol"><h2>Event log</h2><p class="small muted">Simulated clock from when the call is entered.</p><ol class="log" data-log aria-live="polite"></ol>
          <button type="button" data-restart>Start this call over</button></div>
      </div>
    </div>
    <p class="small muted" style="margin-top:10px">Tokens are signed in your browser with HMAC-SHA256 and a public demo key. A real system keeps keys on a server and inside each cartridge.</p>`;
  if (!subtle) {
    root.querySelector('.app').innerHTML = '<p class="card">The practice run signs tokens with the browser\'s Web Crypto API, which needs HTTPS or localhost. Open the site over HTTPS to try it.</p>';
    return;
  }
  root.querySelector('.queue').addEventListener('click', (e) => { const b = e.target.closest('[data-call]'); if (b) start(+b.dataset.call); });
  root.querySelector('.work').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) actions[b.dataset.act](); });
  root.querySelector('[data-restart]').addEventListener('click', () => start(R.i));
  start(0);
}
