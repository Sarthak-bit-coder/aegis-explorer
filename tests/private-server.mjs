// The private website on this computer for the browser tests: the real gate and accounts over the real build, with accounts kept in memory.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { extname, join } from 'node:path';
import { createAuth, memory } from '../Module/Police app software/server/core.js';
import { createBot } from '../Module/Police app software/server/bot.js';

const port = Number(process.argv[2] ?? 4184), root = 'dist-officer', store = memory(), secret = randomBytes(32).toString('hex'), auth = createAuth({ store, secret });
let hook; // Telegram is played by the tests: it accepts any token and remembers the secret header it was given
const bot = createBot({ store, auth, secret, site: 'https://officers.example', fetchImpl: async (u, o) => { hook = JSON.parse(o.body).secret_token ?? hook; return new Response('{"ok":true,"result":{"username":"aegis_test_bot"}}'); } });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const headers = Object.fromEntries(JSON.parse(await readFile('vercel.json', 'utf8')).headers[0].headers.map((h) => [h.key, h.value]));
createServer(async (q, s) => {
  const parts = []; for await (const c of q) parts.push(c);
  const url = new URL(q.url, `http://${q.headers.host}`), req = new Request(url, { method: q.method, headers: q.headers, ...(parts.length && { body: Buffer.concat(parts) }) });
  // Tests only: a way to get the first admin's link, which on the real site comes from admin-link.mjs.
  if (url.pathname === '/test-admin') return s.end(await auth.invite({ id: `admin-${randomBytes(3).toString('hex')}`, name: 'Test Admin', role: 'admin', agency: 'Aegis', admin: true, by: 'test' }));
  if (url.pathname === '/test-telegram') return s.end(await (await bot.webhook(new Request('http://t/', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': hook }, body: JSON.stringify({ update_id: Date.now(), message: { text: url.searchParams.get('text'), chat: { id: 7, type: 'private' }, from: { id: 7 } } }) }))).text());
  const r = await auth.gate(req) ?? (url.pathname === '/api/account' ? await auth.account(req) : url.pathname === '/api/bot' ? await bot.app(req) : null);
  if (r) { s.writeHead(r.status, [...r.headers].flat()); return s.end(Buffer.from(await r.arrayBuffer())); }
  const f = join(root, url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname);
  try { const d = await readFile(f); s.writeHead(200, { ...headers, 'content-type': TYPE[extname(f)] ?? 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end('not found'); }
}).listen(port);
