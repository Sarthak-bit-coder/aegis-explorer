// Product pictures: npm run render [scene ids...]
// Builds each scene from the site's parts in headless Chromium, renders it in Blender (Cycles), and saves public/img/<id>.webp.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const SHOTS = {
  dock: { dir: [-.9, -1.25, .62], lens: 60, w: 1600, h: 1200, samples: 64, fill: .93 },
  cartridge: { dir: [-.8, -1.15, .5], lens: 70, w: 1400, h: 1050, samples: 64, fill: .86 },
  exploded: { dir: [-.85, -1.2, .35], lens: 80, w: 1050, h: 1400, samples: 64, fill: .92 },
  versions: { dir: [-.35, -1.3, .28], lens: 75, w: 1500, h: 917, samples: 64, fill: .88 },
};
// Wide, dark shots for the company pages. `from` reuses another scene; `dark` gives a real floor and studio light instead of a cut-out.
Object.assign(SHOTS, {
  'hero-dock': { from: 'dock', dark: true, dir: [-1.05, -1.1, .34], lens: 50, w: 1920, h: 1080, samples: 72, fill: .8, shiftX: -.17 },
  'hero-module': { from: 'cartridge', dark: true, dir: [-.75, -1.2, .3], lens: 85, w: 1920, h: 1080, samples: 72, fill: .78, shiftX: -.18 },
  'drone-close': { from: 'dock', dark: true, dir: [-1.1, -.7, .25], lens: 70, w: 1600, h: 1000, samples: 72, fill: 1.5, lift: .24 },
});
const BLENDER = process.env.BLENDER || join(process.env.LOCALAPPDATA || '', 'Microsoft/WindowsApps/BlenderFoundation.Blender_ppwjx1n5r4v9t/blender-launcher.exe');
const RAW = join(tmpdir(), 'aegis-render'), OUT = resolve('public/img');
const KEEP = process.env.KEEP === '1'; // reuse the scenes exported last time (only the camera or light changed)
const DRAFT = process.env.DRAFT === '1'; // quick look: quarter size, few samples
mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);

const server = await createServer({ server: { port: 5197, strictPort: true, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
try {
  for (const id of KEEP ? [] : ids) {
    const page = await browser.newPage();
    await page.goto('http://localhost:5197/');
    let b64;
    for (let t = 0; !b64; t++) {
      try { b64 = await page.evaluate(async (n) => (await import('/scripts/blender/scene-probe.js')).exportScene(n), SHOTS[id].from || id); } catch (e) {
        if (t > 4) throw e;
        await page.waitForLoadState('load').catch(() => {}); await new Promise((r) => setTimeout(r, 2000)); // Vite may reload once for new dependencies
      }
    }
    writeFileSync(join(RAW, `${SHOTS[id].from || id}.glb`), Buffer.from(b64, 'base64'));
    await page.close();
  }
  for (const id of ids) {
    const done = join(RAW, `${id}.done`), png = join(RAW, `${id}.png`), s = { ...SHOTS[id] };
    if (DRAFT) Object.assign(s, { w: s.w / 2, h: s.h / 2, samples: 24 });
    rmSync(done, { force: true });
    const t0 = Date.now();
    // The Store build of Blender starts through a launcher that returns at once, so wait for the script's done file.
    spawn(BLENDER, ['-b', '--factory-startup', '--python', resolve('scripts/blender/render.py'), '--', join(RAW, `${SHOTS[id].from || id}.glb`), png, JSON.stringify(s), done], { stdio: 'ignore' });
    while (!existsSync(done)) {
      if (Date.now() - t0 > 40 * 60 * 1000) throw new Error(`Blender did not finish ${id} within 40 minutes`);
      await new Promise((r) => setTimeout(r, 1000));
    }
    await new Promise((r) => setTimeout(r, 300));
    const { error } = JSON.parse(readFileSync(done));
    if (error) throw new Error(error);
    // Chromium turns the PNG into a WebP, so no image tool has to be installed.
    const page = await browser.newPage();
    const webp = await page.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0);
      return c.toDataURL('image/webp', .86).split(',')[1];
    }, `data:image/png;base64,${readFileSync(png).toString('base64')}`);
    writeFileSync(join(DRAFT ? RAW : OUT, `${id}.webp`), Buffer.from(webp, 'base64'));
    await page.close();
    console.log(`${id}: ${Math.round((Date.now() - t0) / 1000)} s, ${Math.round(webp.length * .75 / 1024)} kB`);
  }
} finally { await browser.close(); await server.close(); }
