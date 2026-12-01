// npm run models:check — every Blender model must sit where its code model does (bounding boxes within 0.5 mm).
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({ server: { port: 5197, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:5197/');
  let rows;
  for (let tries = 0; ; tries++) {
    try { rows = await page.evaluate(async () => (await import('/scripts/blender/compare-probe.js')).compare()); break; } catch (e) {
      if (tries > 5) throw e;
      await page.waitForLoadState('load'); await new Promise((r) => setTimeout(r, 2000));
    }
  }
  for (const r of rows) {
    const ok = r.fromFile && r.err <= 0.5; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'OFF '} ${r.id.padEnd(24)} ${r.err} mm${r.fromFile ? '' : '  (model file not used: fell back to code)'}`);
  }
  console.log(`${rows.length} models checked, ${bad} not loaded or off by more than 0.5 mm`);
} finally { await browser.close(); await server.close(); }
process.exit(bad ? 1 : 0);
