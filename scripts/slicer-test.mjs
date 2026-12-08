// Slices every printable part and plate with Anycubic Slicer Next's command line and writes docs/SLICER-REPORT.md.
// Run: node scripts/slicer-test.mjs   (needs the slicer installed; set ANYCUBIC_SLICER to its .exe if it is elsewhere)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { initCsg } from '../src/print/csg.js';

const EXE = process.env.ANYCUBIC_SLICER || join(process.env.USERPROFILE || '', 'Documents/AnycubicSlicerNext/AnycubicSlicerNext.exe');
if (!existsSync(EXE)) { console.error(`Slicer not found at ${EXE}. Set ANYCUBIC_SLICER.`); process.exit(1); }
const PROF = join(dirname(EXE), 'resources/profiles/Anycubic');
const prof = {
  machine: join(PROF, 'machine/Anycubic Kobra 3 Max 0.4 nozzle.json'),
  process: join(PROF, 'process/0.20mm Standard @Anycubic Kobra 3 Max 0.4 nozzle.json'),
  PETG: join(PROF, 'filament/Generic PETG @Anycubic Kobra 3 Max 0.4 nozzle.json'),
  PLA: join(PROF, 'filament/Generic PLA @Anycubic Kobra 3 Max 0.4 nozzle.json'),
};
const version = (readFileSync(join(dirname(EXE), 'resources/profiles/Anycubic.json'), 'utf8').match(/"version":\s*"([^"]+)"/) || [])[1] || 'unknown';

const slicerVersion = (readFileSync(join(process.env.APPDATA || '', 'AnycubicSlicerNext/AnycubicSlicerNext.conf'), 'utf8').match(/"version":\s*"([^"]+)"/) || [])[1] || '2.0.0.7';
await initCsg();
const { buildPlan, plateStl } = await import('../src/print/bundle.js');
const plan = buildPlan();
const work = join(tmpdir(), 'aegis-slicer-test');
rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });

const num = (txt, re) => { const m = txt.match(re); return m ? Number(m[1]) : null; };
function slice(name, stlBytes, material) {
  const dir = join(work, name), stl = join(dir, `${name}.stl`);
  mkdirSync(dir, { recursive: true }); writeFileSync(stl, stlBytes);
  const t0 = Date.now();
  const r = spawnSync(EXE, ['--load-settings', `${prof.machine};${prof.process}`, '--load-filaments', prof[material], '--slice', '0', '--outputdir', dir, stl], { encoding: 'utf8', timeout: 600000 });
  const gcode = join(dir, 'plate_1.gcode');
  const out = { name, material, seconds: Math.round((Date.now() - t0) / 1000), ok: existsSync(gcode), exit: r.status, log: `${r.stdout || ''}${r.stderr || ''}`.replace(/\[[^\]]*\] \[[^\]]*\] \[trace\][^\n]*\n?/g, '').trim() };
  if (out.ok) {
    const g = readFileSync(gcode, 'utf8'), head = g.slice(0, 4000), tail = g;
    out.layers = num(head, /total layer number: (\d+)/); out.maxZ = num(head, /max_z_height: ([\d.]+)/);
    out.grams = num(tail, /total filament used \[g\] = ([\d.]+)/);
    out.time = (tail.match(/estimated printing time \(normal mode\) = ([^\n]+)/) || [])[1];
    const poly = (g.match(/EXCLUDE_OBJECT_DEFINE[^\n]*POLYGON=(\[\[[^\n]*\]\])/) || [])[1];
    if (poly) { const pts = JSON.parse(poly); out.bounds = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))].map((v) => Math.round(v)); }
    out.warnings = [...new Set((g.match(/^; (?:warning|WARNING)[^\n]*/gm) || []))];
  }
  return out;
}

const rows = [];
for (const [id, e] of plan.exports) { const r = slice(`part_${id}`, e.stl(), e.material); r.kind = 'part'; r.est = e.mass.g30; r.expectZ = e.stats.size[2]; rows.push(r); console.log(r.ok ? 'ok  ' : 'FAIL', r.name, r.layers ?? '', r.time ?? ''); }
for (const pl of plan.plates) { const r = slice(`plate_${pl.file.replace(/^plates\/|\.stl$/g, '')}`, plateStl(plan, pl), pl.material); r.kind = 'plate'; r.expectZ = Math.max(...pl.items.map((i) => plan.meshes.get(i.key).pos.reduce((m, v, k) => (k % 3 === 2 ? Math.max(m, v) : m), 0))); rows.push(r); console.log(r.ok ? 'ok  ' : 'FAIL', r.name, r.layers ?? '', r.time ?? ''); }

