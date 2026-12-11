// Homepage 3D models: npm run show [ids...]
// Puts the display dock, two modules and the five drones together from the site's CAD and writes public/show/<id>.glb.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('public/show', { recursive: true });
const server = await createServer({ server: { port: 5196, strictPort: true, hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch();
try {
  const call = async (f, arg) => { for (let t = 0; ; t++) { const page = await browser.newPage(); page.on('console', (m) => (m.type() === 'error' || process.env.V && m.type() === 'info') && console.log(m.text()));
    try { await page.goto('http://localhost:5196/explore.html#why', { waitUntil: 'domcontentloaded' }); return await page.evaluate(f, arg); } catch (e) { if (t > 3) throw e; await new Promise((r) => setTimeout(r, 2500)); } finally { await page.close(); } } };
  const all = await call(async () => (await import('/scripts/show-probe.js')).ids);
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : all) {
    const r = await call(async (n) => (await import('/scripts/show-probe.js')).run(n), id), b = Buffer.from(r.b64, 'base64');
    writeFileSync(`public/show/${id}.glb`, b); console.log(id.padEnd(13), `${(b.length / 1024).toFixed(0)} KB`.padStart(8), `${Math.round(r.tris)} triangles`, r.size ? `${r.size.join(' x ')} mm (w x h x l)` : '');
  }
} finally { await browser.close(); await server.close(); }
