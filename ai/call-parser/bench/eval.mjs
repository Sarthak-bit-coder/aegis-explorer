// Score the call parser on the same 100 held-out calls the officer app quotes (tests/bench/holdout.json).
//   node ai/call-parser/bench/eval.mjs [--misses] [--threshold 0.85] [--set dev]
// holdout.json was written before this parser and is never used for training, so it is the honest number.
import { readFileSync } from 'node:fs';
import { loadModel, parseCall } from '../src/parser.js';

loadModel(JSON.parse(readFileSync(new URL('../src/weights.json', import.meta.url))));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const threshold = +arg('--threshold', 0.85);
const which = arg('--set', 'holdout'), em = JSON.parse(readFileSync(new URL('../data/emergency100.json', import.meta.url))).map(([m, , t]) => [m, t]);
// emergency-test: the 30 of the 100 hand-written calls never trained on (every row whose index % 10 >= 7).
const set = which === 'blind' ? JSON.parse(readFileSync(new URL('../data/blind100.json', import.meta.url))) : which === 'emergency' ? em : which === 'emergency-test' ? em.filter((_, i) => i % 10 >= 7) : which === 'dev'
  ? readFileSync(new URL('../data/dev.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => { const r = JSON.parse(l); return [r.module, r.text]; })
  : JSON.parse(readFileSync(new URL('../../../tests/bench/holdout.json', import.meta.url)));

export function score(fn) {
  const r = { right: 0, wrong: 0, silent: 0, needs: 0, quietRight: 0, quietTotal: 0, misses: [] };
  for (const [want, text] of set) {
    const got = fn(text) ?? 'NONE';
    if (want === 'NONE') { r.quietTotal++; if (got === 'NONE') r.quietRight++; else r.misses.push([want, got, text]); continue; }
    r.needs++;
    if (got === want) r.right++; else { r[got === 'NONE' ? 'silent' : 'wrong']++; r.misses.push([want, got, text]); }
  }
  return r;
}
const r = score((t) => parseCall(t, { threshold }).moduleHint);
console.log(`threshold ${threshold}: of ${r.needs} needing a module ${r.right} right, ${r.wrong} wrong, ${r.silent} left to officer | quiet on ${r.quietRight} of ${r.quietTotal} that need none`);
if (process.argv.includes('--misses')) for (const m of r.misses) console.log(`  want ${m[0]} got ${m[1]}: ${m[2]}`);