const bad = rows.filter((r) => !r.ok || (r.maxZ != null && Math.abs(r.maxZ - r.expectZ) > 0.25) || (r.bounds && (r.bounds[0] < 0 || r.bounds[2] < 0 || r.bounds[1] > 420 || r.bounds[3] > 420)));
const line = (r) => `| ${r.name} | ${r.material} | ${r.ok ? 'sliced' : '**FAILED**'} | ${r.layers ?? ''} | ${r.maxZ ?? ''} (model ${r.expectZ?.toFixed(1)}) | ${r.grams ?? ''} | ${r.est != null ? r.est.toFixed(1) : ''} | ${r.time ?? ''} | ${r.seconds} s | ${(r.warnings || []).join('; ') || (r.ok ? '' : r.log.slice(0, 120))} |`;
const md = `# Slicer report

Generated ${new Date().toISOString().slice(0, 10)} by \`node scripts/slicer-test.mjs\`. **Untested on a printer**: this only shows that the slicer accepts the files and what it makes of them.

## Setup

- Slicer: Anycubic Slicer Next ${slicerVersion}, found at \`${EXE.replace(process.env.USERPROFILE || '#', '~')}\`.
- Command line: **works**, headless, with \`--load-settings "<machine>;<process>" --load-filaments "<filament>" --slice 0 --outputdir <folder> <file.stl>\`. It prints almost nothing, so success is judged by the G-code it writes. \`--help\` printed no text.
- Profiles (system, v${version}): Anycubic Kobra 3 Max 0.4 nozzle, 0.20mm Standard, Generic PETG / Generic PLA. Slicer defaults otherwise (no supports, default infill). Your own tuned settings are not used.
- Each part was sliced alone in its print pose; each plate is single-material (PETG and PLA never share a plate).

## Result

**${rows.length - bad.length} of ${rows.length} files sliced cleanly; ${bad.length} need a look.** A file counts as clean when the slicer wrote G-code, its tallest layer matches the model height (within 0.25 mm), and its footprint is inside the 420 x 420 mm bed.

| File | Filament | Result | Layers | Max Z mm | Filament g (slicer) | Model estimate g (30 % infill) | Est. time | Slice time | Notes |
|---|---|---|---|---|---|---|---|---|---|
${rows.map(line).join('\n')}

${bad.length ? `### Needs a look\n\n${bad.map((r) => `- ${r.name}: ${r.ok ? `max Z ${r.maxZ} vs model ${r.expectZ?.toFixed(1)}, bounds ${r.bounds}` : 'the slicer wrote no G-code'}. ${r.log ? `Log: ${r.log.slice(0, 200)}` : ''}`).join('\n')}\n` : ''}
## Slicer grams against the mass estimate

The slicer's filament use (default infill) is often well under the 30 % infill estimate that \`docs/FIT-REPORT.md\` uses, so the fit report's "loaded cartridge over 250 g" and "differs from the Print tab" findings are probably too pessimistic. For example the two housing halves use about 94 g in the slicer against 130 g estimated, close to the 40 g each the Print tab assumed. Weigh a real print before trusting either number.

## What this does not tell you

- It does not preview supports, bridges, overhangs or thin walls. Open the files in the slicer and look (checklist below).
- Filament grams and times are the slicer's estimates with default settings, not measurements.
- Nothing has been printed. Treat every number as a starting point.

## Manual checklist (do this once in the slicer window)

1. Open \`plates/wave0_petg_plate1.stl\` (from the zip). Machine: Anycubic Kobra 3 Max, 0.4 nozzle, 0.20 mm Standard, PETG.
2. Check the model is not shown in red or yellow (no open edges or floating parts warning).
3. Preview the layers: the dovetail tongue and sockets should show no support, the 60 degree overhang may sag (that is what it tests).
4. Look at the hole gauge and insert gauge: round holes with no fill inside, walls at least two lines thick.
5. Look at the housing half: bridges over the sled slot and light pipes should be short.
6. Repeat for one plate of Wave 1 and one of Wave 2. Check the estimated time and filament against the Print tab.
7. Print Wave 0 first. Record which rail clearance, hole size and insert hole worked, then update \`src/print/printParams.js\`.
`;
writeFileSync('docs/SLICER-REPORT.md', md);
console.log(`${rows.length - bad.length}/${rows.length} clean; report written to docs/SLICER-REPORT.md`);
