// Fit and clearance check: node scripts/fit-check.mjs
// Starts Vite, loads tests/fit-probe.js in headless Chromium and prints every overlap found during the swap.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:5199/');
  const hits = await page.evaluate(async () => (await import('/tests/fit-probe.js')).sweep());
  if (!hits.length) console.log('No overlaps beyond the expected contacts.');
  for (const h of hits) console.log(`${String(h.depth).padStart(6)} mm  step ${h.step}  ${h.pair}`);
} finally {
  await browser.close();
  await server.close();
}
