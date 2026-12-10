// Score the Ollama or Gemini pass on the same 100 held-out calls. Run on a machine that has the model.
//   node ai/call-parser/bench/eval-llm.mjs ollama [qwen2.5:3b]
//   GEMINI_API_KEY=... node ai/call-parser/bench/eval-llm.mjs gemini   (free tier: about 100 calls fits the daily limit)
import { readFileSync } from 'node:fs';
import { loadModel } from '../src/parser.js';
import { parseCallLLM } from '../src/llm.js';

loadModel(JSON.parse(readFileSync(new URL('../src/weights.json', import.meta.url))));
const set = JSON.parse(readFileSync(new URL('../../../tests/bench/holdout.json', import.meta.url)));
const [backend = 'ollama', model] = process.argv.slice(2);
const r = { right: 0, wrong: 0, silent: 0, quiet: 0, errors: 0 };
for (const [want, text] of set) {
  const out = await parseCallLLM(text, { backend, model, key: process.env.GEMINI_API_KEY });
  if (out.llmError) r.errors++;
  const got = out.moduleHint ?? 'NONE';
  if (want === 'NONE') { if (got === 'NONE') r.quiet++; else console.log(`  want NONE got ${got}: ${text}`); continue; }
  if (got === want) r.right++; else { r[got === 'NONE' ? 'silent' : 'wrong']++; if (got !== 'NONE') console.log(`  want ${want} got ${got}: ${text}`); }
  if (backend === 'gemini') await new Promise((s) => setTimeout(s, 4500)); // stay under the free per-minute limit
}
console.log(`${backend}${model ? ' ' + model : ''}: of 80 ${r.right} right, ${r.wrong} wrong, ${r.silent} left to officer | quiet ${r.quiet} of 20 | model errors ${r.errors}`);
