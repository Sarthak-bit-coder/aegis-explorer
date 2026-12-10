// npm run renders [part ids...] — one Blender (Cycles) image per part into public/renders/<id>.jpg.
// Uses public/models/<id>.glb where it exists, else stl/<id>.stl in neutral grey. Needs Blender 4.2 or newer (BLENDER sets its path).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const BLENDER = process.env.BLENDER || join(process.env.LOCALAPPDATA || '', 'Microsoft/WindowsApps/BlenderFoundation.Blender_ppwjx1n5r4v9t/blender-launcher.exe');
const OUT = resolve('public/renders'), done = join(tmpdir(), 'aegis-renders-done.json');
mkdirSync(OUT, { recursive: true }); rmSync(done, { force: true });
const ids = process.argv.slice(2).join(',');
// The Store build of Blender starts through a launcher that returns at once, so wait for the script's done file.
spawn(BLENDER, ['-b', '--factory-startup', '--python', resolve('scripts/blender/part_renders.py'), '--', resolve('public/models'), resolve('stl'), OUT, done, ids], { stdio: 'inherit' });
const t0 = Date.now();
while (!existsSync(done)) {
  if (Date.now() - t0 > 90 * 60 * 1000) throw new Error('Blender did not finish within 90 minutes');
  await new Promise((r) => setTimeout(r, 2000));
}
const report = JSON.parse(readFileSync(done));
const bad = Object.entries(report).filter(([, r]) => r.error);
console.log(`${Object.keys(report).length - bad.length} renders written to public/renders`);
for (const [id, r] of bad) console.log(`${id}: ${r.error}`);
