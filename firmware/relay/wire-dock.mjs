// A real dock on the relay. The dock dials in over a WebSocket (firmware/src/main.cpp) and shows its own code before it may speak.
// Same calls as SimDock, so the relay treats both alike. Tested with a stand-in dock over a real socket, never with the ESP32.
import { createHash, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';

const sha = (s) => createHash('sha256').update(s).digest();
const ANSWER_MS = 240000; // a swap takes about 75 s, or up to a minute longer when a person turns the carousel

export class WireDock {
  real = true; ws = null; last = null; wait = null; seq = 0;
  constructor({ id, drone, modules, code, answerMs = ANSWER_MS }) {
    if (!(code?.length >= 16)) throw new Error(`${id}: the dock's code must be at least 16 characters`);
    Object.assign(this, { id, drone, slots: modules.slice(0, 5), code, answerMs });
  }
  get online() { return this.ws?.readyState === 1; }
  attach(ws) {
    this.ws?.terminate(); this.ws = ws; this.last = null;
    ws.on('message', (raw) => { try { this.#hear(JSON.parse(raw)); } catch { /* not JSON: ignored, like an unknown field */ } });
    ws.on('close', () => { if (this.ws === ws) { this.ws = null; this.#end(null); } });
    ws.on('error', () => ws.terminate());
  }
  #hear(m) {
    if (m?.v !== 1 || m.dock !== this.id) return;
    if (m.type === 'status') this.last = m;
    else if (this.wait && m.type === 'fault') this.#end(m);
    else if (this.wait && m.type === 'release_result' && m.incident === this.wait.incident) this.#end(m);
  }
  #end(m) { const w = this.wait; if (!w) return; this.wait = null; clearTimeout(w.timer); if (m) w.ok(m); else w.no(new Error(`${this.id} stopped answering during a swap`)); }
  status() {
    const s = this.last;
    return { v: 1, type: 'status', dock: this.id, drone: this.drone.id, state: !this.online ? 'offline' : this.wait ? 'swapping' : typeof s?.state === 'string' ? s.state : 'idle',
      ...(this.wait && typeof s?.step === 'string' && { step: s.step }), slots: this.slots.map((m, slot) => ({ slot, module: m?.id ?? null })) };
  }
  passports() { return []; } // the firmware checks them itself but does not send them yet
  /** Nothing is sent to a dock that is away or busy. Once sent, no answer is an error and never a guess: the module may have moved. */
  async handle(m) {
    const no = (code, detail) => [{ v: 1, type: 'fault', dock: this.id, code, detail, recoverable: true }];
    if (!this.online) return no('link_lost', 'the dock is not connected');
    if (this.wait) return no('overlap', 'a swap is already running');
    return [await new Promise((ok, bad) => {
      this.wait = { ok, no: bad, incident: JSON.parse(m.msg).incident, timer: setTimeout(() => this.#end(null), this.answerMs) };
      if (this.last) delete this.last.step;
      this.ws.send(JSON.stringify({ ...m, seq: ++this.seq }));
    })];
  }
}

/** Lets docks in at /dock. Each needs its own code: without it, anyone on the network could answer for the dock. */
export function acceptDocks(server, docks) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 });
  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => socket.destroy());
    const code = /^Bearer (\S{16,128})$/.exec(req.headers.authorization ?? '')?.[1];
    const d = req.url === '/dock' && code && docks.find((x) => x.real && timingSafeEqual(sha(x.code), sha(code)));
    if (!d) return socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    wss.handleUpgrade(req, socket, head, (ws) => { ws.on('pong', () => { ws.quiet = false; }); d.attach(ws); });
  });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (ws.quiet) ws.terminate(); else { ws.quiet = true; ws.ping(); } } }, 15000);
  beat.unref();
  server.on('close', () => { clearInterval(beat); for (const ws of wss.clients) ws.terminate(); });
}
