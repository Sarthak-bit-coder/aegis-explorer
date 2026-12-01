// npm run speed — builds the site, serves it, and measures each 3D tab at desktop and phone sizes in headless Chromium:
// time until the 3D scene finishes loading, frame rate over 3 s, JS heap, and bytes of model files fetched.
import { execSync } from 'node:child_process';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

execSync('npm run build', { stdio: 'ignore' });
const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
const rows = [];
try {
  for (const [label, viewport] of [['desktop', { width: 1366, height: 860 }], ['phone', { width: 390, height: 844 }]]) {
    for (const tab of ['overview', 'dock', 'drone', 'cartridge', 'swap']) {
      const page = await browser.newPage({ viewport });
      let modelBytes = 0;
      page.on('response', async (r) => { if (r.url().includes('/models/')) modelBytes += (await r.body().catch(() => Buffer.alloc(0))).length; });
      const t0 = Date.now();
      await page.goto(`http://localhost:4179/#${tab}`);
      await page.waitForFunction((id) => { const s = document.querySelector(`#view-${id} .stage`); return s && !s.classList.contains('loading'); }, tab, { timeout: 120000 });
      const ready = Date.now() - t0;
      const m = await page.evaluate(() => new Promise((res) => {
        let n = 0; const end = performance.now() + 3000;
        const f = () => { n++; if (performance.now() < end) requestAnimationFrame(f); else res({ fps: n / 3, heapMB: (performance.memory?.usedJSHeapSize || 0) / 1e6 }); };
        requestAnimationFrame(f);
      }));
      rows.push({ size: label, tab, readyS: +(ready / 1000).toFixed(1), fps: Math.round(m.fps), heapMB: Math.round(m.heapMB), modelsKB: Math.round(modelBytes / 1024) });
      await page.close();
    }
  }
} finally { await browser.close(); await new Promise((r) => server.httpServer.close(r)); }
console.table(rows);
