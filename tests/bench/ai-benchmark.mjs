// AI benchmark: the app's scored suggestion against a plain keyword rule, on 100 labelled made-up calls.
//   node tests/bench/ai-benchmark.mjs [--practice] [--misses]
// holdout.json is the one to quote: committed before the keyword lists in layer.js were improved, and not used to tune them.
// calls.json is the practice set those lists were tuned on, so its score flatters the app. Never quote it. Claude wrote both, not dispatchers, so real
// calls will score lower. "NONE" means no module helps, so the right answer is to stay silent.
import { readFileSync } from 'node:fs';
import { assess } from '../../Module/Police app software/model.js';

const load = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
export const calls = load('./calls.json'), holdout = load('./holdout.json');
// What a person would jot down in five minutes: the first word that matches wins, and it never weighs two answers.
const RULE = [['BLD', /bleed|blood|cut|stab|shot|wound/i], ['NAL', /overdos|drug|pill|heroin|fentanyl/i], ['FLT', /drown|swim|water|river|lake/i], ['COM', /lost|stuck|strand|signal|radio/i]];
export const plainRule = (text) => RULE.find(([, re]) => re.test(text))?.[0] ?? 'NONE';
export const scored = (text) => { const a = assess({ text }); return a.abstain ? 'NONE' : a.type; };

export function score(fn, set = calls) {
  const r = { right: 0, wrong: 0, silent: 0, needs: 0, quietRight: 0, quietTotal: 0, misses: [] };
  for (const [want, text] of set) {
    const got = fn(text);
    if (want === 'NONE') { r.quietTotal++; if (got === 'NONE') r.quietRight++; else r.misses.push([want, got, text]); continue; }
    r.needs++;
    if (got === want) r.right++; else { r[got === 'NONE' ? 'silent' : 'wrong']++; r.misses.push([want, got, text]); }
  }
  r.suggested = set.length - r.silent - r.quietRight;
  r.precision = r.right / r.suggested; r.overall = (r.right + r.quietRight) / set.length;
  return r;
}

if (process.argv[1]?.endsWith('ai-benchmark.mjs')) {
  const pct = (x) => `${(100 * x).toFixed(0)} %`;
  for (const [name, fn] of [['Scored model', scored], ['Plain rule', plainRule]]) {
    const r = score(fn, process.argv.includes('--practice') ? calls : holdout);
    console.log(`${name}: overall ${pct(r.overall)} | of ${r.needs} calls that need a module: ${r.right} right, ${r.wrong} wrong, ${r.silent} silent | of ${r.quietTotal} that need none: ${r.quietRight} silent | right when it speaks: ${pct(r.precision)}`);
    if (process.argv.includes('--misses')) for (const m of r.misses) console.log(`  want ${m[0]} got ${m[1]}: ${m[2]}`);
  }
}
