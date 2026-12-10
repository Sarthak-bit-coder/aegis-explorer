// Copies the slicer's filament grams into the print list, so masses on the site, in the dock check and in the tests all
// come from docs/SLICER-REPORT.md. Run after scripts/slicer-test.mjs: node scripts/sync-grams.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const slicerGrams = (md) => Object.fromEntries([...md.matchAll(/^\| part_(\S+) \| \w+ \| sliced \|[^|]*\|[^|]*\| ([\d.]+) \|/gm)].map((m) => [m[1], +m[2]]));
const ALIAS = { 'corner-brackets': ['corner-bracket'] };
/** Grams for one print line, or null when a piece of it was not sliced. Parts under 1 g count as 1 g. */
export function lineGrams(line, g) {
  if (line.id === 'p-rod-holders') return Math.round((g['rod-clamp-bottom'] + g['rod-clamp-top']) / 2); // qty 2 = one of each
  const ids = line.meshIds.flatMap((id) => ALIAS[id] || [id]);
  return ids.every((id) => g[id] != null) ? Math.max(1, Math.round(ids.reduce((s, id) => s + g[id], 0))) : null;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const g = slicerGrams(readFileSync('docs/SLICER-REPORT.md', 'utf8')), list = JSON.parse(readFileSync('src/data/prints.json', 'utf8'));
  for (const p of list) { const n = lineGrams(p, g); if (n != null && n !== p.grams) { console.log(`${p.id}: ${p.grams} -> ${n} g`); p.grams = n; } }
  writeFileSync('src/data/prints.json', JSON.stringify(list, null, 2) + '\n');
}
