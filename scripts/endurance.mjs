// npm run endurance — 300 swap cycles in headless Chromium; fails on any drift or if the carousel passes 288 degrees.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({ server: { port: 5196, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
let ok = false;
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:5196/');
  let r;
  for (let tries = 0; ; tries++) {
    try { r = await page.evaluate(async () => (await import('/tests/endurance-probe.js')).endurance()); break; } catch (e) {
      if (tries > 5) throw e;
      await page.waitForLoadState('load'); await new Promise((res) => setTimeout(res, 2000));
    }
  }
  console.log(JSON.stringify(r, null, 2));
  ok = r.worstDriftMm < 1e-3 && r.maxTurnDeg <= 288;
  console.log(ok ? 'Endurance run passed.' : 'Endurance run FAILED.');
} finally { await browser.close(); await server.close(); }
process.exit(ok ? 0 : 1);
