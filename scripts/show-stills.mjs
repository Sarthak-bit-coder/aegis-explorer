// Still pictures of the homepage 3D stage: npm run show:stills (after npm run show)
// stage.webp and stage-phone.webp sit under the live model; dock-display.webp is the dock on its own with a clear background.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const server = await createServer({ server: { port: 5197, strictPort: true, hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const [name, w, h, scale, pose, alphaOnly, subject] of [['stage', 1440, 810, 1920 / 1440, 0, false], ['stage-phone', 390, 844, 2, 0, false], ['dock-display', 700, 700, 2, 4, true], ['aegis-stage', 1440, 810, 1920 / 1440, 0, false, 'module'], ['aegis-phone', 390, 844, 2, 0, false, 'module']]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await page.goto('http://localhost:5197/explore.html#why', { waitUntil: 'load' }); await page.waitForTimeout(3000);
    const b64 = await page.evaluate(async ([pose, alphaOnly, subject]) => {
      document.body.innerHTML = '<div id="h" style="position:fixed;inset:0"></div>';
      const { createStage } = await import('/src/show/stage.js'), s = await createStage(document.querySelector('#h'), { still: true, alphaOnly, keep: true, subject });
      s.pose(pose); await new Promise((r) => setTimeout(r, 3000)); s.canvas.style.cssText = 'width:100%;height:100%';
      return s.canvas.toDataURL('image/webp', .86).split(',')[1];
    }, [pose, alphaOnly, subject]);
    const b = Buffer.from(b64, 'base64'); writeFileSync(`public/img/${name}.webp`, b); console.log(name, `${(b.length / 1024).toFixed(0)} KB`); await page.close();
  }
} finally { await browser.close(); await server.close(); }
