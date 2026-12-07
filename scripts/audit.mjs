// Part audit: node scripts/audit.mjs (npm run audit). Builds every part in headless Chromium and checks that each
// wired link starts and ends on the right parts, that screws and inserts have holes, and that nothing is empty or mis-sized.
// Parts are built one at a time in a fresh page each, because 90 parts at full detail exhaust one page.
// Exits 1 if anything is wrong. Mechanical stress checks stay in tests/stress.test.js (npm test).
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const BATCH = 1;
const server = await createServer({ server: { port: 5196, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
let failed = false;
const open = async () => {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto('http://localhost:5196/');
  // The first import makes Vite pre-bundle and reload the page once; retry until it settles.
  for (let tries = 0; ; tries++) {
    try { await page.evaluate(() => import('/tests/audit-probe.js')); return page; } catch (e) {
      if (tries > 5) throw e;
      await page.waitForLoadState('load'); await new Promise((r) => setTimeout(r, 1500));
    }
  }
};
try {
  let page = await open();
  const ids = await page.evaluate(async () => (await import('/tests/audit-probe.js')).partIds());
  const sum = {};
  for (let i = 0; i < ids.length; i += BATCH) {
    const chunk = ids.slice(i, i + BATCH);
    if (process.env.AUDIT_DEBUG) console.log('batch', chunk.join(' '));
    // A page can die when Vite re-optimises a dependency under it; give each batch a few fresh pages.
    for (let tries = 0; ; tries++) {
      try { Object.assign(sum, await page.evaluate(async (c) => (await import('/tests/audit-probe.js')).summarize(c), chunk)); break; } catch (e) {
        if (tries >= 3) throw e;
        await page.close().catch(() => {}); page = await open();
      }
    }
    await page.close().catch(() => {}); page = await open();
  }
  const r = await page.evaluate(async (s) => (await import('/tests/audit-probe.js')).check(s), sum);
  for (const n of r.notes) console.log(n);
  for (const b of r.bad) console.log('FAIL ' + b);
  if (!r.bad.length) console.log('Audit passed.');
  failed = r.bad.length > 0;
} finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
