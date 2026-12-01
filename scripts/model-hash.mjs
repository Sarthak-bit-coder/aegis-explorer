// Hash of the code a part's model is built from: params, the shared part helpers, the materials and the part file itself.
// Shared by scripts/models.mjs (writes the manifest) and vite.config.js (ignores models whose hash no longer matches).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const shared = () => ['src/params.js', 'src/engine/materials.js', ...readdirSync('src/parts').filter((f) => f.startsWith('_')).map((f) => `src/parts/${f}`)]
  .sort().map((f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).join('\0');

export function partHash(id, base = shared()) {
  const f = `src/parts/${id}.js`;
  return createHash('sha1').update(base).update('\0').update(existsSync(f) ? readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '').digest('hex').slice(0, 16);
}
export { shared as sharedSource };
