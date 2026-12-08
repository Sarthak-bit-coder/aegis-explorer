// Blender model pass: npm run models [part ids...]
// 1. Builds each part from its code model in headless Chromium and exports it as a raw .glb.
// 2. Blender (headless) smooths, bevels and re-exports it to public/models/<id>.glb.
// 3. Writes public/models/manifest.json with a hash of the code each model came from. The site ignores any model whose
//    hash no longer matches (vite.config.js), so params.js stays the one place to change dimensions.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { partHash } from './model-hash.mjs';

const ROOT = resolve('.'), OUT = join(ROOT, 'public/models'), STL = join(ROOT, 'stl'), RAW = join(tmpdir(), 'aegis-raw-models');
// Hero parts get an edge bevel; everything else gets smooth shading and weighted normals only.
const HEROES = ['cart-shell-upper', 'cart-shell-lower', 'cart-battery-sled', 'cart-rail-block', 'cart-cradle', 'cart-catch', 'cart-hook',
  'slot-cups', 'carousel-disc', 'funnel', 'lift-carriage', 'adapter-plate', 'drone-body', 'drone-plate', 'm4td-approx', 'm4td-plate', 'x10-bracket'];
const BLENDER = process.env.BLENDER || join(process.env.LOCALAPPDATA || '', 'Microsoft/WindowsApps/BlenderFoundation.Blender_ppwjx1n5r4v9t/blender-launcher.exe');

// Default scope: every catalog part that has a code model. Parts with moving children (propellers, pouches) or their own
// label textures are reported as skipped and keep their code model. Pass part ids to run fewer.
const scope = JSON.parse(readFileSync('src/data/parts.json')).meshes.map((m) => m.id).filter((id) => existsSync(`src/parts/${id}.js`));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : scope;

rmSync(RAW, { recursive: true, force: true }); mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true }); mkdirSync(STL, { recursive: true });
const server = await createServer({ server: { port: 5198, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const skipped = {};
try {
  // One fresh page per part: at full detail a single page runs out of memory after a few dozen parts. The first import makes
  // Vite pre-bundle the exporter and reload the page once, and a part with a new dependency can do the same, so retry.
  const openPage = async () => {
    const page = await browser.newPage();
    await page.goto('http://localhost:5198/', { timeout: 300000, waitUntil: 'domcontentloaded' }); // a busy machine can take over 30 s to load the first time
    for (let tries = 0; ; tries++) {
      try { await page.evaluate(() => import('/scripts/blender/export-probe.js')); return page; } catch (e) {
        if (tries > 5) throw e;
        await page.waitForLoadState('load').catch(() => {}); await new Promise((r) => setTimeout(r, 2000));
      }
    }
  };
  for (const id of ids) {
    let r, lastErr;
    for (let tries = 0; tries < 4 && !r; tries++) {
      const page = await openPage();
      try { r = await page.evaluate(async (pid) => (await import('/scripts/blender/export-probe.js')).exportPart(pid), id); } catch (e) { lastErr = e; }
      await page.close().catch(() => {});
    }
    if (!r) { skipped[id] = `export failed (${String(lastErr?.message).split('\n')[0]})`; continue; } // keeps its code model
    if (r.skipped) { skipped[id] = r.skipped; continue; }
    writeFileSync(join(RAW, `${id}.glb`), Buffer.from(r.glb, 'base64'));
    writeFileSync(join(RAW, `${id}.holes.json`), JSON.stringify(r.holes || []));
    if (r.stlOnly) writeFileSync(join(RAW, `${id}.stlonly`), '');
  }
} finally { await browser.close(); await server.close(); }

// The Store build of Blender starts through a launcher that returns at once, so wait for the script's done file.
const done = join(RAW, 'done.json');
spawn(BLENDER, ['-b', '--factory-startup', '--python', resolve('scripts/blender/refine.py'), '--', RAW, OUT, HEROES.join(','), done, STL, resolve('scripts/ownership.json')], { stdio: 'inherit' });
const t0 = Date.now();
while (!existsSync(done)) {
  if (Date.now() - t0 > 30 * 60 * 1000) throw new Error('Blender did not finish within 30 minutes');
  await new Promise((r) => setTimeout(r, 1000));
}
const report = JSON.parse(readFileSync(done));

const manifestPath = join(OUT, 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath)) : {};
for (const [id, r] of Object.entries(report)) if (!r.stlOnly && !r.error) manifest[id] = partHash(id);
for (const id of Object.keys(manifest)) if (!readdirSync(OUT).includes(`${id}.glb`)) delete manifest[id];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

for (const [id, r] of Object.entries(report)) console.log(r.error ? `${id.padEnd(24)} BLENDER ERROR: ${r.error.trim().split(/\r?\n/).slice(-2).join(' ')}` : `${id.padEnd(24)} ${String(r.tris).padStart(7)} triangles  ${String(r.holes).padStart(2)} holes cut${r.hero ? '  (bevelled)' : ''}${r.stlOnly ? '  (STL only)' : ''}`);
for (const [id, why] of Object.entries(skipped)) console.log(`${id.padEnd(24)} kept as code model: ${why}`);
