// Checks every shared module. `npm run modules` also rebuilds index.json; `node modules/check.mjs` only checks.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { checkAll } from '../Module/Police app software/community.js';

const here = new URL('./', import.meta.url), out = new URL('index.json', here);
const errors = [], files = [];
for (const file of readdirSync(here).filter((f) => f.endsWith('.json') && f !== 'index.json').sort()) {
  try { files.push({ file, def: JSON.parse(readFileSync(new URL(file, here), 'utf8')) }); } catch (e) { errors.push({ file, error: `not valid JSON: ${e.message}` }); }
}
const r = checkAll(files);
errors.push(...r.errors);
for (const { file, error } of errors) console.error(`FIX  ${file}: ${error}`);
for (const m of r.index) console.log(`OK   ${m.file}: ${m.name}, ${m.grams} g, ${m.weightClass}, fits ${m.drones.join(' and ')}`);
if (errors.length) process.exit(1);
const text = `${JSON.stringify({ spec: 1, modules: r.index }, null, 2)}\n`;
if (process.argv.includes('--write')) writeFileSync(out, text);
else if (readFileSync(out, 'utf8').replace(/\r\n/g, '\n') !== text) console.log('Note: index.json is out of date. A maintainer runs `npm run modules` when merging.');
