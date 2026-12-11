// Screenshots from a running site: node scripts/site-shots.mjs app            officer app pictures for public/img
//                                  node scripts/site-shots.mjs look [tabs...] every tab, desktop and phone, light and dark, into shots/look
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL = process.env.SITE || 'http://localhost:5173/', [mode, ...only] = process.argv.slice(2);
const browser = await chromium.launch();
if (mode === 'app') {
  mkdirSync('public/img', { recursive: true });
  for (const p of ['index', 'fleet', 'build']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(encodeURI(`${URL}Module/Police app software/${p}.html`)); await page.waitForTimeout(1500);
    const png = (await page.screenshot()).toString('base64');
    const webp = await page.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', 0.85).split(',')[1]; }, `data:image/png;base64,${png}`);
    writeFileSync(`public/img/app-${p}.webp`, Buffer.from(webp, 'base64')); await page.close();
  }
} else {
  mkdirSync('shots/look', { recursive: true });
  const tabs = only.length ? only : ['overview', 'modules', 'engineering', 'app', 'safety', 'why', 'prior', 'open', 'canvas', 'drone', 'cartridge'];
  for (const [name, o] of [['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 } }], ['dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }]]) {
    const ctx = await browser.newContext({ ...o, reducedMotion: 'reduce' }), page = await ctx.newPage(); if (name === 'dark') await page.addInitScript(() => localStorage.setItem('aegis-theme', 'dark'));
    page.on('console', (m) => m.type() === 'error' && console.log(name, page.url().split('#')[1], m.text()));
    page.on('pageerror', (e) => console.log(name, page.url().split('#')[1], e.message));
    for (const t of tabs) {
      await page.goto(`${URL}explore.html#${t}`); await page.waitForTimeout(['overview', 'drone', 'cartridge'].includes(t) ? 5000 : 900);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) console.log(name, t, `scrolls sideways by ${over}px`);
      await page.screenshot({ path: `shots/look/${t}-${name}.png`, fullPage: true });
    }
    await ctx.close();
  }
}
await browser.close();
