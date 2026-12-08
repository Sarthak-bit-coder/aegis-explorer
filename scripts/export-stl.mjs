// Writes every printable part, every plate and the zip contents to a folder: node scripts/export-stl.mjs <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { initCsg } from '../src/print/csg.js';

const out = process.argv[2];
if (!out) { console.error('usage: node scripts/export-stl.mjs <folder>'); process.exit(1); }
await initCsg();
const { buildPlan, buildZip, plateStl } = await import('../src/print/bundle.js');
const plan = buildPlan();
const put = (rel, bytes) => { const f = join(out, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, bytes); };
for (const [, e] of plan.exports) put(`parts/${e.file}`, e.stl());
for (const pl of plan.plates) put(pl.file, plateStl(plan, pl));
put('aegis_print_files.zip', buildZip(plan));
console.log(`${plan.exports.size} parts, ${plan.plates.length} plates written to ${out}`);
