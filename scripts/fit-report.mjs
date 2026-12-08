// Fit checks on the printable solids and the dock numbers; writes docs/FIT-REPORT.md. Run: node scripts/fit-report.mjs
import { writeFileSync } from 'node:fs';
import { initCsg } from '../src/print/csg.js';

await initCsg();
const { runFit, fitMarkdown } = await import('../src/print/fit.js');
const results = runFit();
writeFileSync('docs/FIT-REPORT.md', fitMarkdown(results));
for (const r of results) console.log(`${r.status.toUpperCase().padEnd(16)} ${r.title}`);
