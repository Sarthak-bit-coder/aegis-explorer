// Pictures of the company pages for a look-over: node scripts/company-shots.mjs [home|aegis] (dev server on 5173). Reports errors and sideways scroll.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
mkdirSync('shots/look', { recursive: true });
const b = await chromium.launch(), want = process.argv.slice(2);
for (const [n, f] of [['home', ''], ['aegis', 'aegis.html']].filter(([n]) => !want.length || want.includes(n))) for (const [k, w, h] of [['desk', 1440, 900], ['phone', 390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => r.status() >= 400 && errs.push(`${r.status()} ${r.url()}`));
  await p.goto(`http://localhost:5173/${f}`); await p.waitForTimeout(1200);
  const H = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < H; y += h * .7) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  await p.screenshot({ path: `shots/look/co-${n}-${k}.png`, fullPage: true });
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(n, k, `${H} px tall`, over > 0 ? `SIDEWAYS ${over}` : 'no sideways scroll', errs.length ? errs : 'no errors');
  await p.close();
}
await b.close();
